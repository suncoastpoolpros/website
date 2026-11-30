import { Phone } from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { QuoteButton } from '@/components/landing/sectionKit';
import { Footer } from '@/components/Footer';
import { SmartLink as Link } from '@/components/SmartLink';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';
import { LandingQuoteSheetProvider } from '@/components/landing/LandingQuoteSheet';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { largoFaqs } from '@/pages/largoFaqs';
import LargoBelowFold, { LARGO_AREAS } from '@/pages/LargoBelowFold';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';

// Largo on the homepage design system (the Clearwater page's header, hero
// pattern, footer and section kit), with its own order and copy: an
// equipment-first page, since that is what Largo owners ask about.
const PAGE_TITLE = 'Largo Pool Service & Cleaning | Suncoast Pool Pros';
const PAGE_DESC =
  'Weekly pool service in Largo, FL at one flat rate, chemicals included, with a consistent tech. Equipment checked on every visit, and no upsells.';
const PAGE_URL = 'https://suncoastpoolpros.com/largo-fl/';

// The hero photo: IMG_4481, exported by scripts/largo-hero-images.py (lift
// baked in). Largo only. heroPreload reads these, so the preloads always match
// the file each screen paints: phones the portrait crop (shifted left, spa in
// frame), tablets and desktops the landscape file.
// TODO(owner): these are exports of the 1320px copy. When the full-resolution
// original is in the repo, re-run the script on it and point tablet/desktop at
// largo-hero-1500, wide at largo-hero-2400 and mobile at the larger crop.
const HERO_IMG = {
  mobile: '/largo-hero-mobile-581.webp',
  mobileJpg: '/largo-hero-mobile-581.jpg',
  tablet: '/largo-hero-1320.webp',
  desktop: '/largo-hero-1320.webp',
  wide: '/largo-hero-1320.webp',
  fallback: '/largo-hero-1320.jpg',
};

const shadowSoft = '[text-shadow:0_1px_8px_rgba(8,16,28,0.5)]';
const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

// Clearwater's hero layers: photo (a slow settle-in zoom, desktop only), the
// page's own tint (.largo-hero-tint), the content, and the neighborhood bar on
// the bottom edge (md+; the content's bottom padding leaves it room).
const LargoHero = () => (
  <section className="relative flex min-h-[calc(100svh-64px)] items-center justify-center bg-[#1D304A] text-center">
    <div className="absolute inset-0 overflow-hidden">
      <picture>
        <source media="(max-width: 767px)" srcSet={HERO_IMG.mobile} type="image/webp" />
        <source media="(max-width: 767px)" srcSet={HERO_IMG.mobileJpg} type="image/jpeg" />
        <source media="(max-width: 1023px)" srcSet={HERO_IMG.tablet} type="image/webp" />
        <source srcSet={`${HERO_IMG.desktop} 1x, ${HERO_IMG.wide} 2x`} type="image/webp" />
        <img
          src={HERO_IMG.fallback}
          alt="Backyard pool and spa on the water"
          width={1320}
          height={967}
          fetchPriority="high"
          // The quote popup's photo column: the portrait crop.
          data-quote-image={HERO_IMG.mobile}
          className="cw-hero-zoom absolute inset-0 h-full w-full object-cover object-center md:object-[50%_78%]"
        />
      </picture>
      <div aria-hidden="true" className="largo-hero-tint absolute inset-0" />
    </div>

    {/* z-20: above the neighborhood bar (z-10). */}
    <div className="page-container relative z-20 mx-auto w-full max-w-[50rem] px-5 pb-14 pt-10 sm:px-8 md:pb-[110px]">
      {/* The page's one h1. */}
      <h1 className="text-[40px] max-[389px]:text-[36px] font-bold leading-[1.03] tracking-[-0.04em] text-white [text-shadow:0_2px_30px_rgba(8,16,28,0.35)] sm:text-[54px] lg:text-[66px]">
        Largo pool service{' '}
        <br />
        <span className="whitespace-nowrap text-[#9AD0F0]">and equipment care</span>
      </h1>

      <p className="mx-auto mt-[18px] max-w-[34rem] text-pretty text-[16.5px] leading-[1.55] text-white [text-shadow:0_1px_12px_rgba(8,16,28,0.55)] sm:text-[19px]">
        Weekly pool service in Largo, FL at one flat rate, with a consistent tech and your equipment checked every visit.
      </p>

      {/* Opens the quote popup. The phone link sits beside it from 768px,
          centered under it on phones. */}
      <div
        id="get-price"
        className="relative z-10 mx-auto mt-8 flex scroll-mt-24 flex-col items-center gap-2 md:flex-row md:justify-center md:gap-6"
      >
        <QuoteButton />
        {/* Padding stretches the tap target to 44px. */}
        <a
          href={PHONE_HREF}
          className={`inline-flex items-center gap-2 whitespace-nowrap py-3 text-[15px] font-medium text-white underline decoration-white/60 underline-offset-[3px] hover:decoration-white ${shadowSoft} ${focusRing}`}
        >
          <Phone aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={2.25} />
          or call {PHONE_DISPLAY}
        </a>
      </div>

      <ul className={`mt-5 flex justify-center text-[14px] font-medium text-white md:mt-7 ${shadowSoft}`}>
        <li className="inline-flex items-center gap-2 rounded-full bg-white/12 py-1.5 pl-2 pr-3 ring-1 ring-inset ring-white/18">
          <span
            aria-hidden="true"
            className="grid h-5 w-5 place-items-center rounded-full bg-white text-[12px] font-bold text-sc-blue [text-shadow:none]"
          >
            G
          </span>
          <span aria-hidden="true" className="text-[12px] tracking-[-0.02em] text-[#FFC226]">
            ★★★★★
          </span>
          <span>
            <span className="sr-only">Rated </span>5.0<span className="sr-only"> out of 5</span> on Google
          </span>
        </li>
      </ul>
    </div>

    <div className="absolute inset-x-0 bottom-0 z-10 hidden border-t border-white/14 bg-[rgba(15,26,42,0.35)] px-8 py-[18px] backdrop-blur-[6px] md:block">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFC226]">Serving</p>
        <ul aria-label="Largo neighborhoods we serve" className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-white/72">
          {LARGO_AREAS.map((a) => (
            <li key={a.name}>
              {a.to ? (
                <Link to={a.to} className={`transition-colors hover:text-white ${focusRing}`}>
                  {a.name}
                </Link>
              ) : (
                a.name
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

// Page JSON-LD, through usePageMeta so it lands in the PRERENDERED head. The
// LocalBusiness and BreadcrumbList nodes are kept as they were; the FAQPage is
// built from the same list the accordion renders.
const PAGE_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': 'https://suncoastpoolpros.com/#business',
    name: 'Suncoast Pool Pros',
    url: PAGE_URL,
    telephone: '+1-727-295-3621',
    priceRange: '$$',
    areaServed: [
      { '@type': 'City', name: 'Largo', addressRegion: 'FL' },
      { '@type': 'Place', name: 'Largo Central, FL' },
      { '@type': 'Place', name: 'Harbor Bluffs, FL' },
      { '@type': 'Place', name: 'East Bay, FL' },
      { '@type': 'Place', name: 'Highland Lakes, FL' },
    ],
    description:
      'Honest, flat-rate weekly pool service for Largo, FL — the established residential heart of Pinellas. Vetted local techs, older pumps and heaters watched closely, standard chemicals inside the monthly price, emailed proof of every visit, and no commission-driven upsells.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: largoFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Largo', path: '/largo-fl/' },
  ]),
];

export const LargoPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/largo-fl/',
    heroPreload: {
      mobile: HERO_IMG.mobile,
      tablet: HERO_IMG.tablet,
      desktop: HERO_IMG.desktop,
      wide: HERO_IMG.wide,
    },
    // Geist for the hero, Montserrat for the header's wordmark (the homepage's set).
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll container,
  // and the sticky header would stop sticking. Phones balance every h1 and h2.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased max-md:[&_h1]:text-balance max-md:[&_h2]:text-balance">
        <LandingHeader />
        <LargoHero />
        <LargoBelowFold />
        <Footer />
        {/* Phones only: Call + Get my price, to the form below. */}
        <StickyQuoteBar label="Get my price" formId="quote-form" hideFrom="md" />
      </div>
    </LandingQuoteSheetProvider>
  );
};
