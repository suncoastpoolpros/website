/**
 * POST /api/quote/decline: the customer declines the proposal, with a reason
 * if they choose to give one.
 *
 * DECLINING CLOSES THE PROPOSAL (Dec 2026). The popup tells the customer "we'll
 * close this proposal and stop following up about it", so a decline is a
 * status, not just feedback: Sent Quotes shows it as Declined, and nothing
 * automated may ever follow up on a declined quote. (Nothing automated sends
 * follow-ups today; anything that does in future must skip declined quotes.)
 * The reason is optional: declining must never depend on explaining.
 *
 * "Awaiting" was a bucket everything fell into and nothing ever left. A quote
 * opened four times and never accepted looked identical to one sent yesterday,
 * and the difference between them is the most useful thing a small service
 * business can learn: price, timing, a competitor, sold the house. Each implies
 * a different action, and two of them are recoverable.
 *
 * DELIBERATELY NOT DESTRUCTIVE. Nothing is deleted, the link keeps working, and
 * the quote can still be accepted afterwards — people change their minds, and
 * someone who declined on price in March and rings back in June should not find
 * a dead link. Declining twice overwrites the reason, because the later answer
 * is the truer one.
 *
 * NO SIGNATURE, NO CONSENT GATE, NO EMAIL TO THE CUSTOMER. Accepting is an
 * agreement and is evidenced accordingly; declining is a favour, and every
 * additional field is a reason to close the tab instead. The business is
 * notified — that is the whole point — but the customer's side ends here.
 */
import {
  type DeclineReason,
  getQuote,
  isDeclineReason,
  isThrottled,
  recordDecline,
  recordLookupFailure,
} from '../_quotes';
import { sendViaResend } from '../admin/_shared';

type Ctx = {
  request: Request;
  env: {
    DB?: unknown;
    RESEND_API_KEY?: string;
    PROPOSAL_FROM_EMAIL?: string;
    PROPOSAL_REPLY_TO?: string;
    CONTACT_TO_EMAIL?: string;
  };
  waitUntil?: (p: Promise<unknown>) => void;
};

const json = (body: unknown, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));

/** Free text is optional and capped. Long enough for a real paragraph, short
 *  enough that a paste of someone's novel doesn't land in the database. */
const NOTE_MAX = 2000;

export const onRequestPost = async (ctx: Ctx): Promise<Response> => {
  const { request, env } = ctx;

  let body: { token?: string; reason?: string | null; note?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  const token = String(body.token ?? '').trim();
  const reason = String(body.reason ?? '').trim();
  // No reason is a valid answer; a reason we do not know is not.
  if (!token || (reason !== '' && !isDeclineReason(reason))) return json({ ok: false, error: 'bad_request' }, 400);
  const reasonKey = reason === '' ? null : (reason as DeclineReason);
  const note = String(body.note ?? '').slice(0, NOTE_MAX).trim();

  /**
   * Same throttle as accepting, and for the same reason: this endpoint also
   * reveals whether a token exists (404 versus 200), so leaving it open would
   * make the limit on the GET decorative — an attacker would simply guess here
   * instead. Counted only when the TOKEN misses, so a real customer never
   * touches it.
   */
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (await isThrottled(env.DB, ip)) return json({ ok: false, error: 'not_found' }, 429);

  const row = await getQuote(env.DB, token);
  if (!row) {
    ctx.waitUntil?.(recordLookupFailure(env.DB, ip));
    return json({ ok: false, error: 'not_found' }, 404);
  }

  /**
   * A quote they already accepted is not declined by a later tap. Reported back
   * rather than recorded: the acceptance is the agreement, and letting a stray
   * click on an old tab overwrite it would lose a signed decision.
   */
  if (row.accepted_at) {
    return json({ ok: true, alreadyAccepted: true, at: row.accepted_at }, 200);
  }

  // A stale price does NOT block a decline. The whole value is hearing why, and
  // "I looked at this three weeks late" is still worth knowing — refusing the
  // one piece of feedback we asked for would be perverse.
  const recorded = await recordDecline(env.DB, row.id, reasonKey, note);

  // The customer is told the proposal is closed, so it must actually be closed:
  // a decline that could not be recorded is an error they can retry.
  if (!recorded) return json({ ok: false, error: 'record_failed' }, 500);

  // After the response, never before it: they should not wait on our email.
  ctx.waitUntil?.(notify(env, row, reasonKey, note));
  return json({ ok: true, recorded: true }, 200);
};

/**
 * The reason in the customer's own words, for the owner's email. The keys are
 * what is stored; this is what was tapped. Older keys keep their old wording.
 */
const REASON_WORDS: Record<DeclineReason, string> = {
  lower_price: 'I found a lower price',
  too_expensive: "It's more than I want to spend",
  other_company: "I'm going with a different company",
  diy: "I'll take care of the pool myself",
  different_service: 'I wanted a different service',
  not_ready: "I'm not ready to start yet",
  other: 'Something else',
  price: "It's more than I wanted to spend",
  competitor: "I'm going with another company",
  timing: "The timing isn't right just now",
  scope: "It isn't quite the service I need",
  no_longer_needed: "I don't need it any more",
};

/** Tell the business: who, which proposal, why, and anything they added. */
async function notify(
  env: Ctx['env'],
  row: { id: string; number?: number | null; customer_name: string; customer_email: string; customer_address?: string | null },
  reason: DeclineReason | null,
  note: string,
): Promise<void> {
  const apiKey = env.RESEND_API_KEY;
  const to = env.CONTACT_TO_EMAIL || env.PROPOSAL_REPLY_TO;
  const from = env.PROPOSAL_FROM_EMAIL || 'service@suncoastpoolpros.com';
  if (!apiKey || !to) return;
  const who = row.customer_name?.trim() || row.customer_email?.trim() || 'A customer';
  const num = row.number ? ` #${row.number}` : '';
  const why = reason ? REASON_WORDS[reason] : 'No reason given';
  const address = row.customer_address?.trim() ?? '';
  const closed =
    'The proposal is closed: the customer was told we will stop following up about it. The link still works, and they can still accept it.';
  try {
    await sendViaResend(apiKey, {
      from: from.includes('<') ? from : `Suncoast Pool Pros <${from}>`,
      to,
      subject: `Proposal${num} declined by ${who}`,
      html: `<p><strong>${esc(who)}</strong> declined proposal${esc(num)}${address ? ` (${esc(address)})` : ''}.</p>
<p>Reason: <strong>${esc(why)}</strong></p>
${note ? `<p>They added:</p><blockquote>${esc(note)}</blockquote>` : '<p>No note left.</p>'}
<p>${closed}</p>`,
      text: [
        `${who} declined proposal${num}${address ? ` (${address})` : ''}.`,
        ``,
        `Reason: ${why}`,
        note ? `They added: ${note}` : `No note left.`,
        ``,
        closed,
      ].join('\n'),
      tags: [{ name: 'source', value: 'quote_declined' }],
    });
  } catch (err) {
    console.log('[quote/decline] notify_failed:', String(err).slice(0, 300));
  }
}

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
