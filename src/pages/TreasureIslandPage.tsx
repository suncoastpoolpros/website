import { LandingHeader } from '@/components/landing/LandingHeader';
import { QuoteButton } from '@/components/landing/sectionKit';
import { Footer } from '@/components/Footer';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { LandingQuoteSheetProvider, useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { treasureIslandFaqs } from '@/pages/treasureIslandFaqs';
import TreasureIslandBelowFold, { NEIGHBORHOODS, ZIPS } from '@/pages/TreasureIslandBelowFold';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';

// Keyword first, the city after the pipe (the homepage's pattern).
const PAGE_TITLE = 'Weekly pool cleaning service | Treasure Island Florida';
const PAGE_DESC =
  'Weekly pool cleaning in Treasure Island for homes and rentals. Most pools about $160 a month, chemicals included. Free same-day quote.';
const PAGE_URL = 'https://suncoastpoolpros.com/treasure-island-fl/';

// The hero photo, as on /clearwater-fl/: phones get the tall file; tablets
// and desktops the wide photo (treasure-island-hero.jpg, served as its 1536
// and 1920 webp encodes, with the jpg as the fallback). heroPreload reads the
// same paths, so the preloads always match the file each screen paints.
// The wide files carry dark bars baked into their top and bottom (~8% of the
// height each), so from 768px the image box runs 9.25% past the hero's top
// and bottom and the bars fall outside it.
const HERO_IMG = {
  mobile: '/treasure-island-hero-mobile-v2.webp',
  tablet: '/treasure-island-hero-1536.webp',
  desktop: '/treasure-island-hero-1536.webp',
  wide: '/treasure-island-hero-1920.webp',
  fallback: '/treasure-island-hero.jpg',
};

// Phones (under 640px): the hero's two buttons at one width, 52px tall, 16px text.
const phoneButton = 'max-sm:h-[52px] max-sm:w-[min(100%,330px)] max-sm:text-[16px]';

// /clearwater-fl/'s "dark photo, centered" hero: the photo (a slow settle-in
// zoom, desktop only), the tint darkest behind the text (.cw-hero-tint), the
// content, and the neighborhood bar on the bottom edge (from 768px; the
// content's bottom padding leaves it room). No price here: the one price on
// the page is in the quote section.
const TreasureIslandHero = () => (
  <section className="relative flex min-h-[calc(100svh-64px)] items-center justify-center bg-[#1D304A] text-center">
    <div className="absolute inset-0 overflow-hidden">
      <picture>
        <source media="(max-width: 767px)" srcSet={HERO_IMG.mobile} type="image/webp" />
        <source media="(max-width: 1023px)" srcSet={HERO_IMG.tablet} type="image/webp" />
        <source srcSet={`${HERO_IMG.desktop} 1x, ${HERO_IMG.wide} 2x`} type="image/webp" />
        <img
          src={HERO_IMG.fallback}
          alt="Waterfront pool with palm trees in Treasure Island, FL"
          width={1500}
          height={1000}
          fetchPriority="high"
          // The quote popup's photo column: the clean, portrait phone file.
          data-quote-image={HERO_IMG.mobile}
          className="cw-hero-zoom absolute inset-0 h-full w-full object-cover object-[50%_70%] md:top-[-9.25%] md:h-[118.5%]"
        />
      </picture>
      <div aria-hidden="true" className="cw-hero-tint absolute inset-0" />
    </div>

    {/* z-20: above the neighborhood bar (z-10). */}
    <div className="page-container relative z-20 mx-auto w-full max-w-[50rem] px-4 pb-14 pt-10 sm:px-8 md:pb-[110px]">
      {/* The page's one h1, two lines at every width: "in Treasure Island,
          FL" never breaks. Phones scale with the screen (29 to 36px), 50px
          on tablets, 58px from 1024px. Spacing between the h1, the sentence,
          the buttons and the trust line: 22px on phones, 28px from 640px. */}
      <h1 className="text-[clamp(26px,8.3vw,36px)] font-semibold leading-[1.06] tracking-[-0.03em] text-white [text-shadow:0_2px_30px_rgba(8,16,28,0.35)] sm:text-[50px] lg:text-[58px]">
        Weekly pool cleaning <br />
        <span className="whitespace-nowrap">in Treasure Island, FL</span>
      </h1>

      <p className="mx-auto mt-[22px] max-w-[330px] text-pretty text-[16.5px] leading-[1.5] text-white [text-shadow:0_1px_12px_rgba(8,16,28,0.55)] sm:mt-7 sm:max-w-[600px] sm:text-balance sm:text-[19px] sm:leading-[1.55]">
        For homes, vacation rentals and second homes. One flat monthly rate, every chemical included, and a photo
        report after every visit.
      </p>

      {/* Opens the quote popup. The Call button sits beside it from 640px; on
          phones the two stack, one width, 52px tall at 16px. */}
      <div
        id="get-price"
        className="relative z-10 mx-auto mt-[22px] flex scroll-mt-24 flex-col items-center gap-3 sm:mt-7 sm:flex-row sm:justify-center sm:gap-4"
      >
        <QuoteButton className={phoneButton} />
        <a href={PHONE_HREF} className={`btn-white ${phoneButton}`}>
          Call {PHONE_DISPLAY}
        </a>
      </div>
      <p className="mt-3.5 text-[14px] text-white/[0.88] [text-shadow:0_1px_12px_rgba(9,16,29,0.7)]">
        Free quote, same-day reply.
      </p>

      {/* /clearwater-fl/'s trust row: from 640px one centered row, a 1px
          divider with 16px either side between items. Phones: the rating
          alone, then "No contract | Not happy..." (13px with 9px divider
          spacing under 380px); under 345px the three stack. */}
      <ul className="mt-[22px] flex flex-wrap items-center justify-center gap-y-2 text-[14px] font-medium text-white/[0.92] [text-shadow:0_1px_12px_rgba(9,16,29,0.7)] max-[379px]:text-[13px] sm:mt-7 sm:text-[14.5px]">
        <li className="inline-flex items-center justify-center gap-2 max-sm:basis-full">
          <span aria-hidden="true" className="text-[12px] tracking-[-0.02em] text-[#FFC226]">
            ★★★★★
          </span>
          <span>
            <span className="sr-only">Rated </span>5.0<span className="sr-only"> out of 5</span> on Google
          </span>
        </li>
        <li className="sm:ml-4 sm:border-l sm:border-white/35 sm:pl-4">No contract</li>
        <li className="ml-4 border-l border-white/35 pl-4 max-[379px]:ml-[9px] max-[379px]:pl-[9px] max-[345px]:ml-0 max-[345px]:basis-full max-[345px]:border-l-0 max-[345px]:pl-0">
          Not happy in 2 weeks? Full refund.
        </li>
      </ul>
    </div>

    <div className="absolute inset-x-0 bottom-0 z-10 hidden border-t border-white/14 bg-[rgba(15,26,42,0.35)] px-8 py-[18px] backdrop-blur-[6px] md:block">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sc-ice">Serving</p>
        {/* Madeira Beach leads this bar only. NEIGHBORHOODS also feeds the
            schema's areaServed as Treasure Island places, which it is not. */}
        <ul
          aria-label="Treasure Island neighborhoods we serve"
          className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-white/72"
        >
          {['Madeira Beach', ...NEIGHBORHOODS].map((n) => (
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
      { '@type': 'City', name: 'Treasure Island', addressRegion: 'FL' },
      ...NEIGHBORHOODS.map((n) => ({ '@type': 'Place', name: `${n}, Treasure Island, FL` })),
      ...ZIPS.map((z) => ({ '@type': 'PostalCodeSpecification' as const, postalCode: z, addressCountry: 'US' })),
    ],
    description:
      'Reliable weekly pool cleaning for Treasure Island, FL vacation rentals, Airbnbs and second homes: vetted techs on a set day, one flat rate with chemicals included, and a photo report after every visit.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Pool cleaning',
    name: 'Weekly pool cleaning in Treasure Island, FL',
    url: PAGE_URL,
    provider: { '@id': 'https://suncoastpoolpros.com/#business' },
    areaServed: { '@type': 'City', name: 'Treasure Island', addressRegion: 'FL' },
    description:
      'Weekly pool cleaning and chemical service on a set day for rentals and second homes: brushing, skimming, vacuuming, baskets, full water balance, filter and equipment check, and a photo report after every visit, at one flat monthly rate.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: treasureIslandFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Treasure Island', path: '/treasure-island-fl/' },
  ]),
];

// The phone bar's Quote opens the same popup (it needs the provider above it).
const PopupStickyCta = () => <StickyMobileCta quote={useLandingQuoteSheet()} />;

export const TreasureIslandPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/treasure-island-fl/',
    heroPreload: {
      mobile: HERO_IMG.mobile,
      tablet: HERO_IMG.tablet,
      desktop: HERO_IMG.desktop,
      wide: HERO_IMG.wide,
    },
    // Inter for the page, Montserrat for the header's wordmark (the homepage's set).
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
    // Its own share card, so a texted or shared link shows this page.
    ogImage: 'https://suncoastpoolpros.com/og-treasure-island-v1.jpg',
    ogImageAlt: 'Pool cleaning in Treasure Island, FL: a canal-front backyard pool, by Suncoast Pool Pros',
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased">
        <LandingHeader />
        <TreasureIslandHero />
        <TreasureIslandBelowFold />
        <Footer />
        <PopupStickyCta />
      </div>
    </LandingQuoteSheetProvider>
  );
};
