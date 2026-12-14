/**
 * The door hanger offer on /in-your-area/. EVERY sentence on that page that
 * mentions the offer lives here, so a new promotion is an edit to this object
 * and nothing else. The URL and the printed QR code never change.
 *
 * Write `{endDate}` where the end date should appear: it is filled in from
 * `endDate` ("March 31, 2027"), so the date is only ever typed once.
 *
 * No dashes in this copy (site rule), and no monthly price: every pool is
 * quoted on its own.
 */
export const DOOR_HANGER_OFFER = {
  /** The hero's h1, and the page title. */
  headline: '50% off your first month of pool service.',
  /** Under "Get your quote" on the form card. */
  formSubtitle: 'Same-day quote. 50% off your first month.',
  /** Under the form's button. */
  terms: 'New weekly accounts only. Good until {endDate} or until our schedule is full.',
  /** The last day of the offer, YYYY-MM-DD. */
  endDate: '2027-03-31',
  /** Sent as `offer_code` with every lead from the page, and stored on quotes that carry the offer. */
  offerCode: 'SPRING',
  /**
   * The proposal builder's "Door hanger offer" box: this percentage off the
   * first month, on monthly billing only (a yearly plan doesn't get it; owner's
   * call, Dec 14 2026). A quote stores the number it was sent with, so changing
   * it here never changes a quote already sent.
   */
  firstMonthPercentOff: 50,
  /** How it works, step 03. */
  stepThree:
    'Tell us how soon you want to begin. Same day every week with a familiar, background-checked tech, and your first month is half price.',
  /** The FAQ's "How much will it cost?" answer. */
  costAnswer:
    'It depends on your pool, so every pool gets its own quote. You get one flat monthly rate with standard weekly chemicals included, usually the same day, and your first month is half of that rate.',
  /** The FAQ's question about the offer, and its answer. */
  catchQuestion: 'What is the catch with 50% off?',
  catchAnswer:
    'There is no contract behind it. The offer is for new weekly accounts, good until {endDate} or until our schedule is full. If you are not happy in the first two weeks, you get a full refund.',
  /** The closing band's heading. */
  closingHeading: '50% off your first month.',
};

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

const fill = (s: string): string => s.replaceAll('{endDate}', longDate(DOOR_HANGER_OFFER.endDate));

/** The offer as the page prints it: every line with `{endDate}` filled in. */
export const offer = Object.fromEntries(
  Object.entries(DOOR_HANGER_OFFER).map(([key, value]) => [key, typeof value === 'string' ? fill(value) : value]),
) as typeof DOOR_HANGER_OFFER;

/** "March 31, 2027": the offer's last day, for the builder's "this offer has ended" note. */
export const offerEndLabel = longDate(DOOR_HANGER_OFFER.endDate);
