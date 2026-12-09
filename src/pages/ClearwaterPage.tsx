import { LandingHeader } from '@/components/landing/LandingHeader';
import { QuoteButton } from '@/components/landing/sectionKit';
import { Footer } from '@/components/Footer';
import { SmartLink as Link } from '@/components/SmartLink';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';
import { LandingQuoteSheetProvider } from '@/components/landing/LandingQuoteSheet';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { clearwaterFaqs } from '@/pages/clearwaterFaqs';
import ClearwaterBelowFold from '@/pages/ClearwaterBelowFold';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';

// Keyword + city first, the brand after the pipe (the homepage's pattern).
const PAGE_TITLE = 'Pool Service in Clearwater, FL | Suncoast Pool Pros';
// Leads with the local keyword, spans the beach and the mainland with real
// place names, then the click-drivers.
const PAGE_DESC =
  'Weekly pool service in Clearwater, FL. One flat monthly rate, no extra chemical charges, no contract. Not happy in 2 weeks? Full refund. Free same-day quote.';

// The hero photo: Treasure Island's, as a placeholder until a Clearwater one
// is shot. To swap it, change these paths; heroPreload reads them too, so the
// preloads always match the file each screen paints (phones the portrait
// crop, tablets the 1536, desktops 1536 or 1920 by pixel density).
const HERO_IMG = {
  mobile: '/treasure-island-hero-mobile-v2.webp',
  tablet: '/treasure-island-hero-1536.webp',
  desktop: '/treasure-island-hero-1536.webp',
  wide: '/treasure-island-hero-1920.webp',
  fallback: '/treasure-island-hero.jpg',
  // The landscape Treasure Island files carry dark bars baked into their top
  // and bottom (~8% of the height each). On tablets and up the image box then
  // runs 9.25% past the hero's top and bottom, so the bars fall outside it.
  // Set false for a clean photo.
  letterboxed: true,
};

// The hero's "Serving" bar (md+). None has a page of its own yet; give one a
// `to` when it does and it becomes a link here.
const NEIGHBORHOODS: { name: string; to?: string }[] = [
  { name: 'Clearwater Beach' },
  { name: 'Sand Key' },
  { name: 'Island Estates' },
  { name: 'Countryside' },
  { name: 'Del Oro' },
  { name: 'Morningside' },
  { name: 'Harbor Oaks' },
  { name: 'Skycrest' },
];

const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
// Phones (640px and below): the hero's two buttons at one width, 52px tall,
// 16px text (a deliberate override of the shared sizes, this hero only).
const phoneButton = 'max-[641px]:h-[52px] max-[641px]:w-[min(100%,330px)] max-[641px]:text-[16px]';

// "Dark photo, centered": the homepage's type and address bar, set over the
// photo. Layers: photo (a slow settle-in zoom, desktop only), a tint darkest
// behind the text (.cw-hero-tint), the content, and the neighborhood bar on
// the bottom edge (md+; the content's bottom padding leaves it room).
const ClearwaterHero = () => {
  const hasLinks = NEIGHBORHOODS.some((n) => n.to);
  const Bar = hasLinks ? 'nav' : 'div';
  // The photo layer clips itself (overflow-hidden), not the section.
  return (
    <section className="relative flex min-h-[calc(100svh-64px)] items-center justify-center bg-[#1D304A] text-center">
      <div className="absolute inset-0 overflow-hidden">
        <picture>
          <source media="(max-width: 767px)" srcSet={HERO_IMG.mobile} type="image/webp" />
          <source media="(max-width: 1023px)" srcSet={HERO_IMG.tablet} type="image/webp" />
          <source srcSet={`${HERO_IMG.desktop} 1x, ${HERO_IMG.wide} 2x`} type="image/webp" />
          <img
            src={HERO_IMG.fallback}
            alt="Waterfront pool in the Clearwater area"
            width={1500}
            height={1000}
            fetchPriority="high"
            // The quote popup's photo column: the clean, portrait phone file
            // (the landscape ones carry dark bars).
            data-quote-image={HERO_IMG.mobile}
            className={`cw-hero-zoom absolute inset-0 h-full w-full object-cover object-[50%_70%]${
              HERO_IMG.letterboxed ? ' md:top-[-9.25%] md:h-[118.5%]' : ''
            }`}
          />
        </picture>
        <div aria-hidden="true" className="cw-hero-tint absolute inset-0" />
      </div>

      {/* z-20: above the neighborhood bar (z-10), so open suggestions paint
          over it. */}
      <div className="page-container relative z-20 mx-auto w-full max-w-[50rem] px-5 pb-14 pt-10 sm:px-8 md:pb-[110px]">
        {/* The page's one h1. Phones (640px and below): two lines, sized to the
            screen. Spacing between the h1, the sentence, the buttons and the
            trust line: 22px on phones, 28px from 641px (each block's own
            margin-top, and nothing else). */}
        <h1 className="text-[clamp(29px,8.3vw,36px)] font-bold leading-[1.08] tracking-[-0.04em] text-balance text-white [text-shadow:0_2px_30px_rgba(8,16,28,0.35)] min-[641px]:text-[54px] min-[641px]:leading-[1.03] lg:text-[66px]">
          Weekly pool service{' '}
          <br />
          <span className="whitespace-nowrap">in Clearwater, FL</span>
        </h1>

        <p className="mx-auto mt-[22px] max-w-[330px] text-pretty text-[16.5px] leading-[1.5] text-white [text-shadow:0_1px_12px_rgba(8,16,28,0.55)] min-[641px]:mt-7 min-[641px]:max-w-[600px] min-[641px]:text-balance min-[641px]:text-[19px] min-[641px]:leading-[1.55]">
          One flat monthly rate with every chemical included, and a service report with a photo and chemical readings
          after every visit.
        </p>

        {/* Opens the 3-option quote popup: no address to type first. The Call
            button sits beside it from 641px; on phones the two stack, one
            width (min(100%, 330px)), 52px tall at 16px. */}
        <div
          id="get-price"
          className="relative z-10 mx-auto mt-[22px] flex scroll-mt-24 flex-col items-center gap-3 min-[641px]:mt-7 min-[641px]:flex-row min-[641px]:justify-center min-[641px]:gap-4"
        >
          <QuoteButton className={phoneButton} />
          <a href={PHONE_HREF} className={`btn-white ${phoneButton}`}>
            Call {PHONE_DISPLAY}
          </a>
        </div>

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

      <Bar
        aria-label={hasLinks ? 'Clearwater neighborhoods we serve' : undefined}
        className="absolute inset-x-0 bottom-0 z-10 hidden border-t border-white/14 bg-[rgba(15,26,42,0.35)] px-8 py-[18px] backdrop-blur-[6px] md:block"
      >
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sc-ice">Serving</p>
          <ul
            aria-label={hasLinks ? undefined : 'Clearwater neighborhoods we serve'}
            className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-white/72"
          >
            {NEIGHBORHOODS.map((n) => (
              <li key={n.name}>
                {n.to ? (
                  <Link to={n.to} className={`transition-colors hover:text-white ${focusRing}`}>
                    {n.name}
                  </Link>
                ) : (
                  n.name
                )}
              </li>
            ))}
          </ul>
        </div>
      </Bar>
    </section>
  );
};

// Page JSON-LD, through usePageMeta so it lands in the PRERENDERED head.
// No LocalBusiness node of its own: the site-wide one in index.html (same
// @id, full NAP, Clearwater in its areaServed) is the page's one business
// entity. A second node with that @id but a different url and areaServed
// read as two conflicting businesses.
const PAGE_SCHEMA = [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: clearwaterFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Clearwater', path: '/clearwater-fl/' },
      ]),
    ];

export const ClearwaterPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/clearwater-fl/',
    heroPreload: {
      mobile: HERO_IMG.mobile,
      tablet: HERO_IMG.tablet,
      desktop: HERO_IMG.desktop,
      wide: HERO_IMG.wide,
    },
    // Inter for the hero, Montserrat for the header's wordmark (the homepage's set).
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  // The homepage's quote popup: every "Get my price" button on the page opens
  // it, except the phone bar's, which scrolls to the form.
  return (
    <LandingQuoteSheetProvider>
      {/* Phones: h1 and h2 lines balanced. */}
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased max-md:[&_h1]:text-balance max-md:[&_h2]:text-balance">
        <LandingHeader />
        <ClearwaterHero />
        <ClearwaterBelowFold />
        <Footer />
        {/* Phones only: Call + Get my price, to the form below. */}
        <StickyQuoteBar label="Get my price" formId="quote-form" hideFrom="md" />
      </div>
    </LandingQuoteSheetProvider>
  );
};
