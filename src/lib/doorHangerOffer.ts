/**
 * The door hanger offers. Each printed hanger has its own page (its own QR
 * code and URL, which never change) drawn by src/pages/DoorHangerPage.tsx,
 * and EVERY sentence on that page that mentions the offer lives in its object
 * here. A new promotion on an existing hanger is an edit to its object and
 * nothing else.
 *
 * Write `{endDate}` where the end date should appear: it is filled in from
 * `endDate` ("March 31, 2027"), so the date is only ever typed once.
 *
 * No dashes in this copy (site rule), and no monthly price: every pool is
 * quoted on its own.
 */
export type DoorHangerOffer = {
  /** The page's path, without the trailing slash. Also sent as `landing_page` with every lead. Never changes. */
  path: string;
  /** The hero's h1, and the page title. */
  headline: string;
  /**
   * How the h1 is drawn (both optional):
   * - headlineMark: the end of the headline, underlined in hand-drawn yellow
   *   (the free page's "free.").
   * - headlineLines: the headline as two fixed lines at every width, at the
   *   compact sizes (the 50% page), with headlineNowrap kept on one line.
   */
  headlineMark?: string;
  headlineLines?: [string, string];
  headlineNowrap?: string;
  /** The hero paragraph under the h1. */
  heroBody: string;
  /** The three checks under the paragraph. */
  checks: string[];
  /** The form card's heading and the line under it (both hidden on phones). */
  formHeading: string;
  formSubtitle: string;
  addressPlaceholder: string;
  submitLabel: string;
  /** The Google reviews shown, by reviewer name in src/lib/reviews.ts, in order. */
  reviews: string[];
  /** The last day of the offer, YYYY-MM-DD. */
  endDate: string;
  /** Sent as `offer_code` with every lead from the page, and stored on quotes that carry the offer. */
  offerCode: string;
  /**
   * The proposal builder's "Door hanger offer": this percentage off the first
   * month (100 = free), on monthly billing only (a yearly plan doesn't get it;
   * owner's call, Dec 14 2026). A quote stores the number it was sent with, so
   * changing it here never changes a quote already sent.
   */
  firstMonthPercentOff: number;
  /** The builder's name for it, e.g. "50% off the first month". */
  builderLabel: string;
  /** How it works, step 03. */
  stepThree: string;
  /** The FAQ's "How much will it cost?" answer. */
  costAnswer: string;
  /** The FAQ's question about the offer, and its answer. */
  catchQuestion: string;
  catchAnswer: string;
  /** The closing band's heading and paragraph. */
  closingHeading: string;
  closingBody: string;
};

/** The hero paragraph both hangers share (Dec 14 2026). */
const NEIGHBORHOOD_BODY =
  'We already clean pools in your neighborhood. Adding nearby pools is the most efficient way for us to run our business, keeping our costs low so we can pass the savings to you.';

/** The first hanger: /in-your-area/ (QR: assets/print/door-hanger-qr.*). */
export const SPRING_OFFER: DoorHangerOffer = {
  path: '/in-your-area',
  headline: '50% off your first month of pool service.',
  headlineLines: ['50% off your first', 'month of pool service.'],
  headlineNowrap: '50% off',
  heroBody: NEIGHBORHOOD_BODY,
  checks: ['Month-to-month', 'Chemicals included', '2-week refund'],
  formHeading: 'Did you receive our offer?',
  formSubtitle: 'Claim 50% off your first month. Same-day quote.',
  addressPlaceholder: 'Pool address (for your quote)',
  submitLabel: 'Claim my 50% off',
  reviews: ['Jj G.', 'Michelle M.', 'Anna G.'],
  endDate: '2027-03-31',
  offerCode: 'SPRING',
  firstMonthPercentOff: 50,
  builderLabel: '50% off the first month',
  stepThree:
    'Tell us how soon you want to begin. Same day every week with a familiar, background-checked tech, and your first month is half price.',
  costAnswer:
    'It depends on your pool, so every pool gets its own quote. You get one flat monthly rate with standard weekly chemicals included, usually the same day, and your first month is half of that rate.',
  catchQuestion: 'What is the catch with 50% off?',
  catchAnswer:
    'There is no contract behind it. The offer is for new weekly accounts, good until {endDate} or until our schedule is full. If you are not happy in the first two weeks, you get a full refund.',
  closingHeading: '50% off your first month.',
  closingBody:
    'One flat monthly rate with chemicals included. No contract, and a full refund if you are not happy in two weeks.',
};

/**
 * The second hanger: /free-first-month/ (QR: assets/print/free-first-month-qr.*).
 * With the first month free there is nothing paid in the first two weeks to
 * refund, so this page says "cancel anytime" where the other promises the
 * refund (owner's call, Dec 14 2026). The "Three promises" section still
 * shows the Service Agreement's guarantee as written.
 */
export const FREE_MONTH_OFFER: DoorHangerOffer = {
  path: '/free-first-month',
  headline: 'Your first month of pool service is free.',
  headlineMark: 'free.',
  heroBody: NEIGHBORHOOD_BODY,
  checks: ['Month-to-month', 'Chemicals included', 'Photo reports'],
  formHeading: 'Did you receive our offer?',
  formSubtitle: 'Claim your free month. Same-day quote.',
  addressPlaceholder: 'Pool address (for your quote)',
  submitLabel: 'Claim my free month',
  reviews: ['Jj G.', 'Michelle M.', 'Anna G.'],
  endDate: '2027-03-31',
  offerCode: 'FREEMONTH',
  firstMonthPercentOff: 100,
  builderLabel: 'First month free',
  stepThree:
    'Tell us how soon you want to begin. Same day every week with a familiar, background-checked tech, and your first month is free.',
  costAnswer:
    'It depends on your pool, so every pool gets its own quote. You get one flat monthly rate with standard weekly chemicals included, usually the same day, and your first month is free.',
  catchQuestion: 'What is the catch with a free month?',
  catchAnswer:
    'There is no contract behind it. The offer is for new weekly accounts, good until {endDate} or until our schedule is full, and you can cancel anytime.',
  closingHeading: 'Your first month free.',
  closingBody: 'One flat monthly rate with chemicals included. No contract, and you can cancel anytime.',
};

/** Every offer the proposal builder can put on a quote, in the order it lists them. */
export const BUILDER_OFFERS: DoorHangerOffer[] = [SPRING_OFFER, FREE_MONTH_OFFER];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "2027-03-31" → "March 31, 2027". By hand, so the server and the browser print the same thing. */
const longDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

/** "March 31, 2027": an offer's last day, for the builder's "this offer has ended" note. */
export const offerEndLabel = (o: DoorHangerOffer): string => longDate(o.endDate);

/** An offer as its page prints it: every line with `{endDate}` filled in. */
export const filledOffer = (o: DoorHangerOffer): DoorHangerOffer =>
  Object.fromEntries(
    Object.entries(o).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.replaceAll('{endDate}', longDate(o.endDate)) : value,
    ]),
  ) as DoorHangerOffer;
