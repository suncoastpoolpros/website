/**
 * Commercial bids, accepted online (Dec 17 2026).
 *
 * A bid prices each body of water at up to four frequencies, and the property
 * signs for ONE of them on its link (/bid-1015-…, src/pages/BidPage.tsx), the
 * way a residential customer signs for a plan. These are the facts the accept
 * endpoint (functions/api/bid/accept.ts) and the bid's GET need on the server:
 * which frequencies exist, what each one totals, and until when the bid can
 * be signed.
 *
 * Underscore-prefixed, like _quotes.ts: a shared module, not a route.
 */

/**
 * The frequencies a bid can be signed for, in the order the page lists them:
 * the key the page sends, the price field on each body of water, and the name
 * recorded as the accepted plan (and printed in the emails and PoolLogic).
 *
 * MIRRORED in src/components/admin/commercialBid.ts (BID_OPTIONS), which the
 * page draws from; scripts/check-mirrors.mjs fails the build if the two differ.
 */
export const BID_OPTIONS = [
  { key: 'twice', field: 'price2x', name: 'Twice weekly', perWeek: 2 },
  { key: 'thrice', field: 'price3x', name: 'Three times weekly', perWeek: 3 },
  { key: 'fivex', field: 'price5x', name: 'Five times weekly', perWeek: 5 },
  { key: 'daily', field: 'price7x', name: 'Daily service', perWeek: 7 },
] as const;

export type BidOption = (typeof BID_OPTIONS)[number];

export const bidOptionOf = (key: unknown): BidOption | null =>
  BID_OPTIONS.find((o) => o.key === key) ?? null;

/** A typed price ("$1,250", "1250") as a number; anything else is 0. As commercialBid.ts's num. */
const num = (v: unknown): number => {
  const n = Number(String(v ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** One frequency's monthly total across every body of water (0: not offered). */
export const bidOptionTotal = (bodies: unknown, option: BidOption): number =>
  (Array.isArray(bodies) ? bodies : []).reduce(
    (t: number, b) => t + num(b && typeof b === 'object' ? (b as Record<string, unknown>)[option.field] : ''),
    0,
  );

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

/** Today's date in Florida, YYYY-MM-DD. */
export const floridaToday = (now = new Date()): string =>
  now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

/**
 * The last day a bid can be signed, YYYY-MM-DD: the date printed on it plus
 * its "valid for N days" (30 when the builder left it blank, as the bid's own
 * Terms then say). The printed date is the builder's "December 13, 2026"; a
 * bid saved without one is dated by when it was saved, in Florida.
 */
export const bidValidThrough = (
  proposal: { dateLabel?: unknown; bid?: unknown },
  createdAt: string,
): string => {
  const label = typeof proposal.dateLabel === 'string' ? proposal.dateLabel.trim() : '';
  const m = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(label);
  const month = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  let start: number;
  if (m && month >= 0) start = Date.UTC(Number(m[3]), month, Number(m[2]));
  else {
    const day = floridaToday(new Date(createdAt || Date.now()));
    const [y, mo, d] = day.split('-').map(Number);
    start = Date.UTC(y, mo - 1, d);
  }
  const terms = proposal.bid && typeof proposal.bid === 'object' ? (proposal.bid as Record<string, unknown>) : {};
  const days = Number(String(terms.bidValidDays ?? '').replace(/[^0-9]/g, '')) || 30;
  return new Date(start + days * 86_400_000).toISOString().slice(0, 10);
};

/** Past its last day, in Florida: the page and the accept endpoint send them to a phone call instead. */
export const isBidExpired = (validThrough: string, now = new Date()): boolean => floridaToday(now) > validThrough;

/**
 * A fingerprint of the bid as stored (its proposal_json: everything the page
 * and the PDF are drawn from). The bid's GET hands it to the page, the page
 * sends back the one it showed, and accept refuses a signature for a bid
 * re-saved since ("Update the link" while their tab was open): nobody signs
 * prices or terms they never saw.
 */
export const bidVersion = async (proposalJson: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proposalJson));
  return [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

/** "Net 30" → 30, when it is one of the terms PoolLogic accepts; else null. */
export const paymentTermsDays = (terms: unknown): number | null => {
  const n = Number(/(\d+)/.exec(String(terms ?? ''))?.[1] ?? NaN);
  return [1, 7, 15, 30, 45, 60].includes(n) ? n : null;
};
