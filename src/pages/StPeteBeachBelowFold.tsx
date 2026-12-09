import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Sun,
  Camera,
  CalendarClock,
  MessageSquareText,
  Plus,
  Minus,
  Droplets,
  Wrench,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  ArrowRight,
  ClipboardCheck,
  Waves,
  Check,
  Ban,
} from 'lucide-react';
import { Container } from '@/components/Container';
import { SmartLink } from '@/components/SmartLink';
import { useQuoteSheet } from '@/components/QuoteSheet';
import { reviewCard } from '@/components/landing/ReviewCard';
import { GuaranteeCards } from '@/components/landing/GuaranteeCards';
import { REVIEWS } from '@/lib/reviews';
import { stPeteBeachFaqs } from '@/pages/stPeteBeachFaqs';

/*
 * Everything below the St. Pete Beach hero. The page keeps its own layout and
 * copy, in the homepage brand: the site's primary button, blue #1f7fdb
 * accents on light sections, Geist headings at weight 600.
 *
 * Light sections alternate white and #f5f7fa, and their cards take the other
 * tone with a hairline border. Dark sections ("One pool, two lives", the
 * promise strip, the quote form) sit on the page's navy.
 *
 * Scroll fade-ins run only from 768px with motion allowed (Reveal); on
 * phones and for reduced motion everything is simply there.
 */

// ── Shared styles ──────────────────────────────────────────────────

const h2Base = 'font-display text-3xl md:text-[2.5rem] font-semibold tracking-[-0.02em] leading-tight';
const h2Light = `${h2Base} text-[#243a55]`;
const h2Dark = `${h2Base} text-white`;
const labelLight = 'block mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#1f7fdb]';
const labelDark = 'block mb-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-blue-light';
const subLight = 'text-base sm:text-lg leading-relaxed text-[#475569]';
const cardEdge = 'border border-[rgba(10,22,40,0.10)]';
const iconBoxLight = 'flex items-center justify-center rounded-xl border border-[#1f7fdb]/20 bg-[#1f7fdb]/10';
const primaryButton = 'btn-primary btn-primary-lg';
const linkLight =
  'font-semibold text-[#1f7fdb] underline decoration-[#1f7fdb]/30 underline-offset-[3px] transition-colors hover:text-[#243a55] hover:decoration-[#243a55]';

// ── Scroll reveal (desktop, motion allowed) ────────────────────────

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const REVEAL_WHEN = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';

// Fades its content up the first time it scrolls into view. Progressive: the
// hidden state (data-reveal="") is only set once this has run, and only for
// content still below the fold, so the prerendered HTML is always visible.
const Reveal = ({
  delay = 0,
  className = '',
  children,
}: {
  // This project's JSX types don't add `key` to component props on their own.
  key?: React.Key;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useBeforePaint(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window) || !window.matchMedia(REVEAL_WHEN).matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.setAttribute('data-reveal', '');
    if (delay) el.style.transitionDelay = `${delay}s`;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      el.setAttribute('data-reveal', 'in');
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

// ── Reviews (white) ────────────────────────────────────────────────

// The homepage's Google reviews, as written there (ReviewCard), on grey cards.
const PAGE_REVIEWS = ['Michelle M.', 'Jack K.'].flatMap((name) => REVIEWS.filter((r) => r.name === name));

const ReviewsSection = () => (
  <section aria-labelledby="spb-reviews-title" className="py-16 md:py-24 bg-white">
    <Container>
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelLight}>On the island every week</span>
        <h2 id="spb-reviews-title" className={h2Light}>
          Trusted by St. Pete Beach pool owners.
        </h2>
      </Reveal>
      <ul className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-2 [&>li]:border-[rgba(10,22,40,0.10)] [&>li]:bg-[#f5f7fa] [&>li]:shadow-none">
        {PAGE_REVIEWS.map(reviewCard)}
      </ul>
    </Container>
  </section>
);

// ── "The barrier-island toll" (light grey) ─────────────────────────
// St. Pete Beach's distinct angle: a beachfront pool simply wears faster.
// Salt air, blowing sand, relentless sun, and heavy use all hit at once.
// This is NOT the absentee-owner framing from Treasure — it's about the
// physical environment of a Gulf barrier island. One white panel, a row per
// problem: number, the problem, then what we do about it.
const islandToll = [
  {
    title: 'Salt air eats equipment',
    problem:
      'A few hundred feet from the Gulf, salt air rusts heater cabinets, screws and pump unions in a couple of years, not a decade.',
    response: 'We check and rinse the equipment pad every week, so a $40 fitting gets replaced before it becomes a seized pump.',
  },
  {
    title: 'Sand never stops blowing in',
    problem:
      'Sand settles in the pool, the skimmer and the pump basket, where it scratches the finish and chokes circulation.',
    response: 'We clear it out on every visit, so the water keeps turning over the way it should.',
  },
  {
    title: 'The sun burns chlorine off fast',
    problem: 'Full sun on an unshaded pool strips unprotected chlorine in a matter of hours.',
    response: 'We hold stabilizer in the right band, so the water is still sanitized at 5 p.m.',
  },
  {
    title: 'These pools get used',
    problem:
      'Family, weekend guests and renters use up sanitizer far faster than a quiet backyard pool does.',
    response: 'We dose for how your pool is actually used, not for one nobody swims in.',
  },
];

// Three columns from 800px (56px / 1fr / 1fr); one stacked column below.
const IslandTollSection = () => (
  <section aria-labelledby="spb-toll-title" className="py-16 md:py-24 bg-[#f5f7fa]">
    <Container>
        <Reveal className="max-w-2xl mb-10 md:mb-12">
          <span className={labelLight}>Why Beach Pools Are Different</span>
          <h2 id="spb-toll-title" className={`${h2Light} mb-4`}>
            St. Pete Beach pool service, built for barrier-island wear.
          </h2>
          <p className={subLight}>
            St. Pete Beach is a thin strip of sand between the Gulf and Boca Ciega
            Bay — beautiful to live on, brutal on a pool. From Pass-a-Grille up to
            Upham Beach, salt air, blowing sand, full sun, and steady use gang up in
            a way an inland pool never deals with. Our weekly pool cleaning is tuned
            for exactly that.
          </p>
        </Reveal>

        <Reveal>
          <ol className="overflow-hidden rounded-[16px] border border-[#e3e9f1] bg-white">
            {islandToll.map((item, i) => (
              <li
                key={item.title}
                className="grid gap-x-10 gap-y-2 border-[#e3e9f1] px-[22px] py-6 [&:not(:first-child)]:border-t min-[800px]:grid-cols-[56px_1fr_1fr] min-[800px]:px-9 min-[800px]:py-[30px]"
              >
                <p aria-hidden="true" className="pt-[3px] text-[14px] font-semibold tabular-nums text-sc-azure">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <div>
                  <h3 className="text-[20px] font-display font-semibold leading-[1.3] tracking-[-0.015em] text-[#243a55]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[16px] leading-[1.55] text-[rgba(36,58,85,0.78)]">{item.problem}</p>
                </div>
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-sc-azure">What we do</p>
                  <p className="mt-2 text-[16px] font-medium leading-[1.55] text-[#243a55]">{item.response}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Contextual internal link → cyanuric-acid guide. The stabilizer band is
            the single biggest lever on a full-sun beach pool, so this is the
            natural place to send curious owners deeper (and it passes link
            equity to the pillar guide for SEO). */}
        <Reveal className="mt-6 rounded-2xl border border-[#1f7fdb]/20 bg-[#1f7fdb]/[0.05] p-6 md:p-7 flex flex-col sm:flex-row sm:items-center gap-5">
          <p className="text-[#475569] leading-relaxed text-[15px] flex-1">
            Getting that stabilizer-to-chlorine band right is honestly half the
            job out here — it's the line between water that's still sanitized at
            sunset and water that quit by lunch. Curious how it actually works?
            We wrote up the real science (and the county limits most services
            never mention).
          </p>
          <SmartLink
            to="/pool-care/cyanuric-acid/"
            className="group inline-flex items-center gap-2 shrink-0 text-[#1f7fdb] font-semibold text-[15px] hover:text-[#243a55] transition-colors"
          >
            Read our cyanuric acid guide
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </SmartLink>
        </Reveal>
      </Container>
    </section>
);

// ── "One pool, two lives" (dark) ───────────────────────────────────
// St. Pete Beach's signature mix: a pool that's a private retreat half the
// year and a guest/rental pool the other half. Distinct from Treasure's
// "during a booking / between bookings" failure framing — this is about the
// dual identity of the same pool, and tuning service to both modes.
// Two open columns between hairline rules (one between them too); stacked
// under 800px. The services' "Vacation rental pools" card links here.
const MODES = [
  {
    label: "When it's yours",
    title: "A retreat that's always ready",
    body: "Walk out the lanai door and the water is clear and balanced, with no test kit and no chores. Because we're there every week, slow problems like rising stabilizer or a scaling salt cell get caught early.",
    listLabel: 'What ready means',
    items: [
      'Balanced, swim-ready chemistry',
      'Clean tile, baskets and skimmers',
      'Equipment running quiet and efficient',
      'No to-do list waiting for you',
    ],
    Icon: Check,
    iconClass: 'text-sc-ice',
  },
  {
    label: "When it's theirs",
    title: 'Guest-safe under real load',
    body: 'A full house on a 90-degree afternoon chews through sanitizer, and free chlorine can crash in a day while the water still looks perfect. We dose for how hard the pool is working, with enough in reserve to reach the next visit.',
    listLabel: 'What it prevents',
    items: [
      'A guest stepping into under-sanitized water',
      'Skin or ear irritation traced back to the pool',
      'A one-star line about "the green pool"',
      'An emergency call the day a family arrives',
    ],
    Icon: Ban,
    iconClass: 'text-white/50',
  },
];

const TwoModesSection = () => (
  <section
    id="one-pool-two-lives"
    aria-labelledby="spb-modes-title"
    className="py-16 md:py-24 bg-[#07111c] relative overflow-hidden scroll-mt-16"
  >
    <div className="absolute top-1/3 -right-20 w-[420px] h-[420px] rounded-full bg-brand-blue/[0.06] blur-[140px] pointer-events-none" />
    <div className="absolute bottom-0 -left-24 w-[420px] h-[420px] rounded-full bg-brand-blue/[0.05] blur-[140px] pointer-events-none" />

    <Container className="relative z-10">
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelDark}>One Pool, Two Lives</span>
        <h2 id="spb-modes-title" className={`${h2Dark} mb-4`}>
          Your retreat one month, a guest's highlight the next.
        </h2>
        <p className="section-subtext">
          A lot of St. Pete Beach pools live a double life — your private getaway
          part of the year, a vacation rental or family hub the rest. From
          Gulf-front condos near the Don CeSar to single-family homes on Vina del
          Mar, each mode asks something different from the water. Our weekly pool
          service covers both, so the handoff is invisible.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 border-y border-white/[0.14] min-[800px]:grid-cols-2">
        {MODES.map((mode, i) => (
          <Reveal
            key={mode.title}
            delay={i * 0.08}
            className={`py-11 ${
              i === 0
                ? 'min-[800px]:pr-14'
                : 'border-t border-white/[0.14] min-[800px]:border-l min-[800px]:border-t-0 min-[800px]:pl-14'
            }`}
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sc-ice">{mode.label}</p>
            <h3 className="mt-3 text-[26px] font-display font-semibold leading-[1.2] tracking-[-0.02em] text-white">
              {mode.title}
            </h3>
            <p className="mt-4 text-[16.5px] leading-[1.6] text-white/[0.74]">{mode.body}</p>
            <p className="mt-[30px] text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/50">
              {mode.listLabel}
            </p>
            <ul className="mt-3.5 grid gap-[11px] text-[15.5px] text-white/[0.92]">
              {mode.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <mode.Icon aria-hidden="true" className={`mt-[3px] h-4 w-4 shrink-0 ${mode.iconClass}`} strokeWidth={2.25} />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10 flex items-center justify-center gap-3 text-center">
        <Droplets className="w-5 h-5 text-brand-blue-light shrink-0" />
        <p className="text-gray-400 text-[15px]">
          One weekly service —
          <span className="text-white"> tuned to whichever life your pool is living that week.</span>
        </p>
      </Reveal>
    </Container>
  </section>
);

// ── "What actually gets done every week" (white) ───────────────────
// The page sells the philosophy well but never lists the concrete weekly
// checklist owners actually want to see. This grounds the promise (and is
// dense with the literal "pool cleaning" search terms a service page should
// rank for). Kept truthful to a standard full-service weekly visit.
const weeklyChecklist = [
  'Skim the surface — leaves, blown sand, lovebugs, whatever the Gulf left behind',
  'Brush the walls, steps, and waterline tile so nothing gets a foothold',
  'Vacuum the floor whenever it needs it, not just when you ask',
  'Empty the skimmer and pump baskets',
  'Check the filter and clean or backwash it on schedule',
  'Test and balance the full panel — chlorine, pH, alkalinity, stabilizer, salt',
  'Walk the equipment pad for salt corrosion, leaks, and a scaling salt cell',
  'Add your standard weekly chemicals — already in the flat rate',
];

const WeeklyVisitSection = () => (
  <section aria-labelledby="spb-weekly-title" className="py-16 md:py-24 bg-white">
    <Container>
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelLight}>What's In Every Weekly Visit</span>
        <h2 id="spb-weekly-title" className={`${h2Light} mb-4`}>
          No mystery to it. Here's the actual checklist.
        </h2>
        <p className={subLight}>
          Same routine, same order, every single week — whether you're standing
          on the deck watching or somewhere up north for the season. This is what
          your St. Pete Beach pool cleaning covers, start to finish, before the
          report lands in your inbox.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
        {weeklyChecklist.map((item, i) => (
          <Reveal
            key={item}
            delay={(i % 2) * 0.06}
            className={`flex items-start gap-3 rounded-xl bg-[#f5f7fa] ${cardEdge} p-4 md:p-5`}
          >
            <CheckCircle2 className="w-5 h-5 text-[#1f7fdb] shrink-0 mt-0.5" />
            <p className="text-[#475569] text-[15px] leading-relaxed">{item}</p>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-8 flex items-center justify-center gap-3 text-center">
        <ClipboardCheck className="w-5 h-5 text-[#1f7fdb] shrink-0" />
        <p className="text-[#475569] text-[15px]">
          Then it's all written up —
          <span className="text-[#243a55]"> numbers, what got done, and photos in your inbox before we leave.</span>
        </p>
      </Reveal>
    </Container>
  </section>
);

// ── "Simple for you. Thorough at the pool." (light grey) ───────────
const processSteps = [
  {
    icon: CalendarClock,
    step: 'A familiar tech, same day every week',
    body:
      "Your pool goes on a consistent route — same day each week, with a vetted tech who learns your equipment, how to get to the lanai, the way your particular pool handles the salt and the sun. Nobody's relearning your property from scratch.",
  },
  {
    icon: Camera,
    step: 'A report hits your inbox after every visit',
    body:
      "Chemistry numbers, what got done, photos of the pool — in your inbox before we leave the property. At the house, up north, or forwarding it to a guest, you always know exactly where the water stands. No guessing whether anyone showed up.",
  },
  {
    icon: MessageSquareText,
    step: 'Need us? Text a real local',
    body:
      "Extra clean before the family flies in, a question after a storm blows through — you text or call an actual person here on the coast and hear back the same day. We're a St. Pete crew. Not a call center, not a franchise.",
  },
];

const ProcessSection = () => {
  const { open: openQuoteSheet } = useQuoteSheet();
  return (
    <section aria-labelledby="spb-process-title" className="py-16 md:py-24 bg-[#f5f7fa]">
      <Container>
        <Reveal className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <span className={labelLight}>How Weekly Service Works</span>
          <h2 id="spb-process-title" className={`${h2Light} mb-4`}>
            Simple for you. Thorough at the pool.
          </h2>
          <p className={subLight}>
            You shouldn't have to manage your pool service. Here's the whole
            arrangement — three things, then it just runs.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 max-w-5xl mx-auto">
          {processSteps.map((item, i) => (
            <Reveal
              key={item.step}
              delay={i * 0.1}
              className={`rounded-2xl bg-white ${cardEdge} shadow-[0_1px_2px_rgba(10,22,40,0.04)] p-6 md:p-7`}
            >
              <div className={`${iconBoxLight} w-12 h-12 mb-5`}>
                <item.icon className="w-6 h-6 text-[#1f7fdb]" />
              </div>
              <h3 className="text-lg font-display font-semibold tracking-[-0.02em] text-[#243a55] mb-2 leading-snug">
                {item.step}
              </h3>
              <p className="text-[#475569] leading-relaxed text-[15px]">{item.body}</p>
            </Reveal>
          ))}
        </div>

        {/* Phones: the sticky bar covers this. */}
        <Reveal className="mt-12 flex flex-col items-center gap-3 max-md:hidden">
          <button type="button" onClick={openQuoteSheet} className={primaryButton}>
            Get My Beach Pool Quote
          </button>
          <p className="text-[#475569] text-sm text-center">
            Flat monthly rate · Chemicals included · Cancel any time
          </p>
        </Reveal>
      </Container>
    </section>
  );
};

// ── Services (light grey, right after the hero) ────────────────────

const SERVICES = [
  {
    title: 'Weekly pool service',
    line: 'Cleaning, testing and every standard chemical, on a set day.',
    to: '/services/weekly-pool-service/',
  },
  {
    title: 'Saltwater pool care',
    line: 'Cell inspection and chemistry tuned for salt systems near the Gulf.',
    to: '/services/saltwater-pool-service/',
  },
  {
    title: 'Pool repair and equipment',
    line: 'Pumps, filters and heaters repaired or replaced, plus salt conversions. Quoted before any work.',
    to: '/services/pool-repair/',
  },
  {
    title: 'Vacation rental pools',
    line: 'Guest-ready water between Airbnb and VRBO stays, dosed for heavy use, with a report after every visit.',
    // This page's own "One pool, two lives" section, not another page.
    to: '#one-pool-two-lives',
  },
  {
    title: 'Storm cleanup',
    line: 'Debris removed and water rebalanced after a named storm.',
    to: '/services/storm-cleanup/',
  },
  {
    title: 'Green pool recovery',
    line: 'From green back to clear, with an up-front price.',
    to: '/services/green-pool-cleanup/',
  },
];

// Cards from 600px (two across, three from 900px); below 600px compact rows,
// title and arrow only. Grey with white cards: it follows the dark hero and
// sits above the white reviews.
const serviceCard = `group flex w-full items-center justify-between gap-3 rounded-[14px] bg-white ${cardEdge} px-4 py-3.5 transition-colors hover:border-[#1f7fdb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f7fdb] min-[600px]:flex-col min-[600px]:items-start min-[600px]:justify-start min-[600px]:p-6`;

// A route goes through SmartLink (chunk preload on intent); a #hash is a plain
// in-page jump.
const ServiceCardLink = ({ to, children }: { to: string; children: React.ReactNode }) =>
  to.startsWith('#') ? (
    <a href={to} className={serviceCard}>
      {children}
    </a>
  ) : (
    <SmartLink to={to} className={serviceCard}>
      {children}
    </SmartLink>
  );

const ServicesSection = () => (
  <section aria-labelledby="spb-services-title" className="py-16 md:py-24 bg-[#f5f7fa]">
    <Container>
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelLight}>Full-service pool care</span>
        <h2 id="spb-services-title" className={`${h2Light} mb-4`}>
          Everything your St. Pete Beach pool needs, from one local team.
        </h2>
        <p className={subLight}>
          Weekly service is where most St. Pete Beach owners start. The same team handles everything else.
        </p>
      </Reveal>
      <ul className="grid grid-cols-1 gap-2.5 min-[600px]:grid-cols-2 min-[600px]:gap-4 min-[900px]:grid-cols-3">
        {SERVICES.map((svc) => (
          <li key={svc.to} className="flex">
            <ServiceCardLink to={svc.to}>
              <span className="block text-[16px] font-display font-semibold tracking-[-0.02em] leading-snug text-[#243a55] min-[600px]:text-[17px]">
                {svc.title}
              </span>
              <span className="hidden flex-1 text-[14.5px] leading-[1.5] text-[#475569] min-[600px]:block">
                {svc.line}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#1f7fdb] min-[600px]:mt-2">
                <span className="hidden min-[600px]:inline">Learn more</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]"
                  strokeWidth={2.25}
                />
              </span>
            </ServiceCardLink>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── "St. Pete Beach, north to south" (light grey) ──────────────────
// The island top to bottom: a vertical line with a dot per stretch, NORTH at
// the top and SOUTH at the bottom.
const STRETCHES = [
  {
    name: 'Upham Beach and the north end',
    body: 'Open Gulf exposure near Blind Pass. Wind carries sand into the pool, so baskets and filters get extra attention.',
  },
  {
    name: 'Belle Vista',
    body: 'Bayside streets and canal-front homes. Pools sit close to the seawall, where salt spray reaches the equipment pad.',
  },
  {
    name: 'Gulf Boulevard and the Don CeSar area',
    body: 'Condominiums and resort-side homes. Community pools and private pools both need steady chemistry under heavy use.',
  },
  {
    name: 'Vina del Mar',
    body: 'Island homes on Boca Ciega Bay. Water on every side means salt air year-round, and many owners are here for part of the year.',
  },
  {
    name: 'Pass-a-Grille',
    body: 'The historic southern tip, a few blocks wide between Gulf and bay. Smaller, older pools where equipment care matters most.',
  },
];

const compass = 'text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1f7fdb]';

const NorthToSouthSection = () => (
  <section aria-labelledby="spb-area-title" className="py-16 md:py-24 bg-[#f5f7fa]">
    <Container className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:items-start">
      <Reveal>
        <span className={labelLight}>Where we work</span>
        <h2 id="spb-area-title" className={`${h2Light} mb-4`}>
          St. Pete Beach, north to south.
        </h2>
        <p className={subLight}>
          Our route runs the length of the island every week. Each stretch treats a pool a little differently, and
          your technician knows which one you&rsquo;re on.
        </p>
        <p className="mt-6 text-[15px] leading-relaxed text-[#475569]">
          Also nearby:{' '}
          <SmartLink to="/treasure-island-fl/" className={linkLight}>
            Treasure Island
          </SmartLink>{' '}
          ·{' '}
          <SmartLink to="/snell-isle-fl/" className={linkLight}>
            Snell Isle
          </SmartLink>{' '}
          ·{' '}
          <SmartLink to="/gulfport-fl/" className={linkLight}>
            Gulfport
          </SmartLink>{' '}
          ·{' '}
          <SmartLink to="/" className={linkLight}>
            St. Petersburg
          </SmartLink>
        </p>
      </Reveal>

      <Reveal className="relative">
        {/* The island's line, between the NORTH and SOUTH labels. */}
        <span aria-hidden="true" className="absolute left-[6px] top-7 bottom-7 w-0.5 rounded-full bg-[#1f7fdb]/25" />
        <p aria-hidden="true" className={compass}>
          North
        </p>
        <ol className="relative mt-5 space-y-6">
          {STRETCHES.map((s) => (
            <li key={s.name} className="relative pl-9">
              <span
                aria-hidden="true"
                className="absolute left-0 top-[5px] h-3.5 w-3.5 rounded-full bg-white ring-[3px] ring-[#1f7fdb]"
              />
              <h3 className="text-[17px] font-display font-semibold tracking-[-0.02em] leading-snug text-[#243a55]">
                {s.name}
              </h3>
              <p className="mt-1 text-[15px] leading-relaxed text-[#475569]">{s.body}</p>
            </li>
          ))}
        </ol>
        <p aria-hidden="true" className={`${compass} mt-5`}>
          South
        </p>
      </Reveal>
    </Container>
  </section>
);

// ── "Salt-tested. Sun-ready. Always clear." (dark) ─────────────────
const PromiseStrip = () => (
  // Transparent — the page's navy and bg-mesh show through. The two hairline
  // rules top and bottom are what frame it as a distinct band.
  <section aria-labelledby="spb-strip-title" className="py-16 md:py-24 relative overflow-hidden">
    <div className="absolute top-[-30%] left-1/2 -translate-x-1/2 w-[80%] h-[100%] bg-brand-blue/[0.07] rounded-full blur-[150px] pointer-events-none" />
    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.025] via-transparent to-transparent pointer-events-none" />
    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent pointer-events-none" />
    <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent pointer-events-none" />
    <div className="page-container max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
      <Reveal>
        <h2 id="spb-strip-title" className={`${h2Dark} mb-4`}>
          Salt-tested. Sun-ready. Always clear.
        </h2>
        <p className="section-subtext max-w-2xl mx-auto mb-8">
          A consistent, vetted technician, full chemistry balance, and a
          photo-verified report after every visit — for one flat monthly rate.
          No contracts, no surprise chemical bills, no green water on the beach.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-gray-300">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-blue-light" /> Always Blue Guarantee
          </span>
          <span className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-brand-blue-light" /> Equipment checked every visit
          </span>
          <span className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand-blue-light" /> GPS-verified service
          </span>
        </div>

        {/* Local service-area line — names the neighborhoods we cover for
            long-tail local search ("pool service [neighborhood]"). Real
            geography, kept truthful to the St. Pete Beach barrier island. */}
        <p className="mt-8 text-[13px] text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Serving pools across St. Pete Beach, FL — Pass-a-Grille, Vina del Mar,
          Don CeSar, Upham Beach, Belle Vista, and the Gulf Blvd condos and
          waterfront homes along Boca Ciega Bay.
        </p>
      </Reveal>
    </div>
  </section>
);

// ── FAQ (white) ────────────────────────────────────────────────────
const FaqSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="spb-faq-title" className="py-16 md:py-24 bg-white">
      <div className="page-container max-w-3xl mx-auto px-4 sm:px-6">
        <Reveal className="text-center mb-10 md:mb-12">
          <span className={labelLight}>St. Pete Beach Pool Service</span>
          <h2 id="spb-faq-title" className={h2Light}>
            Questions, answered.
          </h2>
        </Reveal>

        <div className="space-y-3">
          {stPeteBeachFaqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const panelId = `spb-faq-panel-${index}`;
            const buttonId = `spb-faq-button-${index}`;
            return (
              <div
                key={index}
                className={`faq-item rounded-2xl overflow-hidden bg-[#f5f7fa] ${cardEdge} transition-colors hover:bg-[#eef2f6] ${isOpen ? 'is-open' : ''}`}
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
                      className="px-6 pb-6 text-[#475569] leading-relaxed border-t border-[rgba(10,22,40,0.08)] pt-4"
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

// ── Pool care guides (light grey) ──────────────────────────────────
// Internal-link cluster → our pillar guides. Every topic here is one the
// barrier-island copy already raises (sun/stabilizer, salt cells, green-pool
// recovery, equipment), so the links are genuinely relevant — which is what
// makes them worth crawling, and what keeps a curious owner on the site.
const relatedGuides: Array<{
  to: string;
  icon: typeof Sun;
  title: string;
  blurb: string;
}> = [
  {
    to: '/pool-care/cyanuric-acid/',
    icon: Sun,
    title: 'Cyanuric acid & your chlorine',
    blurb:
      "The stabilizer band that decides whether your chlorine survives the afternoon sun — and the county limits most services skip.",
  },
  {
    to: '/pool-care/salt-water-vs-chlorine/',
    icon: Droplets,
    title: 'Salt water vs. chlorine',
    blurb:
      "What a salt system really does near the coast, what it costs, and whether it's worth it for a beach pool.",
  },
  {
    to: '/pool-care/green-pool/',
    icon: Waves,
    title: 'How to clear a green pool',
    blurb:
      "Why a pool turns after a storm or a missed week, and the step-by-step that actually brings it back to blue.",
  },
  {
    to: '/pool-care/variable-speed-pumps/',
    icon: Wrench,
    title: 'Variable-speed pumps',
    blurb:
      "The upgrade that quietly cuts a pool's biggest energy bill — and why it matters more when salt air is wearing on your gear.",
  },
];

const RelatedGuidesSection = () => (
  <section aria-labelledby="spb-guides-title" className="py-16 md:py-24 bg-[#f5f7fa]">
    <Container>
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelLight}>Pool Care, Explained</span>
        <h2 id="spb-guides-title" className={`${h2Light} mb-4`}>
          The stuff we'd tell you at the pool anyway.
        </h2>
        <p className={subLight}>
          We put the things people ask us most into plain-English guides — no
          jargon, no upsell. Whether you're a customer or just trying to keep your
          own beach pool honest, dig in.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
        {relatedGuides.map((g, i) => (
          <Reveal key={g.to} delay={(i % 2) * 0.06}>
            <SmartLink
              to={g.to}
              className={`group rounded-2xl bg-white ${cardEdge} p-6 md:p-7 flex items-start gap-4 h-full transition-colors hover:border-[#1f7fdb]/40`}
            >
              <div className={`${iconBoxLight} shrink-0 w-11 h-11`}>
                <g.icon className="w-5 h-5 text-[#1f7fdb]" />
              </div>
              <div className="flex-1">
                <h3 className="text-[17px] font-display font-semibold tracking-[-0.02em] text-[#243a55] mb-1.5 flex items-center gap-1.5">
                  {g.title}
                  <ArrowRight className="w-4 h-4 text-[#475569]/60 transition-all group-hover:text-[#1f7fdb] group-hover:translate-x-0.5" />
                </h3>
                <p className="text-[#475569] text-[14px] leading-relaxed">{g.blurb}</p>
              </div>
            </SmartLink>
          </Reveal>
        ))}
      </div>
    </Container>
  </section>
);

// ── Promises (white, directly above the quote form) ────────────────
// The homepage's three written promises (GuaranteeCards holds the terms),
// with the plain cards on grey to sit on white.
const PromisesSection = () => (
  <section aria-labelledby="spb-promises-title" className="py-16 md:py-24 bg-white">
    <Container>
      <Reveal className="max-w-2xl mb-10 md:mb-12">
        <span className={labelLight}>In writing</span>
        <h2 id="spb-promises-title" className={h2Light}>
          Three promises, in your Service Agreement.
        </h2>
      </Reveal>
      <GuaranteeCards className="min-[900px]:grid-cols-3 [&>li:not(:first-child)]:bg-[#f5f7fa]" />
    </Container>
  </section>
);

// In the order the page reads; the quote form (dark) follows in
// StPeteBeachPage. Services come first, right after the hero (and, on phones,
// the report phone's own section).
const StPeteBeachBelowFold = () => (
  <>
    <ServicesSection />
    <ReviewsSection />
    <IslandTollSection />
    <TwoModesSection />
    <WeeklyVisitSection />
    <ProcessSection />
    <NorthToSouthSection />
    <PromiseStrip />
    <FaqSection />
    <RelatedGuidesSection />
    <PromisesSection />
  </>
);

export default StPeteBeachBelowFold;
