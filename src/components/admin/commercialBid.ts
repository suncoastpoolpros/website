/**
 * The commercial bid's arithmetic and wording, shared by the PDF
 * (CommercialDocument) and the view-only bid page (src/pages/BidPage.tsx).
 *
 * Kept out of CommercialDocument on purpose: that file imports
 * @react-pdf/renderer (~1.4MB), and the bid page must not pull it in just to
 * add up a price column. The page loads the PDF code only when someone asks
 * for the PDF (src/lib/commercialPdf.tsx).
 */
import type { BusinessProfile, CommercialData, CommercialProperty, WaterBody } from '@/lib/adminApi';
import { feedOf, feedSummary, isIndoor, sanitizerOf } from './commercialScope';
import { looksLikeZip, type ClassTier } from './commercialClassification';

export const KIND_LABEL: Record<string, string> = {
  pool: 'Swimming pool',
  spa: 'Spa',
  wading: 'Wading pool',
  feature: 'Water feature',
};

/** A typed price ("$1,250", "1250") as a number; anything else is 0. */
export const num = (v: string): number => {
  const n = Number(String(v ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** "$1,250", or "" for nothing priced (the PDF prints its own blank mark). */
export const moneyOrBlank = (n: number): string =>
  n > 0 ? `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '';

/** One frequency column summed across every body of water. */
export const sum = (bodies: WaterBody[], field: keyof WaterBody): number =>
  bodies.reduce((t, b) => t + num(String(b[field])), 0);

/** The monthly totals at each frequency, and the daily comparison. */
export const bidTotals = (bodies: WaterBody[]) => ({
  twice: sum(bodies, 'price2x'),
  thrice: sum(bodies, 'price3x'),
  fivex: sum(bodies, 'price5x'),
  daily: sum(bodies, 'price7x'),
});

/**
 * The frequencies a bid can be signed for online, in the order the bid page
 * lists them: the key it sends to /api/bid/accept, the price field on each
 * body of water, its total in bidTotals, and the name recorded as the
 * accepted plan.
 *
 * MIRRORED in functions/api/_bids.ts (BID_OPTIONS), which validates the
 * choice and names it in the emails and PoolLogic; scripts/check-mirrors.mjs
 * fails the build if the two differ.
 */
export const BID_OPTIONS = [
  { key: 'twice', field: 'price2x', total: 'twice', name: 'Twice weekly', perWeek: 2 },
  { key: 'thrice', field: 'price3x', total: 'thrice', name: 'Three times weekly', perWeek: 3 },
  { key: 'fivex', field: 'price5x', total: 'fivex', name: 'Five times weekly', perWeek: 5 },
  { key: 'daily', field: 'price7x', total: 'daily', name: 'Daily service', perWeek: 7 },
] as const;

export type BidOptionKey = (typeof BID_OPTIONS)[number]['key'];

/**
 * Who covers the days between visits at a frequency (the bid's two log
 * models), as the page says it: in full where they sign, `short` under each
 * option they choose from.
 */
export const betweenVisitsLine = (key: BidOptionKey, short = false, tier: ClassTier = 'REGULATED'): string =>
  key === 'daily'
    ? short
      ? 'We test and log every day. Nothing for your staff to log.'
      : 'We test and log every day, seven days a week. Nothing for your staff to log.'
    : tier !== 'REGULATED'
      ? // Exempt: nothing requires them to log the days between (see logModelsFor).
        short
        ? 'We log the days we visit. The days between are up to you.'
        : 'We test and log on every visit. Logging the days between is up to you. We recommend it.'
      : short
        ? 'We log the days we visit. Your staff log the days between.'
        : 'We test and log on every visit. Your on-site staff test and log on the days we are not scheduled.';

/** Whether a body has a price at any frequency. */
export const isPriced = (b: WaterBody): boolean =>
  num(b.price2x) + num(b.price3x) + num(b.price5x) + num(b.price7x) > 0;

/**
 * The bodies of water a frequency's price leaves out (priced at another
 * frequency, blank at this one), as a sentence, or ''. A board choosing that
 * frequency is told on the pricing, the sign step and the confirmation
 * (functions/api/bid/accept.ts MIRRORS this rule): otherwise picking 5x on a
 * bid whose spa is priced at 2x and 3x only drops the spa without a word.
 */
export const notCoveredLine = (bodies: WaterBody[], option: { field: BidPriceField; name: string }): string => {
  const out = bodies.filter((b) => isPriced(b) && !(num(b[option.field]) > 0)).map((b) => b.label.trim() || 'Body of water');
  if (!out.length) return '';
  const names = out.length === 1 ? out[0] : `${out.slice(0, -1).join(', ')} and ${out[out.length - 1]}`;
  return `${names} ${out.length === 1 ? 'is' : 'are'} not included in the ${option.name.toLowerCase()} price.`;
};
type BidPriceField = 'price2x' | 'price3x' | 'price5x' | 'price7x';

/** "22000" or "22,000" → "22,000"; anything that isn't a plain number stays as typed. */
export const gallonsLabel = (raw: string): string => {
  const t = raw.trim();
  if (!/^[\d,.\s]+$/.test(t)) return t;
  const n = Number(t.replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : t;
};

/**
 * "Swimming pool · 22,000 gal · Indoor · Bromine · DE filter · 200 GPM
 * permitted": only the parts that were filled in. "Permitted" flow only where
 * the pool holds a permit (B and C); an exempt pool of 32 units or fewer has a
 * design flow rate.
 */
export const bodyMetaParts = (b: WaterBody, tier: ClassTier = 'REGULATED'): string[] =>
  [
    KIND_LABEL[b.kind] ?? '',
    b.gallons.trim() ? `${gallonsLabel(b.gallons)} gal` : '',
    isIndoor(b) ? 'Indoor' : '',
    sanitizerOf(b) === 'bromine' ? 'Bromine' : '',
    b.filterType.trim() ? `${b.filterType.trim()} filter` : '',
    b.permittedGpm.trim()
      ? `${b.permittedGpm.trim()} GPM ${tier === 'EXEMPT_32_OR_FEWER' ? 'design flow' : 'permitted'}`
      : '',
    // An exempt pool of 32 units or fewer holds no permit: never print one.
    b.permitNumber.trim() && tier !== 'EXEMPT_32_OR_FEWER' ? `Permit ${b.permitNumber.trim()}` : '',
  ].filter((x) => x);

/**
 * The pad, for a body's second line, each part labelled so a model number
 * never stands alone ("CS150" meant nothing on its own): the filter model,
 * what feeds the water (ticked), the feeder model.
 */
export const bodyEquipmentParts = (b: WaterBody): string[] =>
  [
    b.filter.trim() ? `Filter model: ${b.filter.trim()}` : '',
    feedSummary(b),
    b.feeders.trim() ? `Feeder model: ${b.feeders.trim()}` : '',
  ].filter((x) => x);

// ── The property's address ──────────────────────────────────────────────────

export type AddressParts = { street: string; city: string; state: string; zip: string };

/**
 * A one-line address ("1234 Main St, St. Petersburg, FL 33713") split into its
 * parts, for bids and drafts saved before the builder had separate fields. A
 * ZIP standing on its own anywhere (AutoFill has put one first) is taken as
 * the ZIP. Whatever can't be placed stays in the street.
 */
export const parseAddress = (raw: string): AddressParts => {
  const parts = raw.split(',').map((x) => x.trim()).filter(Boolean);
  let zip = '';
  let state = '';
  let city = '';
  const zi = parts.findIndex((x) => /^\d{5}(-\d{4})?$/.test(x));
  if (zi >= 0) zip = parts.splice(zi, 1)[0];
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    const m = /^(.*?)\s*\b([A-Za-z]{2}|Florida)\s+(\d{5}(?:-\d{4})?)$/i.exec(last);
    if (m) {
      parts.pop();
      [city, state, zip] = [m[1].trim(), m[2], m[3]];
      if (!city && parts.length >= 2) city = parts.pop() ?? '';
    } else if (/^(FL|Florida)$/i.test(last)) {
      parts.pop();
      state = 'FL';
      if (parts.length >= 2) city = parts.pop() ?? '';
    } else {
      city = parts.pop() ?? '';
    }
  } else if (parts.length === 1 && !zip) {
    const m = /^(.*\S)\s+([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/.exec(parts[0]);
    if (m) {
      parts[0] = m[1];
      [state, zip] = [m[2], m[3]];
    }
  }
  const st = /^florida$/i.test(state) ? 'FL' : state.toUpperCase();
  return { street: parts.join(', '), city, state: st, zip };
};

/**
 * The parts as entered (untrimmed: the builder's boxes are bound to these, and
 * trimming on every keystroke ate the space after "1234"), or parsed out of
 * the one-line address of an older bid. Printing trims.
 */
export const addressPartsOf = (p: {
  address?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
}): AddressParts => {
  const [street, city, zip] = [p.street ?? '', p.city ?? '', p.zip ?? ''];
  if (street.trim() || city.trim() || zip.trim()) return { street, city, state: (p.state ?? '').toUpperCase(), zip };
  return parseAddress(p.address ?? '');
};

/** "St. Petersburg, FL 33713", hiding whatever is empty ('' when there is no city or ZIP). */
const cityLine = (parts: AddressParts): string => {
  const [city, state, zip] = [parts.city.trim(), parts.state.trim(), parts.zip.trim()];
  if (!city && !zip) return '';
  return [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
};

/** The address as printed: the street, then "City, ST ZIP". Empty parts are hidden. */
export const addressLines = (p: Parameters<typeof addressPartsOf>[0]): string[] => {
  const parts = addressPartsOf(p);
  return [parts.street.trim(), cityLine(parts)].filter(Boolean);
};

/** One line for the server and PoolLogic: "1234 Main St, St. Petersburg, FL 33713". */
export const composeAddress = (parts: AddressParts): string => [parts.street.trim(), cityLine(parts)].filter(Boolean).join(', ');

/** "Jane Doe, Community Manager". */
export const contactLine = (p: CommercialProperty): string =>
  // A ZIP saved as the title (AutoFill did it on a live bid) is never printed.
  [p.contactName.trim(), looksLikeZip(p.contactTitle) ? '' : p.contactTitle.trim()].filter((x) => x).join(', ');

/**
 * The licence and certification lines. Each is left out while blank, so a
 * number we do not hold can never reach a board. Nothing about insurance: the
 * owner took it off the bid (Dec 16 2026, "we don't need to have that in
 * here").
 */
export const credentialLines = (business: BusinessProfile, _tier: ClassTier = 'REGULATED'): string[] =>
  [
    business.licenseNumber.trim() ? `Florida license ${business.licenseNumber.trim()}` : '',
    // Certification is an individual's (64E-9.018): each technician's is
    // posted at the pool (the safety scope says so), so this number is not
    // said to be posted there.
    business.certificationNumber.trim()
      ? `Public Pool Service Technician certification ${business.certificationNumber.trim()}`
      : '',
  ].filter((x) => x);

// ── Wording both the PDF and the bid page print ────────────────────────────
// One copy, so the page a board reads can never say something different from
// the PDF it downloads from that page. (The page passes them through
// plainDashes; the PDF prints them as written.)

export const CLASSIFICATION_INTRO = 'Stated up front because it decides what this proposal can and cannot promise.';
export const BODIES_INTRO =
  'Each is surveyed, scoped and priced separately, so scope can be adjusted without renegotiating the whole agreement.';
/**
 * The "Who covers the days between visits" callout's heading, by tier. Only a
 * regulated pool is told daily testing is a legal duty. An exempt pool (A, and
 * B by the owner's call, Dec 17 2026) hears it as best practice that protects
 * the association.
 */
export const betweenVisitsHead = (tier: ClassTier = 'REGULATED'): string =>
  tier === 'REGULATED'
    ? 'Florida requires a regulated public pool’s pH and disinfectant to be tested and logged at least once every 24 hours.'
    : // Never "not required" (owner's review): no DOH ruling says so either
      // way. What is true for every exempt class is that water quality stays.
      'Your exemption keeps the state’s water quality standards. We recommend a daily reading on top of them.';
const BETWEEN_VISITS_BODY =
  'That duty rests with the owner or operator, and no schedule of two, three or five visits a week satisfies it on its own. Rather than leave that unsaid, both workable arrangements are set out below with their prices. Whichever you choose, it is written into the agreement.';
/** Why a daily reading still matters to an exempt pool: the association's protection, not a legal duty. */
const EXEMPT_WHY =
  'A pH and disinfectant reading every day is the clearest evidence an association can have that its pool was looked after, and it protects the board if a resident ever raises a concern.';

type LogKey = 'audited' | 'daily';

/**
 * The ways of covering the days between visits that this bid actually
 * offers: the audited log when any of 2x, 3x or 5x is priced, daily service
 * only when its 7× column is. A bid must never describe daily service it did
 * not price (owner, Dec 17 2026: "why does it say 7 days a week when I never
 * offered that"). An unpriced draft shows both, as before.
 */
export const offeredLogModels = (totals: ReturnType<typeof bidTotals>): LogKey[] => {
  const audited = totals.twice > 0 || totals.thrice > 0 || totals.fivex > 0;
  const daily = totals.daily > 0;
  if (!audited && !daily) return ['audited', 'daily'];
  return [...(audited ? (['audited'] as const) : []), ...(daily ? (['daily'] as const) : [])];
};

/** The sentences under betweenVisitsHead, for the tier and the arrangements this bid offers. */
export const betweenVisitsBody = (models: LogKey[], tier: ClassTier = 'REGULATED'): string => {
  if (tier !== 'REGULATED') {
    return models.length > 1
      ? `${EXEMPT_WHY} Both ways of covering the days between our visits are set out below with their prices. Whichever you choose, it is written into the agreement.`
      : models[0] === 'daily'
        ? `${EXEMPT_WHY} With daily service the testing is entirely ours, as set out below, and it is written into the agreement.`
        : `${EXEMPT_WHY} How the days between our visits are covered is set out below, and it is written into the agreement.`;
  }
  return models.length > 1
    ? BETWEEN_VISITS_BODY
    : models[0] === 'daily'
      ? 'That duty rests with the owner or operator. With daily service the testing is entirely ours, as set out below, and it is written into the agreement.'
      : 'That duty rests with the owner or operator, and no schedule of two, three or five visits a week satisfies it on its own. Rather than leave that unsaid, how it is covered is set out below, and it is written into the agreement.';
};
/** The "What you receive" intro. No inspector is named to a pool no inspector visits. */
export const receiveIntro = (tier: ClassTier = 'REGULATED'): string =>
  tier === 'EXEMPT_32_OR_FEWER'
    ? 'A board’s record of the pool should survive being read by somebody else: an insurer, a new manager or an owner with a complaint.'
    : 'A board’s record of the pool should survive being read by somebody else: an inspector, an insurer or an owner with a complaint.';
export const EXCLUDED_INTRO = 'Stated plainly so this proposal can be compared line by line against any other.';
/** The note under the three monthly prices (each medium adds where the breakdown is). */
export const SUMMARY_NOTE = 'All chemicals, filter service and the reporting described in this proposal are included at every frequency.';
/** Under the pricing table, when daily service is priced. */
export const dailyServiceNote = (amount: string): string =>
  `Daily service (seven visits weekly, with the daily testing entirely ours) is ${amount} per month for the same bodies of water.`;
/** How a bid is accepted on paper (its link also takes it online, see BidPage). */
export const ACCEPTANCE_TEXT =
  'To proceed, indicate the service frequency selected and return one signed copy. We will then confirm the start date.';

// ── Reading a stored bid back (the bid page) ────────────────────────────────

const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/**
 * A stored bid as the PDF and the page expect it: every field present and a
 * string, so a row saved by an older builder (or missing a field) renders with
 * blanks rather than throwing.
 */
export const readStoredBid = (raw: {
  property?: unknown;
  bodies?: unknown;
  bid?: unknown;
  business?: unknown;
}): { data: CommercialData; business: BusinessProfile } => {
  const p = obj(raw.property);
  const b = obj(raw.bid);
  const biz = obj(raw.business);
  const bodies = (Array.isArray(raw.bodies) ? raw.bodies : []).map((x, i) => {
    const w = obj(x);
    return {
      id: str(w.id) || `b${i}`,
      label: str(w.label),
      kind: str(w.kind) || 'pool',
      gallons: str(w.gallons),
      permitNumber: str(w.permitNumber),
      filterType: str(w.filterType),
      filter: str(w.filter),
      feeders: str(w.feeders),
      feed: feedOf(w),
      sanitizer: sanitizerOf(w),
      indoor: isIndoor(w),
      permittedGpm: str(w.permittedGpm),
      notes: str(w.notes),
      price2x: str(w.price2x),
      price3x: str(w.price3x),
      price5x: str(w.price5x),
      price7x: str(w.price7x),
    };
  });
  return {
    data: {
      property: {
        name: str(p.name),
        address: str(p.address),
        street: str(p.street),
        city: str(p.city),
        state: str(p.state),
        zip: str(p.zip),
        managementCompany: str(p.managementCompany),
        contactName: str(p.contactName),
        contactTitle: str(p.contactTitle),
        email: str(p.email),
        phone: str(p.phone),
        classification: str(p.classification),
        unitCount: str(p.unitCount),
      },
      bodies,
      bid: {
        logModel: str(b.logModel) || 'audited',
        scopeNotes: str(b.scopeNotes),
        exclusions: Array.isArray(b.exclusions) ? b.exclusions.map(str) : [],
        repairThreshold: str(b.repairThreshold),
        smallRepairsIncluded: b.smallRepairsIncluded === true,
        afterHoursMultiplier: str(b.afterHoursMultiplier),
        termMonths: str(b.termMonths),
        noticeDays: str(b.noticeDays),
        escalatorPct: str(b.escalatorPct),
        chemicalBandPct: str(b.chemicalBandPct),
        deepCleansPerYear: str(b.deepCleansPerYear),
        extraDeepCleanPrice: str(b.extraDeepCleanPrice),
        paymentTerms: str(b.paymentTerms),
        bidValidDays: str(b.bidValidDays),
        // Never served to the public page (see functions/api/bid/[token].ts).
        emailNote: '',
      },
    },
    business: {
      licenseNumber: str(biz.licenseNumber),
      certificationNumber: str(biz.certificationNumber),
    },
  };
};
