import { ShieldCheck } from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Container, QuoteButton } from '@/components/landing/sectionKit';
import { Footer } from '@/components/Footer';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { LandingQuoteSheetProvider, useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { snellIsleFaqs } from '@/pages/snellIsleFaqs';
import SnellIsleBelowFold from '@/pages/SnellIsleBelowFold';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';

// Keyword first, the place after the pipe (the homepage's pattern).
const PAGE_TITLE = 'Weekly pool cleaning service | Snell Isle St. Petersburg';
const PAGE_DESC =
  'Weekly pool cleaning on Snell Isle in St. Petersburg. Finish-safe chemistry, oak and palm debris cleared, photo report every visit. Free same-day quote.';
const PAGE_URL = 'https://suncoastpoolpros.com/snell-isle-fl/';

// The hero photo: a Suncoast technician cleaning a long pool, standing on
// the left of the frame (the owner's IMG_3688, landscape 4:3, uncropped).
// A real <picture>, so it carries alt text. Made from the original: Display
// P3 converted to sRGB, every size WebP at quality 60, a 1600 JPG fallback,
// all metadata (location included) stripped. In the frame the technician
// spans about 22-33% across and 18-51% down.
//
// To replace it, add files under NEW names (images are cached for a year).
// HERO_PRELOAD feeds both the <source>s and the head's preloads, so the two
// can't drift.
const HERO_SRCSET =
  '/snell-isle-hero-960.webp 960w, /snell-isle-hero-1600.webp 1600w, /snell-isle-hero-2400.webp 2400w';
const HERO_IMG = {
  fallback: '/snell-isle-hero-1600.jpg',
  width: 1600,
  height: 1200,
};
// Phones (under 640px): the photo at 135% of the screen width. Tablets: the
// full width. Desktop: covering the hero, the full width (the 4:3 photo is
// taller than the hero is, so cover scales it to the width).
const HERO_PRELOAD = [
  { srcSet: HERO_SRCSET, sizes: '135vw', media: '(max-width: 639px)', type: 'image/webp' },
  { srcSet: HERO_SRCSET, sizes: '100vw', media: '(min-width: 640px)', type: 'image/webp' },
];
// Where the pool is isn't confirmed, so the alt names the city only.
const HERO_ALT = 'Suncoast Pool Pros technician cleaning a residential pool in St. Petersburg, FL';

const shadow = '[text-shadow:0_1px_14px_rgba(8,15,28,0.5)]';

/*
 * The technician stays clear of the text at every size:
 * - Phones and tablets: the photo pinned to the top (135% / 100% wide),
 *   fading into solid navy; the text sits under it, at the bottom of the
 *   hero. The clear photo above the text is at least 59vw on phones (230px
 *   at 390) and 39vw on tablets (300px at 768): in vw, so it grows with the
 *   photo, which is sized by the screen width, and the technician's place
 *   against the text holds at every width.
 * - Desktop (1024px up): the photo covers the hero (left 45%) and the text
 *   sits in the right half (columns 7 to 12), over the water.
 * The tint (.si-hero-tint) changes with the layout.
 */
const SnellIsleHero = () => (
  <section className="relative flex min-h-[calc(100svh-64px)] flex-col justify-end overflow-hidden bg-[#080f1c] lg:justify-center">
    <picture>
      {HERO_PRELOAD.map(({ srcSet, sizes, media, type }) => (
        <source key={media} media={media} type={type} srcSet={srcSet} sizes={sizes} />
      ))}
      <img
        src={HERO_IMG.fallback}
        alt={HERO_ALT}
        width={HERO_IMG.width}
        height={HERO_IMG.height}
        fetchPriority="high"
        className="absolute left-0 top-0 h-auto w-[135%] max-w-none sm:w-full lg:h-full lg:object-cover lg:object-[left_45%]"
      />
    </picture>
    <div aria-hidden="true" className="si-hero-tint absolute inset-0" />

    <Container className="relative z-10 pb-12 pt-[59vw] sm:pb-16 sm:pt-[39vw] lg:grid lg:grid-cols-12 lg:gap-x-8 lg:py-24">
      <div className="lg:col-span-6 lg:col-start-7">
        {/* The page's one h1. Under 360px, 28px, so each line stays one line. */}
        <h1
          className={`text-[32px] font-semibold leading-[1.06] tracking-[-0.03em] text-white max-[359px]:text-[28px] sm:text-[48px] lg:text-[clamp(40px,4.1vw,54px)] ${shadow}`}
        >
          Weekly pool service
          <br />
          <span className="whitespace-nowrap">on Snell Isle</span>
        </h1>

        {/* Phones get the shorter sentence. */}
        <p className={`mt-4 text-[16px] leading-[1.55] text-white/[0.86] sm:hidden ${shadow}`}>
          A familiar technician every week on Snell Isle. Finish-safe chemistry and a photo report after every visit.
        </p>
        <p className={`mt-5 hidden max-w-[34rem] text-pretty text-[17px] leading-[1.55] text-white/[0.86] sm:block lg:text-[18px] ${shadow}`}>
          A familiar technician every week in Snell Isle, St. Petersburg. Chemistry that protects your finish, oak and
          palm debris cleared, and a photo report after every visit.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:gap-4">
          <QuoteButton className="max-sm:w-full" />
          <a href={PHONE_HREF} className="btn-white max-sm:w-full">
            Call {PHONE_DISPLAY}
          </a>
        </div>
        <p className={`mt-3 text-[13.5px] leading-[1.5] text-white/[0.66] ${shadow}`}>
          Free quote the same day. Home or away for the season, the pool is looked after.
        </p>

        {/* One line from 375px (a little tighter below 390). Under 375px the
            two items stack, with no divider. */}
        <ul
          className={`mt-6 flex items-center gap-x-4 whitespace-nowrap text-[13.5px] font-medium text-white/90 max-[389px]:gap-x-3 max-[389px]:text-[13px] max-[374px]:flex-col max-[374px]:items-start max-[374px]:gap-y-2 sm:mt-7 sm:gap-x-5 sm:text-[14px] ${shadow}`}
        >
          <li className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="text-[12px] tracking-[0.04em] text-[#FFC226] max-[389px]:text-[11px]">
              ★★★★★
            </span>
            <span>
              <span className="sr-only">Rated </span>5.0<span className="sr-only"> out of 5</span> on Google
            </span>
          </li>
          <li className="inline-flex items-center gap-2 border-l border-white/25 pl-4 max-[389px]:pl-3 max-[374px]:border-l-0 max-[374px]:pl-0 sm:pl-5">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-sc-glacier" strokeWidth={2} />
            Always Blue Guarantee
          </li>
        </ul>
      </div>
    </Container>
  </section>
);

// Page JSON-LD, through usePageMeta so it lands in the PRERENDERED head.
const PAGE_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': 'https://suncoastpoolpros.com/#business',
    name: 'Suncoast Pool Pros',
    url: PAGE_URL,
    telephone: '+1-727-295-3621',
    priceRange: '$$',
    areaServed: { '@type': 'Place', name: 'Snell Isle, St. Petersburg, FL' },
    description:
      'Weekly estate pool service for Snell Isle, St. Petersburg — finish-safe chemistry for pebble and tile, mature-canopy debris management, larger custom pools, consistent vetted technicians, and a photo report after every visit.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: snellIsleFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Snell Isle', path: '/snell-isle-fl/' },
  ]),
];

// Phones: the sticky Call / Get my price bar opens the page's quote popup.
const PopupStickyCta = () => <StickyMobileCta quote={useLandingQuoteSheet()} />;

export const SnellIslePage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/snell-isle-fl/',
    imagePreload: HERO_PRELOAD,
    // Geist for the page, Montserrat for the header's wordmark (the homepage's set).
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased">
        <LandingHeader />
        <SnellIsleHero />
        <SnellIsleBelowFold />
        <Footer />
        <PopupStickyCta />
      </div>
    </LandingQuoteSheetProvider>
  );
};
