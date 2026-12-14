// Google Analytics 4 — loaded deferred so it never touches the critical render
// chain (CLAUDE.md: defer third-party scripts; nothing render-blocking). The
// gtag script is injected async AFTER mount.
//
// The Measurement ID is NOT secret (it ships in the client bundle and is
// visible in page source), so it's hardcoded as the default rather than
// requiring a build-time env var — VITE_GA_ID can still override it. To avoid
// polluting the property with dev/preview traffic, analytics only activates on
// the production hostname (see initAnalytics).
//
// What we track:
//   - page_view on every SPA route change (GA4 won't see client-side nav on its
//     own, so we send it manually — send_page_view is off in config)
//   - generate_lead when a quote/signup form submits successfully
//   - a Google Ads conversion (AW-18605160584) alongside generate_lead on every
//     successful quote request (trackQuoteConversion)
//   - a Google Ads call conversion plus GA4 phone_click on every tel: tap
//     (trackCallClick, from one delegated listener in App.tsx)
//   - the same Google Ads call conversion plus GA4 contact (method: sms) on
//     every sms: tap ("Text us", the popup's "Open my messages"...), from the
//     same listener (trackTextClick). Phone taps are phone_click only, not
//     contact as well.

const GA_ID = (import.meta.env.VITE_GA_ID as string | undefined) || 'G-X5B7LL8BSV';
// Google Ads, the second destination on the same gtag.js (one Google tag per
// page). Not secret either.
const ADS_ID = 'AW-18605160584';
const ADS_QUOTE_CONVERSION = `${ADS_ID}/A7dKCJK808IdEIjx0KdF`;

/** The label of the Google Ads conversion action for calls from the site. */
export const CALL_LABEL = 'oyJ5CIjatMMdEIjx0KdF';
const ADS_CALL_CONVERSION = `${ADS_ID}/${CALL_LABEL}`;

/**
 * Pages where a tel: tap is not a prospect calling us: the admin (its phone
 * links are customers' numbers) and quote links (no tracking at all there; see
 * initAnalytics).
 */
const NOT_A_CALL_TO_US = /^\/(admin(\/|$)|quote[-/]|approve[-/]|bid[-/])/;

// Only send data from the live site — never localhost, the dev server, or
// *.pages.dev preview deploys.
const PROD_HOSTS = ['suncoastpoolpros.com', 'www.suncoastpoolpros.com'];

let initialized = false;

/** Inject gtag.js (async) and configure GA4. Safe to call more than once. */
export function initAnalytics(): void {
  if (initialized || !GA_ID || typeof window === 'undefined') return;
  if (!PROD_HOSTS.includes(window.location.hostname)) return;
  /**
   * Not on a quote link. gtag is never loaded on a page whose URL is a
   * credential — see the note in ScrollToTop (src/App.tsx). Skipping
   * trackPageView alone would not be enough: this function ends by sending a
   * page_view of its own, and page_location carries the full href.
   *
   * Matched on the path prefix rather than by importing the parser, so this
   * file stays dependency-free and cannot be defeated by a parse edge case.
   */
  // A commercial bid's view-only link (/bid-…) carries a token the same way.
  if (/^\/(quote|approve|bid)[-/]/.test(window.location.pathname)) return;
  initialized = true;

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  // gtag must push the `arguments` object itself (not a rest array) for GA to
  // parse it — this mirrors Google's canonical snippet exactly.
  function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  }
  window.gtag = gtag as Gtag;
  window.gtag('js', new Date());
  // send_page_view:false — this is an SPA, so we emit page_view manually on each
  // route change (see trackPageView) to avoid missing or double-counting.
  window.gtag('config', GA_ID, { send_page_view: false });
  // Ads reads the click ID (gclid/gbraid/wbraid) from the URL here, so an ad
  // click must load this before the visitor navigates (see App.tsx).
  window.gtag('config', ADS_ID);

  // Because gtag now loads lazily (on first interaction), the page_view that
  // ScrollToTop fired on mount happened before gtag existed and was dropped.
  // Emit the current page's view here so the landing page is still counted;
  // subsequent SPA route changes are covered by trackPageView as before.
  trackPageView(window.location.pathname + window.location.hash);

  // sms: taps are counted by trackTextClick, from App.tsx's delegated
  // listener. It used to be a listener added here, which only existed once
  // gtag had loaded, so a text tapped before that was never counted.
}

/** Manual SPA page_view. Called on every route change. */
export function trackPageView(path: string): void {
  if (!GA_ID || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

/** Generic event helper (used for generate_lead, contact, etc.). */
export function trackEvent(name: string, params?: Record<string, unknown>): void {
  if (!GA_ID || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', name, params ?? {});
}

/**
 * The Google Ads conversion for a successful quote request. Call it once, right
 * where generate_lead fires (after the server confirms the lead), never on a
 * click, a validation failure or the honeypot path.
 *
 * A visitor who submits before the deferred load has run still counts:
 * initAnalytics() defines dataLayer and the gtag() stub at once (it is a no-op
 * if already loaded, off the live domain, or on a quote link), so the event is
 * queued and sent when gtag.js arrives. Tracking can never break a form.
 */
export function trackQuoteConversion(): void {
  try {
    initAnalytics();
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'conversion', { send_to: ADS_QUOTE_CONVERSION, value: 1.0, currency: 'USD' });
  } catch {
    // Blocked or broken tag: the lead is already sent; nothing to do.
  }
}

/**
 * A tap on a phone link: the Google Ads call conversion and GA4's phone_click.
 * Called from one delegated click listener in App.tsx, so every tel: link
 * site-wide counts without wiring each one.
 *
 * Like trackQuoteConversion, it starts analytics itself: the listener is live
 * from the first paint, but gtag loads on first interaction (deferred ~1.2s),
 * and a visitor who lands from an ad and taps Call at once must still count.
 * The events queue in dataLayer and go out when gtag.js arrives; a tel: tap
 * opens the dialer and leaves the page in place. Never throws.
 */
export function trackCallClick(details: { location?: string } = {}): void {
  try {
    if (typeof window === 'undefined' || NOT_A_CALL_TO_US.test(window.location.pathname)) return;
    initAnalytics();
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'conversion', { send_to: ADS_CALL_CONVERSION });
    window.gtag('event', 'phone_click', details.location ? { location: details.location } : {});
  } catch {
    // Blocked or broken tag: the call goes through regardless.
  }
}

/**
 * A tap on a text link (any sms: link: "Text us", the quote popup's "Open my
 * messages"): the same Google Ads conversion as a call (ADS_CALL_CONVERSION),
 * and GA4's contact (method: sms). Called from App.tsx's delegated click
 * listener in the capture phase, so it runs before the link's default action
 * opens Messages, and it starts analytics itself, as trackCallClick does.
 * An sms: link leaves the page in place, so anything still queued for a
 * gtag.js that hasn't arrived yet goes out when it does. Never throws.
 */
export function trackTextClick(details: { location?: string } = {}): void {
  try {
    if (typeof window === 'undefined' || NOT_A_CALL_TO_US.test(window.location.pathname)) return;
    initAnalytics();
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'conversion', { send_to: ADS_CALL_CONVERSION });
    window.gtag('event', 'contact', details.location ? { method: 'sms', location: details.location } : { method: 'sms' });
  } catch {
    // Blocked or broken tag: the text goes through regardless.
  }
}

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}
