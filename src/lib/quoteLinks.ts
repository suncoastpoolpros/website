/**
 * Quote links: the two URLs a customer can arrive on, and how to read one back.
 *
 *   /quote-1001-k7m2p9x    texted  — opens with the full breakdown, then pricing
 *   /approve-1001-k7m2p9x  emailed — opens straight on the plans
 *
 * Both carry the SAME secret. The leading word is a routing instruction, not a
 * credential — it only decides which screen the customer lands on first. They
 * differ by a word rather than by length or a marker character because two URLs
 * that differ by one character look identical at a glance, and pasting the wrong
 * one fails silently: the customer just lands on the wrong screen.
 *
 * Mirrored in functions/api/_quotes.ts (Pages Functions can't import from src/)
 * — the builders are checked against each other by scripts/check-mirrors.mjs.
 * The PARSER lives here only; nothing server-side reads a path.
 */

/** Crockford base32, lowercase — no i/l/o/u, so no 0/O or 1/l ambiguity. */
const TOKEN_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';
export const TOKEN_LENGTH = 7;

/** Whether a string is one of our short tokens (vs. a legacy 43-char one). */
export const isShortToken = (s: string): boolean =>
  s.length === TOKEN_LENGTH && [...s].every((c) => TOKEN_ALPHABET.includes(c));

/**
 * THE NUMBER IS ONLY ATTACHED TO A SHORT TOKEN. A legacy 43-character base64url
 * token can itself contain dashes and begin with digits, so "1000-kQ7-vZ2x…"
 * would be genuinely ambiguous — the parser could not tell the proposal number
 * from the start of the token, and would hand back a token that doesn't exist.
 * Legacy links simply carry no number, which costs nothing: they are a handful
 * of quotes that predate numbering, and the link still works.
 *
 * Together with the parser's rule (strip a leading number ONLY when exactly a
 * valid short token follows), this makes every shape unambiguous.
 */
const build = (origin: string, word: string, token: string, number?: number | null): string => {
  const n = Number(number);
  const prefix = Number.isInteger(n) && n > 0 && isShortToken(token) ? `${n}-` : '';
  return `${origin.replace(/\/$/, '')}/${word}-${prefix}${encodeURIComponent(token)}`;
};

/** The texting link. Both links open the same one-page quote. */
export const quoteUrl = (origin: string, token: string, number?: number | null): string =>
  build(origin, 'quote', token, number);

/** The emailed link. */
export const approveUrl = (origin: string, token: string, number?: number | null): string =>
  build(origin, 'approve', token, number);

/**
 * A commercial bid's view-only link (/bid-1015-k7m2p9x): the bid, readable on
 * any screen, and the full PDF to print and sign. Nothing on it accepts.
 */
export const bidUrl = (origin: string, token: string, number?: number | null): string =>
  build(origin, 'bid', token, number);

/**
 * Read a bid link back out of a path. Bids only ever had short tokens, so only
 * that shape is accepted (with or without the proposal number in front), and
 * like parseQuoteLink nothing outside the function is referenced.
 */
export const parseBidLink = (pathname: string): ParsedQuoteLink | null => {
  const m = /^\/bid-(?:\d+-)?([0123456789abcdefghjkmnpqrstvwxyz]{7})\/?$/i.exec(pathname);
  return m ? { token: m[1].toLowerCase() } : null;
};

export type ParsedQuoteLink = { token: string };

/**
 * Read a quote link back out of a URL.
 *
 * Handles all three shapes:
 *   /quote-1001-k7m2p9x
 *   /approve-1001-k7m2p9x
 *   /approve/?t=<token>     (legacy, and permanent: these are sitting in
 *                            inboxes and cannot be reissued)
 *
 * THE NUMBER IS ONLY STRIPPED WHEN WHAT FOLLOWS IS A VALID SHORT TOKEN. A legacy
 * base64url token can itself begin with digits and a dash ("123-aBc…"), and
 * blindly treating a leading number as the proposal number would silently
 * truncate it into a token that doesn't exist. Checking the shape of the
 * remainder disambiguates the two without guessing: a legacy token is 43
 * characters, so it can never be mistaken for the 7-character kind.
 *
 * SELF-CONTAINED ON PURPOSE: nothing outside this function is referenced. Its
 * source text is also inlined into the quote page's <head>, where it starts
 * the quote request before any script file has arrived (see quotePrefetch.ts),
 * and a function that leaned on a module constant would not survive that. So
 * the short-token test is written out here as a pattern: TOKEN_ALPHABET, exactly
 * TOKEN_LENGTH times. scripts/check-mirrors.mjs fails the build if the three
 * ever disagree.
 */
export const parseQuoteLink = (pathname: string, search: string): ParsedQuoteLink | null => {
  const short = /^[0123456789abcdefghjkmnpqrstvwxyz]{7}$/;
  const legacy = new URLSearchParams(search).get('t');
  if (legacy) return { token: legacy };

  const m = /^\/(?:quote|approve)-(.+?)\/?$/.exec(pathname);
  if (!m) return null;

  // decodeURIComponent throws on a malformed escape ("/quote-%"), and this runs
  // DURING RENDER: an uncaught throw would blank the page for anyone who
  // mangles a URL. The raw text simply lands on "we couldn't find that quote".
  let rest: string;
  try {
    rest = decodeURIComponent(m[1]);
  } catch {
    rest = m[1];
  }
  const numbered = /^(\d+)-(.+)$/.exec(rest);
  if (numbered && short.test(numbered[2].toLowerCase())) rest = numbered[2];

  // Short tokens are case-insensitive (someone retyping a texted link may hit
  // caps lock); legacy ones are base64url and case-SENSITIVE, so leave those.
  const token = short.test(rest.toLowerCase()) ? rest.toLowerCase() : rest;
  return token ? { token } : null;
};
