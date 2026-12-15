import React, { Suspense, useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { QuoteFromUrl, QuoteSheetProvider } from '@/components/QuoteSheet';
import { ChunkErrorBoundary, clearChunkReloadFlag } from '@/components/ChunkErrorBoundary';
import { initAnalytics, trackCallClick, trackPageView, trackTextClick } from '@/lib/analytics';
import { lazyRoute, type PreloadableComponent } from '@/lib/lazyRoute';
import { parseBidLink, parseQuoteLink } from '@/lib/quoteLinks';

// Routes are lazy-loaded so the homepage hydration only has to parse
// LandingPage code (~36 KB gz), not every page on the site. On real iPhone
// Safari the JS engine is much slower than V8 in throttled-Chromium tests;
// stuffing all 12 pages into one bundle made click handlers unresponsive
// for ~4 seconds after first paint while React parsed everything.
//
// To still feel instant on nav clicks, src/components/PreloadOnIntent wraps
// nav links and kicks off the chunk download on touchstart/mouseover, well
// before the click event fires. By the time the click completes, the chunk
// is usually already in cache.
//
// These use lazyRoute, NOT React.lazy: lazy() always suspends on its first
// render even when the module is cached, which meant Suspense rendered its null
// fallback during hydration of a PRERENDERED page, React saw a mismatch and
// discarded the whole server-rendered tree (#418). lazyRoute can be preloaded so
// the initial route renders synchronously — see src/lib/lazyRoute.ts and the
// preload call in src/main.tsx.
const BelleairBeachPage = lazyRoute(() => import('@/pages/BelleairBeachPage').then((m) => m.BelleairBeachPage));
const GulfportPage = lazyRoute(() => import('@/pages/GulfportPage').then((m) => m.GulfportPage));
const TreasureIslandPage = lazyRoute(() => import('@/pages/TreasureIslandPage').then((m) => m.TreasureIslandPage));
const StPeteBeachPage = lazyRoute(() => import('@/pages/StPeteBeachPage').then((m) => m.StPeteBeachPage));
const InYourAreaPage = lazyRoute(() => import('@/pages/DoorHangerPage').then((m) => m.InYourAreaPage));
const FreeFirstMonthPage = lazyRoute(() => import('@/pages/DoorHangerPage').then((m) => m.FreeFirstMonthPage));
const SnellIslePage = lazyRoute(() => import('@/pages/SnellIslePage').then((m) => m.SnellIslePage));
const SeminolePage = lazyRoute(() => import('@/pages/SeminolePage').then((m) => m.SeminolePage));
const LargoPage = lazyRoute(() => import('@/pages/LargoPage').then((m) => m.LargoPage));
const ClearwaterPage = lazyRoute(() => import('@/pages/ClearwaterPage').then((m) => m.ClearwaterPage));
const PalmHarborPage = lazyRoute(() => import('@/pages/PalmHarborPage').then((m) => m.PalmHarborPage));
const FaqPage = lazyRoute(() => import('@/pages/FaqPage').then((m) => m.FaqPage));
const HowItWorksPage = lazyRoute(() => import('@/pages/HowItWorksPage').then((m) => m.HowItWorksPage));
const ToolsPage = lazyRoute(() => import('@/pages/ToolsPage').then((m) => m.ToolsPage));
const PoolCarePage = lazyRoute(() => import('@/pages/PoolCarePage').then((m) => m.PoolCarePage));
const NitratesPage = lazyRoute(() => import('@/pages/NitratesPage').then((m) => m.NitratesPage));
const CloudyPoolWaterPage = lazyRoute(() => import('@/pages/CloudyPoolWaterPage').then((m) => m.CloudyPoolWaterPage));
const PoolSmellPage = lazyRoute(() => import('@/pages/PoolSmellPage').then((m) => m.PoolSmellPage));
const PoolServiceVsDiyPage = lazyRoute(() => import('@/pages/PoolServiceVsDiyPage').then((m) => m.PoolServiceVsDiyPage));
const CyanuricAcidPage = lazyRoute(() => import('@/pages/CyanuricAcidPage').then((m) => m.CyanuricAcidPage));
const GreenPoolPage = lazyRoute(() => import('@/pages/GreenPoolPage').then((m) => m.GreenPoolPage));
const StormCleanupPage = lazyRoute(() => import('@/pages/StormCleanupPage').then((m) => m.StormCleanupPage));
const GreenPoolRecoveryPage = lazyRoute(() => import('@/pages/GreenPoolRecoveryPage').then((m) => m.GreenPoolRecoveryPage));
const SaltwaterPoolServicePage = lazyRoute(() => import('@/pages/SaltwaterPoolServicePage').then((m) => m.SaltwaterPoolServicePage));
const WeeklyPoolServicePage = lazyRoute(() => import('@/pages/WeeklyPoolServicePage').then((m) => m.WeeklyPoolServicePage));
const PoolRepairPage = lazyRoute(() => import('@/pages/PoolRepairPage').then((m) => m.PoolRepairPage));
const CommercialPoolServicePage = lazyRoute(() => import('@/pages/CommercialPoolServicePage').then((m) => m.CommercialPoolServicePage));
const VacationRentalPoolServicePage = lazyRoute(() => import('@/pages/VacationRentalPoolServicePage').then((m) => m.VacationRentalPoolServicePage));
const HoaPoolServicePage = lazyRoute(() => import('@/pages/HoaPoolServicePage').then((m) => m.HoaPoolServicePage));
const RecreationTherapyPoolsPage = lazyRoute(() => import('@/pages/RecreationTherapyPoolsPage').then((m) => m.RecreationTherapyPoolsPage));
const ServicesPage = lazyRoute(() => import('@/pages/ServicesPage').then((m) => m.ServicesPage));
const HurricanePoolPrepPage = lazyRoute(() => import('@/pages/HurricanePoolPrepPage').then((m) => m.HurricanePoolPrepPage));
const VariableSpeedPumpsPage = lazyRoute(() => import('@/pages/VariableSpeedPumpsPage').then((m) => m.VariableSpeedPumpsPage));
const SaltWaterVsChlorinePage = lazyRoute(() => import('@/pages/SaltWaterVsChlorinePage').then((m) => m.SaltWaterVsChlorinePage));
const DrainPoolPage = lazyRoute(() => import('@/pages/DrainPoolPage').then((m) => m.DrainPoolPage));
const PoolVolumeCalculatorPage = lazyRoute(() => import('@/pages/PoolVolumeCalculatorPage').then((m) => m.PoolVolumeCalculatorPage));
const PoolHeatingCostCalculatorPage = lazyRoute(() => import('@/pages/PoolHeatingCostCalculatorPage').then((m) => m.PoolHeatingCostCalculatorPage));
const ContactPage = lazyRoute(() => import('@/pages/ContactPage').then((m) => m.ContactPage));
const SignupPage = lazyRoute(() => import('@/pages/SignupPage').then((m) => m.SignupPage));
const ServiceAgreementPage = lazyRoute(() => import('@/pages/ServiceAgreementPage').then((m) => m.ServiceAgreementPage));
const PrivacyPolicyPage = lazyRoute(() => import('@/pages/PrivacyPolicyPage').then((m) => m.PrivacyPolicyPage));
const PoolLandingPage = lazyRoute(() => import('@/pages/PoolLandingPage').then((m) => m.PoolLandingPage));
// Private admin proposal builder. Intentionally NOT in entry-server.tsx /
// PRERENDER_ROUTES — it's a client-only app route (no SEO, no static HTML), and
// it's Disallow-ed in robots.txt.
const AdminPage = lazyRoute(() => import('@/pages/AdminPage').then((m) => m.AdminPage));
const ApprovePage = lazyRoute(() => import('@/pages/ApprovePage').then((m) => m.ApprovePage));
const BidPage = lazyRoute(() => import('@/pages/BidPage').then((m) => m.BidPage));
const NotFoundPage = lazyRoute(() => import('@/pages/NotFoundPage').then((m) => m.NotFoundPage));

// On route change, jump to top (unless navigating to an in-page #anchor) and
// send a GA4 page_view (SPA nav isn't auto-tracked). Runs on the initial route
// too, so the first load is counted once.
const ScrollToTop = () => {
  const { pathname, hash, search } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => {
    /**
     * NEVER on a quote link. The token in /quote-1042-k7m2p9x is a CREDENTIAL —
     * it opens a customer's name, address, phone and pricing, and it can sign
     * their acceptance. page_path would carry it and page_location carries the
     * whole href, so a page_view would park live credentials in a third-party
     * analytics property, readable by anyone with access to it and outside our
     * control to revoke.
     *
     * This also covered the legacy ?t= form, where page_location leaked the
     * token even though page_path was only "/approve".
     *
     * These pages are one customer each and have no analytic value anyway, so
     * there is nothing to trade off — they are simply not tracked. A
     * commercial bid's view-only link (/bid-…) is the same: its token opens
     * a property's bid.
     */
    if (parseQuoteLink(pathname, search) || parseBidLink(pathname)) return;
    trackPageView(pathname + (hash || ''));
  }, [pathname, hash, search]);
  return null;
};

// Phone-width detection. Starts false to match the prerendered HTML + first
// client render (no `window` during prerender), then flips after mount.
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isMobile;
};

// Rendered INSIDE the route Suspense boundary: its effect runs only when the
// boundary commits real content (the lazy route resolved and mounted), never
// while the fallback is up. Clearing the one-shot from App's own effect was a
// RELOAD LOOP: App commits — and cleared the flag — even while the route chunk
// was still failing, so every failed load re-armed the boundary's reload.
const ChunkReloadReset = () => {
  useEffect(() => {
    clearChunkReloadFlag();
  }, []);
  return null;
};

/** Path -> component, for preloading the initial route before hydration (see
 *  src/main.tsx). Keys MUST match the <Route path> values below. */
export const ROUTE_COMPONENTS: Record<string, PreloadableComponent> = {
  '/': PoolLandingPage,
  '/belleair-beach-fl': BelleairBeachPage,
  '/gulfport-fl': GulfportPage,
  '/treasure-island-fl': TreasureIslandPage,
  '/st-pete-beach-fl': StPeteBeachPage,
  '/in-your-area': InYourAreaPage,
  '/free-first-month': FreeFirstMonthPage,
  '/snell-isle-fl': SnellIslePage,
  '/seminole-fl': SeminolePage,
  '/largo-fl': LargoPage,
  '/clearwater-fl': ClearwaterPage,
  '/palm-harbor-fl': PalmHarborPage,
  '/faq': FaqPage,
  '/how-it-works': HowItWorksPage,
  '/pool-care': PoolCarePage,
  '/pool-care/nitrates': NitratesPage,
  '/pool-care/cloudy-pool-water': CloudyPoolWaterPage,
  '/pool-care/pool-smells-like-chlorine': PoolSmellPage,
  '/pool-care/pool-service-vs-diy': PoolServiceVsDiyPage,
  '/pool-care/cyanuric-acid': CyanuricAcidPage,
  '/pool-care/green-pool': GreenPoolPage,
  '/pool-care/hurricane-pool-prep': HurricanePoolPrepPage,
  '/services': ServicesPage,
  '/services/storm-cleanup': StormCleanupPage,
  '/services/green-pool-cleanup': GreenPoolRecoveryPage,
  '/services/saltwater-pool-service': SaltwaterPoolServicePage,
  '/services/weekly-pool-service': WeeklyPoolServicePage,
  '/services/pool-repair': PoolRepairPage,
  '/services/commercial-pool-service': CommercialPoolServicePage,
  '/services/vacation-rental-pool-service': VacationRentalPoolServicePage,
  '/services/hoa-pool-service': HoaPoolServicePage,
  '/services/recreation-therapy-pools': RecreationTherapyPoolsPage,
  '/pool-care/variable-speed-pumps': VariableSpeedPumpsPage,
  '/pool-care/salt-water-vs-chlorine': SaltWaterVsChlorinePage,
  '/pool-care/how-to-drain-a-pool': DrainPoolPage,
  '/tools': ToolsPage,
  '/tools/pool-volume-calculator': PoolVolumeCalculatorPage,
  '/tools/pool-heating-cost-calculator': PoolHeatingCostCalculatorPage,
  '/contact': ContactPage,
  '/signup': SignupPage,
  '/service-agreement': ServiceAgreementPage,
  '/privacy-policy': PrivacyPolicyPage,
  '/admin': AdminPage,
  '/approve': ApprovePage,
  '/bid': BidPage,
};

/**
 * The catch-all, which is also how quote links resolve.
 *
 * /quote-1042-k7m2p9x and /approve-1042-k7m2p9x are rewritten to the
 * prerendered approve page by public/_redirects — but the URL in the bar stays
 * as it was, and React Router still has to decide what to render for it. It
 * cannot be a route: partial-segment params ("/quote-:slug") were removed in
 * React Router v6 and are still unsupported in v7, and there can be no static
 * route per quote. Without this the client would render the 404 page over
 * server-rendered approve-page HTML — a hydration mismatch (React #418) that
 * blanks the page a customer was sent.
 *
 * Everything that ISN'T a quote link still gets the real 404, so the soft-404
 * problem public/_redirects warns about stays solved.
 */
const QuoteLinkOrNotFound = () => {
  const { pathname, search } = useLocation();
  // A commercial bid's view-only link (/bid-1015-k7m2p9x) resolves the same
  // way, rewritten to the prerendered /bid/ page.
  if (parseBidLink(pathname)) return <BidPage />;
  return parseQuoteLink(pathname, search) ? <ApprovePage /> : <NotFoundPage />;
};

/** Preload the chunk the catch-all above will render for an unmatched path, so
 *  a cold visit to dist/404.html (or a rewritten quote or bid link) hydrates
 *  without a Suspense fallback mismatch. Used by src/main.tsx. */
export const preloadCatchAll = () =>
  parseBidLink(window.location.pathname)
    ? BidPage.preload()
    : parseQuoteLink(window.location.pathname, window.location.search)
      ? ApprovePage.preload()
      : NotFoundPage.preload();

export default function App() {
  const isMobile = useIsMobile();

  // Load GA4 only on the first real user interaction (scroll/tap/key/pointer).
  // gtag.js is ~154 KiB (72 KiB of it unused) of third-party JS we can't
  // tree-shake, so the goal is to keep it out of the page-load window entirely.
  // Loading on interaction does that: a Lighthouse/lab run never interacts, so
  // gtag never loads during the audit and stops counting against the score —
  // while real users (who essentially always scroll or tap on mobile) are still
  // tracked. Trade-off: a zero-interaction bounce won't register a page_view.
  // Listeners are { once } + self-removing so this fires exactly one time.
  useEffect(() => {
    // A Google Ads click lands with a click ID in the URL, which Ads only reads
    // when the tag loads. Load at once for those visitors, so a quick click
    // through to another page can't lose the attribution.
    if (/[?&](gclid|gbraid|wbraid)=/.test(window.location.search)) {
      initAnalytics();
      return;
    }
    let fired = false;
    const events = ['pointerdown', 'touchstart', 'keydown', 'scroll'] as const;
    const onFirstInteraction = () => {
      if (fired) return;
      fired = true;
      events.forEach((evt) => window.removeEventListener(evt, onFirstInteraction));
      // Defer gtag injection well clear of this interaction's UI. Calling
      // initAnalytics() inline ran ~200ms of gtag.js parse/exec on the very tap
      // that opens the nav drawer (the first interaction is often the
      // hamburger), freezing the main thread so the drawer lagged on open —
      // invisible to the lab because analytics only runs on the prod hostname.
      //
      // requestIdleCallback alone wasn't enough: the drawer slide runs on the
      // compositor, so the main thread goes idle almost immediately and rIC
      // fired gtag back into the ~300ms animation window (traced: a 59ms task at
      // 239ms). So we first wait out the open animation with a timeout, THEN
      // load at the next idle. ~200ms later analytics is fine for a marketing
      // site; a frozen menu is not.
      const loadAnalytics = () => {
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(() => initAnalytics(), { timeout: 2000 });
        } else {
          initAnalytics();
        }
      };
      window.setTimeout(loadAnalytics, 1200);
    };
    events.forEach((evt) =>
      window.addEventListener(evt, onFirstInteraction, { once: true, passive: true }),
    );
    return () => events.forEach((evt) => window.removeEventListener(evt, onFirstInteraction));
  }, []);

  // Phone calls and texts: one delegated listener covers every tel: and sms:
  // link on the site (header, hero "or call", footer, city pages, sticky bars,
  // the quote popup's "Open my messages") without wiring each one, and it is
  // live from the first paint, so a visitor's very first tap counts. Capture
  // phase, so it runs before the link opens the dialer or Messages, and a link
  // whose own handler stops the event still registers. Both send the Google
  // Ads call conversion. Where it was tapped comes from the nearest data-cta
  // (the location pages mark hero, sticky bar and FAQ), else header or footer.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href^="tel:"], a[href^="sms:"]');
      if (!link) return;
      const location =
        link.closest<HTMLElement>('[data-cta]')?.dataset.cta ??
        (link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : undefined);
      if (link.getAttribute('href')?.startsWith('sms:')) trackTextClick({ location });
      else trackCallClick({ location });
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  return (
    <QuoteSheetProvider>
      <ScrollToTop />
      {/* On mobile, strip all JS-driven page animations (reducedMotion="always"
          → every <m.*> renders at its final visible state). This kills the
          scroll-reveal / entrance motion that caused jank on real iPhones. The
          QuoteSheet popup is rendered by QuoteSheetProvider OUTSIDE this config,
          so its open/close animation is preserved; the Navbar drawer re-enables
          motion via its own nested MotionConfig. The .belleair/.treasure-page +
          global force-visible CSS keeps content shown regardless of hydration. */}
      <MotionConfig reducedMotion={isMobile ? 'always' : 'never'}>
      {/* fallback={null} so the current page stays visible during the brief
          chunk-load gap on slow connections, instead of flashing a blank div.
          ChunkErrorBoundary catches a lazy import that FAILS (e.g. a stale chunk
          after a deploy) and hard-reloads once, so a footer/nav link tap can't
          leave the user on a permanent blank page (was reproducible on iOS). */}
      <ChunkErrorBoundary>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<PoolLandingPage />} />
          <Route path="/belleair-beach-fl" element={<BelleairBeachPage />} />
          <Route path="/gulfport-fl" element={<GulfportPage />} />
          <Route path="/treasure-island-fl" element={<TreasureIslandPage />} />
          <Route path="/st-pete-beach-fl" element={<StPeteBeachPage />} />
          <Route path="/in-your-area" element={<InYourAreaPage />} />
          <Route path="/free-first-month" element={<FreeFirstMonthPage />} />
          <Route path="/snell-isle-fl" element={<SnellIslePage />} />
          <Route path="/seminole-fl" element={<SeminolePage />} />
          <Route path="/largo-fl" element={<LargoPage />} />
          <Route path="/clearwater-fl" element={<ClearwaterPage />} />
          <Route path="/palm-harbor-fl" element={<PalmHarborPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/pool-care" element={<PoolCarePage />} />
          <Route path="/pool-care/nitrates" element={<NitratesPage />} />
          <Route path="/pool-care/cloudy-pool-water" element={<CloudyPoolWaterPage />} />
          <Route path="/pool-care/pool-smells-like-chlorine" element={<PoolSmellPage />} />
          <Route path="/pool-care/pool-service-vs-diy" element={<PoolServiceVsDiyPage />} />
          <Route path="/pool-care/cyanuric-acid" element={<CyanuricAcidPage />} />
          <Route path="/pool-care/green-pool" element={<GreenPoolPage />} />
          <Route path="/pool-care/hurricane-pool-prep" element={<HurricanePoolPrepPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/storm-cleanup" element={<StormCleanupPage />} />
          <Route path="/services/green-pool-cleanup" element={<GreenPoolRecoveryPage />} />
          <Route path="/services/saltwater-pool-service" element={<SaltwaterPoolServicePage />} />
          <Route path="/services/weekly-pool-service" element={<WeeklyPoolServicePage />} />
          <Route path="/services/pool-repair" element={<PoolRepairPage />} />
          <Route path="/services/commercial-pool-service" element={<CommercialPoolServicePage />} />
          <Route path="/services/vacation-rental-pool-service" element={<VacationRentalPoolServicePage />} />
          <Route path="/services/hoa-pool-service" element={<HoaPoolServicePage />} />
          <Route path="/services/recreation-therapy-pools" element={<RecreationTherapyPoolsPage />} />
          <Route path="/pool-care/variable-speed-pumps" element={<VariableSpeedPumpsPage />} />
          <Route path="/pool-care/salt-water-vs-chlorine" element={<SaltWaterVsChlorinePage />} />
          <Route path="/pool-care/how-to-drain-a-pool" element={<DrainPoolPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/tools/pool-volume-calculator" element={<PoolVolumeCalculatorPage />} />
          <Route path="/tools/pool-heating-cost-calculator" element={<PoolHeatingCostCalculatorPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/service-agreement" element={<ServiceAgreementPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/approve" element={<ApprovePage />} />
          <Route path="/bid" element={<BidPage />} />
          {/* Catch-all 404 — must be last. */}
          <Route path="*" element={<QuoteLinkOrNotFound />} />
        </Routes>
        <ChunkReloadReset />
        {/* ?quote in the URL (Google Ads final URLs) opens the quote popup
            once. Here, after the page in the same Suspense boundary, so the
            page's own popup exists by the time it decides. */}
        <QuoteFromUrl />
      </Suspense>
      </ChunkErrorBoundary>
      </MotionConfig>
    </QuoteSheetProvider>
  );
}
