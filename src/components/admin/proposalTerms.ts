/**
 * Pricing terms that are true of every proposal, whatever the pool or the plan.
 *
 * Mirrored in functions/api/admin/send-proposal.ts only if the email ever needs
 * them; today it doesn't — the email is a note and a link, and these reach the
 * customer through the PDF and the approve page.
 */

/**
 * What the price assumes about the pool's condition.
 *
 * TWO SEPARATE RISKS, ONE SENTENCE.
 *
 * A quote can go stale: a proposal sits unaccepted for three weeks in a Florida
 * summer, nobody services the pool in the meantime, and what starts as a
 * routine rate is suddenly a green-to-clean recovery. The flat rate should not
 * silently absorb that.
 *
 * And a quote is often written WITHOUT SEEING THE POOL AT ALL — a texted lead
 * priced from an address is the case this builder exists for. So "the condition
 * we quoted" would be a fiction on exactly the quotes that need this most.
 *
 * Hence "the condition your pool was in when we saw it, or as it was described
 * to us": true whether we surveyed it, glanced at a photo, or only had the
 * owner's word and the address. And it names the common case, a pool turning
 * green while the quote waits, so the reader recognises it as their own risk
 * rather than as fine print.
 *
 * Backed by the Service Agreement, which excludes "Green-to-Clean recoveries or
 * heavy debris removal required due to … pool neglect prior to start of
 * service" (§4) and treats anything predating the first visit as pre-existing
 * (§1). This says so where the customer is deciding, rather than leaving it in
 * a document they may not open — and it gives them a real reason to accept
 * promptly, which an invented deadline never does.
 */
export const PRICING_CONDITION_TERM =
  "This quote is based on the condition your pool was in when we saw it, or as it was described to us. If that changes before service begins, for example the pool turns green while the quote is waiting, we'll quote the cleanup separately and won't start until you've approved it.";

/** The same point, tightened for the PDF, where it sits under the plan terms. */
export const PRICING_CONDITION_TERM_SHORT =
  "This quote is based on your pool's condition when we saw it, or as it was described to us. If that changes before service begins, we'll quote the cleanup separately and won't start until you've approved it.";

/**
 * The quote page's "Please note" box, as seeded for a new proposal. Recurring
 * service only: a one-time cleanup or repair has no "when we start" condition
 * to state. Editable per quote, and blank hides the box.
 */
export const PRICE_CONDITIONS_RECURRING =
  "Price assumes your pool is clear and swim-ready when we start. If it has turned green by then, we'll quote the cleanup first.";

export const defaultPriceConditions = (kind: string): string =>
  kind === 'recurring' ? PRICE_CONDITIONS_RECURRING : '';

/**
 * Is this "Please note" text a default nobody has edited? Includes the
 * earlier wording ("clean-up"), which drafts in progress may still carry, so
 * changing the job type still swaps or clears it instead of keeping it.
 */
export const isDefaultPriceConditions = (text: string): boolean =>
  text.trim() === "" ||
  text === PRICE_CONDITIONS_RECURRING ||
  text === "Price assumes your pool is clear and swim-ready when we start. If it has turned green by then, we'll quote the clean-up first.";
