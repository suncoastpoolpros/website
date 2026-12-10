import { LandingHeader } from '@/components/landing/LandingHeader';
import { QuoteButton } from '@/components/landing/sectionKit';
import { Footer } from '@/components/Footer';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { LandingQuoteSheetProvider, useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { seminoleFaqs } from '@/pages/seminoleFaqs';
import SeminoleBelowFold, { NEIGHBORHOODS, ZIPS } from '@/pages/SeminoleBelowFold';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';

// Keyword first, the city after the pipe (the homepage's pattern).
const PAGE_TITLE = 'Weekly pool cleaning service | Seminole Florida';
const PAGE_DESC =
  'Weekly pool cleaning in Seminole, FL for one flat monthly rate. Chemicals included, service report after every visit. Get a free same-day quote today.';
const PAGE_URL = 'https://suncoastpoolpros.com/seminole-fl/';

// The hero photo: a real screened, tree-shaded Seminole pool (location data
// stripped from the files). heroPreload reads these too, so the preloads
// always match the file each screen paints.
const HERO_IMG = {
  mobile: '/seminole-fl-screened-pool-mobile.webp',
  desktop: '/seminole-fl-screened-pool.webp',
  wide: '/seminole-fl-screened-pool-1920.webp',
  fallback: '/seminole-fl-screened-pool.jpg',
};

const shadowSoft = '[text-shadow:0_1px_8px_rgba(8,16,28,0.5)]';

// Phones (640px and below): the hero's two buttons at one width, 52px tall,
// 16px text. Same override as the Clearwater hero's.
const phoneButton = 'max-[641px]:h-[52px] max-[641px]:w-[min(100%,330px)] max-[641px]:text-[16px]';

// "Dark photo, centered": Clearwater's hero (same classes and breakpoints)
// with Seminole's copy, photo and neighborhoods along the bottom edge (md+).
// Spacing between the h1, the sentence, the buttons and the trust row: 22px
// on phones, 28px from 641px; the "Free quote" line sits 12px under the
// buttons.
const SeminoleHero = () => (
  // The photo layer clips itself (overflow-hidden), not the section.
  <section className="relative flex min-h-[calc(100svh-64px)] items-center justify-center bg-[#1D304A] text-center">
    <div className="absolute inset-0 overflow-hidden">
      <picture>
        <source media="(max-width: 767px)" srcSet={HERO_IMG.mobile} type="image/webp" />
        <source srcSet={`${HERO_IMG.desktop} 1x, ${HERO_IMG.wide} 2x`} type="image/webp" />
        <img
          src={HERO_IMG.fallback}
          alt="Screened-in backyard pool in Seminole, FL, with clear water"
          width={1280}
          height={853}
          fetchPriority="high"
          data-quote-image={HERO_IMG.mobile}
          className="cw-hero-zoom absolute inset-0 h-full w-full object-cover object-[50%_55%] md:object-[50%_22%]"
        />
      </picture>
      <div aria-hidden="true" className="cw-hero-tint absolute inset-0" />
    </div>

    {/* z-20: above the neighborhood bar (z-10), so open suggestions paint over it. */}
    <div className="page-container relative z-20 mx-auto w-full max-w-[50rem] px-5 pb-14 pt-10 sm:px-8 md:pb-[110px]">
      {/* The page's one h1. Phones (640px and below): two lines, sized to the screen. */}
      <h1 className="text-[clamp(29px,8.3vw,36px)] font-semibold leading-[1.08] tracking-[-0.04em] text-balance text-white [text-shadow:0_2px_30px_rgba(8,16,28,0.35)] min-[641px]:text-[54px] min-[641px]:leading-[1.03] lg:text-[66px]">
        Weekly pool cleaning{' '}
        <br />
        <span className="whitespace-nowrap">in Seminole, FL</span>
      </h1>

      <p className="mx-auto mt-[22px] max-w-[330px] text-pretty text-[16.5px] leading-[1.5] text-white [text-shadow:0_1px_12px_rgba(8,16,28,0.55)] min-[641px]:mt-7 min-[641px]:max-w-[600px] min-[641px]:text-balance min-[641px]:text-[19px] min-[641px]:leading-[1.55]">
        Weekly service for Seminole pools, from Bardmoor to Bay Pines. One flat monthly rate, every chemical included,
        and a photo report after every visit.
      </p>

      {/* Opens the 3-option quote popup: no address to type first. The Call
          button sits beside it from 641px; on phones the two stack, one width
          (min(100%, 330px)), 52px tall at 16px. */}
      <div
        id="get-price"
        className="relative z-10 mx-auto mt-[22px] flex scroll-mt-24 flex-col items-center gap-3 min-[641px]:mt-7 min-[641px]:flex-row min-[641px]:justify-center min-[641px]:gap-4"
      >
        <QuoteButton className={phoneButton} />
        <a href={PHONE_HREF} className={`btn-white ${phoneButton}`}>
          Call {PHONE_DISPLAY}
        </a>
      </div>

      <p className={`mt-3 text-[13.5px] text-white/85 ${shadowSoft}`}>Free quote, same-day reply.</p>

      {/* From 641px one centered row, a 1px divider with 16px either side
          between items. Phones: two centered rows, the rating alone, then
          "No contract | Not happy..." (13px with 9px divider spacing under
          380px). Under 345px that second row no longer fits, so the three
          items stack, with no divider at a row's start. */}
      <ul className="mt-[22px] flex flex-wrap items-center justify-center gap-y-2 text-[14px] font-medium text-white/[0.92] [text-shadow:0_1px_12px_rgba(9,16,29,0.7)] max-[379px]:text-[13px] min-[641px]:mt-7 min-[641px]:text-[14.5px]">
        <li className="inline-flex items-center justify-center gap-2 max-[641px]:basis-full">
          <span aria-hidden="true" className="text-[12px] tracking-[-0.02em] text-[#FFC226]">
            ★★★★★
          </span>
          <span>
            <span className="sr-only">Rated </span>5.0<span className="sr-only"> out of 5</span> on Google
          </span>
        </li>
        <li className="min-[641px]:ml-4 min-[641px]:border-l min-[641px]:border-white/35 min-[641px]:pl-4">No contract</li>
        <li className="ml-4 border-l border-white/35 pl-4 max-[379px]:ml-[9px] max-[379px]:pl-[9px] max-[345px]:ml-0 max-[345px]:basis-full max-[345px]:border-l-0 max-[345px]:pl-0">
          Not happy in 2 weeks? Full refund.
        </li>
      </ul>
    </div>

    <div className="absolute inset-x-0 bottom-0 z-10 hidden border-t border-white/14 bg-[rgba(15,26,42,0.35)] px-8 py-[18px] backdrop-blur-[6px] md:block">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sc-ice">Serving</p>
        <ul aria-label="Seminole neighborhoods we serve" className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-white/72">
          {NEIGHBORHOODS.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

// Page JSON-LD. Passed through the page-meta hook so it lands in the
// PRERENDERED head — an effect never runs during renderToString, so the HTML
// a crawler reads on first fetch would otherwise carry none of these nodes.
const PAGE_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': 'https://suncoastpoolpros.com/#business',
    name: 'Suncoast Pool Pros',
    url: PAGE_URL,
    telephone: '+1-727-295-3621',
    priceRange: '$$',
    // Mirrors what the page names (hero bar and service area): the schema and
    // the visible content must agree.
    areaServed: [
      { '@type': 'City', name: 'Seminole', addressRegion: 'FL' },
      ...NEIGHBORHOODS.map((n) => ({ '@type': 'Place', name: `${n}, FL` })),
      ...ZIPS.map((z) => ({
        '@type': 'PostalCodeSpecification' as const,
        postalCode: z,
        addressCountry: 'US',
      })),
    ],
    description:
      'Reliable weekly pool service for full-time Seminole, FL homes — families and year-round residents. Vetted techs on a set day, screen-enclosure debris handled, all standard chemicals inside one flat monthly rate, and photo-documented proof each week.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: seminoleFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Pool cleaning',
    name: 'Weekly pool cleaning in Seminole, FL',
    url: PAGE_URL,
    provider: { '@id': 'https://suncoastpoolpros.com/#business' },
    areaServed: { '@type': 'City', name: 'Seminole', addressRegion: 'FL' },
    description:
      'Weekly pool cleaning and chemical service on a set day: brushing, skimming, vacuuming, baskets, full water balance, filter and equipment check, and a photo report after every visit, at one flat monthly rate.',
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Seminole', path: '/seminole-fl/' },
  ]),
];

// The phone bar's Quote opens the same popup (it needs the provider above it).
const PopupStickyCta = () => <StickyMobileCta quote={useLandingQuoteSheet()} />;

export const SeminolePage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/seminole-fl/',
    heroPreload: {
      mobile: HERO_IMG.mobile,
      desktop: HERO_IMG.desktop,
      wide: HERO_IMG.wide,
    },
    // Inter for the page, Montserrat for the header's wordmark (the homepage's set).
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
    // Its own share card, so a texted or shared link shows the Seminole page.
    ogImage: 'https://suncoastpoolpros.com/og-seminole-v1.jpg',
    ogImageAlt: 'Pool cleaning in Seminole, FL: a screened backyard pool, by Suncoast Pool Pros',
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased">
        <LandingHeader />
        <SeminoleHero />
        <SeminoleBelowFold />
        <Footer />
        <PopupStickyCta />
      </div>
    </LandingQuoteSheetProvider>
  );
};
