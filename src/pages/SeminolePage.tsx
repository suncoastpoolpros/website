import { LandingHeader } from '@/components/landing/LandingHeader';
import { Container, QuoteButton } from '@/components/landing/sectionKit';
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

const shadow = '[text-shadow:0_1px_12px_rgba(8,15,28,0.55)]';

// The stats row under the buttons. Each value is read with its label.
const STATS = [
  { value: '5.0', stars: true, label: 'Rated on Google' },
  { value: '2 weeks', label: 'Money-back guarantee' },
  { value: 'No contract', label: 'Month to month' },
];

// Left-aligned over the photo, inside the shared container (the edges every
// section below shares). Layers: the photo (a slow settle-in zoom, desktop
// only), the tint (.sem-hero-tint: one even shade on phones, dark behind the
// text and clearing to the right from 640px), the content, and the
// neighborhood bar on the bottom edge (from 768px; the content's bottom
// padding leaves it room). No price here.
const SeminoleHero = () => (
  // The photo layer clips itself (overflow-hidden), not the section.
  <section className="relative flex min-h-[calc(100svh-64px)] items-center bg-[#0f1a2a]">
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
      <div aria-hidden="true" className="sem-hero-tint absolute inset-0" />
    </div>

    <Container className="relative z-20 pb-14 pt-10 md:pb-[118px]">
      {/* The page's one h1, two lines at every width. Phones 32 to 40px with
          the screen (28px under 360px, where 32px no longer fits a line), 50px
          on tablets, 58px from 1024px. */}
      <h1 className="text-[clamp(32px,8.3vw,40px)] font-semibold leading-[1.05] tracking-[-0.03em] text-white [text-shadow:0_2px_30px_rgba(8,15,28,0.35)] max-[359px]:text-[28px] sm:text-[50px] lg:text-[58px]">
        Weekly pool cleaning <br />
        <span className="whitespace-nowrap">in Seminole, FL</span>
      </h1>

      <p className={`mt-5 max-w-[35rem] text-pretty text-[17px] leading-[1.55] text-white/[0.92] sm:text-[19px] ${shadow}`}>
        For the pools Seminole families swim in every day. Screened or open, chlorine or salt, on the same day each week.
      </p>

      {/* Opens the quote popup. Side by side from 640px; stacked, full width,
          on phones. */}
      <div id="get-price" className="relative z-10 mt-7 flex scroll-mt-24 flex-col gap-3 sm:flex-row sm:gap-4">
        <QuoteButton className="max-sm:w-full" />
        <a href={PHONE_HREF} className="btn-white max-sm:w-full">
          Call {PHONE_DISPLAY}
        </a>
      </div>
      <p className={`mt-3.5 text-[13.5px] text-white/[0.75] ${shadow}`}>
        Free quote the same day. Most pools need no site visit.
      </p>

      {/* From 640px one row, thin rules between, the value over its label.
          Phones: three lines, value and label side by side. */}
      <ul className={`mt-9 grid gap-2 sm:flex sm:gap-0 ${shadow}`}>
        {STATS.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-baseline gap-2 sm:block ${i > 0 ? 'sm:ml-6 sm:border-l sm:border-white/25 sm:pl-6' : ''}`}
          >
            <span className="block text-[17px] font-semibold leading-tight text-white">
              {s.value}
              {s.stars && (
                <>
                  <span className="sr-only"> out of 5</span>
                  <span aria-hidden="true" className="ml-1.5 text-[13px] tracking-[-0.02em] text-[#FFC226]">
                    ★★★★★
                  </span>
                </>
              )}
            </span>
            <span className="block text-[12px] leading-snug text-white/70 sm:mt-1">{s.label}</span>
          </li>
        ))}
      </ul>
    </Container>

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
