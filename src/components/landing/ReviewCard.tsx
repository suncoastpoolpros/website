import type { Review } from '@/lib/reviews';

/*
 * The homepage's Google review card, shared with the city pages that show the
 * same reviews (Clearwater). The attribution sits at the foot of each card, so
 * the names line up across a row. A render function returning a keyed <li>:
 * map REVIEWS through it inside a <ul>. The homepage maps through
 * reviewCardStraight instead (straight quote marks), and can set one short
 * review as a pull quote: larger, semibold navy type in the same white card.
 */

export const Stars = ({ className = '' }: { className?: string }) => (
  <span aria-hidden="true" className={`tracking-[0.06em] text-[#e8a100] ${className}`}>
    ★★★★★
  </span>
);

const QUOTE = 'mt-3 text-[15.5px] leading-[1.6] text-[rgba(36,58,85,0.86)]';
const PULL_QUOTE = 'mt-3 text-[23px] font-semibold leading-[1.35] tracking-[-0.4px] text-sc-navy';

const card = (review: Review, open: string, close: string, pull = false) => (
  <li key={review.name} className="flex flex-col rounded-[12px] border border-[rgba(36,58,85,0.1)] bg-white px-[26px] pb-6 pt-[26px] shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
    <Stars className="text-[12px]" />
    <span className="sr-only">Rated 5 out of 5.</span>
    <blockquote className={pull ? PULL_QUOTE : QUOTE}>{open}{review.quote}{close}</blockquote>
    <p className="mt-auto pt-5 text-[13.5px]">
      <span className="font-semibold text-sc-navy">{review.name}</span>
      <span className="text-sc-navy/[0.66]"> · Google review</span>
    </p>
  </li>
);

export const reviewCard = (review: Review) => card(review, '“', '”');

/** The homepage's card: straight quote marks and apostrophes, which its copy
 *  uses throughout. `pull` sets the review as a pull quote. */
export const reviewCardStraight = (review: Review, pull = false) =>
  card({ ...review, quote: review.quote.replace(/[‘’]/g, "'").replace(/[“”]/g, '"') }, '"', '"', pull);
