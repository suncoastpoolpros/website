// Server entry for static prerendering. Used only at build time
// (scripts/prerender.mjs) to walk each public route and emit a fully-rendered
// dist/<route>/index.html. The client entry (main.tsx + App.tsx) eagerly
// imports every page too, so SSR and CSR produce matching DOM during hydrate.
//
// Why no React.lazy() anywhere: renderToString is synchronous and bails on
// Suspense, swapping in the fallback. So nothing here may SUSPEND — every page
// is imported eagerly below.
//
// There IS a <Suspense> boundary in the tree, though, and it must stay: the
// client (App.tsx) wraps its routes in one, React represents a boundary in the
// HTML with comment markers, and a tree that has the boundary hydrating over
// HTML that lacks it is a structural mismatch — this was the minified #418 the
// site threw on EVERY route, which made React discard the whole prerendered DOM.
// A boundary whose children never suspend renders them inline and simply emits
// the markers, so this is safe and is what makes the two trees line up. (Verify
// after any change here: no `<template data-msg="Switched to client rendering"`
// in dist, and `<!--$-->` present.)
// Ref: https://react.dev/reference/react-dom/server/renderToString

import { Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter, Routes, Route } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { QuoteSheetProvider } from '@/components/QuoteSheet';
import { resetSsrMeta, readSsrMeta } from '@/lib/serverMeta';

// Eager imports — no lazy() here.
import { BelleairBeachPage } from '@/pages/BelleairBeachPage';
import { GulfportPage } from '@/pages/GulfportPage';
import { TreasureIslandPage } from '@/pages/TreasureIslandPage';
import { StPeteBeachPage } from '@/pages/StPeteBeachPage';
import { FreeFirstMonthPage, InYourAreaPage } from '@/pages/DoorHangerPage';
import { SnellIslePage } from '@/pages/SnellIslePage';
import { SeminolePage } from '@/pages/SeminolePage';
import { LargoPage } from '@/pages/LargoPage';
import { ClearwaterPage } from '@/pages/ClearwaterPage';
import { PalmHarborPage } from '@/pages/PalmHarborPage';
import { FaqPage } from '@/pages/FaqPage';
import { HowItWorksPage } from '@/pages/HowItWorksPage';
import { ToolsPage } from '@/pages/ToolsPage';
import { PoolCarePage } from '@/pages/PoolCarePage';
import { NitratesPage } from '@/pages/NitratesPage';
import { CloudyPoolWaterPage } from '@/pages/CloudyPoolWaterPage';
import { PoolSmellPage } from '@/pages/PoolSmellPage';
import { PoolServiceVsDiyPage } from '@/pages/PoolServiceVsDiyPage';
import { CyanuricAcidPage } from '@/pages/CyanuricAcidPage';
import { GreenPoolPage } from '@/pages/GreenPoolPage';
import { StormCleanupPage } from '@/pages/StormCleanupPage';
import { GreenPoolRecoveryPage } from '@/pages/GreenPoolRecoveryPage';
import { SaltwaterPoolServicePage } from '@/pages/SaltwaterPoolServicePage';
import { WeeklyPoolServicePage } from '@/pages/WeeklyPoolServicePage';
import { PoolRepairPage } from '@/pages/PoolRepairPage';
import { CommercialPoolServicePage } from '@/pages/CommercialPoolServicePage';
import { VacationRentalPoolServicePage } from '@/pages/VacationRentalPoolServicePage';
import { HoaPoolServicePage } from '@/pages/HoaPoolServicePage';
import { RecreationTherapyPoolsPage } from '@/pages/RecreationTherapyPoolsPage';
import { ServicesPage } from '@/pages/ServicesPage';
import { HurricanePoolPrepPage } from '@/pages/HurricanePoolPrepPage';
import { VariableSpeedPumpsPage } from '@/pages/VariableSpeedPumpsPage';
import { SaltWaterVsChlorinePage } from '@/pages/SaltWaterVsChlorinePage';
import { DrainPoolPage } from '@/pages/DrainPoolPage';
import { PoolVolumeCalculatorPage } from '@/pages/PoolVolumeCalculatorPage';
import { PoolHeatingCostCalculatorPage } from '@/pages/PoolHeatingCostCalculatorPage';
import { ContactPage } from '@/pages/ContactPage';
import { SignupPage } from '@/pages/SignupPage';
import { ServiceAgreementPage } from '@/pages/ServiceAgreementPage';
import { PrivacyPolicyPage } from '@/pages/PrivacyPolicyPage';
import { PoolLandingPage } from '@/pages/PoolLandingPage';
import { AdminPage } from '@/pages/AdminPage';
import { ApprovePage } from '@/pages/ApprovePage';
import { BidPage } from '@/pages/BidPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Routes to prerender. Marketing pages benefit most from static HTML for SEO
// and instant first paint; the calculator and signup are heavily interactive
// (kept SPA-only — they're still rendered, but their main value is post-mount).
// Keep this in sync with App.tsx's route table.
export const PRERENDER_ROUTES = [
  '/',
  '/belleair-beach-fl',
  '/gulfport-fl',
  '/treasure-island-fl',
  '/st-pete-beach-fl',
  // The door hanger campaigns' pages (noindex, so not in the sitemap).
  '/in-your-area',
  '/free-first-month',
  '/snell-isle-fl',
  '/seminole-fl',
  '/largo-fl',
  '/clearwater-fl',
  '/palm-harbor-fl',
  '/faq',
  '/how-it-works',
  '/pool-care',
  '/pool-care/nitrates',
  '/pool-care/cloudy-pool-water',
  '/pool-care/pool-smells-like-chlorine',
  '/pool-care/pool-service-vs-diy',
  '/pool-care/cyanuric-acid',
  '/pool-care/green-pool',
  '/pool-care/hurricane-pool-prep',
  '/pool-care/variable-speed-pumps',
  '/pool-care/salt-water-vs-chlorine',
  '/pool-care/how-to-drain-a-pool',
  '/services',
  '/services/storm-cleanup',
  '/services/green-pool-cleanup',
  '/services/saltwater-pool-service',
  '/services/weekly-pool-service',
  '/services/pool-repair',
  '/services/commercial-pool-service',
  '/services/vacation-rental-pool-service',
  '/services/hoa-pool-service',
  '/services/recreation-therapy-pools',
  '/tools',
  '/tools/pool-volume-calculator',
  '/tools/pool-heating-cost-calculator',
  '/contact',
  '/signup',
  '/service-agreement',
  '/privacy-policy',
  // /admin is prerendered for ROUTING reasons, not SEO. Cloudflare Pages needs a
  // real file at the path: rewriting to /index.html in _redirects doesn't work
  // (Pages canonicalises /index.html → / and turns the rewrite into a 308), and
  // the old `/*` SPA catch-all that used to cover it made every nonexistent URL
  // return 200 — a soft 404. It stays out of search via noindex (usePageMeta)
  // plus a robots.txt Disallow, and out of the sitemap automatically because the
  // generator skips noindex routes. The HTML it emits is just the auth spinner.
  '/admin',
  // Reached from an emailed link carrying ?t=<token>. Prerendered like every
  // other route — the SPA catch-all is gone, so an unlisted path 404s. The
  // token lives in the query string precisely so this can stay a static file;
  // usePageMeta marks it noindex.
  '/approve',
  // A commercial bid's view-only link (/bid-1015-k7m2p9x) is rewritten here
  // by public/_redirects; the page reads the token from the path. noindex.
  '/bid',
];

// Rendered by scripts/prerender.mjs into dist/404.html (NOT into a route folder,
// and not into the sitemap). Any path that matches no route above falls to the
// catch-all below, so this just has to be one that never will.
export const NOT_FOUND_ROUTE = '/__not-found__';

/**
 * The few lines that start the quote request from the quote page's <head>,
 * and the route they belong on. prerender.mjs inlines them there.
 */
export { quotePrefetchScript } from '@/lib/quotePrefetch';
export const QUOTE_ROUTE = '/approve';

const Routing = () => (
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
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

/**
 * Render a single route to an HTML body string, plus any meta the page declared
 * via usePageMeta (collected synchronously during render via the serverMeta
 * singleton). Caller is responsible for splicing both into the HTML template.
 */
export function render(url: string) {
  resetSsrMeta();
  const html = renderToString(
    <StaticRouter location={url}>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          <QuoteSheetProvider>
            {/* Mirrors App.tsx's boundary exactly, fallback included. */}
            <Suspense fallback={null}>
              <Routing />
            </Suspense>
          </QuoteSheetProvider>
        </LazyMotion>
      </MotionConfig>
    </StaticRouter>
  );
  return { html, meta: readSsrMeta() };
}
