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
  // The one that was actually lost.
  ['src/components/ProposalBreakdown.tsx', /const kind = jobKindOf\(jobKind\)/,
   'breakdown must derive job kind, not just import jobKindOf'],
  ['src/components/ProposalBreakdown.tsx', /showsExtrasTable\(kind\)/,
   'breakdown must suppress the value stack on one-time jobs'],
  ['src/components/ProposalBreakdown.tsx', /: jobAssurances\(kind\)/,
   'breakdown must swap in one-time assurances'],
  ['src/pages/ApprovePage.tsx', /jobKind=\{quote\.proposal\?\.jobKind\}/,
   'approve page must pass jobKind to the breakdown'],
  // Other audit fixes worth pinning.
  ['src/lib/proposalPdf.tsx', /jobKind: str\(p\.jobKind\)/,
   're-downloaded PDF must keep jobKind'],
  ['src/components/admin/ProposalDocument.tsx', /pool\.filterServiceIncluded as unknown\) === true/,
   'PDF must accept the legacy boolean filter answer'],
  ['src/pages/ApprovePage.tsx', /const opensOnBreakdown =/,
   'the landing step must have one decision point'],
  ['src/pages/ApprovePage.tsx', /if \(opensOnBreakdown\(q, link\)\) setStep\(0\)/,
   'the landing step must use opensOnBreakdown, not leadsWithBreakdown'],
  // Three-plan quotes were retired (Dec 2026); a draft saved in that layout
  // must come back as two plans rather than as a card the form cannot edit.
  ['src/components/admin/ProposalBuilder.tsx', /\(t as \{ essentials\?: unknown \}\)\.essentials === true/,
   'a restored three-plan draft must be rebuilt as two plans'],
  // Conversion changes that a refactor could quietly undo.
  ['src/pages/ApprovePage.tsx', /Pricing held until/,
   'the plans screen must state when the pricing expires'],
  ['src/pages/ApprovePage.tsx', /agreeRequirements: agree\.all/,
   'the single consent box must still record all three agreements'],
  ['src/components/admin/ProposalBuilder.tsx', /p\.proposal\.price,\n\s*value,/,
   'base-price sync must compare against the base rate, not tiers[0]'],
  ['src/components/admin/ProposalBuilder.tsx', /syncFilterService\(p\.proposal\.tiers, \{\s*type: p\.pool\.filterType,\s*included: answer === "yes",?\s*\}\)/,
   'the filter answer must re-sync the tiers'],
  ['src/components/admin/ProposalBuilder.tsx', /tiers: syncFilterService\(p\.proposal\.tiers, filter\)/,
   'the filter type must re-sync the tiers'],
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
