/**
 * POST /api/quote/question — "Have a question?" on the customer's quote page.
 *
 * The question is emailed to the owner straight away, with everything needed
 * to answer it: who asked, about which proposal, and how they want the answer.
 * The site never answers it itself and never texts the customer: the owner
 * replies by text or email (texting lives in the CRM, not here).
 *
 * WHERE IT GOES. CONTACT_TO_EMAIL, the Cloudflare setting every owner
 * notification already uses (quote accepted, quote declined, the contact
 * form), so the private inbox never appears in this public repo or on the
 * page. Falls back to the reply-to address and finally to the public service
 * address, so a missing setting can never lose a question.
 *
 * SUCCESS MEANS THE OWNER HAS IT. The customer is only told "we've got your
 * question" once the email has actually been accepted for delivery; if it
 * fails they are told so and pointed at the phone, rather than left waiting
 * for an answer to a question nobody received. The record in quote_questions
 * (migrations/0010) is a bonus: missing or failed, the email still goes.
 *
 * ABUSE. Only a real quote link can ask, the same per-IP lookup throttle as
 * the rest of the quote API applies, and once the table exists a quote can
 * send at most QUESTION_LIMIT_PER_HOUR questions an hour.
 */
import {
  QUESTION_LIMIT_PER_HOUR,
  getQuote,
  isThrottled,
  recentQuestionCount,
  recordLookupFailure,
  recordQuestion,
  offeredTiers,
} from '../_quotes';
import { sendViaResend } from '../admin/_shared';
import { escapeHtml } from '../_emailLayout';

type Ctx = {
  request: Request;
  env: {
    DB?: unknown;
    RESEND_API_KEY?: string;
    PROPOSAL_FROM_EMAIL?: string;
    PROPOSAL_REPLY_TO?: string;
    /** Where questions are sent, like every owner notification. A Cloudflare setting, never committed. */
    CONTACT_TO_EMAIL?: string;
  };
  waitUntil?: (p: Promise<unknown>) => void;
};

const json = (body: unknown, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const QUESTION_MAX = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "(727) 555-0148", "727.555.0148", "+1 727 555 0148" → "+17275550148"; else ''. */
const phoneE164 = (s: string): string => {
  const d = s.replace(/\D/g, '');
  const local = d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
  return local.length === 10 ? `+1${local}` : '';
};

export const onRequestPost = async (ctx: Ctx): Promise<Response> => {
  const { request, env } = ctx;
  let body: { token?: unknown; question?: unknown; method?: unknown; replyTo?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }
  const token = String(body.token ?? '').trim();
  const question = String(body.question ?? '').trim().slice(0, QUESTION_MAX);
  const replyTo = String(body.replyTo ?? '').trim().slice(0, 200);
  const replyPhone = phoneE164(replyTo);
  const replyEmail = EMAIL_RE.test(replyTo) ? replyTo : '';
  // How they want the answer: Text, Call or Email. A page from before the
  // choice existed sends none, so it is read from what they typed.
  const asked = String(body.method ?? '');
  const method: 'text' | 'call' | 'email' =
    asked === 'text' || asked === 'call' || asked === 'email' ? asked : replyEmail ? 'email' : 'text';
  if (!token || question.length < 2) return json({ ok: false, error: 'bad_request' }, 400);
  if (method === 'email' ? !replyEmail : !replyPhone) return json({ ok: false, error: 'reply_to' }, 400);

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (await isThrottled(env.DB, ip)) return json({ ok: false, error: 'not_found' }, 429);
  const row = await getQuote(env.DB, token);
  if (!row) {
    ctx.waitUntil?.(recordLookupFailure(env.DB, ip));
    return json({ ok: false, error: 'not_found' }, 404);
  }
  if ((await recentQuestionCount(env.DB, row.id)) >= QUESTION_LIMIT_PER_HOUR) {
    return json({ ok: false, error: 'too_many' }, 429);
  }

  const apiKey = env.RESEND_API_KEY;
  // Never missing: a question must always reach somebody.
  const to = env.CONTACT_TO_EMAIL || env.PROPOSAL_REPLY_TO || 'service@suncoastpoolpros.com';
  const fromEmail = env.PROPOSAL_FROM_EMAIL || 'service@suncoastpoolpros.com';
  if (!apiKey) return json({ ok: false, error: 'email_config_missing' }, 500);

  let plan = '';
  try {
    const p = JSON.parse(row.proposal_json) as {
      pricingMode?: string;
      tiers?: Array<{ name?: string; price?: string }>;
      price?: string;
    };
    // The plans the customer was shown; a one-price quote shows its price.
    const plans = offeredTiers(p);
    plan = plans.length
      ? plans.map((t) => `${t.name ?? ''} ${t.price ?? ''}`.trim()).join(' / ')
      : String(p.price ?? '');
  } catch {
    /* the question matters more than the summary */
  }
  const who = row.customer_name?.trim() || 'A customer';
  const num = row.number ? `#${row.number}` : '';
  const answerBy = method === 'email' ? `Email ${replyEmail}` : `${method === 'text' ? 'Text' : 'Call'} ${replyTo}`;
  const rows: Array<[string, string]> = [
    ['Reply by', answerBy],
    ['Customer', who],
    ['Service address', row.customer_address ?? ''],
    ['Phone on the quote', row.customer_phone ?? ''],
    ['Email on the quote', row.customer_email ?? ''],
    ['Proposal', [num, plan].filter(Boolean).join(', ')],
  ].filter(([, v]) => String(v).trim() !== '') as Array<[string, string]>;

  try {
    await sendViaResend(apiKey, {
      from: fromEmail.includes('<') ? fromEmail : `Suncoast Pool Pros <${fromEmail}>`,
      to,
      // Hitting Reply answers the customer when they asked for email.
      ...(method === 'email' ? { replyTo: replyEmail } : {}),
      subject: num ? `Question on proposal ${num} from ${who}` : `Question on a proposal from ${who}`,
      html: `<div style="font:15px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0a1628;max-width:560px;">
<p style="margin:0 0 12px;"><strong>${escapeHtml(who)}</strong> asked a question about ${num ? `proposal ${escapeHtml(num)}` : 'their proposal'}:</p>
<blockquote style="margin:0 0 16px;padding:12px 16px;background:#f4f8fc;border-left:3px solid #1669AE;white-space:pre-wrap;">${escapeHtml(question)}</blockquote>
<p style="margin:0 0 16px;">They asked us to reply by: <strong>${escapeHtml(answerBy)}</strong>${
        method !== 'email'
          ? ` &nbsp;<a href="sms:${replyPhone}">Text</a> &middot; <a href="tel:${replyPhone}">Call</a>`
          : ''
      }</p>
<table cellpadding="0" cellspacing="0" style="font-size:14px;">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:2px 16px 2px 0;color:#5b6676;white-space:nowrap;">${escapeHtml(k)}</td><td style="padding:2px 0;">${escapeHtml(v)}</td></tr>`,
        )
        .join('')}</table>
</div>`,
      text: [
        `${who} asked a question about ${num ? `proposal ${num}` : 'their proposal'}:`,
        '',
        question,
        '',
        `They asked us to reply by: ${answerBy}`,
        '',
        ...rows.map(([k, v]) => `${k}: ${v}`),
      ].join('\n'),
      tags: [{ name: 'source', value: 'quote_question' }],
    });
  } catch (err) {
    console.log('[quote/question] notify_failed:', String(err).slice(0, 300));
    return json({ ok: false, error: 'send_failed' }, 502);
  }

  ctx.waitUntil?.(recordQuestion(env.DB, row.id, question, answerBy, ip));
  return json({ ok: true }, 200);
};

export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
