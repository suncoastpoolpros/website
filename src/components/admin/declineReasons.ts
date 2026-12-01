/**
 * The words a customer reads when they decline, and the words you read after.
 *
 * The KEYS are mirrored in functions/api/_quotes.ts (DECLINE_REASONS) because a
 * Pages Function cannot import from src/. Only the keys have to agree, and
 * scripts/check-mirrors.mjs fails the build if they don't; the labels live
 * here, next to the screen that renders them.
 *
 * WHY PRESETS AT ALL. Almost nobody writes a paragraph explaining why they went
 * elsewhere. A great many will tap one line on the way out, and a fixed set is
 * the only version of this that can be counted: "four of the last ten said
 * price" is an instruction, where ten paragraphs are an afternoon's reading.
 * The free-text box stays, optional, underneath. A reason is optional too:
 * declining never depends on explaining.
 *
 * The customer labels are written in the FIRST PERSON and kept blameless. A
 * customer doing you the favour of explaining should not have to click a
 * sentence that sounds like an accusation, or like a form they are failing.
 *
 * STORED AS KEYS, NEVER AS LABEL TEXT, so a label can be reworded without
 * rewriting history. The list changed in Dec 2026; declines stored before that
 * keep their old keys, and LEGACY_REASONS shows them as they were.
 */

/** The reasons a customer can pick today, in the order they are shown. */
export type DeclineReasonKey =
  | 'lower_price'
  | 'too_expensive'
  | 'other_company'
  | 'diy'
  | 'different_service'
  | 'not_ready'
  | 'other';

/** Keys from the earlier list, kept only so stored declines still read. */
type LegacyReasonKey = 'price' | 'competitor' | 'timing' | 'scope' | 'no_longer_needed';

export type DeclineReasonMeta = {
  key: DeclineReasonKey | LegacyReasonKey;
  /** What the customer tapped. */
  label: string;
  /** What Sent Quotes shows you. */
  adminLabel: string;
  /** Worth another go: a different price, plan or moment might change it. */
  recoverable: boolean;
};

export const DECLINE_REASONS: Array<DeclineReasonMeta & { key: DeclineReasonKey }> = [
  { key: 'lower_price', label: 'I found a lower price', adminLabel: 'Found it cheaper', recoverable: true },
  { key: 'too_expensive', label: 'It’s more than I want to spend', adminLabel: 'Price', recoverable: true },
  { key: 'other_company', label: 'I’m going with a different company', adminLabel: 'Went elsewhere', recoverable: false },
  { key: 'diy', label: 'I’ll take care of the pool myself', adminLabel: 'Doing it themselves', recoverable: false },
  { key: 'different_service', label: 'I wanted a different service', adminLabel: 'Wanted a different service', recoverable: true },
  { key: 'not_ready', label: 'I’m not ready to start yet', adminLabel: 'Not ready yet', recoverable: true },
  { key: 'other', label: 'Something else', adminLabel: 'Other', recoverable: false },
];

const LEGACY_REASONS: DeclineReasonMeta[] = [
  { key: 'price', label: 'It’s more than I wanted to spend', adminLabel: 'Price', recoverable: true },
  { key: 'competitor', label: 'I’m going with another company', adminLabel: 'Went elsewhere', recoverable: false },
  { key: 'timing', label: 'The timing isn’t right just now', adminLabel: 'Timing', recoverable: true },
  { key: 'scope', label: 'It isn’t quite the service I need', adminLabel: 'Scope wrong', recoverable: true },
  { key: 'no_longer_needed', label: 'I don’t need it any more', adminLabel: 'No longer needed', recoverable: false },
];

/** Any stored reason, current or earlier; undefined for none or unknown. */
export const declineMeta = (key: string | null | undefined): DeclineReasonMeta | undefined =>
  DECLINE_REASONS.find((r) => r.key === key) ?? LEGACY_REASONS.find((r) => r.key === key);
