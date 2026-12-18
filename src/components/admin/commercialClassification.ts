/**
 * What a commercial property IS under Florida law, and what that obliges.
 *
 * WHY THIS IS ON THE PROPOSAL AT ALL, rather than being something you just know
 * in the truck: "commercial" is not one category in Florida, and the obligation
 * changes completely with the unit count and the rental rules in the recorded
 * documents. A board is usually hazy on which one they are, and no competing
 * bid tells them. Stating it turns the first page from a sales document into
 * evidence that you understand their property better than they do.
 *
 * It also does quiet defensive work. The classification decides how much of the
 * compliance burden is genuinely yours, so printing it is how the scope section
 * later stops being read as a promise to handle "all of it".
 *
 * NOT LEGAL ADVICE, and the document says so. These are summarised from Fla.
 * Stat. Ch. 514 and Fla. Admin. Code 64E-9 for the purpose of writing a bid;
 * anything about to be signed should be confirmed against Pinellas County DOH.
 */

export type ClassificationKey =
  | 'condo-small'
  | 'hoa-small'
  | 'condo-large'
  | 'public-lodging'
  | 'short-term';

export type Classification = {
  key: ClassificationKey;
  /** What the operator picks in the builder. */
  label: string;
  /** The qualifying test, shown under the label so the pick is checkable. */
  test: string;
  /** One line: what this property is under the statute. */
  status: string;
  /** What that actually requires, in the order it matters to a board. */
  obligations: string[];
  /** For the exempt classes: that the exemption rests on a filing (printed under the status). */
  filing?: string;
};

/**
 * The three regulatory tiers the bid's wording branches on (owner's spec, Dec
 * 17 2026). The builder's four classifications map onto them:
 *
 *   EXEMPT_32_OR_FEWER  condo-small: exempt except water quality, no routine
 *                       DOH inspection. Never mention inspectors, permits or
 *                       closure to these boards.
 *   EXEMPT_OVER_32      condo-large: exempt, but inspected annually for water
 *                       quality and lifesaving equipment. Inspection and
 *                       closure wording only where it concerns those two.
 *   REGULATED           public-lodging and short-term: a fully regulated
 *                       public pool with an operating permit.
 *
 * A bid with no classification picked keeps the REGULATED wording it always had.
 */
export type ClassTier = 'EXEMPT_32_OR_FEWER' | 'EXEMPT_OVER_32' | 'REGULATED';

export const tierFor = (key: string): ClassTier =>
  key === 'condo-small' || key === 'hoa-small'
    ? 'EXEMPT_32_OR_FEWER'
    : key === 'condo-large'
      ? 'EXEMPT_OVER_32'
      : 'REGULATED';

/**
 * Exemption rests on a filing (owner's review, Dec 17 2026): one form per
 * class. DH 4065 is the application for 32 units or fewer, DH 1704 for more
 * than 32.
 */
const exemptionFiling = (form: string): string =>
  `Exemption status is claimed by application (form ${form}) and renewed every five years. We will confirm yours is on file.`;

/** A US ZIP code typed where something else belongs (AutoFill did this on a live bid). */
export const looksLikeZip = (s: string): boolean => /^\d{5}(-\d{4})?$/.test(s.trim());

/** The unit count as a number, or null when blank or not a plain number ("1,200" reads as 1200). */
export const unitCountOf = (raw: string): number | null => {
  const t = raw.trim().replace(/,/g, '');
  return /^\d+$/.test(t) ? Number(t) : null;
};

/**
 * Why the unit count can't stand beside the classification, or '' when it
 * can. A ZIP saved in Units read "32 units or fewer, 33713 units" on a live
 * bid (Dec 17 2026). The builder won't send a bid with a problem here, and the
 * page and PDF never print a count that fails this.
 */
export const unitsProblem = (key: string, raw: string): string => {
  const t = raw.trim();
  if (!t) return '';
  const n = unitCountOf(t);
  if (looksLikeZip(t)) return `Number of units is ${t}, which looks like a ZIP code. The ZIP goes in the address.`;
  if (n === null) return 'Number of units should be a whole number.';
  if ((key === 'condo-small' || key === 'hoa-small') && n > 32) return `The classification is 32 units or fewer, but Number of units is ${n.toLocaleString('en-US')}.`;
  if (key === 'condo-large' && n <= 32) return `The classification is more than 32 units, but Number of units is ${n}.`;
  if (key === 'public-lodging' && n < 5) return `This classification is five or more living units, but Number of units is ${n}.`;
  return '';
};

export const CLASSIFICATIONS: Classification[] = [
  {
    key: 'condo-small',
    label: 'Condominium or co-op, 32 units or fewer',
    test: 'Not operated as a public lodging establishment',
    status:
      'Exempt from supervision under Ch. 514 except as to water quality.',
    obligations: [
      'Water quality remains regulated even though the pool is otherwise exempt. The exemption is narrower than it sounds.',
      'The association still carries the duty of care to its residents, which is where a documented service record earns its keep.',
    ],
    filing: exemptionFiling('DH 4065'),
  },
  {
    // 514.0115(3), since July 1 2021 (legal check, Dec 17 2026): exempt except
    // for water quality and the anti-entrapment drain rule (514.0315). No
    // rental-period test, only public lodging. No DOH form exists for it, so
    // no filing line, and no routine inspection.
    key: 'hoa-small',
    label: 'Homeowners’ or property association, 32 units or parcels or fewer',
    test: 'Not operated as a public lodging establishment',
    status: 'Exempt from supervision under Ch. 514 except for water quality and drain safety.',
    obligations: [
      'Water quality and anti-entrapment drain covers remain regulated even though the pool is otherwise exempt.',
      'The association still carries the duty of care to its residents, which is where a documented service record earns its keep.',
    ],
  },
  {
    key: 'condo-large',
    label: 'Condominium or co-op, more than 32 units',
    test: 'Recorded documents prohibit rental or sublease for periods under 60 days',
    status:
      'Exempt from supervision except for permitting, with annual inspection.',
    obligations: [
      'The association must hold a current operating permit, with construction plans previously approved.',
      'The Department of Health inspects annually, or sooner at the request of any single unit owner. That is worth knowing before a dispute starts.',
      'Inspection covers water quality and lifesaving equipment.',
    ],
    filing: exemptionFiling('DH 1704'),
  },
  {
    key: 'public-lodging',
    label: 'Apartments, hotel, motel, mobile home or RV park, townhouses',
    test: 'Five or more living units sharing the pool',
    status: 'A public pool. Fully regulated under Ch. 514 and 64E-9.',
    obligations: [
      'Routine Department of Health inspection.',
      'pH and disinfectant tested by hand and logged at least once every 24 hours.',
      'A monthly pool report kept at the pool and produced on request.',
      'If an outside company services the pool, each technician’s certification is posted in the equipment room or otherwise available to the inspector.',
    ],
  },
  {
    key: 'short-term',
    label: 'Condominium permitting short-term rentals',
    // 514.0115(2): the 60-day test is the over-32 exemption's. At 32 or fewer
    // the question is whether the condo is operated as public lodging, which a
    // unit licensed as a vacation rental (509.013, 509.242) makes it (DH 4065).
    test: 'More than 32 units: the recorded documents allow rentals under 60 days. 32 units or fewer: a unit is licensed as a vacation rental',
    status: 'A public pool: the condominium exemption does not apply.',
    obligations: [
      'Regulated exactly as a public pool: routine inspection, daily testing and logging, and certified service technicians.',
      'Once the recorded documents allow rentals under 60 days (more than 32 units), or a unit is licensed as a vacation rental (32 units or fewer), the exemption ends and the association must tell the Department of Health.',
      'Worth confirming against the recorded documents rather than against what the board believes to be true.',
    ],
  },
];

export const classificationFor = (key: string): Classification | undefined =>
  CLASSIFICATIONS.find((c) => c.key === key);

/**
 * Whether this classification carries the every-24-hours testing duty.
 *
 * This is the single most consequential thing on the page, because it decides
 * whether the proposal has to spell out who covers the days we are not there.
 * See commercialScope.ts — a bid that leaves it unsaid is promising something
 * a three-visit week cannot deliver.
 */
export const requiresDailyLog = (key: string): boolean =>
  key === 'public-lodging' || key === 'short-term';

/** Printed under the classification block. The document should say this itself
 *  rather than leaving the reader to assume a licence we do not hold. */
export const CLASSIFICATION_DISCLAIMER =
  'Classification is stated to scope this proposal accurately and is not legal advice. We are glad to confirm it with the Florida Department of Health before any agreement is signed.';
