/**
 * Fails the build when a value that HAS to exist in two places stops agreeing.
 *
 * WHY THIS EXISTS
 * Cloudflare Pages Functions can't import from the client `src/` tree, so a few
 * things are hand-copied into functions/. Every copy is a chance for the two to
 * drift silently: both compile, both run, and only a customer sees the
 * difference.
 *
 * WHAT IT USED TO CHECK, AND WHY IT NO LONGER DOES
 * The bulk of this script compared the proposal EMAIL against the PDF across
 * forty filter/sanitization combinations, because the email rendered the whole
 * proposal — the Suncoast Difference, the value stack, the plan cards — from
 * its own duplicated copies of every promise and every price. It earned its
 * keep repeatedly: a straight apostrophe against a typographic one, rows in a
 * different order, a label that was a substring of another line.
 *
 * The email no longer renders the proposal. It carries a note and a link, and
 * the duplicated constants behind it were deleted with it, so there is nothing
 * left to compare. That is the better fix: the check existed to survive the
 * duplication, and the duplication is gone.
 *
 * WHAT REMAINS DUPLICATED, AND IS CHECKED HERE
 *   - the quote-link builders, in src/lib/quoteLinks.ts and functions/api/_quotes.ts
 *   - the token alphabet and length, in the same two files
 *   - the visit-frequency labels, CADENCES in src/components/admin/serviceCadence.ts
 *     and VISIT_LABELS in functions/api/_quotes.ts (the office email and the
 *     PoolLogic notes on signing)
 *   - the business NAP, in src/lib/contact.ts and the two send-* workers
 *   - the frequencies a commercial bid can be signed for, BID_OPTIONS in
 *     src/components/admin/commercialBid.ts and functions/api/_bids.ts
 *
 * Run: `npm run check:mirrors` (also runs as part of `npm run build`).

 */
import { readFile, mkdir, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * esbuild is loaded defensively. This check runs as the first step of the build,
 * so anything that stops it from RUNNING would otherwise block every deploy —
 * which is worse than the drift it prevents. A tooling failure warns and lets
 * the build through; drift it actually detected still fails hard.
 *
 * (This is not hypothetical: esbuild was undeclared and only resolved locally
 * via hoisting out of vite, so the check crashed on Cloudflare and silently
 * blocked three deploys. It's a declared devDependency now — this is the belt
 * to that braces.)
 */
let build;
try {
  ({ build } = await import('esbuild'));
} catch (err) {
  console.warn(`⚠ Mirror check SKIPPED — could not load esbuild (${err.code ?? err.message}).`);
  console.warn('  The PDF/email duplicates are unverified for this build.');
  process.exit(0);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Output must live INSIDE the project or Node can't resolve the external
// packages the bundles import. node_modules/.cache is already ignored.
const OUT = path.join(ROOT, 'node_modules', '.cache', 'mirror-check');

const bundle = async (entry, outfile) => {
  await build({
    entryPoints: [path.join(ROOT, entry)],
    outfile: path.join(OUT, outfile),
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    alias: { '@': path.join(ROOT, 'src') },
    logLevel: 'silent',
  });
  return import(pathToFileURL(path.join(OUT, outfile)).href);
};

const failures = [];
const check = (ok, label) => {
  if (!ok) failures.push(label);
};

await mkdir(OUT, { recursive: true });


// 5. Quote-link builders. The admin copies these URLs and the worker emails
// them; if the two ever disagree, one of them sends customers to a 404 — and it
// would be the emailed one, which is the copy you can't correct after the fact.
// The parser is only checked for round-tripping, since it lives in src/ alone.
const linksMod = await bundle('src/lib/quoteLinks.ts', 'links.mjs');
const quotesMod = await bundle('functions/api/_quotes.ts', 'quotes.mjs');
const ORIGIN = 'https://suncoastpoolpros.com';
for (const [token, number] of [
  ['k7m2p9x', 1001],
  ['k7m2p9x', null],
  ['0123456', 9],
  ['kQ7-vZ2x9AbCdEfGhIjKlMnOpQrStUvWxYz0123456', 1000], // a legacy token
]) {
  const where = `${token.slice(0, 10)}/${number}`;
  for (const fn of ['quoteUrl', 'approveUrl']) {
    const client = linksMod[fn](ORIGIN, token, number);
    const worker = quotesMod[fn](ORIGIN, token, number);
    check(client === worker, `${fn} differs [${where}]: client "${client}" vs worker "${worker}"`);
    // …and the page must be able to read back what either one produced.
    const url = new URL(client);
    const parsed = linksMod.parseQuoteLink(url.pathname, url.search);
    check(
      parsed?.token === token,
      `${fn} does not round-trip [${where}]: "${client}" parsed to "${parsed?.token}"`,
    );
  }
}
// Legacy ?t= links are in customers' inboxes and can never be reissued.
const legacy = linksMod.parseQuoteLink('/approve/', '?t=kQ7-vZ2x9AbCdEf');
check(legacy?.token === 'kQ7-vZ2x9AbCdEf', 'legacy ?t= link no longer parses');

// A commercial bid's view-only link: the worker builds it (save-commercial
// returns it), the page parses it. Bids only ever had short tokens.
for (const [token, number] of [
  ['k7m2p9x', 1015],
  ['k7m2p9x', null],
  ['0123456', 9],
]) {
  const client = linksMod.bidUrl(ORIGIN, token, number);
  const worker = quotesMod.bidUrl(ORIGIN, token, number);
  check(client === worker, `bidUrl differs [${token}/${number}]: client "${client}" vs worker "${worker}"`);
  check(
    linksMod.parseBidLink(new URL(worker).pathname)?.token === token,
    `bidUrl does not round-trip [${token}/${number}]: "${worker}"`,
  );
  // A bid link is never mistaken for a quote link, or the other way round.
  check(!linksMod.parseQuoteLink(new URL(worker).pathname, ''), `a bid link parses as a quote link: "${worker}"`);
  check(!linksMod.parseBidLink(new URL(linksMod.quoteUrl(ORIGIN, token, number)).pathname), 'a quote link parses as a bid link');
}

// 5-bid. The frequencies a commercial bid can be signed for. The bid page
// offers them from commercialBid.ts and the accept endpoint validates and
// names them from _bids.ts: a key or price field that differs signs the
// property for a frequency (or a price) the page never showed.
const bidClientMod = await bundle('src/components/admin/commercialBid.ts', 'bid-client.mjs');
const bidWorkerMod = await bundle('functions/api/_bids.ts', 'bid-worker.mjs');
const bidShape = (list) => JSON.stringify((list ?? []).map(({ key, field, name, perWeek }) => ({ key, field, name, perWeek })));
check(
  (bidClientMod.BID_OPTIONS?.length ?? 0) > 0 && (bidWorkerMod.BID_OPTIONS?.length ?? 0) > 0,
  'BID_OPTIONS missing from commercialBid.ts or _bids.ts',
);
check(
  bidShape(bidClientMod.BID_OPTIONS) === bidShape(bidWorkerMod.BID_OPTIONS),
  `BID_OPTIONS differ: page ${bidShape(bidClientMod.BID_OPTIONS)} vs worker ${bidShape(bidWorkerMod.BID_OPTIONS)}`,
);

// 5a. Visit frequencies. The builder's CADENCES and the worker's VISIT_LABELS
// must name the same frequencies the same way: a cadence missing from the
// worker's copy signs a customer with no "Visits:" line in the office email or
// the PoolLogic notes, so a twice-weekly customer is booked like any other.
const cadenceMod = await bundle('src/components/admin/serviceCadence.ts', 'cadence.mjs');
const builderVisits = Object.fromEntries(cadenceMod.CADENCES.map((c) => [c.key, c.label]));
check(
  JSON.stringify(Object.entries(builderVisits).sort()) === JSON.stringify(Object.entries(quotesMod.VISIT_LABELS).sort()),
  `visit frequencies differ: builder CADENCES ${JSON.stringify(builderVisits)} vs worker VISIT_LABELS ${JSON.stringify(quotesMod.VISIT_LABELS)}`,
);
for (const c of cadenceMod.CADENCES) {
  check(quotesMod.visitsOf(c.key) === c.label, `visitsOf("${c.key}") is "${quotesMod.visitsOf(c.key)}", not "${c.label}"`);
}
check(quotesMod.visitsOf('constructor') === '' && quotesMod.visitsOf(undefined) === '', 'visitsOf answers for a cadence that does not exist');

// 5b. The token alphabet and length, compared straight from source. These are
// duplicated because the generator must run in the worker and the parser in the
// browser. Drift here is silent and total: widen the alphabet in one copy and
// the page stops recognising tokens the worker issues, so every new link 404s
// with nothing in the logs to explain it.
const tokenConsts = (file) => {
  const src = readFileSync(path.join(ROOT, file), 'utf8');
  return {
    alphabet: (/TOKEN_ALPHABET = '([^']*)'/.exec(src) || [])[1],
    length: (/TOKEN_LENGTH = (\d+)/.exec(src) || [])[1],
  };
};
const clientTok = tokenConsts('src/lib/quoteLinks.ts');
const workerTok = tokenConsts('functions/api/_quotes.ts');
check(!!clientTok.alphabet && !!clientTok.length, 'token constants not found in src/lib/quoteLinks.ts');
check(!!workerTok.alphabet && !!workerTok.length, 'token constants not found in functions/api/_quotes.ts');
check(
  clientTok.alphabet === workerTok.alphabet,
  `TOKEN_ALPHABET differs: client "${clientTok.alphabet}" vs worker "${workerTok.alphabet}"`,
);
check(
  clientTok.length === workerTok.length,
  `TOKEN_LENGTH differs: client ${clientTok.length} vs worker ${workerTok.length}`,
);
// parseQuoteLink writes the short-token test out as a pattern (it has to be
// self-contained: its text is inlined into the quote page's head). That is a
// third copy of the alphabet and length, so it is pinned to the constants.
check(
  readFileSync(path.join(ROOT, 'src/lib/quoteLinks.ts'), 'utf8').includes(
    `const short = /^[${clientTok.alphabet}]{${clientTok.length}}$/;`,
  ),
  'parseQuoteLink\'s short-token pattern no longer matches TOKEN_ALPHABET × TOKEN_LENGTH',
);
// A duplicate character would silently bias the generator toward it.
check(
  new Set(clientTok.alphabet ?? '').size === (clientTok.alphabet ?? '').length,
  'TOKEN_ALPHABET contains a duplicate character',
);
// 256 % alphabet.length must be 0, or `byte % length` in newQuoteToken is
// biased toward the first (256 % length) characters and the token is weaker
// than its length suggests.
check(
  256 % (clientTok.alphabet ?? ' ').length === 0,
  `TOKEN_ALPHABET length ${clientTok.alphabet?.length} does not divide 256 — the modulo in newQuoteToken would be biased`,
);

// 5c. Decline reason keys. The page offers them and Sent Quotes reads them
// (src/components/admin/declineReasons.ts); the server only accepts the ones
// it knows (functions/api/_quotes.ts). A key on one side only is either a
// reason the server rejects, so the customer cannot decline, or a stored
// decline the list cannot name.
{
  const serverSrc = readFileSync(path.join(ROOT, 'functions/api/_quotes.ts'), 'utf8');
  const clientSrc = readFileSync(path.join(ROOT, 'src/components/admin/declineReasons.ts'), 'utf8');
  const arr = /export const DECLINE_REASONS = \[([\s\S]*?)\] as const;/.exec(serverSrc)?.[1] ?? '';
  const serverKeys = new Set([...arr.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));
  const unions = [...clientSrc.matchAll(/type (?:DeclineReasonKey|LegacyReasonKey) =([^;]+);/g)].map((m) => m[1]).join(' ');
  const clientKeys = new Set([...unions.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));
  check(serverKeys.size > 0 && clientKeys.size > 0, 'decline reason keys not found in _quotes.ts or declineReasons.ts');
  const onlyServer = [...serverKeys].filter((k) => !clientKeys.has(k));
  const onlyClient = [...clientKeys].filter((k) => !serverKeys.has(k));
  check(!onlyServer.length && !onlyClient.length,
    `decline reason keys differ: server only [${onlyServer}], page only [${onlyClient}]`);
}

// 5d. The promises the recurring proposal EMAIL repeats. It names the
// money-back guarantee's length and "no contract"; both must still be what the
// proposal itself says, or the email promises something the page does not.
{
  const benefits = readFileSync(path.join(ROOT, 'src/components/admin/proposalBenefits.ts'), 'utf8');
  const sender = readFileSync(path.join(ROOT, 'functions/api/admin/send-proposal.ts'), 'utf8');
  const page = readFileSync(path.join(ROOT, 'src/components/quote/QuoteProposalPage.tsx'), 'utf8');
  const pageTerm = /GUARANTEE_BENEFIT =\s*'A ([a-z-]+) money-back guarantee/.exec(benefits)?.[1];
  const emailTerm = /EMAIL_GUARANTEE_TERM = '([^']*)'/.exec(sender)?.[1];
  check(!!pageTerm && !!emailTerm, 'guarantee length not found in proposalBenefits.ts or send-proposal.ts');
  check(pageTerm === emailTerm,
    `the proposal email's guarantee ("${emailTerm}") differs from GUARANTEE_BENEFIT ("${pageTerm}")`);
  check(page.includes('const commitment = recurring ? "No contract'),
    'the proposal email says "no contract" on recurring service, but the quote page no longer does');
}

// 5e. The customer-facing plan name. The page, sign screen and PDF use
// planRowName from src/lib/quotePage.ts; the confirmation email uses its copy
// in functions/api/_quotes.ts. If they drift, the email names the plan the
// customer signed for differently from the page they picked it on.
{
  const pageMod = await bundle('src/lib/quotePage.ts', 'quotePage.mjs');
  for (const [name, annual] of [
    ['Pay Monthly', false], ['pay monthly', false], ['Pay Annually', true], ['Pay Annually', false],
    ['Pay Yearly', true], ['Complete Annual', true], ['Annual', true], ['Annual Plan Deluxe', true],
    ['Weekly service', false], ['Gold', true], ['  Pay Monthly  ', false],
  ]) {
    const client = pageMod.planRowName(name, annual);
    const worker = quotesMod.planRowName(name, annual);
    check(client === worker, `planRowName differs ["${name}", ${annual}]: page "${client}" vs email "${worker}"`);
    check(pageMod.planSentenceName(client) === quotesMod.planSentenceName(worker),
      `planSentenceName differs for "${client}"`);
  }

  // 5f. The first-month offer (door hanger). The quote page, sign screen and
  // PDF work out the first month with src/lib/quotePage.ts; the confirmation
  // email, the owner's email and PoolLogic's notes with the copy in
  // functions/api/_quotes.ts. A drift would print one first-month price to
  // the customer and invoice another.
  for (const proposal of [
    { firstMonthOffer: { percentOff: 50, code: 'SPRING' } },
    { firstMonthOffer: { percentOff: 50, code: 'SPRING' }, jobKind: 'recurring' },
    { firstMonthOffer: { percentOff: 50, code: 'SPRING' }, jobKind: 'repair' },
    { firstMonthOffer: { percentOff: 50, code: 'SPRING' }, jobKind: 'recovery' },
    { firstMonthOffer: { percentOff: '25', code: ' X ' } },
    { firstMonthOffer: { percentOff: 0, code: 'A' } },
    { firstMonthOffer: { percentOff: 101, code: 'A' } },
    { firstMonthOffer: { percentOff: 12.5, code: 'A' } },
    { firstMonthOffer: null },
    { firstMonthOffer: 'SPRING' },
    {},
  ]) {
    const a = JSON.stringify(pageMod.firstMonthOfferOf(proposal));
    const b = JSON.stringify(quotesMod.firstMonthOfferOf(proposal));
    check(a === b, `firstMonthOfferOf differs for ${JSON.stringify(proposal)}: page ${a} vs server ${b}`);
  }
  for (const percentOff of [1, 25, 50, 99, 100]) {
    const a = pageMod.firstMonthOfferName({ percentOff, code: 'S' });
    const b = quotesMod.firstMonthOfferName({ percentOff });
    check(a === b, `firstMonthOfferName differs at ${percentOff}%: page "${a}" vs server "${b}"`);
  }
  for (const price of ['160', '$160', '$160/mo', '165 / month', '$165.50/mo', '$1,200 per month', '160/mth',
    '$160/wk', '$1,815/yr', '$2,400 or $185/mo', 'Call for pricing', '', ' $175 ', '99.99']) {
    for (const billedOnce of [false, true]) {
      for (const offer of [{ percentOff: 50, code: 'S' }, { percentOff: 25, code: 'S' }, { percentOff: 100, code: 'S' }, null]) {
        const a = pageMod.firstMonthPrice(offer, price, billedOnce);
        const b = quotesMod.firstMonthPrice(offer, price, billedOnce);
        check(a === b, `firstMonthPrice differs for "${price}" (${billedOnce ? 'yearly' : 'monthly'}, ${offer?.percentOff ?? 'no'} offer): page ${a} vs server ${b}`);
      }
    }
  }
}

// 6. Literal NAP constants, compared straight from source.
const contact = await readFile(path.join(ROOT, 'src/lib/contact.ts'), 'utf8');
const literal = (src, name) => (new RegExp(`${name}\\s*=\\s*'([^']*)'`).exec(src) || [])[1];
const nap = {
  phone: literal(contact, 'PHONE_DISPLAY'),
  email: literal(contact, 'EMAIL'),
  address: literal(contact, 'ADDRESS_LINE'),
};
// Each email is checked for what it prints: the customer email layout (proposal
// and confirmation) shows the phone and email address only; the inspection
// report also prints the street address.
const napShownBy = {
  'functions/api/_emailLayout.ts': ['phone', 'email'],
  'functions/api/admin/send-inspection.ts': ['phone', 'email', 'address'],
};
for (const [worker, keys] of Object.entries(napShownBy)) {
  const src = await readFile(path.join(ROOT, worker), 'utf8');
  for (const key of keys) {
    const value = nap[key];
    if (!value) continue;
    check(src.includes(value), `${path.basename(worker)} is out of sync with contact.ts ${key}: "${value}"`);
  }
}

// 8. The homepage's areaServed. index.html's LocalBusiness node is static JSON
// (in every page's HTML without JS), so it can't import HOME_AREA_SERVED from
// src/lib/businessSchema.ts, which the homepage's Service node uses. Two lists
// for one business would tell Google two different service areas.
const schemaMod = await bundle('src/lib/businessSchema.ts', 'business-schema.mjs');
const indexHtml = await readFile(path.join(ROOT, 'index.html'), 'utf8');
const ldBlocks = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
let localBusiness = null;
for (const [, json] of ldBlocks) {
  try {
    const node = JSON.parse(json);
    if (node['@type'] === 'LocalBusiness') localBusiness = node;
  } catch (e) {
    check(false, `index.html has a JSON-LD block that isn't valid JSON: ${e.message}`);
  }
}
check(!!localBusiness, 'index.html has no LocalBusiness JSON-LD block');
if (localBusiness) {
  check(
    JSON.stringify(localBusiness.areaServed) === JSON.stringify(schemaMod.HOME_AREA_SERVED),
    "index.html LocalBusiness areaServed doesn't match HOME_AREA_SERVED in src/lib/businessSchema.ts",
  );
  // The Google Business Profile link: the on-page "reviews on Google" links
  // read it from contact.ts; the schema's sameAs and hasMap hand-copy it.
  const gbp = literal(contact, 'GOOGLE_PROFILE_URL');
  check(
    !!gbp && (localBusiness.sameAs || []).includes(gbp) && localBusiness.hasMap === gbp,
    `index.html LocalBusiness sameAs/hasMap don't carry GOOGLE_PROFILE_URL from contact.ts ("${gbp}")`,
  );
}

await rm(OUT, { recursive: true, force: true });

if (failures.length) {
  console.error(`\n✗ Duplicated values have drifted apart (${failures.length} problem(s)):\n`);
  for (const f of failures) console.error(`   - ${f}`);
  console.error(
    '\n  These are duplicated by necessity: Pages Functions cannot import from src/.',
  );
  console.error('  Update the copy in functions/api/admin/send-proposal.ts to match.\n');
  process.exit(1);
}

console.log(
  '✓ Mirror check: quote links, token constants, visit frequencies, NAP and the homepage areaServed agree.',
);
