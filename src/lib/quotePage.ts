/**
 * The pure logic behind the customer quote page (QuoteProposalPage): how the
 * stored proposal's free text is read for display. Nothing here changes what
 * is stored or signed — the PDF and the acceptance record read the same
 * fields their own way.
 */

// ── Dashes ───────────────────────────────────────────────────────────────

/**
 * Customer-facing text carries no em or en dashes (the quote page, the PDF and
 * the emails all pass through this). A number range reads "8 to 12", a spaced
 * clause dash becomes a comma, and anything left over becomes a comma too.
 * Ordinary hyphens ("GPS-stamped", "295-3621") are untouched.
 */
export const plainDashes = (raw: string): string =>
  raw
    .replace(/(\d)\s*[–—]\s*(?=\$?\d)/g, '$1 to ')
    .replace(/\s*[–—]\s*/g, ', ')
    .replace(/,\s*([.,;:!?)])/g, '$1');

/** One scope bullet's text with its lead set off by a colon, as the page shows it (for the PDF). */
export const bulletText = (line: string): string => {
  const b = readBullet(line);
  return b.kind === 'split' ? `${b.lead} ${b.rest}` : b.text;
};

// ── Scope ────────────────────────────────────────────────────────────────

export type ScopeBullet =
  /** "Lead: detail": the lead (colon included) in weight, the detail muted. */
  | { kind: 'split'; lead: string; rest: string }
  /** Short line with no colon: the whole line in weight. */
  | { kind: 'strong'; text: string }
  /** Longer line with no colon: plain text. */
  | { kind: 'plain'; text: string };

/** The scope in reading order: paragraphs and bullet lists, as written. */
export type ScopeBlock = { kind: 'p'; text: string } | { kind: 'ul'; items: ScopeBullet[] };

/** A colon-less bullet up to this length is set in weight. */
const SCOPE_STRONG_LIMIT = 90;

const BULLET = /^[•·▪-]\s*/;

/**
 * Split a bullet at its first ": ". A legacy bullet written "Lead — detail"
 * reads the dash as that colon. Whatever dashes remain are made plain.
 */
const readBullet = (line: string): ScopeBullet => {
  const text = line.replace(BULLET, '').trim();
  const colon = text.indexOf(': ');
  const dash = text.search(/\s[—–]\s/);
  const at = colon > 0 && (dash < 0 || colon < dash) ? colon : dash > 0 ? dash : -1;
  if (at > 0) {
    const lead = plainDashes(text.slice(0, at).trim()).replace(/[:,]$/, '');
    const rest = plainDashes(text.slice(at).replace(/^:?\s*[—–]?\s*/, '').trim());
    if (rest) return { kind: 'split', lead: `${lead}:`, rest };
  }
  const plain = plainDashes(text);
  return plain.length <= SCOPE_STRONG_LIMIT ? { kind: 'strong', text: plain } : { kind: 'plain', text: plain };
};

/**
 * Read the scope text into blocks, in order: each run of "•" lines is a list,
 * each other paragraph is text. Two templates inserted one after the other
 * keep both their lists and the line between them.
 */
export const parseScope = (raw: string | undefined): ScopeBlock[] => {
  const blocks: ScopeBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    const text = plainDashes(para.join(' ').trim());
    if (text) blocks.push({ kind: 'p', text });
    para = [];
  };
  for (const line of (raw ?? '').split('\n').map((l) => l.trim())) {
    const bullet = BULLET.test(line) && line.replace(BULLET, '').trim() !== '';
    if (bullet) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'ul') last.items.push(readBullet(line));
      else blocks.push({ kind: 'ul', items: [readBullet(line)] });
    } else if (line === '') {
      flush();
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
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

/** "$1,705", or to the cent when there are cents ("$142.08", never "$137.5"). */
const money = (n: number): string => {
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
 * A tier's name everywhere the CUSTOMER reads it: the page's rows, the sign
 * screen, the confirmation screen, the PDF (and, through its mirror in
 * functions/api/_quotes.ts, the confirmation email). One name per plan, so the
 * page's "Pay yearly" is never the PDF's "Pay Annually".
 */
export const shownPlanName = (tier: TierLike): string => planRowName(tier.name, billedOnceTotal(tier) !== null);

/**
 * The word a confirmation sentence uses: "Your yearly plan is confirmed", not
 * "Your Pay yearly plan". Any other name is used whole.
 */
export const planSentenceName = (shown: string): string => /^Pay (monthly|yearly)$/.exec(shown)?.[1] ?? shown;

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

/**
 * A yearly plan's monthly equivalent: the up-front total over twelve months,
 * to the cent ("$1,705 billed once" is $142.08 a month).
 */
export const monthlyEquivalent = (total: number): number => Math.round((total / 12) * 100) / 100;

export { money as formatMoney };

// ── First-month offer ────────────────────────────────────────────────────

type OfferLike = { percentOff: number; code: string };

/**
 * The first-month offer on a stored proposal (the door hanger's "50% off your
 * first month"), or null: recurring work only, a whole percentage from 1 to
 * 100. MIRROR of firstMonthOfferOf in functions/api/_quotes.ts
 * (scripts/check-mirrors.mjs compares the two).
 */
export const firstMonthOfferOf = (proposal: { firstMonthOffer?: unknown; jobKind?: unknown }): OfferLike | null => {
  if (proposal.jobKind === 'recovery' || proposal.jobKind === 'repair') return null;
  const o = proposal.firstMonthOffer as { percentOff?: unknown; code?: unknown } | null | undefined;
  if (!o || typeof o !== 'object') return null;
  const pct = Number(o.percentOff);
  if (!Number.isInteger(pct) || pct < 1 || pct > 100) return null;
  return { percentOff: pct, code: String(o.code ?? '').trim() };
};

/**
 * What the first month costs on a plan billed monthly, to the cent; null when
 * the offer doesn't apply: no offer, a yearly plan (billed once: the offer is
 * for monthly billing, the owner's call), or a price that is not one monthly
 * amount ("$2,400 or $185/mo"). MIRROR of firstMonthPrice in
 * functions/api/_quotes.ts.
 */
export const firstMonthPrice = (offer: OfferLike | null, price: string | undefined, billedOnce: boolean): number | null => {
  if (!offer || billedOnce) return null;
  const p = parseDisplayPrice(price, true);
  if (p.value === null || p.unit !== '/month') return null;
  return Math.round(p.value * (100 - offer.percentOff)) / 100;
};

/**
 * What the offer is called: "50% off the first month", or "First month free"
 * at 100%. MIRROR of firstMonthOfferName in functions/api/_quotes.ts.
 */
export const firstMonthOfferName = (offer: OfferLike): string =>
  offer.percentOff >= 100 ? 'First month free' : `${offer.percentOff}% off the first month`;

/**
 * The line under a monthly price wherever the customer reads it: "First month
 * $80, 50% off", or "First month free" (never "$0, 100% off").
 */
export const firstMonthLine = (offer: OfferLike, first: number): string =>
  offer.percentOff >= 100 ? 'First month free' : `First month ${money(first)}, ${offer.percentOff}% off`;

/** Under a yearly plan on a quote that carries the offer, so its absence there is explained. */
export const firstMonthYearlyNote = (offer: OfferLike): string =>
  offer.percentOff >= 100
    ? 'The free first month applies to monthly billing'
    : `${offer.percentOff}% off the first month applies to monthly billing`;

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
