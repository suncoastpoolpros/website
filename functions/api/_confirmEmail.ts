/**
 * "You're all set": the email a customer gets the moment they sign, drawn by
 * the same layout as the proposal email they received just before it (see
 * _emailLayout.ts).
 *
 * It confirms what they agreed to (plan, price, the start they asked for, the
 * day they signed) and says what happens next, in the same words as the
 * confirmation screen: we reach out to confirm the first service date, and the
 * first invoice arrives on that date. No promise here that the site does not
 * already make, and nothing that depends on a text or a system that might not
 * fire. A pure function of its inputs, so it can be rendered and checked
 * offline.
 *
 * Underscore-prefixed, like _quotes.ts: a shared module, not a route.
 */
import {
  EMAIL_CONTACT_TEXT,
  EMAIL_FONT,
  EMAIL_QUESTIONS_TEXT,
  escapeHtml,
  firstNameOf,
  renderEmail,
} from './_emailLayout';
import { billedOnceOf, planRowName, planSentenceName } from './_quotes';

type Tier = { name?: string; price?: string; billingNote?: string; priceNote?: string };

export type ConfirmationInput = {
  customerName: string;
  /** "Address this proposal to" as stored; absent on quotes sent before it existed. */
  addressTo?: unknown;
  number: number | null;
  /** The plan as recorded: a tier name, or "Weekly service" / "One-time cleanup". */
  plan: string;
  /** Recurring service is a plan; a one-time cleanup or a repair is a job. */
  recurring: boolean;
  proposal: { tiers?: Tier[]; price?: string };
  /** YYYY-MM-DD as given on the sign screen, or ''. */
  preferredStart: string;
  /**
   * The door hanger offer's first month on a monthly plan, "$80 (50% off)" or "Free";
   * absent or '' when the quote had no offer or the plan is yearly.
   */
  firstMonth?: string;
  signedAt: Date;
  /**
   * A commercial bid's own wording (functions/api/bid/accept.ts), each in
   * place of the residential default: the sentence under the heading, the
   * summary rows (Signed is still added last) and the steps. A bid is
   * invoiced monthly in arrears on its own terms, so the residential "first
   * invoice on your first service date" would be wrong there.
   */
  override?: { body: string; summary: Array<[string, string]>; steps: string[] };
};

/** "$1,705", or to the cent ("$142.08"). Shared with accept.ts's office lines. */
export const money = (n: number): string => {
  const cents = Math.round(n * 100) / 100;
  return Number.isInteger(cents)
    ? `$${cents.toLocaleString('en-US')}`
    : `$${cents.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const UNIT: Array<[RegExp, string]> = [
  [/^(mo|mth|month|monthly)$/i, '/month'],
  [/^(wk|week|weekly)$/i, '/week'],
  [/^(yr|year|yearly|annually|annual)$/i, '/year'],
];

/**
 * The price as the sign screen showed it: "$155/month", "$1,705/year, billed
 * once up front" for the yearly plan, "$275" for a one-time job, and anything
 * that is not one plain amount ("$2,400 or $185/mo") exactly as typed.
 */
export const confirmationPrice = (proposal: ConfirmationInput['proposal'], plan: string, recurring: boolean): string => {
  const tier = (proposal.tiers ?? []).find((t) => String(t?.name ?? '').trim() === plan);
  const once = billedOnceOf(tier);
  if (once) return `${money(once.total)}/year, billed once up front`;
  const raw = String(tier?.price ?? proposal.price ?? '').trim();
  if (!raw) return '';
  const m = /^\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:(?:\/|per\s+|a\s+)\s*([a-z]+))?\.?$/i.exec(raw);
  if (!m) return raw.replace(/\s*[–—]\s*/g, ', ');
  const value = Number(m[1].replace(/,/g, ''));
  const word = m[2] ?? '';
  const unit = word ? (UNIT.find(([re]) => re.test(word))?.[1] ?? `/${word}`) : recurring ? '/month' : '';
  return `${money(value)}${unit}`;
};

/** "2026-12-15" → "Tuesday, December 15"; anything else → ''. */
export const startLabel = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
};

export const composeConfirmationEmail = (
  c: ConfirmationInput,
): { subject: string; html: string; text: string } => {
  // "Proposal for Doug" names them on the quote page; the email uses the same
  // name. A quote from before that field existed falls back to a first name.
  const name = typeof c.addressTo === 'string' ? c.addressTo.trim() : firstNameOf(c.customerName);
  const heading = name ? `You’re all set, ${name}` : 'You’re all set';
  const plan = c.plan.trim();
  // The name the customer picked on the page ("Pay yearly" for a stored "Pay
  // Annually"), as the sign screen and the PDF print it.
  const tier = (c.proposal.tiers ?? []).find((t) => String(t?.name ?? '').trim() === plan);
  const shown = tier ? planRowName(plan, billedOnceOf(tier) !== null) : plan;
  const body =
    c.override?.body ??
    `Thanks for choosing Suncoast Pool Pros. Your ${planSentenceName(shown)} ${c.recurring ? 'plan' : 'job'} is confirmed.`;
  const price = confirmationPrice(c.proposal, plan, c.recurring);
  const start = startLabel(c.preferredStart);
  const signed = c.signedAt.toLocaleDateString('en-US', { timeZone: 'America/New_York', dateStyle: 'long' });

  const summary: Array<[string, string]> = c.override
    ? [...c.override.summary, ['Signed', signed]]
    : [
        [c.recurring ? 'Plan' : 'Service', shown],
        ...(price ? ([['Price', price]] as Array<[string, string]>) : []),
        ...(c.firstMonth ? ([['First month', c.firstMonth]] as Array<[string, string]>) : []),
        ...(start ? ([['Start requested', start]] as Array<[string, string]>) : []),
        ['Signed', signed],
      ];
  // The same two things the confirmation screen says, as steps.
  const steps = c.override?.steps ?? [
    'We’ll reach out to confirm your first service date, and with any questions we have.' +
      (start ? ` You asked to start around ${start}.` : ''),
    'Your first invoice arrives on your first scheduled service date.',
  ];

  const cell = `font-family:${EMAIL_FONT};font-size:15px;line-height:1.5;`;
  const summaryRow = `<tr><td class="sc-row" style="padding:24px 32px 0 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f6f8fb" style="width:100%;background:#f6f8fb;border:1px solid #e3e8ef;border-radius:12px;border-collapse:separate;">
            <tr><td style="padding:8px 18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${summary
                  .map(
                    ([label, value], i) =>
                      `<tr><td valign="top" style="${cell}padding:10px 12px 10px 0;color:#5b6676;${i ? 'border-top:1px solid #e3e8ef;' : ''}">${escapeHtml(label)}</td><td valign="top" align="right" style="${cell}padding:10px 0;font-weight:600;color:#0a1628;${i ? 'border-top:1px solid #e3e8ef;' : ''}">${escapeHtml(value)}</td></tr>`,
                  )
                  .join('')}
              </table>
            </td></tr>
          </table>
        </td></tr>`;
  const stepsRow = `<tr><td class="sc-row" style="padding:28px 32px 30px 32px;">
          <h2 style="margin:0 0 14px 0;font-family:${EMAIL_FONT};font-size:17px;line-height:1.3;font-weight:700;color:#0a1628;">What happens next</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${steps
              .map(
                (step, i) =>
                  `<tr><td valign="top" width="36" style="width:36px;padding:${i ? 12 : 0}px 0 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" valign="middle" width="24" height="24" bgcolor="#f4f8fc" style="width:24px;height:24px;background:#f4f8fc;border:1px solid #b9d3ea;border-radius:12px;font-family:${EMAIL_FONT};font-size:13px;line-height:24px;font-weight:600;color:#1669AE;">${i + 1}</td></tr></table></td><td valign="top" style="padding:${i ? 12 : 0}px 0 0 0;font-family:${EMAIL_FONT};font-size:16px;line-height:1.6;color:#374151;">${escapeHtml(step)}</td></tr>`,
              )
              .join('')}
          </table>
        </td></tr>`;

  const html = renderEmail({
    preheader: 'Your service with Suncoast Pool Pros is confirmed. Here’s what happens next.',
    number: c.number,
    heading,
    intro: [body],
    rows: `${summaryRow}\n        ${stepsRow}`,
  });
  const text = [
    heading,
    body,
    summary.map(([label, value]) => `${label}: ${value}`).join('\n'),
    `What happens next\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    EMAIL_QUESTIONS_TEXT,
    EMAIL_CONTACT_TEXT,
  ].join('\n\n');

  return { subject: "You're all set with Suncoast Pool Pros", html, text };
};
