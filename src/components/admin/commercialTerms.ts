/**
 * Commercial contract terms — the clauses a board expects and a homeowner never sees.
 *
 * The residential proposal can be a flat monthly rate and a guarantee, because
 * one person is deciding to spend their own money and can change their mind next
 * month. A commercial bid is read as a contract in draft: it goes into a board
 * packet, gets compared clause by clause against two others, and whatever it
 * fails to say is a cost somebody absorbs for a year.
 *
 * TWO KINDS OF VALUE LIVE IN THIS FILE.
 *
 * The FIXED LANGUAGE below is the same on every bid — response windows, what
 * makes this bid different. (No insurance offer: the owner took insurance off
 * the bid, Dec 16 2026.)
 *
 * The PER-BID FIGURES — repair threshold, escalator, term — are fields on the
 * builder, because they are genuinely negotiated. The helpers at the bottom
 * turn them into the sentences that get printed. Our own licence and
 * certification numbers are NOT here: they live in the business profile
 * (adminApi), which outlives any one draft.
 */

import type { ClassTier } from './commercialClassification';

/** Response commitments. Kept modest and therefore keepable. */
export const responseTermsFor = (tier: ClassTier = 'REGULATED'): string[] => [
  'A named point of contact for the board or manager, reachable directly rather than through a call centre.',
  'Same-business-day response to any message about the pool.',
  // No closure talk to a pool of 32 units or fewer: nobody posts one there.
  ...(tier === 'EXEMPT_32_OR_FEWER'
    ? [
        'Attendance within 24 hours for anything that has made the pool unsafe to use, or is about to.',
        'Written notice to the manager the same day if we find a condition that makes the pool unsafe to use, with what it will take to put right.',
      ]
    : [
        'Attendance within 24 hours for anything that has closed the pool or is about to.',
        'Written notice to the manager the same day if we find a condition that requires closure, with what it will take to reopen.',
      ]),
];

/**
 * Why this bid differs, compressed. The residential value stack — "what others
 * charge extra for" — is deliberately NOT carried over: it reads as retail to a
 * board, and the job it does is done better by the scope and exclusions
 * sections. What is left is the four things a route operator cannot match.
 */
export const differenceFor = (tier: ClassTier = 'REGULATED'): string[] => [
  'Readings are recorded on site and trended, so the monthly log is generated from data rather than filled in from memory.',
  'Every visit is time and GPS stamped, with photographs of the pad: a service record that answers "nobody came on the 14th" in one line.',
  // The code requirement is a regulated pool's; an exempt one hears it as practice.
  tier === 'REGULATED'
    ? 'Our service technician certification stays posted in your equipment room or otherwise available for inspection, as the code requires of whoever services the pool.'
    : 'Our service technician certification stays posted in your equipment room as standard practice.',
  'A capped route, so the feeders stay fed and the filters stay open, which is where these pools actually fail.',
];

// ---------------------------------------------------------------------------
// Per-bid sentences
// ---------------------------------------------------------------------------

/** Sensible starting values for the builder's terms fields. */
export const TERM_DEFAULTS = {
  repairThreshold: '250',
  afterHoursMultiplier: '1.5',
  termMonths: '12',
  noticeDays: '30',
  escalatorPct: '4',
  chemicalBandPct: '15',
  paymentTerms: 'Net 30',
  bidValidDays: '30',
};

const money = (v: string): string => {
  const n = v.replace(/[^0-9.]/g, '');
  return n ? `$${n}` : '';
};

/**
 * The pre-authorised repair threshold.
 *
 * The most popular clause in a commercial bid, and worth understanding why: it
 * stops a $90 part needing a board vote, which is the failure mode every
 * manager has lived through. It also protects us — without it a technician
 * stands at a dead feeder with no authority to fix the thing that will close
 * the pool tomorrow.
 */
export const repairThresholdTerm = (threshold: string, includedInRate = false): string => {
  const t = money(threshold);
  if (!t) return '';
  // Say how a small repair is paid for (owner's spec, Dec 17 2026): billed on
  // that month's invoice, unless the bid includes them in the rate.
  const paid = includedInRate
    ? 'carried out on the visit and reported, at no charge beyond the monthly rate'
    : 'carried out on the visit, reported, and added to that month’s invoice';
  return `Repairs costing ${t} or less are ${paid}, so a small part never waits on a board meeting. Anything above ${t} is quoted for your approval before work begins.`;
};

/** After-hours and emergency attendance. */
export const afterHoursTerm = (multiplier: string): string => {
  const m = multiplier.trim();
  if (!m) return '';
  return `Attendance outside scheduled visits, at your request, is billed at ${m}× the standard visit rate. Return visits to correct our own work are never charged.`;
};

/**
 * Chemicals included, with a band.
 *
 * Boards dislike variable invoices, so include chemicals — but commercial
 * chemistry runs several times residential per visit, and absorbing an
 * uncapped commodity move for a year is how a good contract becomes a bad one.
 */
export const chemicalTerm = (bandPct: string): string => {
  const b = bandPct.replace(/[^0-9.]/g, '');
  const base = 'All chemicals required for routine treatment are included in the monthly rate.';
  if (!b) return base;
  return `${base} Should wholesale chemical costs move more than ${b}% during the term, we may propose an adjustment in writing, with 30 days’ notice and your right to decline and terminate.`;
};

/**
 * Term, renewal and notice, as one sentence.
 *
 * TODO(owner): these two sentences conflict. "An initial term of N months"
 * and "Either party may end the agreement on N days' written notice, for any
 * reason" cannot both hold. Asked the owner Dec 17 2026 to choose: (a) a
 * 12-month term ended early only for cause, then month to month on 30 days'
 * notice; (b) month to month from day one on 30 days' notice; or (c) keep
 * both and say plainly that the term can be ended on 30 days' notice. Left
 * as written until they answer.
 */
export const termAndRenewalTerm = (months: string, noticeDays: string, escalatorPct: string): string => {
  const m = months.replace(/[^0-9]/g, '') || TERM_DEFAULTS.termMonths;
  const n = noticeDays.replace(/[^0-9]/g, '') || TERM_DEFAULTS.noticeDays;
  const e = escalatorPct.replace(/[^0-9.]/g, '');
  const esc = e
    ? ` At renewal the rate may increase by up to ${e}%, and you will be notified in writing at least ${n} days beforehand.`
    : '';
  return `An initial term of ${m} months, continuing month to month afterwards. Either party may end the agreement on ${n} days’ written notice, for any reason.${esc}`;
};

/** How the bid itself is bounded in time. */
export const bidValidityTerm = (days: string): string => {
  const d = days.replace(/[^0-9]/g, '') || TERM_DEFAULTS.bidValidDays;
  return `This proposal is valid for ${d} days from the date above. Pricing assumes each body of water is in clean, balanced and operational condition at the start of service; bringing a pool up to that standard is surveyed and quoted separately, always before any work begins.`;
};

/** Invoicing. Commercial does not pay by card on file. */
export const paymentTerm = (terms: string): string => {
  const t = terms.trim() || TERM_DEFAULTS.paymentTerms;
  return `Invoiced monthly in arrears, ${t}. Purchase order or work order numbers are carried on the invoice where your accounts payable requires them.`;
};
