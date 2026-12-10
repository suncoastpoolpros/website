import React from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { HOME_AREA_SERVED, serviceSchema, webSiteSchema } from '@/lib/businessSchema';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';
import { PHONE_DISPLAY, PHONE_HREF, SMS_QUOTE_HREF } from '@/lib/contact';
import { Container, QuoteButton } from '@/components/landing/sectionKit';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { VisitReportCard } from '@/components/landing/VisitReportCard';
import { LANDING_FAQS, LandingBelowFold } from '@/components/landing/LandingBelowFold';
import { Footer } from '@/components/Footer';
import { LandingQuoteSheetProvider } from '@/components/landing/LandingQuoteSheet';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';

/*
 * The homepage (served at /). Its own light look (the sc-* logo tokens in
 * index.css), its own header and the site-wide footer.
 *
 * The hero calls out the audience, promises the outcome, makes it believable
 * (guarantee + proof of every visit) and makes starting effortless: one
 * button, which opens the 3-option quote popup. No address field first.
 *
 * Radius scale: 12px photo and cards · 14px the report card · 10px buttons,
 * tiles. Spacing on the 8-point grid.
 *
 * Don't add numbers, reviews or claims beyond the ones already here.
 */

// Phones and tablets: three centred columns split by hairlines. Desktop: one
// row, each item's divider drawn by its ::before, 10px into its 20px padding.
const trustItem =
  'relative flex flex-col items-center gap-1 px-1.5 text-center lg:flex-row lg:gap-1.5 lg:whitespace-nowrap lg:px-0 lg:pl-5 lg:text-left lg:first:pl-0 lg:before:absolute lg:before:left-2.5 lg:before:top-1/2 lg:before:h-4 lg:before:w-px lg:before:-translate-y-1/2 lg:before:bg-sc-navy/15 lg:first:before:hidden';

// No underline at rest, one on hover.
const quietLink = 'underline-offset-[3px] hover:underline';
// A one-word link in 13px text, padded out to a 24 x 24px tap target without
// changing the line's height.
const smallTarget = 'inline-block min-w-6 -my-[3px] py-[3px] text-center';

// ── Photo + visit report ────────────────────────────────────────────────────

// A waterfront pool and spa under palms (supplied by the owner). To replace
// it, add files under NEW names (immutable image caching).
//
// The photo is the page's LCP element. Every width is an AVIF (first choice)
// and a WebP, made from the 1120px original at AVIF quality 50 / WebP 60 (the
// phone's 720 is 59 / 69 KiB, about the old 800 WebP's fidelity at its size).
// `sizes` is the slot's real width: the content width on phones (16px
// gutters), 560px from there up to 1023px, then the desktop column
// (420 to 496px, see the Hero grid). Phones choose from 480 to 800 only, so a
// 3x screen tops out at the 800 and never pulls the 1120. The head preloads
// the AVIF the phone or wider screen will pick (HERO_PRELOAD, built from the
// same constants, so it can't drift from the <source>s).
// visit-report-extras.js finds the img by data-hero-photo.
const heroSrcSet = (ext: 'avif' | 'webp', widths: number[]) =>
  widths.map((w) => `/pool-waterfront-hero-${w}.${ext} ${w}w`).join(', ');
const PHONE_WIDTHS = [480, 640, 720, 800];
const WIDE_WIDTHS = [640, 1120];
const PHONE_MEDIA = '(max-width: 767px)';
const WIDE_MEDIA = '(min-width: 768px)';
const PHONE_SIZES = '(min-width: 592px) 560px, calc(100vw - 32px)';
const WIDE_SIZES = '(min-width: 1120px) 496px, (min-width: 1024px) calc(420px + (100vw - 1024px) * 0.8), 560px';
const HERO_PRELOAD = [
  { srcSet: heroSrcSet('avif', PHONE_WIDTHS), sizes: PHONE_SIZES, media: PHONE_MEDIA, type: 'image/avif' },
  { srcSet: heroSrcSet('avif', WIDE_WIDTHS), sizes: WIDE_SIZES, media: WIDE_MEDIA, type: 'image/avif' },
];

const HeroPhoto = () => (
  <div className="relative mx-auto h-[450px] w-full min-w-0 max-w-[560px] overflow-hidden rounded-[12px] bg-sc-sky/20 shadow-[0_1px_2px_rgba(16,24,40,0.06),0_16px_40px_-16px_rgba(16,24,40,0.22)] lg:h-[520px] lg:max-w-none">
    <picture>
      {HERO_PRELOAD.map(({ srcSet, sizes, media, type }) => (
        <source key={media} media={media} type={type} srcSet={srcSet} sizes={sizes} />
      ))}
      <source media={PHONE_MEDIA} type="image/webp" srcSet={heroSrcSet('webp', PHONE_WIDTHS)} sizes={PHONE_SIZES} />
      <img
        src="/pool-waterfront-hero-1120.webp"
        srcSet={heroSrcSet('webp', WIDE_WIDTHS)}
        sizes={WIDE_SIZES}
        alt="Clean, sparkling backyard pool and spa on the water in St. Petersburg, FL, with palm trees"
        width={1120}
        height={1400}
        fetchPriority="high"
        data-hero-photo=""
        data-quote-image="/pool-waterfront-1120.webp"
        className="absolute inset-0 h-full w-full object-cover [filter:brightness(1.04)_saturate(1.16)]"
      />
    </picture>
    {/* Warm, natural light: a soft-light amber wash, heavier toward the
        bottom. No sepia filter instead: it browns the greens. */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,225,140,0.08)_0%,rgba(255,215,140,0.12)_30%,rgba(255,210,140,0.30)_60%,rgba(255,210,140,0.22)_100%)] mix-blend-soft-light"
    />
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,32,52,0)_55%,rgba(16,32,52,0.28)_100%)]"
    />

    {/* Inside the photo: across the top on phones and tablets, the upper
        right corner on desktop. */}
    <div className="absolute left-3 right-3 top-3 lg:left-auto lg:right-4 lg:top-4 lg:w-[292px]">
      <VisitReportCard />
    </div>
  </div>
);

// ── Hero ────────────────────────────────────────────────────────────────────

// On desktop the hero fills the first screen. From 1024 to 1120 the photo
// column (420→496px) and gap (56→88px) grow with the screen. Portrait tablets
// (iPad Pro, 1024 wide and ~1366 tall) don't fill it: centred in that much
// height, the content floated in empty space.
const Hero = () => (
  <section className="relative bg-surface-alt">
    <Container className="grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:min-h-[calc(100dvh-64px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,clamp(420px,calc(420px_+_(100vw_-_1024px)_*_0.8),496px))] lg:gap-x-[clamp(56px,calc(56px_+_(100vw_-_1024px)_*_0.34),88px)] lg:py-8 lg:portrait:min-h-0 lg:portrait:py-20">
      <div className="min-w-0">
        {/* Three lines at every width. The spaces keep the words apart for
            crawlers and screen readers, which read a <br> as nothing. On
            phones the size follows the screen (.hero-h1, 40px at most) so the
            longest line, "in St. Petersburg, FL", never wraps. */}
        <h1 className="hero-h1 font-semibold leading-[1.06] tracking-[-0.03em] text-[#243a55] lg:text-[43px] lg:leading-[1.07] lg:tracking-[-1px]">
          Weekly pool cleaning <br />
          in St. Petersburg, FL <br />
          Flat monthly rate
        </h1>

        <p className="mt-4 text-pretty text-[17px] leading-[1.6] text-[rgba(36,58,85,0.78)] lg:mt-5 lg:max-w-[27rem] lg:text-[18px]">
          Weekly pool cleaning and maintenance in St.{' '}Petersburg, FL, with chemicals included, photo service reports,
          and no contracts.
        </p>

        {/* #quote: the old homepage's form anchor, which outside links (the
            Business Profile, old texts) may still point at. #get-price: the
            button the phone's sticky bar waits to see scroll away. */}
        <div id="quote" className="mt-[26px] scroll-mt-24 lg:mt-8 lg:flex lg:items-center lg:gap-6">
          <div id="get-price" className="scroll-mt-24">
            <QuoteButton label="Get my free quote" className="w-full lg:w-auto" />
          </div>
          {/* Desktop only. Every link here is at least a 24 x 24px tap target
              (Lighthouse "Touch targets"): "call" and "text" are padded to 24px
              with negative margins, so the line keeps its height, and the
              number sits 3px lower so their padding never overlaps it. */}
          <div className="hidden lg:block">
            <p className="text-[13px] leading-[18px] text-[rgba(36,58,85,0.72)]">
              or{' '}
              <a href={PHONE_HREF} className={`${quietLink} ${smallTarget}`}>
                call
              </a>{' '}
              or{' '}
              <a href={SMS_QUOTE_HREF} className={`${quietLink} ${smallTarget}`}>
                text
              </a>
            </p>
            <a
              href={PHONE_HREF}
              className={`mt-[3px] block min-h-6 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-[#243a55] ${quietLink}`}
            >
              {PHONE_DISPLAY}
            </a>
          </div>
        </div>

        <ul className="mt-7 grid grid-cols-3 divide-x divide-sc-navy/10 text-[12px] leading-snug text-sc-navy/75 lg:mt-10 lg:flex lg:items-center lg:divide-x-0 lg:border-t lg:border-[rgba(36,58,85,0.12)] lg:pt-5 lg:text-[13.5px] lg:leading-normal">
          <li className={trustItem}>
            <span aria-hidden="true" className="flex h-[18px] items-center text-[12.5px] tracking-[-0.02em] text-[#e8a100] lg:h-auto lg:text-[11px]">
              ★★★★★
            </span>
            <span>
              <span className="sr-only">Rated </span>
              <span className="font-semibold text-sc-navy">5.0</span>
              <span className="sr-only"> out of 5</span> on Google
            </span>
          </li>
          <li className={trustItem}>
            <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-sc-blue lg:h-4 lg:w-4" strokeWidth={2.25} />
            Always Blue guarantee
          </li>
          <li className={trustItem}>
            <MapPin className="h-[18px] w-[18px] shrink-0 text-sc-blue lg:h-4 lg:w-4" strokeWidth={2.25} />
            Based in St. Pete
          </li>
        </ul>
      </div>

      <HeroPhoto />
    </Container>
  </section>
);

// ── Structured data ─────────────────────────────────────────────────────────

// Written for this page's future address, the homepage: on top of the
// LocalBusiness entity that ships in index.html on every page, the homepage
// declares the WebSite, its main Service, its FAQ and a one-level breadcrumb.
// Harmless while this page is noindex; correct the day it moves to /.
//
// The Service has no price: the page's only price is the FAQ's range, which
// varies by pool, and structured data must match what's on the page. Every
// phrase in its description is on it.
// The FAQ is built from the same list the page renders, so they can't drift.
const LANDING_SCHEMA = [
  webSiteSchema(),
  serviceSchema({
    serviceType: 'Weekly Pool Cleaning & Maintenance',
    description:
      'Weekly pool cleaning in St. Petersburg and across Pinellas County for one flat monthly rate: walls and waterline brushed, skimmed and vacuumed, water tested and balanced with every standard chemical included, salt cell care on salt pools, an equipment check, and a GPS-verified visit report with readings, chemicals and photos. No contract.',
    url: '/',
    areaServed: HOME_AREA_SERVED,
  }),
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: LANDING_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  breadcrumbSchema([{ name: 'Home', path: '/' }]),
];

export const PoolLandingPage = () => {
  usePageMeta({
    title: 'Weekly pool cleaning service | St Petersburg Florida',
    description:
      'Weekly pool cleaning in St. Pete with no surprises. Chemicals included in our flat monthly rate. Service report after every visit. Free same-day quote.',
    canonicalPath: '/',
    // The sitewide share image, with the homepage's own alt (no dash).
    ogImageAlt: 'Suncoast Pool Pros: Flat-Rate Weekly Pool Service',
    imagePreload: HERO_PRELOAD,
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: LANDING_SCHEMA,
  });

  // The new version of the quote popup (not the site-wide one), so it can be
  // revised here without touching other pages.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion min-h-screen bg-white font-sans text-sc-navy antialiased">
        <LandingHeader />
        <main>
          <Hero />
          <LandingBelowFold />
        </main>
        <Footer />
        <StickyQuoteBar />
      </div>
    </LandingQuoteSheetProvider>
  );
};
