import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, MapPin, MessageSquare, Phone, ShieldCheck, Tag } from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';
import { ShieldTick } from '@/components/landing/ShieldTick';
import { PhoneReport } from '@/components/landing/PhoneReport';
import { cities } from '@/lib/cities';
import {
  HOURS_SHORT,
  PHONE_DISPLAY,
  PHONE_HREF,
  SMS_QUOTE_HREF,
} from '@/lib/contact';
import { Container, QuoteButton as KitQuoteButton } from '@/components/landing/sectionKit';
import { GOOGLE_REVIEWS_URL, REVIEWS } from '@/lib/reviews';
import { reviewCardStraight, Stars } from '@/components/landing/ReviewCard';
import { GuaranteeCards } from '@/components/landing/GuaranteeCards';
import { SERVICE_TILES } from '@/lib/serviceTiles';
import {
  cardBody,
  cardTitle,
  eyebrow,
  eyebrowType,
  finePrint,
  h2Type,
  headerGap,
  sectionPad,
  sectionPadBottom,
  sub as subToken,
  subDark as subDarkToken,
} from '@/lib/designTokens';

/*
 * The homepage below the hero, in the order a visitor's questions come:
 *   can I try it safely → what do you do → why you → what do customers say →
 *   what does it cost → how do I start → what if I'm unhappy → do you come to
 *   me → does it suit pools here → the rest → go.
 *
 * EVERY CLAIM HERE IS SOURCED from the site: the FAQ (src/data/faqs.ts), the
 * Service Agreement (src/pages/ServiceAgreementPage.tsx: guarantee,
 * money-back, cancellation), How It Works (src/pages/HowItWorksPage.tsx), the
 * homepage's included lists (src/components/Services.tsx) and the sample
 * report (src/components/ServiceReport.tsx). If a term changes there, change
 * it here. The wording is written fresh rather than copied: near-duplicate
 * copy across the site's own pages gets discounted by search engines.
 * No reviews, counts or prices that aren't real. The one price is the FAQ's
 * owner-given residential range ($145 to $155 a month), shown in the pricing
 * section and the FAQ, each time beside its caveats.
 *
 * Plain CSS only, no scroll reveal: everything is simply there. Images below
 * the fold are lazy. The FAQ is native <details>, so every answer ships in
 * the prerendered HTML.
 */

const inlineLink =
  'font-semibold text-sc-navy underline decoration-sc-navy/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-navy';
// For links inside lists, answers and fine print: the surrounding text's own
// weight and color, with the same underline.
const softLink =
  'underline decoration-current/30 decoration-1 underline-offset-[3px] transition hover:text-sc-navy hover:decoration-sc-navy';

// A sentence with one phrase of it linked (an FAQ answer, a climate card). The
// copy stays one plain string, so the FAQ schema can use it as is.
type TextLink = { text: string; to: string };
const TextWithLink = ({ text, link, className = softLink }: { text: string; link?: TextLink; className?: string }) => {
  const at = link ? text.indexOf(link.text) : -1;
  if (!link || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <Link to={link.to} className={className}>
        {link.text}
      </Link>
      {text.slice(at + link.text.length)}
    </>
  );
};

// The site-wide section standard (src/lib/designTokens.ts): 72 / 88 / 112px
// section padding, the h2 scale, the subhead 16px under it, and 32 / 48px
// from a section's header to its content. Every h2 is followed by one
// subheading line.
//
// Backgrounds, top to bottom: hero #f7f9fc, guarantee white, services
// #f7f9fc, why us dark, reviews white, pricing white (it continues the
// reviews, so no top padding of its own), how it works #f7f9fc, guarantees
// white, areas #f7f9fc, climate white, FAQ #f7f9fc, then the closing card on
// the FAQ's #f7f9fc.
const sectionY = sectionPad;
const h2 = h2Type;
const sub = `${subToken} max-w-[40rem]`;
const subDark = `${subDarkToken} max-w-[40rem]`;

// Every quote button below the hero: the primary button, opening the quote popup.
const QuoteButton = ({ className = '' }: { className?: string }) => (
  <KitQuoteButton label="Get my free quote" className={className} />
);

// ── 0. The 2-week guarantee ─────────────────────────────────────────────────

// Right under the hero, on white. The terms are the Service Agreement's
// money-back guarantee: on weekly service, any time before the third visit.
// The visits run as a flat numbered timeline (an ordered list): steps 1 and 2
// outlined, step 3, the decision, in solid blue with a soft ring.
//
// Week 2's line keeps the promise on the day and the care, not on one
// person: techs alternate, so the copy never promises the same technician.

const TRIAL_STEPS = [
  { label: 'Week 1', title: 'First visit', body: 'Full clean, water test and your first report.' },
  { label: 'Week 2', title: 'Second visit', body: 'Same day, same care, same clear water.' },
  { label: 'Before visit 3', title: 'You decide', body: 'Stay with us, or get a full refund.' },
];

// Desktop: the text left and the timeline right (0.8fr / 1.2fr), centred on
// each other. Tablet: the text, then the three steps in a row. Phone: the
// steps stacked, each number in a 28px column beside its text, no lines.
const TrialGuarantee = () => (
  <section aria-labelledby="trial-title" className={`bg-white ${sectionY}`}>
    <Container className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
      <div>
        <p className={`flex items-center gap-2.5 ${eyebrow}`}>
          <ShieldTick />
          Our guarantee
        </p>
        {/* Two lines, the break between the sentences: each is its own line
            and never breaks inside itself from 640px. */}
        <h2 id="trial-title" className={`${h2} mt-4 text-sc-navy`}>
          <span className="block sm:whitespace-nowrap">Give us 2 weeks.</span>{' '}
          <span className="block sm:whitespace-nowrap">Love it, or get a full refund.</span>
        </h2>
        <p className={sub}>
          If we're not the best pool service you've had, tell us before your third visit and we'll refund everything
          you've paid.
        </p>
        <p className="mt-2.5 text-[17px] font-semibold leading-[1.45] text-sc-navy">No contract. No questions.</p>
      </div>

      <ol className="grid gap-6 sm:grid-cols-3 sm:gap-5">
        {TRIAL_STEPS.map(({ label, title, body }, i) => {
          const last = i === TRIAL_STEPS.length - 1;
          return (
            <li key={label} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-4 sm:block">
              <div className="flex items-center self-start">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${
                    last
                      ? 'bg-[#2470C8] text-white shadow-[0_0_0_5px_rgba(36,112,200,0.14)]'
                      : 'border-[1.5px] border-[rgba(36,58,85,0.28)] bg-white text-sc-navy'
                  }`}
                >
                  {i + 1}
                </span>
                {/* To the next step's number (10px short of it, across the
                    20px column gap); the last one fades out. */}
                <span
                  aria-hidden="true"
                  className={`ml-2.5 hidden h-[1.5px] flex-1 sm:block ${
                    last
                      ? 'bg-[linear-gradient(90deg,#2470C8,rgba(36,112,200,0))]'
                      : '-mr-2.5 bg-[rgba(36,58,85,0.18)]'
                  }`}
                />
              </div>
              <div className="pt-1 sm:mt-4 sm:pt-0">
                <p
                  className={`text-[11.5px] font-semibold uppercase leading-[1.4] tracking-[0.09em] ${
                    last ? 'text-[#2470C8]' : 'text-ink-faint'
                  }`}
                >
                  {label}
                </p>
                <p className={`mt-1.5 ${cardTitle}`}>{title}</p>
                <p className={`mt-1 text-pretty ${cardBody}`}>{body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Container>
  </section>
);

// ── 1. Services ─────────────────────────────────────────────────────────────

// Six cards, one style. A card is not a link: its one link is the small
// "Learn more" level with the icon (aria-label names the service), shown on
// hover or focus on desktop and always on tablets, phones and touch screens
// (.svc-card / .svc-more in index.css). Three columns on desktop, two on
// tablets, one on phones. Green pool cleanup, HOA and rec / therapy pools
// keep their pages and their header and footer links; they're just not in
// this grid (green pool cleanup left it Dec 12 2026 for vacation rentals).
//
// The descriptions and the one shortened name are the homepage's own:
// SERVICE_TILES is shared with the service pages' "other services" row,
// which keeps its names.
const TILE_COPY: Record<string, { name?: string; line: string }> = {
  '/services/weekly-pool-service/': { line: 'Cleaning, water testing and every standard chemical, on a set day.' },
  '/services/saltwater-pool-service/': {
    name: 'Saltwater pool service',
    line: 'Salt cell cleaning and salt included, with the generator checked every visit.',
  },
  '/services/storm-cleanup/': { line: 'Hurricane and storm debris cleared, most pools in two visits.' },
  '/services/pool-repair/': { line: 'Pumps, filters, heaters and automation, quoted before any work starts.' },
  '/services/commercial-pool-service/': { line: 'Hotels, apartments and gyms, with visits up to daily.' },
  '/services/vacation-rental-pool-service/': {
    line: 'Airbnb and Vrbo pools kept guest-ready, with photo proof of every visit.',
  },
};

const HOME_TILES = SERVICE_TILES.flatMap(({ icon, name, to }) => {
  const copy = to ? TILE_COPY[to] : undefined;
  return to && copy ? [{ icon, to, name: copy.name ?? name, line: copy.line }] : [];
});

const ServicesSection = () => (
  <section aria-labelledby="services-title" className={`bg-surface-alt ${sectionY}`}>
    <Container>
      <div className="text-center">
        <h2 id="services-title" className={`${h2} mx-auto max-w-[46rem] text-sc-navy`}>
          Pool cleaning and service, from one local team.
        </h2>
        <p className={`${sub} mx-auto max-w-[38rem]`}>
          Weekly pool cleaning at one flat rate, plus recovery, repairs and commercial work when you need it.
        </p>
      </div>

      <ul className={`${headerGap} grid gap-[14px] sm:grid-cols-2 lg:grid-cols-3`}>
        {HOME_TILES.map(({ icon: Icon, name, to, line }) => (
          <li key={to} className="svc-card rounded-[12px] bg-white px-6 pb-6 pt-[22px]">
            <div className="flex items-center justify-between gap-4">
              <Icon aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-brand" strokeWidth={1.6} />
              <Link
                to={to}
                aria-label={`Learn more about ${name}`}
                className="svc-more -my-1 rounded-[4px] py-1 text-[14px] font-semibold leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Learn more <span aria-hidden="true">→</span>
              </Link>
            </div>
            <h3 className={`mt-3.5 ${cardTitle}`}>{name}</h3>
            <p className={`mt-1.5 ${cardBody}`}>{line}</p>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 2. Why Suncoast Pool Pros ───────────────────────────────────────────────

// Four reasons, each sourced: the report (the sample report), the flat rate's
// extras (Pricing's "Also included", from the Service Agreement), the Always
// Blue Guarantee (the Guarantees section's wording) and the hours
// (src/lib/contact.ts). One list, drawn twice: tabs from 768px, a plain list
// on phones.
//
// No "licensed and insured" in the fourth row until there's a license number
// and insurance to name (owner's spec, Dec 16 2026).
const WHY_POINTS = [
  {
    icon: MapPin,
    title: 'A report before we leave your driveway',
    body: 'Every reading, every chemical we added and how much, and photos of your pool, time-stamped and GPS-verified at your address. Anything that needs attention is flagged right there.',
  },
  {
    icon: Tag,
    title: 'One flat rate, with the extras included',
    body: 'Filter cleaning, salt cell acid washing, stabilizer top-offs and algaecide treatments are all part of your monthly price. Most companies bill those separately.',
  },
  {
    icon: ShieldCheck,
    title: 'Clear water all week, guaranteed',
    body: 'Our Always Blue Guarantee covers the days between visits too. If your water drifts under our regular care, we come back and make it right at no charge.',
  },
  {
    icon: Phone,
    title: 'A local team you can reach',
    body: 'Based in St. Petersburg. Call or text and you get a real person, Monday to Saturday, 8 AM to 6 PM.',
  },
];

const AUTOPLAY_MS = 3600;
const MANUAL_PAUSE_MS = 9000;

// Holds the phone's email on the top of the report picture, just past Gmail's
// subject and sender rows, whichever row is open: only the first row is about
// the report. Measured at run time in the email's own CSS pixels (the phone is
// scaled): the picture's offset in the scrolled content, clamped to the most
// it can scroll. The picture's box is reserved by its width and height, so it
// can be placed before the lazy picture loads; a resize or rotation that moves
// it places it again.
const usePinReportTop = (bodyRef: React.RefObject<HTMLDivElement | null>) => {
  useEffect(() => {
    const body = bodyRef.current;
    const img = body?.querySelector<HTMLImageElement>('[data-report-image]');
    if (!body || !img) return;
    const place = () => {
      const box = body.getBoundingClientRect();
      const scale = box.height / body.offsetHeight || 1;
      const top = (img.getBoundingClientRect().top - box.top) / scale + body.scrollTop;
      const max = body.scrollHeight - body.clientHeight;
      const to = Math.round(Math.max(0, Math.min(max, top)));
      if (body.scrollTop !== to) body.scrollTop = to;
    };
    place();
    img.addEventListener('load', place);
    const ro = new ResizeObserver(place);
    ro.observe(img);
    window.addEventListener('resize', place);
    window.addEventListener('orientationchange', place);
    return () => {
      img.removeEventListener('load', place);
      ro.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('orientationchange', place);
    };
  }, [bodyRef]);
};

// The tab list keeps the height it has with its longest description open, so
// the section's height never changes as the tabs advance: on tablets the
// phone and the rest of the page sit below the list, and would jump by a line
// every few seconds. Set on the element after hydration, never in the
// prerendered HTML; measured again when the list's width changes. `content-
// start` on the list keeps its rows together at the top of any spare height.
const useSteadyTabHeight = (listRef: React.RefObject<HTMLDivElement | null>, phone: boolean) => {
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let width = -1;
    const measure = () => {
      if (list.offsetWidth === width) return;
      width = list.offsetWidth;
      list.style.minHeight = '';
      // Each description's clip box (0 tall when closed) and its content.
      const clips = [...list.querySelectorAll<HTMLElement>('.rp-desc > span')];
      const h = (el: Element | null) => el?.getBoundingClientRect().height ?? 0;
      const open = clips.reduce((n, c) => n + h(c), 0);
      const tallest = Math.max(0, ...clips.map((c) => h(c.firstElementChild)));
      list.style.minHeight = `${h(list) - open + tallest}px`;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [listRef, phone]);
};

const useMediaQuery = (query: string) => {
  // false until mounted, to match the prerendered HTML.
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
};

// The phone shows a picture of the real report email (REPORT_IMAGE), held on
// the top of the report (usePinReportTop). The picture's alt text is the only
// thing in the phone a screen reader announces.
//
// From 768px up, the four points are tabs, the first open: click, Enter or
// Space picks one and opens its description. While at least 35% of the section
// is on screen they advance on their own every 3.6s, looping; hovering the
// list or focusing a tab holds them, and a pick holds them for 9s. The section
// scrolls past like any other: nothing pins.
//
// Below 768px it's a plain list, every description showing, and nothing moves.
//
// No autoplay with reduced motion, at any width.
// The prerendered HTML is the tab version (no window at build time), so the
// max-width:767px rules on .rp-* in index.css make it LOOK like the list until
// hydration swaps the markup.
const REPORT_IMAGE = {
  src: '/pool-service-report-st-petersburg.webp',
  alt: 'Sample pool service report for a St. Petersburg, FL pool, showing water chemistry readings, chemicals added, tasks completed and photos',
  width: 800,
  height: 4562,
};

const WhySection = () => {
  const [step, setStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Bumped on every manual pick, so the hold restarts.
  const [pick, setPick] = useState(0);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const phone = useMediaQuery('(max-width: 767px)');
  const sectionRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  usePinReportTop(bodyRef);
  useSteadyTabHeight(listRef, phone);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.35), { threshold: [0, 0.35, 1] });
    io.observe(section);
    return () => io.disconnect();
  }, []);

  const running = !reduced && !phone && inView && !hovered && !focused;
  const holding = pick > 0;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => {
      setPick(0);
      setStep((s) => (s + 1) % WHY_POINTS.length);
    }, holding ? MANUAL_PAUSE_MS : AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [running, step, pick, holding]);

  const choose = (i: number) => {
    setStep(i);
    setPick((n) => n + 1);
  };

  return (
    <section ref={sectionRef} aria-labelledby="why-title" className={`report-bg overflow-hidden ${sectionY}`}>
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-20">
        <div>
          {/* A label, not a heading: the guarantee section's eyebrow, in the
              light blue the dark sections use for labels. */}
          <p className={`${eyebrowType} text-sc-ice`}>Why Suncoast Pool Pros</p>
          <h2 id="why-title" className={`${h2} mt-4 text-white`}>
            Why St. Pete pool owners switch to us
          </h2>
          <p className={subDark}>
            We want to earn your business, and then keep earning it. From your first quote to every visit after, we do
            everything in our power to be the best pool service you've ever had. And you never have to take our word
            for it: the proof is in your inbox before we leave your driveway.
          </p>
          {phone ? (
            <ul className={`${headerGap} grid`}>
              {WHY_POINTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-white/[0.06] text-[#53a5d3]">
                    <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 pt-2">
                    <span className="block text-[16.5px] font-semibold tracking-[-0.02em] text-white">{title}</span>
                    <span className="block pt-1 text-[14.5px] leading-[1.6] text-white/[0.62]">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              {/* Tablets (768–1023px): one bar per point, the active one
                  filling over its interval (paused while autoplay is held). */}
              <div
                aria-hidden="true"
                className={`rp-bars${running ? '' : ' is-paused'}${reduced ? ' is-static' : ''}`}
              >
                {WHY_POINTS.map(({ title }, i) => (
                  <span
                    key={`${title}-${i === step ? `${step}-${pick}` : 'x'}`}
                    data-done={i < step ? '' : undefined}
                    data-active={i === step ? '' : undefined}
                    data-long={i === step && holding ? '' : undefined}
                  />
                ))}
              </div>
              <div
                ref={listRef}
                role="tablist"
                aria-label="Why Suncoast Pool Pros"
                className={`${headerGap} grid content-start`}
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                onFocus={() => setFocused(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
                }}
              >
                {WHY_POINTS.map(({ icon: Icon, title, body }, i) => (
                  <button
                    key={title}
                    type="button"
                    role="tab"
                    aria-selected={i === step}
                    onClick={() => choose(i)}
                    className="rp-item flex gap-4 rounded-[12px] py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <span className="r-tile grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-white/[0.06] text-[#53a5d3]">
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span className="min-w-0 pt-2">
                      <span className="block text-[16.5px] font-semibold tracking-[-0.02em] text-white">{title}</span>
                      <span className="rp-desc">
                        <span className="block">
                          <span className="block pt-1 text-[14.5px] leading-[1.6] text-white/[0.62]">{body}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {/* Phones: the phone in a 300px box, centred. Behind it, the blue
            glow (.report-glow), centred on the phone and clipped by the
            section. */}
        <div className="relative mx-auto w-full max-w-[440px] max-md:flex max-md:items-center max-md:justify-center">
          <div aria-hidden="true" className="report-glow" />
          <div className="relative max-md:w-[300px] max-md:shrink-0">
            <PhoneReport scrollRef={bodyRef} reportImage={REPORT_IMAGE} />
          </div>
        </div>
      </Container>
    </section>
  );
};

// ── 3. Reviews ──────────────────────────────────────────────────────────────

// The shortest review as a featured quote across the width, the other two
// below it as two equal cards (ReviewCard, shared with the city pages).
// Straight quote marks, as the homepage's copy uses throughout.
const FEATURED_NAME = 'Praxitelis';
const byName = (name: string) => REVIEWS.find((r) => r.name === name);
const FEATURED = byName(FEATURED_NAME);
const SIDE_REVIEWS = ['Michelle M.', 'Jack K.']
  .map(byName)
  .filter((r): r is (typeof REVIEWS)[number] => !!r);
const straight = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

const Reviews = () => (
  <section aria-labelledby="reviews-title" className={`bg-white ${sectionY}`}>
    <Container>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="reviews-title" className={`${h2} text-sc-navy`}>
            What St. Petersburg pool owners say about Suncoast Pool Pros.
          </h2>
          <p className={sub}>Rated 5.0 on Google.</p>
        </div>
        <a
          href={GOOGLE_REVIEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-[10px] border border-[rgba(36,58,85,0.14)] bg-white px-4 py-2.5 text-[14px] font-semibold text-sc-navy transition-colors hover:border-[rgba(36,58,85,0.3)] sm:self-auto"
        >
          <Stars className="text-[12px]" />
          Read our reviews on Google
          <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
        </a>
      </div>

      {FEATURED && (
        <figure
          className={`${headerGap} flex flex-col gap-5 rounded-[12px] border border-[rgba(36,58,85,0.08)] bg-surface-alt p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-10 sm:px-10 sm:py-[34px]`}
        >
          <div className="min-w-0">
            <Stars className="text-[13px]" />
            <span className="sr-only">Rated 5 out of 5.</span>
            <blockquote className="mt-3 max-w-[40rem] text-pretty text-[21px] font-semibold leading-[1.3] tracking-[-0.02em] text-sc-navy sm:text-[26px]">
              "{straight(FEATURED.quote)}"
            </blockquote>
          </div>
          <figcaption className="shrink-0 text-[14px] text-ink-muted">
            <span className="font-semibold text-sc-navy">{FEATURED.name}</span> · Google review
          </figcaption>
        </figure>
      )}

      <ul className="mt-3 grid gap-3 sm:grid-cols-2">{SIDE_REVIEWS.map((r) => reviewCardStraight(r))}</ul>
    </Container>
  </section>
);

// ── 4. Pricing ──────────────────────────────────────────────────────────────

// One card across the container, in two bands. The top band (gray): the
// owner-given residential range (the FAQ's "How much" answer) and the way to
// an exact price, then, beside it on desktop past a full-height divider, the
// 2-week guarantee and the quote button. The bottom band (white): what every
// weekly visit includes, then what's included that most companies charge
// extra for. Both lists sit on one four-column grid, so their columns line
// up (two columns on tablets, one on phones).
//
// The included items are the FAQ's "What's included" answer; the four extras
// are covered by the Service Agreement's included-services list (stabilizer
// and routine algaecide among the chemicals, salt cell acid washing, the
// filter).
const INCLUDED = [
  'Skimming the surface',
  'Brushing walls and waterline',
  'Vacuuming the pool',
  'Skimmer & pump baskets',
  'Full water test and balance',
  'Equipment check',
  'All standard chemicals',
  'Photo report every visit',
];
const ALSO_INCLUDED = ['Filter cleaning', 'Salt cell acid washing', 'Stabilizer top-offs', 'Algaecide treatments'];

const checkGrid = 'grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4';

const CheckList = ({ items }: { items: string[] }) => (
  <ul className={checkGrid}>
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2.5 text-[15px] leading-[1.45] text-sc-navy">
        <Check aria-hidden="true" className="mt-[2px] h-4 w-4 shrink-0 text-ok" strokeWidth={2.5} />
        {item}
      </li>
    ))}
  </ul>
);

// On the reviews' white, so no top padding of its own: its heading sits one
// section gap (the reviews' bottom padding) below them, not two.
const Pricing = () => (
  <section id="pool-service-cost" aria-labelledby="cost-title" className={`scroll-mt-16 bg-white ${sectionPadBottom}`}>
    <Container>
      <div className="text-center">
        <h2 id="cost-title" className={`${h2} text-sc-navy`}>
          How much is pool service in <span className="whitespace-nowrap">St. Petersburg</span>, FL?
        </h2>
        <p className={`${sub} mx-auto`}>One flat monthly rate for weekly pool cleaning. No nickel-and-diming.</p>
      </div>

      <div
        className={`${headerGap} overflow-hidden rounded-[16px] border border-card-line bg-white shadow-[0_12px_36px_-18px_rgba(36,58,85,0.18)]`}
      >
        {/* Desktop: two columns, each with its own vertical padding, so the
            divider between them runs the band's full height. */}
        <div className="border-b border-card-line bg-surface-alt px-[22px] py-6 sm:px-10 sm:py-9 lg:flex lg:py-0">
          <div className="lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:justify-center lg:py-9 lg:pr-10">
            <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sc-navy">
              {/* The en dash with a thin space each side, never broken. */}
              <span className="whitespace-nowrap text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[40px]">
                $145{'\u2009'}–{'\u2009'}$155
              </span>
              <span className="text-[17px] text-sc-navy/70">a month</span>
            </p>
            <p className="mt-3 text-pretty text-[16px] leading-[1.5] text-ink-muted">
              Send two photos and get your exact price the same day.
            </p>
          </div>

          <div className="mt-6 border-t border-card-line pt-6 lg:mt-0 lg:flex lg:w-[404px] lg:shrink-0 lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:py-9 lg:pl-10">
            <div className="flex items-start gap-2.5">
              <ShieldTick />
              <div className="min-w-0">
                <p className="text-[15px] leading-[1.45] text-sc-navy">
                  <span className="font-semibold">Give us 2 weeks.</span> Love it, or get a full refund.
                </p>
                <p className={`mt-1 ${finePrint}`}>No contract. Often no site visit needed.</p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <QuoteButton className="w-full sm:w-auto" />
              <div className="max-sm:text-center">
                <p className="text-[13.5px] leading-[1.35] text-ink-muted">or call or text</p>
                <a
                  href={PHONE_HREF}
                  className="mt-0.5 inline-block whitespace-nowrap text-[16px] font-semibold text-sc-navy underline-offset-[3px] hover:underline"
                >
                  {PHONE_DISPLAY}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="px-[22px] pb-6 pt-6 sm:px-10 sm:pb-9 sm:pt-8">
          <h3 className={cardTitle}>Our service includes</h3>
          <div className="mt-5">
            <CheckList items={INCLUDED} />
          </div>
          <div className="mt-6 border-t border-card-line pt-6">
            <p className="text-[16px] leading-[1.45]">
              <span className="font-semibold text-sc-navy">Also included.</span>{' '}
              <span className="text-ink-muted">Most companies charge extra.</span>
            </p>
            <div className="mt-4">
              <CheckList items={ALSO_INCLUDED} />
            </div>
          </div>
        </div>
      </div>
    </Container>
  </section>
);

// ── 5. How it works ─────────────────────────────────────────────────────────

const STEPS = [
  {
    title: 'Tell us about your pool',
    body: 'Tap "Get my free quote", or text two photos: one of the pool, one of the equipment. Same-day reply, Monday to Saturday.',
  },
  {
    title: 'Get your flat monthly rate',
    body: 'One monthly number, often without a site visit, and no obligation to take it.',
  },
  {
    title: 'We take it from here',
    body: 'We handle the switch from your current company and usually start within days.',
  },
];

// Desktop: the heading and CTA sit beside the timeline, centered against it.
const HowItWorks = () => (
  <section aria-labelledby="how-title" className={`bg-surface-alt ${sectionY}`}>
    <Container className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-24">
      <div className="lg:self-center">
        <h2 id="how-title" className={`${h2} text-sc-navy`}>
          Starting pool service takes about a minute.
        </h2>
        <p className={`${sub} max-w-[420px]`}>
          You don't sign a contract, and you don't need to be home for any of it.
        </p>
        {/* The link never breaks across lines: when it doesn't fit beside
            the button, all of it drops under. */}
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
          <QuoteButton />
          <a href={SMS_QUOTE_HREF} className="inline-flex items-center gap-2 whitespace-nowrap text-[15px] text-sc-navy/70">
            <MessageSquare className="h-4 w-4 text-sc-navy/55" />
            <span>
              or <span className={inlineLink}>text us 2 photos</span>
            </span>
          </a>
        </div>
      </div>

      {/* The line runs through the centers of the 48px number circles. */}
      <ol className="relative before:absolute before:bottom-12 before:left-[23px] before:top-6 before:w-px before:bg-[linear-gradient(180deg,rgba(38,118,182,0.45),rgba(38,118,182,0.08))]">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className="relative pb-11 pl-[68px] pt-1 last:pb-0 sm:pl-[84px]"
          >
            <span className="step-dot absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-full bg-white text-[16px] font-semibold text-sc-blue">
              {i + 1}
            </span>
            <h3 className={`pt-3 ${cardTitle}`}>{s.title}</h3>
            <p className={`mt-1.5 max-w-[460px] text-pretty ${cardBody}`}>{s.body}</p>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

// ── 6. Guarantees ───────────────────────────────────────────────────────────

// The homepage's own wording for two of the tiles. Same terms as the shared
// text (which Clearwater and St. Pete Beach still use), said more plainly.
const HOME_GUARANTEE_BODIES = {
  alwaysBlue:
    'Your water stays clear and balanced all week, including the days between visits. If it drifts under our regular care, we come back and make it right at no charge.',
  noContract: "Stop any time with 30 days' notice. There's no cancellation penalty.",
};

// Three equal tiles on white (GuaranteeCards, shared with the
// Clearwater page, which holds the terms).
const Guarantees = () => (
  <section aria-labelledby="guarantees-title" className={`bg-white ${sectionY}`}>
    <Container>
      <div className="text-center">
        <h2 id="guarantees-title" className={`${h2} text-sc-navy`}>
          Our guarantees, in writing.
        </h2>
        <p className={`${sub} mx-auto`}>
          Every term below is written into our{' '}
          <Link to="/service-agreement/" className={inlineLink}>
            Service Agreement
          </Link>
          .
        </p>
      </div>

      <GuaranteeCards className={`${headerGap} min-[900px]:grid-cols-3`} bodies={HOME_GUARANTEE_BODIES} />
    </Container>
  </section>
);

// ── 7. Service areas ────────────────────────────────────────────────────────

// From src/lib/cities.ts, the list the footer and menus use. Every area with
// its own page links to it: these are the city pages' strongest internal links
// once this page is the homepage. Linked and plain pills look the same at rest
// (a mix of styles read as inconsistent); the links show on hover. St.
// Petersburg, the home base, is the one navy pill and stays unlinked: this
// page is the St. Petersburg page.
const pill = 'inline-flex items-center gap-1.5 rounded-full py-2.5 pl-3.5 pr-4';
const Areas = () => {
  const { open } = useLandingQuoteSheet();
  return (
  <section id="service-areas" aria-labelledby="areas-title" className={`scroll-mt-16 bg-surface-alt ${sectionY}`}>
    <Container className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
      <div>
        <h2 id="areas-title" className={`${h2} text-sc-navy`}>
          Pool service across <span className="whitespace-nowrap">St. Petersburg</span> and Pinellas County.
        </h2>
        <p className={sub}>
          All of Pinellas, from St. Pete Beach to Palm Harbor, plus South Tampa and Davis Islands. Our routes are
          concentrated here, which is how visits stay on schedule.
        </p>
        <p className="mt-6 text-[15px] text-sc-navy/70">
          Don't see your neighborhood?{' '}
          <button type="button" onClick={open} className={inlineLink}>
            Ask us
          </button>{' '}
          and we'll confirm.
        </p>
      </div>

      <ul className="flex flex-wrap content-center gap-2.5 self-center">
        {cities.map((c) => {
          if (c.slug === 'st-petersburg') {
            return (
              <li key={c.slug} className={`${pill} bg-sc-navy`}>
                <MapPin className="h-[15px] w-[15px] shrink-0 text-sc-ice" strokeWidth={2.25} />
                <span className="text-[14.5px] font-[550] text-white">{c.name}</span>
                <span className="text-[12.5px] text-white/60">{c.blurb}</span>
              </li>
            );
          }
          const inner = (
            <>
              <MapPin className="h-[15px] w-[15px] shrink-0 text-sc-sky" strokeWidth={2.25} />
              <span className="text-[14.5px] font-[550] text-sc-navy transition-colors group-hover:text-sc-blue">
                {c.name}
              </span>
            </>
          );
          return (
            <li key={c.slug} className="flex">
              {c.to ? (
                <Link
                  to={c.to}
                  className={`${pill} group bg-white ring-1 ring-sc-navy/10 transition hover:-translate-y-px hover:ring-sc-blue/40 hover:shadow-[0_6px_16px_-8px_rgba(38,118,182,0.45)]`}
                >
                  {inner}
                </Link>
              ) : (
                <span className={`${pill} bg-white ring-1 ring-sc-navy/10`}>{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </Container>
  </section>
  );
};

// ── 8. St. Petersburg's climate ────────────────────────────────────────────

// What the weather here does to a pool, and what weekly service does about it.
// Each card's last sentence is sourced: test and rebalance every visit (the
// FAQ's "What's included"), most storm pools in two visits (the storm cleanup
// page), the generator checked every visit (the saltwater page), both baskets
// and filter cleaning (Pricing's lists).
//
// The columns are set, not auto-fit (which leaves the fourth card alone on a
// row at tablet widths): one on phones, two from 640px, four from 1024px.
const CLIMATE: { title: string; body: string; link?: TextLink }[] = [
  {
    title: 'Summer rain and heat',
    body: 'Afternoon storms dilute chlorine and shift pH, and warm water lets algae take hold in days. We test and rebalance on every visit, so a week of rain does not turn into a green pool.',
  },
  {
    title: 'Hurricane season',
    body: 'June through November can mean debris, flooding and power outages. Our storm cleanup clears and rebalances most pools in two visits.',
    link: { text: 'storm cleanup', to: '/services/storm-cleanup/' },
  },
  {
    title: 'Salt air and saltwater pools',
    body: 'Near the Gulf and the bay, salt air is hard on equipment, and salt cells scale up quickly in warm water. Our saltwater pool service checks the generator on every visit.',
    link: { text: 'saltwater pool service', to: '/services/saltwater-pool-service/' },
  },
  {
    title: 'Spring pollen and oak leaves',
    body: 'Oak pollen and leaf drop clog baskets and filters fast. We empty both baskets every week, and filter cleaning is included in your flat rate.',
  },
];

// On white, the cards #f7f9fc with the guarantee cards' padding.
const Climate = () => (
  <section aria-labelledby="climate-title" className={`bg-white ${sectionY}`}>
    <Container>
      <h2 id="climate-title" className={`${h2} text-sc-navy`}>
        Pool maintenance built for <span className="whitespace-nowrap">St. Petersburg's</span> climate.
      </h2>
      <p className={sub}>
        Pools here run twelve months a year, so there is no off-season for pool maintenance. Florida heat, daily
        summer storms and salt air each change your water in a different way. Here is what we watch for, and how
        weekly service handles it.
      </p>

      <ul className={`${headerGap} grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4`}>
        {CLIMATE.map(({ title, body, link }) => (
          <li key={title} className="rounded-[12px] border border-card-line bg-surface-alt px-[26px] pb-6 pt-7">
            <h3 className={cardTitle}>{title}</h3>
            <p className={`mt-2 ${cardBody}`}>
              <TextWithLink text={body} link={link} className={inlineLink} />
            </p>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 9. FAQ ──────────────────────────────────────────────────────────────────

// Short, page-specific answers (the long versions live on /faq/). Exported:
// the page's FAQPage schema is built from these, so the schema always matches
// what's on screen. `link` turns one phrase of the answer into a link to the
// page that covers it; the schema keeps the plain text.
type FaqItem = { q: string; a: string; link?: TextLink };
export const LANDING_FAQS: FaqItem[] = [
  {
    q: 'How much does pool service cost in St. Petersburg?',
    a: "Most residential pools in St. Petersburg run $145 to $155 a month. It depends on your pool: its size, the trees around it, its surface and its equipment. Send your address or two photos and we'll reply with your exact flat monthly price the same day. Every standard chemical is included in that price.",
  },
  {
    q: 'Do I need to be home for service?',
    a: 'No. An unlocked gate on your service day, a gate code or a lockbox is all we need. Most customers are at work when we visit, and the report shows exactly what we did.',
  },
  {
    q: 'Do you service saltwater pools?',
    a: 'Yes, on the same flat-rate plan. On a salt pool we also clean the salt cell and check salinity, which keeps the cell from scaling up and failing early.',
    link: { text: 'clean the salt cell and check salinity', to: '/services/saltwater-pool-service/' },
  },
  {
    q: 'How do I switch from my current pool company?',
    a: "Tell your old company you're done, and we pick up on your new weekly day once your price is set, so there's no gap where the pool slips. If it drifted during the handoff, we bring it back to clear and balanced.",
  },
  {
    q: 'My pool is green right now. Can you still help?',
    a: "Yes. Green pool recovery is quoted first, since the chemicals and labor vary so much from pool to pool, and starts once you approve it. When it's clear, you move onto weekly service so it stays that way.",
    link: { text: 'Green pool recovery is quoted first', to: '/services/green-pool-cleanup/' },
  },
  {
    q: 'How soon can you start?',
    a: 'Usually within days. Our routes are concentrated around Pinellas and the beaches, so once your price is confirmed we can slot you onto a nearby route quickly.',
  },
  {
    q: "What's included in weekly pool cleaning?",
    a: 'Every weekly visit covers skimming, brushing the walls and waterline, vacuuming, emptying the skimmer and pump baskets, a full water test and balance, and a filter and equipment check. Standard chemicals are included in your flat rate, and you get a photo report before we leave.',
  },
];

// On #f7f9fc, the white card holding the questions.
const Faq = () => (
  <section aria-labelledby="faq-title" className={`bg-surface-alt ${sectionY}`}>
    <Container className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
      <div>
        <h2 id="faq-title" className={`${h2} text-sc-navy`}>
          Pool service questions, answered.
        </h2>
        <p className={sub}>
          Something else on your mind? Call{' '}
          <a href={PHONE_HREF} className={`${inlineLink} whitespace-nowrap`}>
            {PHONE_DISPLAY}
          </a>{' '}
          and talk to a real person, {HOURS_SHORT}. Or see{' '}
          <Link to="/faq/" className={inlineLink}>
            all our FAQs
          </Link>
          .
        </p>
      </div>

      <div className="divide-y divide-sc-navy/10 rounded-[12px] bg-white px-5 shadow-[0_0_0_1px_rgba(36,58,85,0.08)] sm:px-6">
        {LANDING_FAQS.map(({ q, a, link }) => (
          <details key={q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16.5px] font-semibold text-sc-navy [&::-webkit-details-marker]:hidden">
              <h3 className="tracking-[-0.02em]">{q}</h3>
              <ChevronDown className="h-5 w-5 shrink-0 text-sc-navy/45 transition-transform group-open:rotate-180" />
            </summary>
            <p className="-mt-1 pb-5 pr-10 text-[15.5px] leading-[1.6] text-sc-navy/[0.78]">
              <TextWithLink text={a} link={link} />
            </p>
          </details>
        ))}
      </div>
    </Container>
  </section>
);

// ── 10. Closing CTA ─────────────────────────────────────────────────

// On the dark sections' near-black (.cta-dark), its light centred at the top.
// Each point is sourced: the Service Agreement (no contract), How it works
// (same-day reply, Monday to Saturday) and the Google rating.
const CTA_POINTS = ['No contract', 'Same-day reply, Mon to Sat', 'Rated 5.0 on Google'];

const FinalCta = () => (
  // On the FAQ's #f7f9fc, so no top padding of its own: the card sits one
  // section gap (the FAQ's bottom padding) below the FAQ, not two.
  <section aria-labelledby="cta-title" className={`bg-surface-alt ${sectionPadBottom}`}>
    <Container>
      <div className="cta-dark rounded-[12px] px-5 py-14 text-center sm:px-12 sm:py-[72px]">
        <h2 id="cta-title" className={`${h2} mx-auto max-w-2xl text-white`}>
          Get your flat monthly pool service price today.
        </h2>
        {/* One line on desktop: subDark's 640px max width holds it. */}
        <p className={`${subDark} mx-auto`}>
          Try us for two weeks. If you're not happy, we refund everything you've paid.
        </p>
        {/* Phones: both buttons the card's full width, one above the other.
            The card's padding is 20px there, so "Call or text" and the
            number fit one line from 360px. */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <QuoteButton className="w-full sm:w-auto" />
          <a
            href={PHONE_HREF}
            className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] px-4 text-base font-semibold text-white ring-1 ring-white/25 transition hover:ring-white/50 sm:w-auto sm:px-6"
          >
            <Phone className="h-[18px] w-[18px] shrink-0 text-white/70" />
            {/* The number never splits; on the narrowest phones the label
                breaks before it. */}
            <span>
              Call or text <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>
            </span>
          </a>
        </div>
        <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[14px] text-white/70">
          {CTA_POINTS.map((point) => (
            <li key={point} className="inline-flex items-center gap-1.5">
              <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[#7ab0dc]" strokeWidth={2.5} />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// The sections go inside the page's <main>; the site-wide Footer goes after it.
export const LandingBelowFold = () => (
  <>
    <TrialGuarantee />
    <ServicesSection />
    <WhySection />
    <Reviews />
    <Pricing />
    <HowItWorks />
    <Guarantees />
    <Areas />
    <Climate />
    <Faq />
    <FinalCta />
  </>
);
