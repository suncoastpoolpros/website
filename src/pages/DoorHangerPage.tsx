import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Minus, Plus, Send, Star } from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Footer } from '@/components/Footer';
import { Container } from '@/components/Container';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';
import { ReportPhoneImage } from '@/components/landing/ReportPhoneImage';
import { reviewCard } from '@/components/landing/ReviewCard';
import { GuaranteeCards } from '@/components/landing/GuaranteeCards';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { GOOGLE_REVIEWS_URL, REVIEWS } from '@/lib/reviews';
import { PHONE_DISPLAY, PHONE_HREF, SMS_HREF } from '@/lib/contact';
import { FREE_MONTH_OFFER, SPRING_OFFER, filledOffer, type DoorHangerOffer } from '@/lib/doorHangerOffer';
import { usePageMeta, NAV_FONTS } from '@/lib/usePageMeta';
import {
  cardBody,
  cardBorder,
  cardRadius,
  cardTitle,
  eyebrowType,
  h2,
  h2Dark,
  headerGap,
  sectionPad,
  sub,
  subDark,
} from '@/lib/designTokens';

/*
 * The door hanger landing pages: /in-your-area/ (50% off the first month) and
 * /free-first-month/ (the first month free), one layout for both. People
 * arrive by scanning the QR code on the hanger (assets/print/), almost always
 * on a phone, and the page has one job: the short quote form in the hero.
 *
 * Built from /st-pete-beach-fl/'s parts (its hero photo, light sections,
 * process cards, reviews, FAQ accordion, promises and dark band), with the
 * Dec 14 2026 redesign of the hero, form card and reviews on both pages.
 * Every sentence about the offer, and the copy that differs between the two
 * pages, comes from the page's object in src/lib/doorHangerOffer.ts (end date
 * filled in), read here through OfferContext.
 *
 * Out of search: noindex (so the sitemap generator skips it too). The header's
 * and the sticky bar's quote buttons scroll to the hero form here instead of
 * opening the quote popup.
 */

// ── The form's tags ────────────────────────────────────────────────

/** The form's card: the header, the sticky bar and the closing band bring the visitor here. */
const FORM_ID = 'quote';
const NAME_ID = 'door-quote-name';
/** Tags the lead email's subject and the generate_lead event. */
const SOURCE = 'door-hanger-quote-form';
const LEAD_SOURCE = 'door-hanger';

/** The page's offer, end date filled in. Every section reads it from here. */
const OfferContext = createContext<DoorHangerOffer>(filledOffer(SPRING_OFFER));
const useOffer = () => useContext(OfferContext);

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;
type CampaignTags = Partial<Record<(typeof UTM_KEYS)[number], string>>;
/** Kept per page, so a scan of one hanger never tags a lead from the other. */
const utmStore = (path: string) => `scpp_door_hanger_utm:${path}`;

/**
 * The QR code's utm_* values, read on the first load and kept for the visit
 * (sessionStorage), so a refresh or a later in-page visit still sends them.
 * A URL that carries its own utm_* replaces what was kept.
 */
const useCampaignTags = (path: string): CampaignTags => {
  const [tags, setTags] = useState<CampaignTags>({});
  const UTM_STORE = utmStore(path);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl: CampaignTags = {};
    for (const key of UTM_KEYS) {
      const value = params.get(key)?.trim();
      if (value) fromUrl[key] = value.slice(0, 100);
    }
    if (Object.keys(fromUrl).length) {
      try {
        window.sessionStorage.setItem(UTM_STORE, JSON.stringify(fromUrl));
      } catch {
        /* storage off: the tags still go with a lead sent from this load */
      }
      setTags(fromUrl);
      return;
    }
    try {
      const kept = JSON.parse(window.sessionStorage.getItem(UTM_STORE) ?? '{}') as Record<string, unknown>;
      const restored: CampaignTags = {};
      for (const key of UTM_KEYS) if (typeof kept?.[key] === 'string') restored[key] = kept[key] as string;
      setTags(restored);
    } catch {
      /* nothing kept */
    }
  }, [UTM_STORE]);
  return tags;
};

/**
 * The header's and sticky bar's quote button, and the closing band's: scroll
 * to the form and put the cursor in Name (focused first, without scrolling, so
 * the smooth scroll is the only movement).
 */
const goToForm = () => {
  const card = document.getElementById(FORM_ID);
  if (!card) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(NAME_ID)?.focus({ preventScroll: true });
  card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
};

// ── Shared styles ──────────────────────────────────────────────────

// Eyebrows and text links in sc-blue, not brand blue: #1f7fdb is 4.1:1 on
// white, under the 4.5:1 small text needs; #2676b6 is 4.8:1.
const label = `block mb-3 ${eyebrowType} text-sc-blue`;
const headerBlock = 'mb-8 lg:mb-12';
const iconBox = 'flex items-center justify-center rounded-xl border border-[#1f7fdb]/20 bg-[#1f7fdb]/10';
const link =
  'font-semibold text-sc-blue underline decoration-sc-blue/30 underline-offset-[3px] transition-colors hover:text-[#243a55] hover:decoration-[#243a55]';

// Off-screen, position and size only (no colours, so SSR and the client
// serialize it identically; CLAUDE.md #4).
const OFFSCREEN: React.CSSProperties = { position: 'absolute', left: '-9999px', width: 1, height: 1 };

// ── Hero (Dec 14 2026 redesign, both pages) ────────────────────────
// A rating pill over the headline, three checks under the paragraph, the
// white Call button on desktop only (phones and tablets get the number at the
// top of the form card), and a lighter photo treatment with a directional
// overlay. Centred below 1024px. Each page's copy comes from its offer.

/** The hand-drawn yellow underline under the end of the headline. */
const HeadlineMark = ({ text }: { text: string }) => (
  <span className="relative inline-block whitespace-nowrap">
    {text}
    <svg
      aria-hidden="true"
      viewBox="0 0 120 12"
      preserveAspectRatio="none"
      className="pointer-events-none absolute bottom-[-0.14em] left-[-2%] h-[0.22em] w-full overflow-visible"
    >
      <path d="M3 8.5C30 3 70 2.5 117 6.5" fill="none" stroke="#f7b500" strokeWidth="4" strokeLinecap="round" />
    </svg>
  </span>
);

/** An 18px blue disc with a white tick. */
const CheckDot = () => (
  <svg aria-hidden="true" viewBox="0 0 18 18" className="h-[18px] w-[18px] shrink-0">
    <circle cx="9" cy="9" r="9" fill="#2b7bff" />
    <path d="M5.3 9.2l2.4 2.4 5-5.1" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A solid phone (the card's call line on phones). */
const PhoneSolid = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0">
    <path d="M2 3.5A1.5 1.5 0 0 1 3.5 2h1.148a1.5 1.5 0 0 1 1.465 1.175l.513 2.31a1.5 1.5 0 0 1-1.046 1.767l-.29.093a.75.75 0 0 0-.454 1.03 11.53 11.53 0 0 0 5.72 5.72.75.75 0 0 0 1.03-.455l.093-.29a1.5 1.5 0 0 1 1.767-1.046l2.31.513A1.5 1.5 0 0 1 18 15.352V16.5a1.5 1.5 0 0 1-1.5 1.5H15C7.82 18 2 12.18 2 5V3.5Z" />
  </svg>
);

// The card's fields: a tinted fill that turns white on focus, with a
// blue edge and a soft ring. 48px on phones, 54px from 640px; 16px text, so
// iOS doesn't zoom on focus.
const field =
  'block h-12 w-full rounded-[10px] border border-[rgba(36,58,85,0.14)] bg-[#f6f8fb] px-4 text-[16px] text-ink transition placeholder:text-[#6b7a90] focus:border-[#2b6cf0] focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-[rgba(43,108,240,0.18)] sm:h-[54px]';

const HeroForm = () => {
  const OFFER = useOffer();
  const tags = useCampaignTags(OFFER.path);
  const { submitted, loading, error, turnstile, handleSubmit } = useQuoteFormSubmit(SOURCE, {
    lead_source: LEAD_SOURCE,
  });
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (submitted) thanks.current?.focus();
  }, [submitted]);

  if (submitted) {
    return (
      <div ref={thanks} tabIndex={-1} role="status" className="py-6 text-center outline-none">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white">
          <Check aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
        </span>
        <p className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-sc-navy">
          Thanks. We will text your quote today.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Phones: the number first, then the form under a labelled rule. */}
      <div className="sm:hidden">
        <p className="flex items-center justify-center gap-1.5 text-[16.5px] font-semibold text-ink">
          <PhoneSolid />
          <span>
            Call or text{' '}
            <a href={PHONE_HREF} className="whitespace-nowrap font-bold text-[#1757d6] no-underline">
              {PHONE_DISPLAY}
            </a>
          </span>
        </p>
        {/* Muted ink rather than #8a97a8, which is 2.97:1 on white (small text needs 4.5:1). */}
        <p className="mt-[9px] flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-muted">
          <span aria-hidden="true" className="h-px flex-1 bg-[rgba(36,58,85,0.14)]" />
          Or get a same-day quote
          <span aria-hidden="true" className="h-px flex-1 bg-[rgba(36,58,85,0.14)]" />
        </p>
      </div>
      <h2 id="door-quote-title" className={`${h2} hidden sm:block`}>
        {OFFER.formHeading}
      </h2>
      <p className={`mt-2 ${cardBody} hidden sm:block`}>{OFFER.formSubtitle}</p>

      <form onSubmit={handleSubmit} aria-labelledby="door-quote-title" className="relative mt-[11px] sm:mt-5">
        {/* Honeypot and the invisible Turnstile mount (useQuoteFormSubmit). */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={OFFSCREEN} />
        <div ref={turnstile.containerRef} aria-hidden="true" style={OFFSCREEN} />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
          <div>
            <label htmlFor={NAME_ID} className="sr-only">
              Name
            </label>
            <input id={NAME_ID} name="name" type="text" required autoComplete="name" placeholder="Name" className={field} />
          </div>
          <div>
            <label htmlFor="door-quote-phone" className="sr-only">
              Phone
            </label>
            <input
              id="door-quote-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              placeholder="Phone"
              className={field}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="door-quote-address" className="sr-only">
              Pool address
            </label>
            <input
              id="door-quote-address"
              name="address"
              type="text"
              required
              autoComplete="street-address"
              placeholder={OFFER.addressPlaceholder}
              className={field}
            />
          </div>
        </div>

        {/* The campaign tags, after the visible fields so the lead email lists
            the customer's answers first. */}
        <input type="hidden" name="service" value="weekly" />
        <input type="hidden" name="lead_source" value={LEAD_SOURCE} />
        <input type="hidden" name="offer_code" value={OFFER.offerCode} />
        <input type="hidden" name="landing_page" value={OFFER.path} />
        {UTM_KEYS.map((key) => (tags[key] ? <input key={key} type="hidden" name={key} value={tags[key]} /> : null))}

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 text-[14px] leading-[1.5] text-red-700">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary btn-primary-lg mt-3 w-full whitespace-normal text-center disabled:cursor-wait sm:mt-5"
        >
          {loading ? (
            'Sending…'
          ) : (
            <>
              {OFFER.submitLabel}
              <Send aria-hidden="true" className="h-[18px] w-[18px] shrink-0" strokeWidth={2.25} />
            </>
          )}
        </button>

        {/* The consent stays at 72% ink: the spec's 60% is 3.56:1 on white. */}
        <p className="mt-2.5 text-balance text-center text-[11px] leading-[1.45] text-sc-navy/[0.72] sm:mt-2 sm:text-[11.5px] sm:leading-[1.5]">
          By submitting, you agree to get texts about your request from Suncoast Pool Pros. Msg &amp; data rates may
          apply. Reply STOP to opt out.
        </p>
      </form>
    </>
  );
};

/**
 * The h1 from the offer: the free page underlines its last word in yellow;
 * the 50% page sets two fixed lines at compact sizes with "50% off" kept whole.
 */
const Headline = () => {
  const OFFER = useOffer();
  const keepWhole = (line: string) => {
    const nw = OFFER.headlineNowrap;
    const at = nw ? line.indexOf(nw) : -1;
    if (!nw || at < 0) return line;
    return (
      <>
        {line.slice(0, at)}
        <span className="whitespace-nowrap">{nw}</span>
        {line.slice(at + nw.length)}
      </>
    );
  };
  if (OFFER.headlineLines) {
    const [first, second] = OFFER.headlineLines;
    return (
      // 2rem / 1.12 on phones, the hero's own size on tablets, 2.75rem / 1.1 on desktops.
      <h1 className="font-display font-semibold tracking-[-0.02em] text-white text-[2rem] leading-[1.12] sm:text-5xl sm:leading-[1.04] md:text-[3.4rem] lg:text-[2.75rem] lg:leading-[1.1]">
        {/* The space keeps the words apart in the text (copy, screen readers); the break sets the line. */}
        {keepWhole(first)}{' '}
        <br />
        {keepWhole(second)}
      </h1>
    );
  }
  const mark = OFFER.headlineMark ?? '';
  const markAt = mark ? OFFER.headline.lastIndexOf(mark) : -1;
  return (
    <h1 className="text-balance font-display font-semibold tracking-[-0.02em] text-white text-4xl sm:text-5xl md:text-[3.4rem] leading-[1.04] lg:text-[3rem] lg:leading-[1.08]">
      {markAt >= 0 ? OFFER.headline.slice(0, markAt) : OFFER.headline}
      {markAt >= 0 && <HeadlineMark text={mark} />}
    </h1>
  );
};

const HeroSection = () => {
  const OFFER = useOffer();
  return (
    // Sized to its content; padding 30 / 36 on phones, 44 / 56 on tablets, 64 / 56 on desktops.
    <div className="relative overflow-hidden pt-[30px] pb-9 sm:pt-11 sm:pb-14 lg:pt-16 lg:pb-14">
      {/* St. Pete Beach's photo, lighter: the tint and scrim turned down
          (the tint's own opacity is in index.css, outside the layers, so this
          one needs !important), a short bottom fade, and one directional
          overlay last: left to right on desktops, top to bottom below. */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[#02060c]" />
        <div className="hero-bg-stpetebeach-desktop absolute inset-0 hidden md:block bg-cover bg-center" aria-hidden />
        <div
          className="hero-bg-stpetebeach-mobile absolute inset-x-0 top-0 h-[100lvh] md:hidden bg-cover bg-center"
          aria-hidden
        />
        <div className="hero-stpetebeach-tint absolute inset-0 pointer-events-none opacity-[0.45]!" aria-hidden />
        <div className="hero-stpetebeach-scrim absolute inset-0 pointer-events-none opacity-60" aria-hidden />
        <div className="hidden md:block absolute top-[20%] right-[8%] w-[42vw] h-[52vh] bg-brand-blue/12 rounded-full blur-[130px] animate-float" />
        <div className="hidden md:block absolute bottom-[5%] left-[-12%] w-[42vw] h-[42vw] bg-[#0a2540]/35 rounded-full blur-[130px] animate-morph" />
        <div className="absolute inset-x-0 bottom-0 h-[90px] opacity-55 bg-gradient-to-t from-[#07111c] from-25% via-[#07111c]/70 to-transparent pointer-events-none" />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(4,12,22,0.86)_0%,rgba(4,12,22,0.7)_40%,rgba(4,12,22,0.4)_70%,rgba(4,12,22,0.22)_100%)] lg:bg-[linear-gradient(90deg,rgba(4,12,22,0.82)_0%,rgba(4,12,22,0.66)_30%,rgba(4,12,22,0.28)_52%,rgba(4,12,22,0)_70%)]"
        />
      </div>

      <Container className="relative z-10 w-full">
        <div className="grid grid-cols-1 gap-y-[22px] sm:gap-y-7 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-x-12">
          {/* #get-price: the phone bar appears once this column has scrolled
              away (and steps aside while the form is on screen). */}
          <div id="get-price" className="spb-hero-in mx-auto w-full max-w-[660px] text-center lg:mx-0 lg:max-w-none lg:text-left">
            <p className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[rgba(7,17,28,0.5)] py-[7px] pl-3 pr-3.5 text-[13.5px] font-semibold text-white backdrop-blur-[10px] sm:mb-4 sm:text-[14px]">
              <span className="flex gap-0.5 text-[#f7b500]" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </span>
              <span>5.0</span>
              <span>on Google</span>
            </p>
            <Headline />
            <p className="mx-auto mt-4 [text-shadow:0_1px_14px_rgba(9,16,29,0.75)] text-[15px] sm:text-base text-white/95 leading-[1.65] max-sm:text-balance sm:max-w-[34rem] lg:mx-0 lg:max-w-[38rem]">
              {OFFER.heroBody}
            </p>
            <ul className="mt-3.5 flex flex-wrap justify-center gap-x-4 gap-y-2 sm:mt-[18px] sm:gap-x-[22px] sm:gap-y-2.5 lg:flex-nowrap lg:justify-start lg:gap-x-4">
              {OFFER.checks.map((c) => (
                <li
                  key={c}
                  className="flex items-center gap-2 whitespace-nowrap text-[14.5px] font-semibold text-white [text-shadow:0_1px_12px_rgba(9,16,29,0.8)] sm:text-[15.5px] lg:text-[15px]"
                >
                  <CheckDot />
                  {c}
                </li>
              ))}
            </ul>
            {/* Desktops only: phones and tablets have the number in the card. */}
            <div className="mt-7 hidden lg:block">
              <a href={PHONE_HREF} className="btn-white">
                Call or text {PHONE_DISPLAY}
              </a>
            </div>
          </div>

          <div
            id={FORM_ID}
            className="w-full scroll-mt-24 rounded-2xl bg-white px-[18px] py-4 shadow-[0_0_0_1px_rgba(16,24,40,0.05),0_18px_40px_-18px_rgba(0,0,0,0.55)] sm:mx-auto sm:max-w-[540px] sm:rounded-[12px] sm:p-7 sm:shadow-[0_0_0_1px_rgba(16,24,40,0.05),0_24px_50px_-24px_rgba(0,0,0,0.5)] lg:mx-0 lg:max-w-[420px] lg:justify-self-end"
          >
            <HeroForm />
          </div>
        </div>
      </Container>
    </div>
  );
};

// ── What makes Suncoast different (white) ──────────────────────────

const DIFFERENCES = [
  { title: 'Photo report every visit', line: 'Numbers and photos in your inbox before we leave.' },
  { title: 'Chemicals included', line: 'One flat monthly rate. No surprise charges.' },
  // Never "the same tech": techs alternate. The day and the route are fixed.
  { title: 'Same day every week', line: 'A familiar, background-checked tech on a set route.' },
  { title: 'Equipment checked weekly', line: 'Small problems caught early.' },
  { title: 'Local crew, real people', line: 'Text us and hear back the same day.' },
];

const REPORT_ALT =
  'Sample pool service report on a phone, showing a photo of the pool and its water chemistry readings';

const DifferenceSection = () => (
  <section aria-labelledby="iya-why-title" className={`${sectionPad} bg-white`}>
    <Container>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <h2 id="iya-why-title" className={h2}>
            What makes Suncoast different.
          </h2>
          <p className={`${sub} max-w-2xl`}>
            Most pool services ask you to trust that the work was done. We show you, and we keep the bill predictable.
          </p>
          <ul className={`${headerGap} space-y-5`}>
            {DIFFERENCES.map((d) => (
              <li key={d.title} className="flex items-start gap-3">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#1f7fdb]" />
                <div>
                  <h3 className={cardTitle}>{d.title}</h3>
                  <p className={`mt-1 ${cardBody}`}>{d.line}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center lg:col-span-5">
          <ReportPhoneImage location="clearwater" shadow="light" alt={REPORT_ALT} />
        </div>
      </div>
    </Container>
  </section>
);

// ── How it works (light grey) ──────────────────────────────────────

const steps = (OFFER: DoorHangerOffer): { title: string; body: React.ReactNode }[] => [
  {
    title: 'Tell us about your pool',
    body: (
      <>
        Fill in the quick form at the top of this page, or text a photo of the pool and equipment pad to{' '}
        <a href={SMS_HREF} className={`${link} whitespace-nowrap`}>
          {PHONE_DISPLAY}
        </a>
        .
      </>
    ),
  },
  {
    title: 'Get your flat monthly quote',
    body: 'Usually the same day. One flat rate based on your pool, with standard weekly chemicals included.',
  },
  { title: 'Start when you are ready', body: OFFER.stepThree },
];

const HowItWorksSection = () => {
  const STEPS = steps(useOffer());
  return (
  <section aria-labelledby="iya-how-title" className={`${sectionPad} bg-surface-alt`}>
    <Container>
      <div className={`text-center max-w-2xl mx-auto ${headerBlock}`}>
        <span className={label}>How it works</span>
        <h2 id="iya-how-title" className={h2}>
          Three steps, about two minutes.
        </h2>
        <p className={sub}>No sales visit and nothing to sign. Here is the whole process.</p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 max-w-5xl mx-auto">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className={`${cardRadius} bg-white ${cardBorder} shadow-[0_1px_2px_rgba(10,22,40,0.04)] p-6 md:p-7`}
          >
            {/* The step number in the icon badge; navy, as brand blue on the
                badge's tint is below text contrast. */}
            <div className={`${iconBox} w-12 h-12 mb-5`} aria-hidden="true">
              <span className="text-[14px] font-semibold tabular-nums text-ink">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <h3 className={`${cardTitle} mb-2`}>{step.title}</h3>
            <p className={cardBody}>{step.body}</p>
          </li>
        ))}
      </ol>
    </Container>
  </section>
  );
};

// ── Reviews (white) ────────────────────────────────────────────────

const ReviewsSection = () => {
  // The offer's reviews, by name and in order (src/lib/reviews.ts).
  const reviews = useOffer().reviews.flatMap((name) => REVIEWS.filter((r) => r.name === name));
  return (
    <section aria-labelledby="iya-reviews-title" className={`${sectionPad} bg-white`}>
      <Container>
        <div className={`max-w-2xl ${headerBlock}`}>
          <span className={label}>5.0 on Google</span>
          <h2 id="iya-reviews-title" className={h2}>
            Trusted by local pool owners.
          </h2>
        </div>
        {/* One column under 600px; two from 600px with the third card across
            both; three from 1024px. */}
        <ul className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-2 lg:grid-cols-3 min-[600px]:max-lg:[&>li:nth-child(3)]:col-span-2 [&>li]:border-card-line [&>li]:bg-surface-alt [&>li]:shadow-none">
          {reviews.map(reviewCard)}
        </ul>
        {/* No review count, anywhere. */}
        <a
          href={GOOGLE_REVIEWS_URL}
          target="_blank"
          rel="noopener"
          className="mt-[22px] inline-block text-[15px] font-semibold text-[#1757d6] hover:underline"
        >
          Read more reviews on Google →
        </a>
      </Container>
    </section>
  );
};

// ── Promises (light grey) ──────────────────────────────────────────

// St. Pete Beach's section as it is; grey here (the reviews above are white),
// so the cards keep their own white.
const PromisesSection = () => (
  <section aria-labelledby="iya-promises-title" className={`${sectionPad} bg-surface-alt`}>
    <Container>
      <div className={`max-w-2xl ${headerBlock}`}>
        <span className={label}>In writing</span>
        <h2 id="iya-promises-title" className={h2}>
          Three promises, in your Service Agreement.
        </h2>
      </div>
      <GuaranteeCards className="min-[900px]:grid-cols-3" />
    </Container>
  </section>
);

// ── Offer FAQ (white) ──────────────────────────────────────────────

const faqs = (OFFER: DoorHangerOffer) => [
  { q: 'How much will it cost?', a: OFFER.costAnswer },
  { q: OFFER.catchQuestion, a: OFFER.catchAnswer },
  {
    q: 'Are chemicals actually included?',
    a: 'Yes. Standard weekly chemicals are in the flat rate, with no per-visit chemical charges and no surcharges.',
  },
  {
    q: 'Do I need to be home?',
    a: 'No. We only need safe access to the pool area. A photo report lands in your inbox after each visit.',
  },
  {
    q: 'Will it be the same person every week?',
    a: 'We keep routes consistent, so a background-checked technician learns your pool and equipment.',
  },
  { q: 'How soon can you start?', a: 'Most pools are on the weekly schedule within a week of first contact.' },
];

// St. Pete Beach's accordion: grey cards, the first answer open.
const FaqSection = () => {
  const FAQS = faqs(useOffer());
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="iya-faq-title" className={`${sectionPad} bg-white`}>
      <div className="page-container max-w-3xl mx-auto px-4 sm:px-6">
        <div className={`text-center ${headerBlock}`}>
          <span className={label}>Before you decide</span>
          <h2 id="iya-faq-title" className={h2}>
            Questions about the offer.
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            const panelId = `iya-faq-panel-${index}`;
            const buttonId = `iya-faq-button-${index}`;
            return (
              <div
                key={faq.q}
                className={`faq-item ${cardRadius} overflow-hidden bg-surface-alt ${cardBorder} transition-colors hover:bg-[#eef2f6] ${isOpen ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  id={buttonId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left gap-4"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span className="text-[#243a55] font-semibold tracking-[-0.02em] text-[17px]">{faq.q}</span>
                  {isOpen ? (
                    <Minus className="w-5 h-5 shrink-0 text-[#1f7fdb]" />
                  ) : (
                    <Plus className="w-5 h-5 shrink-0 text-[#475569]" />
                  )}
                </button>
                <div className="faq-answer">
                  <div className="faq-answer-inner">
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-6 pb-6 text-ink-muted leading-relaxed border-t border-card-line pt-4"
                    >
                      {faq.a}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ── Closing band (dark) ────────────────────────────────────────────

// St. Pete Beach's dark band: the page's navy and bg-mesh show through,
// framed by two hairlines. No second form: the button goes back up to it.
const ClosingSection = () => {
  const OFFER = useOffer();
  return (
  <section aria-labelledby="iya-close-title" className={`${sectionPad} relative overflow-hidden`}>
    <div className="absolute top-[-30%] left-1/2 -translate-x-1/2 w-[80%] h-[100%] bg-brand-blue/[0.07] rounded-full blur-[150px] pointer-events-none" />
    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.025] via-transparent to-transparent pointer-events-none" />
    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent pointer-events-none" />
    <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent pointer-events-none" />
    <div className="page-container max-w-3xl mx-auto px-4 sm:px-6 text-center relative z-10">
      <h2 id="iya-close-title" className={h2Dark}>
        {OFFER.closingHeading}
      </h2>
      <p className={`${subDark} max-w-2xl mx-auto`}>{OFFER.closingBody}</p>
      <div className={`${headerGap} flex flex-col items-center gap-4`}>
        {/* A link to the form, so it is a plain jump before the page hydrates. */}
        <a
          href={`#${FORM_ID}`}
          onClick={(e) => {
            e.preventDefault();
            goToForm();
          }}
          className="btn-primary btn-primary-lg max-sm:w-full"
        >
          Get My Quote
        </a>
        <p className="text-[15px] text-white/[0.72]">
          Or call or text{' '}
          <a
            href={PHONE_HREF}
            className="whitespace-nowrap font-semibold text-white underline decoration-white/40 underline-offset-[3px] hover:decoration-white"
          >
            {PHONE_DISPLAY}
          </a>
        </p>
      </div>
    </div>
  </section>
  );
};

// ── Page ───────────────────────────────────────────────────────────

const DoorHangerPage = ({ offer }: { offer: DoorHangerOffer }) => {
  const OFFER = filledOffer(offer);
  usePageMeta({
    title: `${OFFER.headline.replace(/\.$/, '')} | Suncoast Pool Pros`,
    description: `${OFFER.formSubtitle} Weekly pool service from a local crew already in your neighborhood, with chemicals included and no contract.`,
    canonicalPath: `${OFFER.path}/`,
    // A printed campaign's page, not a search page: out of search and, with
    // it, out of the generated sitemap.
    noindex: true,
    // Mirrors .hero-bg-stpetebeach-* in index.css (St. Pete Beach's photo).
    heroPreload: {
      mobile: '/st-pete-beach-hero-mobile-v2.webp',
      desktop: '/st-pete-beach-hero-1600.webp',
      wide: '/st-pete-beach-hero-1920.webp',
    },
    fontPreload: [...NAV_FONTS],
  });

  return (
    <OfferContext.Provider value={OFFER}>
    <div className="force-static-motion min-h-screen bg-[#07111c] relative overflow-x-clip selection:bg-[#1f7fdb] selection:text-white">
      <div className="absolute md:fixed inset-0 bg-mesh opacity-40 pointer-events-none" />
      <div className="relative z-10">
        <LandingHeader onQuote={goToForm} />
        <main>
          <HeroSection />
          <DifferenceSection />
          <HowItWorksSection />
          <ReviewsSection />
          <PromisesSection />
          <FaqSection />
          <ClosingSection />
        </main>
        <Footer />
      </div>
      {/* Phones: Call + Get my free quote, back up to the hero form. */}
      <StickyQuoteBar formId={FORM_ID} hideFrom="md" tone="dark" onQuote={goToForm} />
    </div>
    </OfferContext.Provider>
  );
};

/** /in-your-area/: 50% off the first month (QR: assets/print/door-hanger-qr.*). */
export const InYourAreaPage = () => <DoorHangerPage offer={SPRING_OFFER} />;

/** /free-first-month/: the first month free (QR: assets/print/free-first-month-qr.*). */
export const FreeFirstMonthPage = () => <DoorHangerPage offer={FREE_MONTH_OFFER} />;
