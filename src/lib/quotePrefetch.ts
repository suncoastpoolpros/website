/**
 * Start the quote request before the page's scripts have arrived.
 *
 * A customer opening a quote link used to wait for three things in a row: the
 * site's scripts, then the quote page's own script, and only then the request
 * for their quote. On a phone that put the quote itself last in a chain over a
 * second long. Now a few lines inlined in the page's <head> read the link and
 * ask for the quote straight away, so it travels alongside the scripts instead
 * of after them; by the time the page can draw, the answer is usually there.
 *
 * ONE REQUEST, NOT TWO. Opening a quote is recorded as a customer view, so the
 * page must take the head's request rather than make its own (takeQuotePrefetch
 * hands it over once). It only falls back to its own request when there is
 * none to take: local development, or an in-app visit from another page.
 */
import { parseQuoteLink } from './quoteLinks';

export type QuoteFetchResult = { ok: boolean; status: number; data: unknown };

declare global {
  interface Window {
    __scppQuote?: { token: string; result: Promise<QuoteFetchResult> };
  }
}

/**
 * Ask the server for a quote. Resolves with the status and the parsed body for
 * any answer, and rejects only when there was no answer (offline, dropped).
 *
 * Self-contained and written with plain .then chains: like parseQuoteLink, its
 * source text is inlined into the head, so it may reference nothing but browser
 * globals and must not need a compiler's helper functions.
 */
export const fetchQuote = (token: string): Promise<QuoteFetchResult> =>
  fetch('/api/quote/' + encodeURIComponent(token)).then((res) =>
    res
      .json()
      .catch(() => ({}))
      .then((data: unknown) => ({ ok: res.ok, status: res.status, data })),
  );

/** The head's few lines. Also self-contained; its two helpers are passed in. */
const startQuotePrefetch = (
  parse: typeof parseQuoteLink,
  load: typeof fetchQuote,
): void => {
  try {
    const link = parse(location.pathname, location.search);
    if (!link || !link.token) return;
    const result = load(link.token);
    // A failure is the page's to handle (it retries); this only stops the
    // browser reporting a rejection nobody was listening to yet.
    result.catch(() => {});
    window.__scppQuote = { token: link.token, result };
  } catch {
    /* the page makes its own request */
  }
};

/**
 * The inline script, as text. Built from the very functions the app runs, so
 * the head can never read a link differently from the page. prerender.mjs
 * test-runs it against real link shapes before writing it into the HTML.
 */
export const quotePrefetchScript = (): string =>
  `(${startQuotePrefetch.toString()})(${parseQuoteLink.toString()},${fetchQuote.toString()})`;

/** The request the head already started for this token, handed over once. */
export const takeQuotePrefetch = (token: string): Promise<QuoteFetchResult> | null => {
  if (typeof window === 'undefined') return null;
  const started = window.__scppQuote;
  window.__scppQuote = undefined;
  return started && started.token === token ? started.result : null;
};
