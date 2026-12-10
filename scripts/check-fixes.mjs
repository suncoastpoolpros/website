/**
 * Asserts that fixes we have SHIPPED are still WIRED — not merely imported.
 *
 * Written after a real miss: a multi-file patch asserted on an import that had
 * already changed, so the body edits were never written while the import was.
 * Lint passed (an unused import is not an error here), the commit message said
 * the fix had landed, and the job-kind gate on the customer breakdown was
 * silently absent for two days.
 *
 * Grep-level and deliberately dumb — it checks the wiring exists, and the test
 * suites check that the wiring behaves. Run by `npm run lint:fixes`.
 */
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const CHECKS = [
  // The one that was actually lost (first on the old breakdown step; the
  // quote page is now one page, QuoteProposalPage, and the gates moved with it).
  ['src/components/quote/QuoteProposalPage.tsx', /const kind = jobKindOf\(proposal\.jobKind\)/,
   'quote page must derive job kind, not just import jobKindOf'],
  ['src/components/quote/QuoteProposalPage.tsx', /showsExtrasTable\(kind\)/,
   'quote page must suppress the value stack on one-time jobs'],
  ['src/components/quote/QuoteProposalPage.tsx', /: jobAssurances\(kind\)/,
   'quote page must swap in one-time assurances'],
  ['src/components/quote/QuoteProposalPage.tsx', /\{recurring && \(\n\s*<section\n\s*aria-labelledby="qp-guarantee"/,
   'the money-back guarantee box must show on recurring service only'],
  // No em or en dash reaches the customer: the page and the PDF filter text.
  ['src/components/admin/ProposalDocument.tsx', /Text as PdfText/,
   'the PDF must render through the dash-free Text wrapper'],
  ['src/components/quote/QuoteProposalPage.tsx', /const scope = parseScope\(heading\.body\)/,
   'the quote page must head the scope with its Name, not repeat the old intro line'],
  ['src/components/quote/QuoteProposalPage.tsx', /\.filter\(\(b\) => b !== GUARANTEE_BENEFIT\)/,
   'the money-back line must not repeat inside the Difference panel'],
  // Opening a quote: one request (started from the page's head), one white
  // page and header through every state, and a retry before any error.
  ['src/pages/ApprovePage.tsx', /takeQuotePrefetch\(token\)/,
   'the quote page must take the head\'s early request, not make a second one (each request counts as a customer view)'],
  ['src/pages/ApprovePage.tsx', /state\.kind === "loading" && <QuoteSkeleton \/>/,
   'the loading state must be the white placeholder under the shared header (no grey screen swap)'],
  ['src/pages/ApprovePage.tsx', /for \(let tries = 0; tries < 2; tries \+= 1\)/,
   'a quote that does not answer must get one quiet retry before an error is shown'],
  ['scripts/prerender.mjs', /if \(route === QUOTE_ROUTE\) html = await boostQuotePage\(html, quotePrefetchScript\)/,
   'the quote page\'s HTML must carry the early request and its chunk preloads'],
  // The proposal email: fluid on phones (never wider than the screen), with
  // Outlook's own button; and a quote with an unfilled [placeholder] cannot go.
  ['functions/api/_emailLayout.ts', /width:100%;max-width:560px/,
   'the customer email card must be fluid (100% up to 560px), not a fixed 560px'],
  ['functions/api/_emailLayout.ts', /<v:roundrect /,
   'the customer email button must keep its Outlook (VML) version'],
  ['functions/api/admin/send-proposal.ts', /renderEmail\(\{/,
   'the proposal email must come from the shared email layout'],
  ['src/components/admin/ProposalBuilder.tsx', /filterAnswered &&\n\s*placeholdersFilled/,
   'Send and Create link must stay blocked while the scope has an unfilled [placeholder]'],
  // No welcome text is sent on signing, so the sign screen must not promise one.
  ['src/pages/ApprovePage.tsx', /welcome text from us/gi,
   'the sign screen must not promise a welcome text (none is sent)', 0],
  // The "you're all set" email shares the proposal email's layout.
  ['functions/api/quote/accept.ts', /composeConfirmationEmail\(\{/,
   'the customer confirmation email must come from the shared email layout'],
  // Decline is a proper dialog: Escape, focus kept inside, focus returned.
  ['src/components/quote/DeclineSheet.tsx', /e\.key === "Escape"/,
   'the decline sheet must close on Escape'],
  // "Have a question?": the customer is told it was received only after the
  // owner email went out, and the private inbox comes from a setting, never code.
  ['functions/api/quote/question.ts', /return json\(\{ ok: false, error: 'send_failed' \}, 502\)/,
   'a question whose email fails must be reported to the customer as not sent'],
  ['functions/api/quote/question.ts', /const to = env\.CONTACT_TO_EMAIL \|\|/,
   'questions must go to the CONTACT_TO_EMAIL setting (the private inbox stays out of the public repo)'],
  ['src/components/quote/QuoteProposalPage.tsx', /<AskQuestion /,
   'the quote page must carry the question box'],
  // Declining closes the proposal: the reason is optional, a decline that
  // could not be recorded is an error (the customer is told it is closed),
  // accepting clears it, and a declined quote hides Decline.
  ['functions/api/quote/decline.ts', /reason !== '' && !isDeclineReason\(reason\)/,
   'declining must not require a reason'],
  ['functions/api/quote/decline.ts', /if \(!recorded\) return json\(\{ ok: false, error: 'record_failed' \}, 500\)/,
   'a decline that could not be recorded must be reported, not shown as done'],
  ['functions/api/_quotes.ts', /declined_at = NULL\n\s*WHERE id = \? AND accepted_at IS NULL/,
   'accepting must clear a decline'],
  ['src/components/quote/QuoteProposalPage.tsx', /\{!declinedOn && \(/,
   'a declined quote must hide the Decline button'],
  // Recurring proposal emails go without the PDF (owner's copy keeps it), and
  // never say "attached" without an attachment.
  ['functions/api/admin/send-proposal.ts', /recurring: false,/,
   'recurring proposal emails must not attach the PDF (ATTACH_PDF_TO_EMAIL)'],
  ['functions/api/admin/send-proposal.ts', /if \(!attach && bcc\)/,
   "the owner's copy must still carry the PDF when the customer's does not"],
  ['functions/api/admin/send-proposal.ts', /\? attachesPdf\(p, true\)\n\s*\? 'A PDF copy is attached to this email\.'/,
   'the email must only say "attached" when the PDF is attached'],
  // Other audit fixes worth pinning.
  ['src/lib/proposalPdf.tsx', /jobKind: str\(p\.jobKind\)/,
   're-downloaded PDF must keep jobKind'],
  ['src/components/admin/ProposalDocument.tsx', /pool\.filterServiceIncluded as unknown\) === true/,
   'PDF must accept the legacy boolean filter answer'],
  // Accept on the proposal page only carries the choice to the sign screen.
  ['src/pages/ApprovePage.tsx', /onAccept=\{acceptPlan\}/,
   'the proposal page must hand its Accept to acceptPlan (no acceptance before signing)'],
  ['src/components/admin/ProposalBuilder.tsx', /\(p\.proposal\.pricingMode as string\) === "build"/,
   'a restored build-your-own draft must come back as one price'],
  // Three-plan quotes were retired (Dec 2026); a draft saved in that layout
  // must come back as two plans rather than as a card the form cannot edit.
  ['src/components/admin/ProposalBuilder.tsx', /\(t as \{ essentials\?: unknown \}\)\.essentials === true/,
   'a restored three-plan draft must be rebuilt as two plans'],
  // Conversion changes that a refactor could quietly undo.
  ['src/components/quote/QuoteProposalPage.tsx', /Pricing held until/,
   'the proposal page must state when the pricing expires'],
  ['src/pages/ApprovePage.tsx', /agreeRequirements: agree\.all/,
   'the single consent box must still record all three agreements'],
  ['src/components/admin/ProposalBuilder.tsx', /p\.proposal\.price,\n\s*value,/,
   'base-price sync must compare against the base rate, not tiers[0]'],
  ['src/components/admin/ProposalBuilder.tsx', /syncFilterService\(p\.proposal\.tiers, \{\s*type: p\.pool\.filterType,\s*included: answer === "yes",?\s*\}\)/,
   'the filter answer must re-sync the tiers'],
  ['src/components/admin/ProposalBuilder.tsx', /tiers: syncFilterService\(p\.proposal\.tiers, filter\)/,
   'the filter type must re-sync the tiers'],
  // Admin standards: one white page, the admin field skin in every builder,
  // the Quotes list newest-first with the owner's sort remembered.
  ['src/pages/AdminPage.tsx', /<main className=\{ADMIN_PAGE\}>/,
   'every admin state must sit on the shared white admin page'],
  ['src/components/admin/ProposalBuilder.tsx', /\} from "\.\/adminStackedFields";/,
   'the proposal builder must use the labels-above admin fields, not the public site\'s grey fields'],
  ['src/components/admin/CommercialBuilder.tsx', /\} from '\.\/adminFields';/,
   'the commercial builder must use the admin field skin'],
  ['src/components/admin/InspectionBuilder.tsx', /\} from '\.\/adminFields';/,
   'the inspection builder must use the admin field skin'],
  ['src/components/admin/CommercialBuilder.tsx', /<div className=\{ADMIN_COLUMN\}>/,
   'the commercial builder (one column, no preview) must use the standard admin column'],
  ['src/components/admin/QuotesList.tsx', /useState<SortKey>\('newest'\)/,
   'the Quotes list must default to newest sent first'],
  ['src/components/admin/QuotesList.tsx', /localStorage\.setItem\(SORT_STORAGE_KEY, next\)/,
   'the Quotes list must remember the chosen sort'],
  // One shared admin header: Home on every page but the tools page, and Lock
  // there only, ending the session so a reload asks for the PIN again.
  ['src/pages/AdminPage.tsx', /<AdminHeader onHome=\{doc \? backToHome : undefined\} onLock=\{lock\}/,
   'every admin screen must carry the shared header, with Home everywhere but the tools page'],
  ['src/pages/AdminPage.tsx', /await logout\(\);\n\s*setAuth\('locked'\);/,
   'Lock must end the session on the server, not only hide the screen'],
  ['src/components/admin/QuotesList.tsx', /> Lock\b|All documents/g,
   'the Quotes page must not carry its own Lock or back link (the header has them)', 0],
  ['src/components/admin/ProposalBuilder.tsx', /> Lock\b|All documents/g,
   'the proposal builder must not carry its own Lock or back link', 0],
  ['src/components/admin/CommercialBuilder.tsx', /> Lock\b|All documents/g,
   'the commercial builder must not carry its own Lock or back link', 0],
  ['src/components/admin/InspectionBuilder.tsx', /> Lock\b|All documents/g,
   'the inspection builder must not carry its own Lock or back link', 0],
  // The New Proposal builder, mobile first (Dec 2026): one column, the actions
  // in a bottom bar, the sections in the owner's order, nothing wider than a
  // phone, and no field small enough for iOS to zoom into.
  ['src/components/admin/ProposalBuilder.tsx', /title="Proposal and price"[\s\S]*title="Additional services"[\s\S]*title="Sanitization and equipment"[\s\S]*title="Pool size and volume"[\s\S]*title="Photos"/,
   'the proposal sections must run: quote type, customer, proposal and price, additional services, sanitization, pool size, photos'],
  ['src/components/admin/ProposalBuilder.tsx', /<BuilderActionBar\b/,
   'the proposal builder must keep its actions in the bottom bar'],
  ['src/components/admin/ProposalBuilder.tsx', /grid-cols-\[minmax\(0,1fr\)_48px\] gap-2 sm:grid-cols-\[minmax\(0,1fr\)_140px_40px\]/,
   'an added service line must wrap on a phone (it used to push the page sideways)'],
  ['src/components/admin/adminStackedFields.tsx', /text-\[16px\] placeholder-\[#8a95a3\] transition-\[border-color,box-shadow\] sm:text-\[15px\]/,
   'builder fields must be 16px on a phone, or iOS zooms the page on focus'],
  ['src/components/admin/ProposalBuilder.tsx', /onClick=\{\(\) => setConfirmClear\(true\)\}/,
   'Clear must ask before wiping the proposal draft'],
  // The send step's email review is on the white admin system (it was left
  // dark navy when the admin went white, which hid its title and buttons).
  ['src/components/admin/EmailReview.tsx', /flex max-h-\[94dvh\] w-full max-w-3xl flex-col overflow-hidden rounded-t-\[16px\] bg-white/,
   'the email review dialog must be a white panel'],
  ['src/components/admin/EmailReview.tsx', /className=\{fieldClass\}/,
   'the email review fields must use the stacked admin field (16px on phones, so iOS does not zoom)'],
  // A one-price quote can carry plan cards it never offered (the builder keeps
  // them when switching back). Accept checked the signature against them and
  // refused it; every reader must go by pricingMode, and the send must drop them.
  ['functions/api/quote/accept.ts', /const plans = offeredTiers\(proposal\)/,
   'accept must check the plan against the plans OFFERED (pricingMode), not every stored tier'],
  ['functions/api/quote/accept.ts', /proposal: \{ \.\.\.proposal, tiers: plans \}/,
   'the confirmation email must price from the offered plans only'],
  ['functions/api/quote/question.ts', /const plans = offeredTiers\(p\)/,
   "the question email's plan line must list only the offered plans"],
  ['functions/api/admin/quotes.ts', /const tiers = offeredTiers\(proposal\)/,
   "Sent Quotes must price a one-price quote from its price, not a plan it never offered"],
  ['src/components/admin/QuoteDetail.tsx', /quote\.proposal\.pricingMode === 'tiers' \? \(quote\.proposal\.tiers/,
   'the quote detail must not show plans on a one-price quote'],
  ['src/pages/ApprovePage.tsx', /quote\?\.proposal\.pricingMode === "tiers"/,
   'the sign screen must read plans by pricingMode, as the proposal page does'],
  ['src/components/admin/ProposalBuilder.tsx', /proposal: proposalAsSent\(data\)/g,
   'both Send and Create link must store the proposal without unused plan cards', 2],
  // Yearly plans saved before billingNote carry the total in priceNote only.
  ['functions/api/_confirmEmail.ts', /billedOnceOf\(tier\)/,
   'the confirmation email must read the yearly total from billingNote or priceNote'],
  ['functions/api/quote/accept.ts', /const once = billedOnceOf\(tier\)/,
   'PoolLogic must get a yearly plan as yearly even when the total is only in priceNote'],
  // No quote without a price; two plans need two distinct names and prices.
  ['src/components/admin/ProposalBuilder.tsx', /placeholdersFilled &&\n\s*priceReady/g,
   'Send and Create link must stay blocked until the price (or both plans) is complete', 2],
  // A later plan is the first plus extras: its signer sees the first plan's terms too.
  ['src/pages/ApprovePage.tsx', /chosen !== tiers\[0\] \? \(tiers\[0\]\?\.finePrint/,
   "the yearly signer must see the shared service terms, not only the yearly plan's own"],
  // A signed one-time job (recovery, repair) is a PoolLogic WORK ORDER (a lead
  // request, no customer), never an onboarded customer billed monthly.
  ['functions/api/quote/accept.ts', /: !recurringJob\s*\?\s*workOrderInPoolLogic\(/,
   'a one-time job must go to PoolLogic as a work order, not a monthly-billed customer'],
  ['functions/api/_poollogic.ts', /WORK_ORDER_ENDPOINT = 'https:\/\/app\.poollogic\.app\/api\/webhooks\/incoming\/lead'/,
   "the work order must use PoolLogic's lead endpoint, which opens a request with no customer"],
  // One plan name for the customer everywhere: the page's "Pay yearly".
  ['src/components/admin/ProposalDocument.tsx', /shownPlanName\(/g,
   'the PDF must name the plans as the page does (card, fine print, "Everything in")', 3],
  ['src/pages/ApprovePage.tsx', /\{chosen \? shownPlanName\(chosen\) : plan\}/,
   'the sign screen must name the plan as the page does'],
  ['functions/api/_confirmEmail.ts', /planRowName\(plan, billedOnceOf\(tier\) !== null\)/,
   'the confirmation email must name the plan as the page does'],
  // The yearly row lists what the PDF card promises (labor discount, refunds).
  ['src/components/quote/QuoteProposalPage.tsx', /\.slice\(Math\.max\(0, t\.sharedCount \?\? t\.includes\.length\)\)/,
   "the yearly row must show the plan's own extras from its includes"],
  // The tools page's "awaiting reply" tag counts by the Quotes page's own rule.
  ['src/components/admin/AdminHome.tsx', /statusOf\(q\) === 'awaiting'/,
   "the Sent Quotes tag must count awaiting quotes with statusOf, as the Quotes page's tab does"],
];

let bad = 0;
for (const [file, re, why, count] of CHECKS) {
  const src = read(file);
  if (count != null) {
    // Global regex + an expected count, for patterns whose identifier also
    // appears in its own declaration — a bare-name check passes even when
    // every call site has been deleted.
    const found = (src.match(re) || []).length;
    if (found !== count) {
      console.error(`✗ ${file}: ${why} (found ${found}, expected ${count})`);
      bad++;
    }
    continue;
  }
  if (!re.test(src)) {
    console.error(`✗ ${file}: ${why}`);
    bad++;
  }
}
if (bad) {
  console.error(`\n${bad} shipped fix(es) are no longer wired.`);
  process.exit(1);
}
console.log(`✓ Fix check: all ${CHECKS.length} shipped fixes still wired.`);
