/**
 * The commercial scope of work — written backwards from what actually closes
 * Florida commercial pools.
 *
 * THE INSIGHT THIS FILE ENCODES: these pools do not fail inspection because the
 * water is dirty. They fail at the equipment pad — an empty acid croc, a feeder
 * that stopped, circulation drifting below the permitted rate behind a filter
 * nobody has opened. So the pad section is the longest one here and is
 * deliberately printed above the water section, which is the reverse of every
 * residential document we produce.
 *
 * Boards are coached by their own management companies to compare bids on scope
 * first and price second, and to reject vague service language on sight. That
 * makes specificity worth real money: every line below names a thing and a
 * cadence, so the document can be set beside a competitor's "regular service as
 * needed" and win before the price is reached.
 *
 * NOT MIRRORED into functions/. The covering email is a note and a link now, so
 * none of this is restated server-side and there is nothing to drift — which is
 * exactly why deleting the duplicated email body was worth doing.
 */

import type { ClassTier } from './commercialClassification';
import { TERM_DEFAULTS } from './commercialTerms';

export type ScopeGroup = {
  title: string;
  /** Why this group exists, in the board's terms. Printed small, under the title. */
  rationale: string;
  items: string[];
};

/**
 * What can be on a body of water's equipment pad, ticked per body in the
 * builder (WaterBody.feed). The pad's first scope lines are written from these
 * (feedScopeItems), so a bid only names equipment the property actually has:
 * not every pool runs an acid feeder or a tablet feeder (owner, Dec 17 2026).
 * 'hand' means no feeder at all, so ticking it clears the rest and vice versa.
 */
export const FEED_OPTIONS = [
  { key: 'chlorine', label: 'Liquid chlorine feeder' },
  { key: 'acid', label: 'Acid feeder' },
  { key: 'tablet', label: 'Tablet (erosion) feeder' },
  { key: 'salt', label: 'Salt system' },
  { key: 'controller', label: 'Chemical controller' },
  { key: 'hand', label: 'No feeder, dosed by hand' },
] as const;
export type FeedKey = (typeof FEED_OPTIONS)[number]['key'];
const FEED_KEYS: readonly string[] = FEED_OPTIONS.map((o) => o.key);

/** A body's ticks, read defensively (drafts and bids from before ticks have none). */
export const feedOf = (b: { feed?: unknown }): FeedKey[] =>
  Array.isArray(b.feed) ? (b.feed.filter((k) => FEED_KEYS.includes(k)) as FeedKey[]) : [];

/** One tick on or off, keeping "by hand" and the equipment mutually exclusive. */
export const toggleFeed = (feed: FeedKey[], key: FeedKey): FeedKey[] => {
  if (feed.includes(key)) return feed.filter((k) => k !== key);
  if (key === 'hand') return ['hand'];
  return FEED_OPTIONS.map((o) => o.key).filter((k) => k !== 'hand' && (k === key || feed.includes(k)));
};

const liquidPhrase = (has: (k: FeedKey) => boolean): string =>
  has('chlorine') && has('acid')
    ? 'Liquid chlorine and acid feeders'
    : has('chlorine')
      ? 'Liquid chlorine feeder'
      : has('acid')
        ? 'Acid feeder'
        : '';

/** "Liquid chlorine and acid feeders, salt system" for a body's line on the bid. */
export const feedSummary = (b: { feed?: unknown }): string => {
  const feed = feedOf(b);
  if (feed.includes('hand')) return 'No feeder, dosed by hand';
  const has = (k: FeedKey) => feed.includes(k);
  const parts = [
    liquidPhrase(has),
    has('tablet') ? 'Tablet feeder' : '',
    has('salt') ? 'Salt system' : '',
    has('controller') ? 'Chemical controller' : '',
  ].filter(Boolean);
  return parts.map((p, i) => (i ? p.charAt(0).toLowerCase() + p.slice(1) : p)).join(', ');
};

type ScopeBody = { feed?: unknown; sanitizer?: unknown; indoor?: unknown; filterType?: unknown };

/** The bid's filter terms (builder: Contract terms). Blank uses TERM_DEFAULTS / "quoted". */
export type FilterTerms = { deepCleansPerYear?: string; extraDeepCleanPrice?: string };

/**
 * The filter, as the pad scope promises it (Dec 17 2026). Routine backwashing
 * and rinsing is in the rate, but full deep cleans are capped per year: the
 * old line ("on the schedule its type and pressure require") promised
 * unlimited teardowns. The deep cleans are named for the filter types on this
 * property; extras are the bid's price, or quoted first.
 */
export const filterScopeItems = (bodies: ReadonlyArray<ScopeBody>, terms: FilterTerms = {}): string[] => {
  const types = new Set(bodies.map((b) => String(b.filterType ?? '').trim().toLowerCase()));
  const kinds = [
    types.has('de') || types.has('regenerative de') ? 'a DE teardown' : '',
    types.has('cartridge') ? 'a cartridge deep clean' : '',
    types.has('sand') ? 'a sand filter chemical clean' : '',
  ].filter(Boolean);
  const examples = kinds.length
    ? ` (${kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} or ${kinds[kinds.length - 1]}` : kinds[0]})`
    : '';
  const n = (terms.deepCleansPerYear ?? '').replace(/[^0-9]/g, '') || TERM_DEFAULTS.deepCleansPerYear;
  const amount = Number((terms.extraDeepCleanPrice ?? '').replace(/[^0-9.]/g, ''));
  const extra = amount > 0 ? `$${amount.toLocaleString('en-US')} each` : 'quoted before the work is done';
  return [
    'Filter backwashed or rinsed on the visit whenever its pressure calls for it.',
    n === '0'
      ? `Full filter deep cleans${examples} are ${extra}.`
      : n === '1'
        ? `One full deep clean of each filter a year included${examples}. Any more are ${extra}.`
        : `Up to ${n} full deep cleans of each filter a year included${examples}. Any more are ${extra}.`,
  ];
};

/** A body's sanitizer: 'bromine', else 'chlorine' (the default, and what a salt system makes). */
export const sanitizerOf = (b: { sanitizer?: unknown }): 'chlorine' | 'bromine' =>
  b.sanitizer === 'bromine' ? 'bromine' : 'chlorine';
/** Flagged indoor in the builder. Indoor chlorine has a lower maximum. */
export const isIndoor = (b: { indoor?: unknown }): boolean => b.indoor === true;

/**
 * What an empty or stopped feeder means, by tier. Closure is stated only where
 * the Department of Health can close the pool over water quality (B and C). A
 * board of 32 units or fewer hears about its residents instead, never about
 * inspectors or closure. ("And it is the most common finding of all" was cut,
 * Dec 17 2026: an unsupported claim.)
 */
const feederRisk = (tier: ClassTier, tabletOnly = false): string => {
  const what = tabletOnly ? 'An empty or stopped feeder' : 'An empty container or a stopped feeder';
  return tier === 'EXEMPT_32_OR_FEWER'
    ? `${what} leaves the water without sanitizer until someone notices.`
    : `${what} is grounds for immediate closure.`;
};

/**
 * The pad's chemical-feed lines for this property: only the equipment ticked
 * on its bodies of water. Nothing ticked anywhere (an older draft, or a body
 * not yet surveyed) prints one line that fits any pad.
 */
export const feedScopeItems = (bodies: ReadonlyArray<ScopeBody>, tier: ClassTier = 'REGULATED'): string[] => {
  const answered = bodies.map(feedOf).filter((f) => f.length > 0);
  if (!answered.length) return [`Chemical feed equipment checked for operation and kept supplied. ${feederRisk(tier)}`];
  const all = new Set(answered.flat());
  const has = (k: FeedKey) => all.has(k);
  const liquid = liquidPhrase(has);
  const items: string[] = [];
  if (liquid && has('tablet')) {
    items.push(`${liquid}, and the tablet feeder, checked for operation, with containers refilled and tablets topped up. ${feederRisk(tier)}`);
  } else if (liquid) {
    const plural = has('chlorine') && has('acid');
    items.push(`${liquid} checked for operation, and ${plural ? 'their containers' : 'its container'} refilled. ${feederRisk(tier)}`);
  } else if (has('tablet')) {
    items.push(`Tablet feeder checked for operation and refilled with tablets. ${feederRisk(tier, true)}`);
  }
  if (has('salt')) items.push('Salt system checked for operation, with the salt level tested and kept in range.');
  if (has('controller')) {
    items.push('Chemical controller readings checked against our own test, so the pad doses to real numbers rather than a drifting probe.');
  }
  if (has('hand')) {
    items.push(
      answered.every((f) => f.includes('hand'))
        ? 'Chlorine and pH adjusted by hand at every visit, to the readings taken on site.'
        : 'Chlorine and pH adjusted by hand at every visit on any body of water without a feeder.',
    );
  }
  return items;
};

/** "a", "a and b", "a, b and c". */
const joinAnd = (xs: string[]): string =>
  xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/**
 * The sanitizer line (owner's spec, Dec 17 2026). pH is promised at 7.2 to
 * 7.8: the rule allows 7.0, but closure can be posted below 7.2 and the
 * exemption form commits owners to 7.2 to 7.8, so 7.2 is the safe promise.
 * Free chlorine is 1 to 10 mg/L outdoors with a 5 mg/L maximum indoors, and
 * bromine 1.5 to 6 mg/L, each only when a body of water here uses it.
 */
export const chemistryLine = (bodies: ReadonlyArray<ScopeBody>): string => {
  const list: ReadonlyArray<ScopeBody> = bodies.length ? bodies : [{}];
  const chlorine = list.filter((b) => sanitizerOf(b) === 'chlorine');
  const bromine = list.some((b) => sanitizerOf(b) === 'bromine');
  const outdoor = chlorine.some((b) => !isIndoor(b));
  const indoor = chlorine.some(isIndoor);
  const ranges = [
    'pH 7.2 to 7.8',
    outdoor && indoor
      ? 'free chlorine 1 to 10 mg/L outdoors and 1 to 5 mg/L indoors'
      : indoor
        ? 'free chlorine 1 to 5 mg/L indoors'
        : outdoor
          ? 'free chlorine 1 to 10 mg/L'
          : '',
    bromine ? 'bromine 1.5 to 6 mg/L' : '',
  ].filter(Boolean);
  const subject = chlorine.length && bromine ? 'Free chlorine or bromine and pH' : bromine ? 'Bromine and pH' : 'Free chlorine and pH';
  return `${subject} tested and recorded, and balanced to ${joinAnd(ranges)}, within the ranges 64E-9.004 sets.`;
};

/**
 * The scope as printed for this property. Printed in this order: the pad first
 * because that is where the risk is, and leading with it is the whole argument
 * of the document. The pad opens with its chemical-feed lines (see
 * FEED_OPTIONS), and every line that speaks of inspectors, permits, closure or
 * the code follows the property's regulatory tier (owner's spec, Dec 17 2026;
 * see ClassTier in commercialClassification.ts).
 */
export const scopeFor = (
  bodies: ReadonlyArray<ScopeBody>,
  tier: ClassTier = 'REGULATED',
  filterTerms: FilterTerms = {},
): ScopeGroup[] => {
  const small = tier === 'EXEMPT_32_OR_FEWER';
  const regulated = tier === 'REGULATED';
  const anyChlorine = (bodies.length ? bodies : [{}]).some((b) => sanitizerOf(b) === 'chlorine');
  const salt = bodies.some((b) => feedOf(b).includes('salt'));
  const de = bodies.some((b) => /^(regenerative )?de$/i.test(String(b.filterType ?? '').trim()));
  return [
    {
      title: 'Equipment pad, every visit',
      rationale: regulated
        ? 'Where commercial pools actually fail their inspections, and the part a thinly-stretched route cannot keep up with.'
        : small
          ? 'Where a pool’s reliability is decided, and the part a thinly-stretched route cannot keep up with.'
          : 'Where the water quality your annual inspection checks is won or lost, and the part a thinly-stretched route cannot keep up with.',
      items: [
        ...feedScopeItems(bodies, tier),
        'Filter pressure read and recorded against the baseline for this pool, so a rising trend is caught as a trend rather than as a failure.',
        small
          ? 'Circulation flow verified against the design flow rate for this pool, and reported when it drifts outside it.'
          : 'Circulation flow verified against the permitted rate for this pool, and reported when it drifts outside it.',
        'Pump, motor, valves, unions and visible plumbing checked for leaks, noise and wear.',
        'Skimmer and pump baskets emptied; strainer lids and gaskets checked.',
        ...filterScopeItems(bodies, filterTerms),
      ],
    },
    {
      title: 'Water chemistry, every visit',
      rationale: 'Tested and recorded on site, not estimated afterwards.',
      items: [
        chemistryLine(bodies),
        ...(anyChlorine
          ? ['Cyanuric acid tested weekly wherever stabilised chlorine is in use, and managed down before it makes the chlorine reading meaningless.']
          : []),
        `${salt ? 'Total alkalinity, calcium hardness and salt' : 'Total alkalinity and calcium hardness'} tested and trended, so a developing problem shows up in the record before it shows up in the water.`,
        // Said either way (owner's review): DE powder may not read as a chemical.
        de
          ? 'Chemicals supplied and included in the monthly rate, including the DE powder that recharges the filter.'
          : 'Chemicals supplied and included in the monthly rate.',
      ],
    },
    {
      title: 'Pool and deck, every visit',
      rationale: 'The part residents see, and the only part most bids describe.',
      items: [
        'Surface skimmed, walls and steps brushed, floor vacuumed as required.',
        'Tile line cleaned at the waterline.',
        'Water level checked and corrected against the skimmer or gutter, since a level out of range stops the surface being skimmed at all.',
        'Deck rinsed of chemical residue in the immediate pool surround; furniture moved as needed to work.',
      ],
    },
    {
      title: regulated ? 'Safety and code, every visit, documented monthly' : 'Safety, every visit, documented monthly',
      rationale: regulated
        ? 'Checked on sight by an inspector, cheap to fix, and entirely a matter of whether anyone looked.'
        : small
          ? 'Kept to recommended practice: cheap to fix, important to residents’ safety, and entirely a matter of whether anyone looked.'
          : 'The lifesaving equipment is checked on sight at your annual inspection. All of it is cheap to fix, and entirely a matter of whether anyone looked.',
      items: [
        'Life ring with rope and shepherd’s hook present, serviceable and mounted.',
        'Main drain and suction outlet covers checked for damage and secure fit.',
        regulated
          ? 'Code-required rule signage and depth markings present and legible, and photographed monthly for the record.'
          : 'Rule signage and depth markings present and legible, and photographed monthly for the record.',
        'Gates, latches and self-closing hardware checked and reported.',
        regulated
          ? 'Our service technician certification kept posted in the equipment room or otherwise available for inspection, as 64E-9.018 requires.'
          : 'Our service technician certification kept posted in the equipment room as standard practice.',
      ],
    },
  ];
};

/**
 * The two honest ways to handle the every-24-hours testing duty.
 *
 * Florida requires pH and disinfectant to be tested and logged at least once
 * every 24 hours that a regulated public pool is open, and the duty sits with
 * the owner or operator. Two, three or five visits a week does not satisfy that
 * on its own. A proposal that gestures at "full compliance" is therefore
 * writing a cheque the visit schedule cannot cash — and it is precisely the
 * sentence that gets read back to you afterwards.
 *
 * BOTH ARE PRINTED, side by side and priced. Showing a board what daily service
 * actually costs is what makes the audited-log option look like the sensible
 * choice rather than a limitation — and it moves the decision to them, on the
 * record, which is the whole point.
 */
export type LogModel = {
  key: 'audited' | 'daily';
  title: string;
  /** The one-line summary that sits above the price. */
  summary: string;
  /** Who does what, spelled out. Ambiguity here is the liability. */
  split: { who: string; does: string }[];
};

/**
 * The two models, worded for the property's tier: only a regulated pool is
 * told the every-24-hours test is a legal duty.
 */
export const logModelsFor = (tier: ClassTier = 'REGULATED'): LogModel[] => [
  {
    key: 'audited',
    title: 'Your log, set up and audited by us',
    summary:
      'We test and record on every visit we make, stand up the log, and check your entries on the days between.',
    split: [
      {
        who: 'We provide',
        does: 'The log book set up for this pool, a test kit, and a walk-through for your on-site staff on how to test and what to write down.',
      },
      {
        who: 'We do',
        does: 'Test and record on every scheduled visit, review the entries made since we were last here, and report gaps or out-of-range readings in writing.',
      },
      {
        who: 'You do',
        does: 'A pH and disinfectant test entered in the log on the days we are not scheduled, by staff already on site.',
      },
    ],
  },
  {
    key: 'daily',
    title: 'Daily service: the testing is entirely ours',
    summary:
      tier === 'REGULATED'
        ? 'We attend seven days a week, so the every-24-hours test is never anybody else’s job.'
        : 'We attend seven days a week, so the daily test is never anybody else’s job.',
    split: [
      {
        who: 'We do',
        does: 'Everything above, seven days a week. No on-site staff involvement and nothing for the association to maintain.',
      },
      {
        who: 'You do',
        does: 'Nothing. This is the option to choose where there is no reliable on-site staff, or where the property cannot carry the risk of a missed entry.',
      },
    ],
  },
];

/**
 * Exclusions get their own headed section, not a footnote.
 *
 * This is counter-intuitive and it is the single highest-leverage section in
 * the document. Boards are told to reject vague scope, so the bid that is
 * explicit about what it does NOT cover reads as the honest one — and it is the
 * page that survives being compared line by line against a cheaper competitor
 * who left it out.
 */
/**
 * The exclusions as printed. A pool of 32 units or fewer holds no permit, so
 * it is never told permits are excluded (owner, Dec 17 2026: "not show
 * anything that is not needed"), whether the list is the default or one
 * edited on the bid.
 */
const PERMIT_EXCLUSION = 'Permit applications, plan approvals and impact fees.';
export const exclusionsFor = (stored: string[], tier: ClassTier = 'REGULATED'): string[] => {
  const list = stored.length ? stored : COMMERCIAL_EXCLUSIONS;
  if (tier !== 'EXEMPT_32_OR_FEWER') return list;
  // No "compliance" for a pool no regulator supervises: safe working order.
  return list
    .filter((x) => x.trim() !== PERMIT_EXCLUSION)
    .map((x) => x.replace('a pre-existing condition into compliance', 'a pre-existing condition into safe working order'));
};

export const COMMERCIAL_EXCLUSIONS: string[] = [
  'Repairs and replacement parts above the pre-authorised threshold, which are quoted for approval before any work begins.',
  'Equipment replacement: pumps, motors, heaters, filters, controllers and salt cells.',
  'Replacement filter cartridges, DE grids and filter sand.',
  'Draining, acid washing, resurfacing, tile and coping work.',
  'Green-to-clean recovery, storm debris and vandalism clean-up, each quoted before any work begins.',
  'Deck furniture, umbrellas, restrooms, showers and landscaping.',
  'Lifeguards, attendants and event staffing.',
  'Permit applications, plan approvals and impact fees.',
  'Repairs to bring a pre-existing condition into compliance, identified at survey and quoted separately.',
];

/**
 * What the board receives. Boards are explicitly advised to ask for a sample
 * report before signing, so the proposal should offer one rather than wait to
 * be asked — and this is the section where the technology genuinely separates
 * us from a clipboard.
 */
export const reportingFor = (tier: ClassTier = 'REGULATED'): string[] => [
  'A report after every visit: date, time, GPS-verified location, the readings taken, what was done and anything found.',
  'Photographs of the equipment pad, and of signage and safety equipment monthly.',
  'Readings trended over time rather than filed and forgotten, so stabiliser creep, calcium drift or a developing leak is flagged from the record rather than noticed late.',
  'A written note whenever a log entry is missing or a reading falls outside range.',
  // Only a pool the Department of Health inspects (B and C), never A.
  ...(tier === 'EXEMPT_32_OR_FEWER'
    ? []
    : ['A pre-inspection walk before your annual health department visit, with anything likely to be flagged listed in advance.']),
  'A sample report is available on request before you sign. Please ask.',
];

/**
 * The continuity claim.
 *
 * Deliberately promises a CAPPED ROUTE and familiar faces rather than one named
 * individual: service alternates between technicians, and a board will hold you
 * to the literal sentence. The cap is the credible answer to why competitors'
 * pads degrade, and unlike a promise about which person turns up, it survives
 * an alternating schedule. No headcount appears — that is not the customer's
 * business, and a number invites an argument about staffing rather than about
 * outcomes.
 */
export const COMMERCIAL_CONTINUITY =
  'Your property is assigned to a named team on a capped route: familiar, background-checked technicians who know your equipment pad, not whoever is free that day. Because every visit follows the same documented checklist, a technician covering the route is never starting from zero.';
