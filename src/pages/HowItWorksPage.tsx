import React, { useId, useState } from 'react';
import {
  ArrowRight,
  Check,
  CreditCard,
  DollarSign,
  Droplet,
  Minus,
  Phone,
  Plus,
  Shield,
  Sun,
  Wrench,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { QuoteButton } from '@/components/landing/sectionKit';
import { LightPill, LightShell, gradientText, iconTileTone, lightFocus, navyPanel } from '@/components/landing/lightKit';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';

/*
 * /how-it-works: the light design of the Contact, Treasure Island and
 * Seminole pages (lightKit). Ads send clicks here: "Get my price" opens the
 * city pages' quote popup, which reports a finished quote itself, and every
 * tel: link is counted by the site-wide listener in App.tsx.
 *
 * Breakpoints (lightKit): a phone is 640px and below (max-[641px]), a tablet
 * 641 to 900px (min-[641px]:max-[901px]), desktop 901px up (min-[901px]).
 */

const PAGE_TITLE = 'How Weekly Pool Service Works in St. Petersburg | Suncoast Pool Pros';
const PAGE_DESC =
  'How Suncoast Pool Pros works: same-day quote, one flat monthly rate, month to month. Most pools $145 to $155 a month, chemicals included.';

// Onboarding steps: also the source for the HowTo JSON-LD below, so the
// schema always says what the page says.
const ONBOARDING_STEPS = [
  {
    title: 'Reach out',
    text: `Text your address and two photos of your pool, call ${PHONE_DISPLAY}, or use the quick form. We reply the same day.`,
  },
  {
    title: 'Get your flat monthly price',
    text: 'Most pools run $145 to $155 a month. We can usually quote without a visit.',
  },
  {
    title: 'Approve and sign up',
    text: 'Service is month to month with no contract. Approve the quote and we set up billing.',
  },
  {
    title: 'We add you to a route',
    text: 'Our routes are concentrated in St. Petersburg and Pinellas County, so most pools start within days.',
  },
  {
    title: 'First visit and report',
    text: 'We service the pool and send a written report. You do not need to be home. We only need safe access.',
  },
];

const BILLING_CARDS = [
  {
    Icon: DollarSign,
    title: 'One flat monthly rate',
    text: 'Weekly cleaning and all standard chemicals are in one monthly price. Summer does not add chemical surcharges.',
  },
  {
    Icon: CreditCard,
    title: 'How you pay',
    text: 'Pay by bank transfer (ACH) or any major credit card. ACH is free. Cards carry a small processing fee.',
  },
  {
    Icon: Wrench,
    title: 'What is billed separately',
    text: 'Repairs, replacement parts, green pool recoveries and major storm cleanups. We quote each one and wait for your approval before starting.',
  },
];

const CARE_CARDS = [
  {
    Icon: Check,
    title: 'What every visit includes',
    text: 'We brush the walls, steps and waterline, skim, vacuum and empty the baskets. Then we test and balance chlorine, pH, alkalinity and stabilizer, and check the pump, filter and salt system.',
  },
  {
    Icon: Sun,
    title: 'Stabilizer (CYA) and chlorine',
    text: 'Stabilizer protects chlorine from the Florida sun. Too much of it stops chlorine from working, so a pool can test normal and still turn green. We track the ratio every visit and adjust early.',
  },
  {
    Icon: Droplet,
    title: 'Saltwater pools',
    text: 'A salt system makes chlorine from salt. We clean the salt cell, check salinity and balance the rest of the water on the same flat-rate plan.',
  },
  {
    Icon: Shield,
    title: 'Report and Always Blue Guarantee',
    text: 'You get a written report with your water readings after every visit. If your water is not clear while you are on a weekly plan, we come back and make it right.',
  },
];

// Short, page-specific answers; the long versions live on /faq/ (a near copy
// of those made this page read as a duplicate of it).
const QUICK_FAQ = [
  {
    q: 'Do I need to be home for service?',
    a: 'No. Most customers are not home. Give us gate access and each visit runs on schedule. A written report shows what was done.',
  },
  {
    q: 'Do you require a long-term contract?',
    a: 'No. Service is month to month with no cancellation penalty. Pause for a season or stop any time with notice.',
  },
  {
    q: 'Will I have the same technician each week?',
    a: 'Yes, that is how we build our routes. One vetted technician is assigned to your pool, so small problems get caught early.',
  },
  {
    q: 'How quickly can you start service?',
    a: 'Often within days of confirming your quote, because our routes are concentrated in Pinellas County. Call or text your address for an exact start date.',
  },
];

const howToSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to start pool service with Suncoast Pool Pros in St. Petersburg, FL',
  description:
    'How weekly flat-rate pool service works with Suncoast Pool Pros, from your first quote to your recurring weekly visit in St. Petersburg and the Tampa Bay area.',
  step: ONBOARDING_STEPS.map((s, i) => ({
    '@type': 'HowToStep',
    position: i + 1,
    name: s.title,
    text: s.text,
  })),
};

// Page JSON-LD. Passed through the page-meta hook so it lands in the
// PRERENDERED head: an effect never runs during renderToString.
const PAGE_SCHEMA = [howToSchema];

// ── Shared pieces ───────────────────────────────────────────────────────────

/** The content column: 1040px (Quick answers 820px), 24px sides, 18px on a phone. */
const Wrap = ({
  narrow = false,
  className = '',
  children,
}: {
  narrow?: boolean;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={`mx-auto w-full ${narrow ? 'max-w-[820px]' : 'max-w-[1040px]'} px-6 max-[641px]:px-[18px] ${className}`}>
    {children}
  </div>
);

/** Section padding: 72px, 60px on a tablet, 48px on a phone. */
const sectionY = 'py-[72px] max-[901px]:py-[60px] max-[641px]:py-12';

// No colour here: navy on the page, white in the closing card.
const h2Class =
  'text-[clamp(26px,3.2vw,36px)] font-bold leading-[1.15] tracking-[-0.03em] text-balance max-[641px]:text-[27px]';

const SectionHead = ({ eyebrow, title, sub, id }: { eyebrow: string; title: string; sub: string; id: string }) => (
  <div>
    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2676b6]">{eyebrow}</p>
    <h2 id={id} className={`mt-2.5 text-sc-navy ${h2Class}`}>
      {title}
    </h2>
    <p className="mt-3 max-w-[34rem] text-[16.5px] leading-[1.6] text-sc-navy/70">{sub}</p>
  </div>
);

const card = 'rounded-[22px] bg-white ring-1 ring-sc-navy/[0.07] max-[641px]:rounded-[20px]';

/** The white outline phone button (the closing card passes its on-dark ring). */
const PhoneLink = ({ onDark = false }: { onDark?: boolean }) => (
  <a
    href={PHONE_HREF}
    className={`inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[22px] text-base font-semibold transition max-[641px]:h-[52px] max-[641px]:w-full ${
      onDark
        ? 'text-white ring-1 ring-inset ring-white/30 hover:ring-white/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
        : `bg-white text-sc-navy ring-1 ring-inset ring-sc-navy/[0.16] hover:ring-sc-navy/30 ${lightFocus}`
    }`}
  >
    <Phone aria-hidden="true" className={`h-[18px] w-[18px] ${onDark ? 'text-white/70' : 'text-sc-navy/60'}`} strokeWidth={2.25} />
    {PHONE_DISPLAY}
  </a>
);

/** Get my price + the phone: side by side, stacked full width on a phone. */
const Ctas = ({ onDark = false }: { onDark?: boolean }) => (
  <div className="mt-7 flex flex-wrap items-center justify-center gap-3 max-[641px]:flex-col max-[641px]:items-stretch max-[641px]:gap-2.5">
    <QuoteButton className="max-[641px]:h-[52px] max-[641px]:w-full" />
    <PhoneLink onDark={onDark} />
  </div>
);

// ── Sections ────────────────────────────────────────────────────────────────

const Hero = () => (
  <section className="pb-14 pt-[72px] text-center max-[901px]:pb-11 max-[901px]:pt-14 max-[641px]:py-9">
    <Wrap>
      <LightPill>How it works</LightPill>
      {/* The page's one h1. Line two is its own block so it never shares a
          line with line one; on a phone line one breaks after "pool", so the
          heading always reads in three balanced lines there. */}
      <h1 className="mx-auto mt-5 max-w-[48rem] text-[clamp(34px,4.8vw,54px)] font-bold leading-[1.05] tracking-[-0.035em] text-sc-navy max-[641px]:text-[35px]">
        <span className="block text-balance">
          How our pool <br className="min-[641px]:hidden" />
          service works
        </span>
        <span className="block">
          <span className={gradientText}>in St. Petersburg</span>
        </span>
      </h1>
      <p className="mx-auto mt-4 max-w-[38rem] text-[17px] leading-[1.6] text-sc-navy/70 max-[641px]:text-[16px]">
        From your first quote to your first weekly visit, here is what to expect.
      </p>
      <p className="mt-2.5 text-[14px] text-sc-navy/60">Most pools run $145 to $155 a month, chemicals included.</p>
      <Ctas />
    </Wrap>
  </section>
);

const GettingStarted = () => (
  <section aria-labelledby="hiw-steps" className={sectionY}>
    <Wrap className="grid gap-12 min-[901px]:grid-cols-[0.8fr_1.2fr] max-[901px]:gap-8 max-[641px]:gap-6">
      {/* Desktop: the heading stays in view while the steps scroll past. */}
      <div className="min-[901px]:sticky min-[901px]:top-24 min-[901px]:self-start">
        <SectionHead
          id="hiw-steps"
          eyebrow="Getting started"
          title="Five steps to your first visit"
          sub="No contract and no obligation. Most pools go from first message to first cleaning within days."
        />
      </div>
      <ol className={`${card} divide-y divide-sc-navy/[0.08] p-8 max-[641px]:p-[22px]`}>
        {ONBOARDING_STEPS.map((step, i) => (
          <li
            key={step.title}
            className="grid grid-cols-[36px_minmax(0,1fr)] gap-4 py-[22px] first:pt-0 last:pb-0 max-[641px]:grid-cols-[32px_minmax(0,1fr)] max-[641px]:gap-3.5 max-[641px]:py-[18px] max-[641px]:first:pt-0 max-[641px]:last:pb-0"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full bg-[linear-gradient(135deg,#2676b6,#3f95cc)] text-[15px] font-bold text-white max-[641px]:h-8 max-[641px]:w-8 max-[641px]:text-[14px]"
            >
              {i + 1}
            </span>
            <div className="min-w-0 pt-1 max-[641px]:pt-0.5">
              <h3 className="text-[18px] font-[650] leading-snug text-sc-navy">
                <span className="sr-only">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-1.5 text-[15.5px] leading-[1.6] text-sc-navy/[0.72]">
                {/* The phone number never breaks at its hyphen. */}
                {step.text.split(PHONE_DISPLAY).map((part, j, all) => (
                  <React.Fragment key={j}>
                    {part}
                    {j < all.length - 1 && <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>}
                  </React.Fragment>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Wrap>
  </section>
);

/**
 * An icon card. Desktop: the tile above the title. On a phone the tile sits
 * on the left with the title and text beside it; `tabletRow` does the same on
 * a tablet (the billing cards, stacked there as wide rows).
 */
const IconCard = ({
  Icon,
  title,
  text,
  tabletRow = false,
}: {
  key?: React.Key;
  Icon: typeof Check;
  title: string;
  text: string;
  tabletRow?: boolean;
}) => (
  <div
    className={`${card} p-7 max-[641px]:grid max-[641px]:grid-cols-[42px_minmax(0,1fr)] max-[641px]:gap-x-4 max-[641px]:p-[22px] ${
      tabletRow
        ? 'min-[641px]:max-[901px]:grid min-[641px]:max-[901px]:grid-cols-[42px_minmax(0,1fr)] min-[641px]:max-[901px]:gap-x-4 min-[641px]:max-[901px]:p-6'
        : ''
    }`}
  >
    <span className={`grid h-[42px] w-[42px] place-items-center rounded-[12px] ${iconTileTone}`}>
      <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
    </span>
    <div
      className={`mt-4 min-w-0 max-[641px]:mt-0 ${tabletRow ? 'min-[641px]:max-[901px]:mt-0' : ''}`}
    >
      <h3 className="text-[18px] font-[650] leading-snug text-sc-navy">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-[1.6] text-sc-navy/[0.72]">{text}</p>
    </div>
  </div>
);

const Billing = () => (
  <section aria-labelledby="hiw-billing" className={`border-y border-sc-navy/[0.06] bg-white ${sectionY}`}>
    <Wrap>
      <SectionHead
        id="hiw-billing"
        eyebrow="Billing"
        title="One flat price each month"
        sub="Pool care works like any other monthly bill. Nothing gets added at the end of the month."
      />
      <div className="mt-9 grid gap-5 min-[901px]:grid-cols-3 max-[901px]:gap-3.5 max-[641px]:mt-7">
        {BILLING_CARDS.map((c) => (
          <IconCard key={c.title} {...c} tabletRow />
        ))}
      </div>
    </Wrap>
  </section>
);

const WeeklyVisit = () => (
  <section aria-labelledby="hiw-weekly" className={sectionY}>
    <Wrap>
      <SectionHead
        id="hiw-weekly"
        eyebrow="Every weekly visit"
        title="What we do each week"
        sub="A full cleaning and a careful water balance, so the pool is ready to swim in all week."
      />
      <div className="mt-9 grid grid-cols-2 gap-5 max-[641px]:mt-7 max-[641px]:grid-cols-1 max-[641px]:gap-3.5">
        {CARE_CARDS.map((c) => (
          <IconCard key={c.title} {...c} />
        ))}
      </div>

      {/* Dosing needs the pool's gallons: the calculator is the next step. */}
      <Link
        to="/tools/pool-volume-calculator/"
        className={`group mt-5 flex items-center justify-between gap-4 rounded-[16px] bg-[#eaf3fb] px-6 py-[18px] transition-colors hover:bg-[#e1eef9] max-[641px]:flex-col max-[641px]:items-start max-[641px]:gap-2.5 ${lightFocus}`}
      >
        <span className="min-w-0">
          <span className="block text-[16px] font-bold text-sc-navy">Need your pool volume for dosing?</span>
          <span className="mt-0.5 block text-[15px] text-sc-navy/70">
            Free calculator for any pool shape. No email needed.
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-[#2676b6] max-[641px]:min-h-11">
          Open calculator
          <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.5} />
        </span>
      </Link>
    </Wrap>
  </section>
);

/**
 * A disclosure accordion: each question is a button (aria-expanded,
 * aria-controls) over its answer, the first open to start. Closed answers use
 * the hidden attribute, so they stay in the HTML for crawlers.
 */
const QuickAnswers = () => {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const base = useId();
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section aria-labelledby="hiw-faq" className={sectionY}>
      <Wrap narrow>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 id="hiw-faq" className={`text-sc-navy ${h2Class}`}>
            Quick answers
          </h2>
          <Link
            to="/faq/"
            className={`group inline-flex min-h-11 items-center gap-1.5 rounded-sm text-[15px] font-semibold text-[#2676b6] hover:text-sc-navy ${lightFocus}`}
          >
            See all FAQs
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.5} />
          </Link>
        </div>
        <div className="mt-6 divide-y divide-sc-navy/10 border-y border-sc-navy/10">
          {QUICK_FAQ.map((f, i) => {
            const isOpen = open.has(i);
            const btnId = `${base}-q${i}`;
            const panelId = `${base}-a${i}`;
            return (
              <div key={f.q}>
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(i)}
                    className={`flex min-h-11 w-full items-center justify-between gap-4 py-[18px] text-left text-[17px] font-semibold text-sc-navy ${lightFocus}`}
                  >
                    {f.q}
                    <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eaf3fb] text-[#2676b6]">
                      {isOpen ? <Minus className="h-4 w-4" strokeWidth={2.5} /> : <Plus className="h-4 w-4" strokeWidth={2.5} />}
                    </span>
                  </button>
                </h3>
                <div id={panelId} role="region" aria-labelledby={btnId} hidden={!isOpen}>
                  <p className="pb-5 pr-11 text-[15.5px] leading-[1.6] text-sc-navy/[0.72]">{f.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Wrap>
    </section>
  );
};

const Closing = () => (
  <Wrap className="pb-24">
    <section
      aria-labelledby="hiw-closing"
      className={`relative overflow-hidden rounded-[28px] px-8 py-14 text-center ${navyPanel} max-[641px]:rounded-[22px] max-[641px]:px-[22px] max-[641px]:py-10`}
    >
      <h2 id="hiw-closing" className={`${h2Class} text-white`}>
        Ready for a pool that stays blue?
      </h2>
      <p className="mx-auto mt-3 max-w-[34rem] text-[16.5px] leading-[1.6] text-white/75">
        Text us two photos of your pool for the fastest quote, or call. We answer Monday through Saturday.
      </p>
      <Ctas onDark />
    </section>
  </Wrap>
);

export const HowItWorksPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/how-it-works/',
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
  });

  return (
    <LightShell>
      <Hero />
      <GettingStarted />
      <Billing />
      <WeeklyVisit />
      <QuickAnswers />
      <Closing />
    </LightShell>
  );
};
