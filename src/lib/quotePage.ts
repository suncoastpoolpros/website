/**
 * The pure logic behind the customer quote page (QuoteProposalPage): how the
 * stored proposal's free text is read for display. Nothing here changes what
 * is stored or signed — the PDF and the acceptance record read the same
 * fields their own way.
 */

// ── Scope ────────────────────────────────────────────────────────────────

export type ScopeBullet =
  /** "Lead — detail": the lead in weight, the detail muted (or behind a toggle). */
  | { kind: 'split'; lead: string; rest: string; collapsed: boolean }
  /** Short line with no dash: the whole line in weight. */
  | { kind: 'strong'; text: string }
  /** Longer line with no dash: plain text. */
  | { kind: 'plain'; text: string };

export type ParsedScope = {
  intro: string;
  bullets: ScopeBullet[];
  closing: string;
};

/** A detail longer than this goes behind "More detail +". */
export const SCOPE_DETAIL_LIMIT = 110;
/** A dash-less bullet up to this length is set in weight. */
export const SCOPE_STRONG_LIMIT = 70;

const BULLET = /^[•·▪-]\s*/;

const readBullet = (line: string): ScopeBullet => {
  const text = line.replace(BULLET, '').trim();
  const at = text.indexOf(' — ');
  if (at > 0) {
    const lead = text.slice(0, at).trim();
    const rest = text.slice(at + 3).trim();
    return { kind: 'split', lead, rest, collapsed: rest.length > SCOPE_DETAIL_LIMIT };
  }
  return text.length <= SCOPE_STRONG_LIMIT ? { kind: 'strong', text } : { kind: 'plain', text };
};

/**
 * Split the scope text into its intro (the first line), its bullets (lines
 * starting with "•") and its closing (the last paragraph after the bullets).
 * Works on any template and on hand-written text: a scope with no bullets is
 * an intro and, if it has more paragraphs, a closing.
 */
export const parseScope = (raw: string | undefined): ParsedScope => {
  const lines = (raw ?? '').split('\n').map((l) => l.trim());
  const isBullet = (l: string) => BULLET.test(l) && l.replace(BULLET, '').trim() !== '';
  const firstBullet = lines.findIndex(isBullet);
  if (firstBullet < 0) {
    const paras = (raw ?? '')
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
      .filter(Boolean);
    return { intro: paras[0] ?? '', bullets: [], closing: paras.slice(1).join(' ') };
  }
  let lastBullet = firstBullet;
  lines.forEach((l, i) => {
    if (isBullet(l)) lastBullet = i;
  });
  const join = (ls: string[]) => ls.filter(Boolean).join(' ').trim();
  return {
    intro: join(lines.slice(0, firstBullet)),
    bullets: lines.slice(firstBullet, lastBullet + 1).filter(isBullet).map(readBullet),
    closing: join(lines.slice(lastBullet + 1)),
  };
};

// ── Prices ───────────────────────────────────────────────────────────────

export type DisplayPrice = {
  /** "$155", or the stored text as typed when it is not one plain amount. */
  amount: string;
  /** "/month", "/week", "/year", "one-time", or "" when the text spoke for itself. */
  unit: string;
  /** The number, when there was exactly one. */
  value: number | null;
};

const money = (n: number): string =>
  `$${(Number.isInteger(n) ? n : Math.round(n * 100) / 100).toLocaleString('en-US')}`;

const UNIT: Array<[RegExp, string]> = [
  [/^(mo|mth|month|monthly)$/i, '/month'],
  [/^(wk|week|weekly)$/i, '/week'],
  [/^(yr|year|yearly|annually|annual)$/i, '/year'],
];

/**
 * Read a free-text price ("155", "$155/mo", "185 / month") into an amount and
 * its unit. The unit is always shown: a bare number on recurring service is a
 * monthly rate (it is what the admin's "e.g. 165/mo" asks for), and on a
 * one-time job it is the price of the job. Anything that is not ONE amount —
 * "$2,400 or $185/mo", "Call for pricing" — is shown exactly as typed.
 */
export const parseDisplayPrice = (raw: string | undefined, recurring: boolean): DisplayPrice => {
  const s = (raw ?? '').trim();
  const m = /^\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:(?:\/|per\s+|a\s+)\s*([a-z]+))?\.?$/i.exec(s);
  if (!m) return { amount: s, unit: '', value: null };
  const value = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(value)) return { amount: s, unit: '', value: null };
  const word = m[2] ?? '';
  const unit = word
    ? (UNIT.find(([re]) => re.test(word))?.[1] ?? `/${word}`)
    : recurring
      ? '/month'
      : 'one-time';
  return { amount: money(value), unit, value };
};

// ── Plan rows ────────────────────────────────────────────────────────────

type TierLike = { name: string; price: string; priceNote?: string; billingNote?: string };

const BILLED_ONCE = /\$\s?([\d,]+(?:\.\d+)?) billed once/i;

/** The up-front total on an annual-prepay plan ("$1,595 billed once"), or null. */
export const billedOnceTotal = (tier: TierLike): number | null => {
  const m = BILLED_ONCE.exec(`${tier.billingNote ?? ''} ${tier.priceNote ?? ''}`);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

/**
 * The customer-facing row name. The two preset names read as a choice of how
 * to pay ("Pay monthly" / "Pay yearly"); anything the operator named stays as
 * named. Display only — the plan recorded on acceptance is the stored name.
 */
export const planRowName = (name: string, annual: boolean): string => {
  const n = name.trim();
  if (/^pay monthly$/i.test(n)) return 'Pay monthly';
  if (/^pay (annually|yearly)$/i.test(n) || (annual && /annual/i.test(n) && n.split(/\s+/).length <= 2))
    return 'Pay yearly';
  return n;
};

/**
 * What prepaying earns, computed from the quote's own numbers: the up-front
 * total against twelve months at the regular rate. "One month free" when the
 * total is eleven months' worth; otherwise the dollar saving. Null when the
 * numbers are not there to compute it — nothing is ever assumed.
 */
export const annualSaving = (total: number, regularMonthly: number | null): string | null => {
  if (!regularMonthly || regularMonthly <= 0) return null;
  const free = 12 - total / regularMonthly;
  const whole = Math.round(free);
  if (whole >= 1 && Math.abs(free - whole) < 0.02)
    return whole === 1 ? 'One month free' : `${whole} months free`;
  const saved = Math.round(regularMonthly * 12 - total);
  return saved > 0 ? `Save ${money(saved)}` : null;
};

export { money as formatMoney };

// ── Add-ons ──────────────────────────────────────────────────────────────

const PRICE_ONLY = /^\$?\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:\/|per\s+)\s*[a-z]+)?$/i;

/**
 * One add-on as name and price. If the two fields were filled the wrong way
 * round — a bare price in the name and a description in the price, which a
 * stored quote does — they are read the right way round rather than printing
 * "$150" as a service name.
 */
export const readAddOn = (a: { label?: string; price?: string }): { name: string; price: string } => {
  const label = (a.label ?? '').trim();
  const price = (a.price ?? '').trim();
  if (PRICE_ONLY.test(label) && price && !PRICE_ONLY.test(price)) return { name: price, price: label };
  return { name: label, price };
};
