import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle,
  ChevronDown,
  Cog,
  Droplet,
  Grid3x3,
  Handshake,
  KeyRound,
  Leaf,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sun,
  WavesLadder,
  Wind,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { AddressAutocomplete } from '@/components/landing/AddressAutocomplete';
import { ClearwaterStandard } from '@/pages/ClearwaterStandard';
import { Container, PhoneButton, QuoteButton, buttonClass } from '@/components/landing/sectionKit';
import {
  cardBody,
  cardBodyType,
  cardTitle,
  cardTitleType,
  eyebrowType,
  finePrint,
  h2,
  h2Dark,
  headerGap,
  sectionPad,
  sub,
  subDark,
} from '@/lib/designTokens';
import { clearwaterFaqs } from '@/pages/clearwaterFaqs';
import { HOURS_SHORT, PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { REVIEWS } from '@/lib/reviews';
import { reviewCard } from '@/components/landing/ReviewCard';

/*
 * Everything below the Clearwater hero, on the homepage design system: the
 * shared section pieces (sectionKit), the sc-* tokens, and the homepage's
 * buttons. In order: services, guarantees, the weekly checklist
 * (ClearwaterStandard), beach and mainland with the dark banner, reviews,
 * switching (dark), neighborhoods, FAQ, quote (dark), guides. No section
 * eyebrows: the hero's label (the h1) is the page's only one.
 *
 * The services and guarantees sections are Clearwater's own: no other page
 * shares their layout.
 *
 * Phones get a sticky Call / Get my price bar (ClearwaterPage), so the
 * buttons it duplicates (checklist, dark banner, getting started) are hidden
 * below 768px. Every other "Get my price" opens the quote popup.
 *
 * Copy follows the Service Agreement, the FAQ and the homepage guarantees.
 * Techs alternate, so nothing here promises one permanent person: the fixed
 * things are the day, the route and the documented checklist.
 */

// The site-wide standard (src/lib/designTokens.ts): white and bg-surface-alt
// sections alternate, and the type, gaps and card corners come from there.
const muted = 'text-ink-muted';
const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';

// The 1px rule between services items and between guarantee rows.
const rule = 'border-[rgba(36,58,85,0.14)]';

// ── A. Services ───────────────────────────────────────────────────────────

// No item is a link: the section's one link is "All pool services".
const SERVICES = [
  { title: 'Weekly pool cleaning', line: 'Cleaning, testing and every standard chemical, on a set day.' },
  { title: 'Saltwater pool maintenance', line: 'Salt cell checks and chemistry tuned for beach and island pools.' },
  { title: 'Pool repair', line: 'Pump, filter and heater repairs, quoted before any work starts.' },
  { title: 'Condo and HOA pools', line: 'Weekly care for community and condo pools, beach or mainland.' },
  { title: 'Storm cleanup', line: 'Debris out and water rebalanced after a storm or hurricane.' },
  { title: 'Green pool cleanup', line: 'From green back to swimmable, with an up-front price.' },
];

// Open grid, no boxes: each item hangs from a 1px rule (the first from a
// 2px blue one, with 1px less padding so every title sits on one line).
// Desktop: the link sits right, level with the bottom of the subhead; below
// that it drops under the subhead.
const Services = () => (
  <section aria-labelledby="cw-services-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <div className="max-w-[640px]">
          <h2 id="cw-services-title" className={h2}>
            Clearwater pool service, from weekly cleaning to repairs.
          </h2>
          <p className={sub}>
            One local team for weekly pool cleaning and maintenance, and for everything your pool needs between visits.
          </p>
        </div>
        <Link
          to="/services/"
          className={`group mt-5 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-brand lg:mt-0 ${focusRing}`}
        >
          All pool services
          <ArrowRight
            aria-hidden="true"
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]"
            strokeWidth={2.25}
          />
        </Link>
      </div>

      <ul className="mt-10 grid sm:grid-cols-2 sm:gap-x-10 lg:mt-12 lg:grid-cols-3 lg:gap-x-12">
        {SERVICES.map((s, i) => (
          <li
            key={s.title}
            className={`pb-[26px] ${i === 0 ? 'border-t-2 border-brand pt-[21px]' : `border-t ${rule} pt-[22px]`}`}
          >
            <h3 className={cardTitle}>{s.title}</h3>
            <p className={`mt-2 max-w-[34ch] ${cardBody}`}>{s.line}</p>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── B. Guarantees ─────────────────────────────────────────────────────────

// Terms restated from the Service Agreement (as on the homepage's cards): if
// a term changes there, change it here too. The fine print is part of each
// promise.
const GUARANTEES = [
  {
    icon: RotateCcw,
    title: '2-week money-back guarantee',
    body: "Not happy in your first two weeks? Tell us before your third weekly visit and we'll refund everything you've paid, in full.",
    fine: 'For new customers on our Service Agreement.',
  },
  {
    icon: ShieldCheck,
    title: 'Always Blue Guarantee',
    body: 'Your water stays clear and balanced all week, not just on visit day. If it drifts under our regular care, we come back and make it right at no charge.',
    fine: "As long as we're the only ones adding chemicals. Excludes chemical loss from leaks, and problems from failing equipment until it's repaired.",
  },
  {
    icon: Handshake,
    title: 'Month-to-month. No contract.',
    body: "We'd rather earn your business every week than lock you in. Stop any time with 30 days' notice and no cancellation penalty.",
    fine: 'Billed monthly, by bank transfer (free) or card.',
  },
];

// Desktop: heading left, the three rows right (5fr / 7fr). Below 1024px the
// rows follow the heading, full width. No boxes: rules between the rows.
const Guarantees = () => (
  <section aria-labelledby="cw-guarantees-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start lg:grid-cols-[5fr_7fr] lg:gap-x-[72px]">
      <div>
        <h2 id="cw-guarantees-title" className={h2}>
          Our pool service guarantees, in writing.
        </h2>
        <p className={sub}>
          Every term below is written into our{' '}
          <Link to="/service-agreement/" className={areaLink}>
            Service Agreement
          </Link>
          .
        </p>
      </div>
      <ul className="mt-8 lg:mt-0">
        {GUARANTEES.map(({ icon: Icon, title, body, fine }, i) => (
          <li key={title} className={`flex gap-4 border-t py-6 last:border-b ${rule}`}>
            <Icon
              aria-hidden="true"
              className={`mt-px h-[22px] w-[22px] shrink-0 ${i === 0 ? 'text-[oklch(0.62_0.16_162)]' : 'text-brand'}`}
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <h3 className={cardTitle}>{title}</h3>
              <p className={`mt-1.5 ${cardBody}`}>{body}</p>
              <p className="mt-2.5 text-[13px] leading-[1.5] text-ink-faint">{fine}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── C. Two Towns ──────────────────────────────────────────────────────────

type TownPoint = { icon: typeof Sun; title: string; body: string };

// `phoneHidden`: left out below 768px, so phones get four tiles.
const TOWN_ROWS: { label: string; beach: TownPoint; mainland: TownPoint; phoneHidden?: boolean }[] = [
  {
    label: 'Sun & leaves',
    phoneHidden: true,
    beach: {
      icon: Sun,
      title: 'Built for full Gulf sun',
      body: 'No shade out here. UV burns off chlorine and pushes stabilizer up, so we tune your chemistry for the sun load.',
    },
    mainland: {
      icon: Leaf,
      title: 'Oak debris, handled',
      body: 'Leaf litter, spring pollen and debris through torn screens. We skim, empty baskets and keep the filter breathing.',
    },
  },
  {
    label: 'Systems & cages',
    phoneHidden: true,
    beach: {
      icon: Droplet,
      title: 'Salt systems, watched weekly',
      body: 'Most island pools run salt. We check the cell and catch scaling before it costs you a new one.',
    },
    mainland: {
      icon: Grid3x3,
      title: 'Screened cages, checked for tears',
      body: 'We work around your cage every week and flag tears or drainage issues before a season of debris gets in.',
    },
  },
  {
    label: 'Grit & equipment',
    beach: {
      icon: Wind,
      title: 'Sand & wind, rinsed out',
      body: 'Blowing sand turns beach pools cloudy. We brush, vacuum and keep the filter clear so the water stays glass.',
    },
    mainland: {
      icon: Cog,
      title: 'Equipment checked every visit',
      body: 'Pump, filter and heater checked every visit. Repair or replace, told straight, with no commission behind it.',
    },
  },
  {
    label: 'Who swims',
    beach: {
      icon: KeyRound,
      title: 'Rentals & condos, guest-ready',
      body: "A dependable weekly day and a photo report every visit, so it's ready for the next check-in.",
    },
    mainland: {
      icon: WavesLadder,
      title: 'Full-time pools, kept swimmable',
      body: 'Families and retirees swim year-round. We keep the water balanced and safe any day of the week.',
    },
  },
];

// Desktop: the beach side's text is right-aligned with its icon on the
// right, mirroring the mainland side across the Intracoastal line.
const TownItem = ({ point, beach }: { point: TownPoint; beach?: boolean }) => (
  <div className={`flex items-start gap-4 ${beach ? 'min-[860px]:flex-row-reverse min-[860px]:text-right' : ''}`}>
    <span aria-hidden="true" className="cw-tile grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white">
      <point.icon className="h-5 w-5" strokeWidth={2} />
    </span>
    <div>
      <h3 className={cardTitle}>{point.title}</h3>
      <p className={`mt-1 ${cardBody}`}>{point.body}</p>
    </div>
  </div>
);

const ColumnHead = ({ label, title, line, right }: { label: string; title: string; line: string; right?: boolean }) => (
  <div className={right ? 'text-right' : ''}>
    <p className={`${eyebrowType} text-sc-blue`}>{label}</p>
    <p className="mt-2 text-[24px] font-[650] leading-tight tracking-[-0.02em] text-sc-navy">{title}</p>
    <p className={`mt-1 text-[14px] ${muted}`}>{line}</p>
  </div>
);

const TwoTowns = () => (
  <section aria-labelledby="cw-towns-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div className="mx-auto max-w-[44rem] text-center">
        <h2 id="cw-towns-title" className={h2}>
          Pool cleaning for Clearwater Beach and the mainland isn't the same job.
        </h2>
        <p className={`${sub} mx-auto max-w-[36rem]`}>
          Clearwater is split right down the Intracoastal. Each side has its own challenges, and we built our weekly
          service to handle both, held to the same standard.
        </p>
      </div>

      <div className={headerGap}>
        {/* Column heads, the Intracoastal line and its dots: wide screens only. */}
        <div className="hidden grid-cols-[1fr_150px_1fr] pb-7 min-[860px]:grid">
          <ColumnHead
            right
            label="The beach & islands"
            title="Clearwater Beach · Sand Key"
            line="Barrier-island pools in full Gulf sun"
          />
          <span />
          <ColumnHead label="The mainland" title="Countryside · Del Oro" line="Established neighborhoods under the oaks" />
        </div>

        <div className="relative">
          <span aria-hidden="true" className="cw-river absolute bottom-0 left-1/2 top-[-62px] hidden w-0.5 -translate-x-1/2 min-[860px]:block" />
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[-62px] hidden -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-sc-blue ring-1 ring-[rgba(38,118,182,0.18)] min-[860px]:block"
          >
            Intracoastal
          </span>

          {/* Phones: one tile per line. 768–859px: each pair side by side
              under its label. 860px up: the two sides either side of the line.
              The 768–859px classes stop at 860px (md:max-[860px]:): Tailwind
              emits md: (rem) after min-[860px]: (px), so an open-ended
              md:grid-cols-2 overrode the three columns on desktop. */}
          {TOWN_ROWS.map((row) => (
            <div
              key={row.label}
              className={`border-t border-sc-navy/[0.08] py-[26px] md:grid md:max-[860px]:grid-cols-2 md:max-[860px]:items-start md:max-[860px]:gap-x-10 min-[860px]:grid-cols-[1fr_150px_1fr] min-[860px]:items-center ${
                row.phoneHidden ? 'max-md:hidden' : ''
              }`}
            >
              <p className={`mb-4 ${eyebrowType} text-sc-blue md:col-span-2 min-[860px]:hidden`}>
                {row.label}
              </p>
              <TownItem beach point={row.beach} />
              <span
                aria-hidden="true"
                className="relative mx-auto hidden h-3 w-3 rounded-full bg-white ring-[3px] ring-sc-blue min-[860px]:block"
              />
              <div className="mt-5 md:mt-0">
                <TownItem point={row.mainland} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="cw-dark relative mt-14 grid items-center gap-6 overflow-hidden rounded-[16px] px-6 py-8 sm:px-12 sm:py-11 min-[860px]:grid-cols-[1fr_auto]">
        {/* Decorative watermark, drawn by CSS (content) so it isn't page text. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[0.3em] right-[-0.04em] select-none text-[180px] font-extrabold leading-none tracking-[-0.06em] text-white/5 before:content-['clear']"
        />
        <div className="relative">
          <h3 className="text-[24px] font-[650] leading-[1.15] tracking-[-0.03em] text-white sm:text-[28px]">
            Two very different pools. One clear-water standard.
          </h3>
          <p className="mt-2.5 text-[16px] text-white/75">Beach or mainland, your pool gets the same six checks every week.</p>
        </div>
        {/* Phones: the sticky bar covers this. */}
        <QuoteButton className="relative justify-self-start max-md:hidden min-[860px]:justify-self-end" />
      </div>
    </Container>
  </section>
);

// ── D. Reviews ────────────────────────────────────────────────────────────

// The homepage's Google reviews, as written there (ReviewCard). Michelle M.'s
// is Seminole's.
const PAGE_REVIEWS = ['Praxitelis', 'Jack K.'].flatMap((name) => REVIEWS.filter((r) => r.name === name));

const Reviews = () => (
  <section aria-labelledby="cw-reviews-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="mx-auto max-w-[44rem] text-center">
        <h2 id="cw-reviews-title" className={h2}>
          What customers say about our pool service.
        </h2>
        <p className={`${sub} mx-auto max-w-[36rem]`}>
          Rated 5.0 on Google.
        </p>
      </div>
      <ul className={`mx-auto grid max-w-[60rem] gap-3 md:grid-cols-2 ${headerGap}`}>
        {PAGE_REVIEWS.map(reviewCard)}
      </ul>
    </Container>
  </section>
);

// ── E. Getting started ────────────────────────────────────────────────────

const STEPS = [
  {
    title: 'Tell us about your pool',
    body: "Call, text or use the form. Tell us which side of the Intracoastal you're on and what your equipment runs, and you'll have a firm monthly price, usually the same day.",
  },
  {
    title: 'You land on a route',
    body: 'A familiar tech and a locked-in day of the week. Leaving another company? We coordinate the handoff so your pool never misses a visit.',
  },
  {
    title: 'The water stays clear',
    body: 'Your tech, your day, and a photo report in your inbox when the gate closes behind us. Every week backed by the Always Blue Guarantee.',
  },
];

const GettingStarted = () => (
  <section aria-labelledby="cw-start-title" className={`cw-dark relative overflow-hidden ${sectionPad}`}>
    <Container className="relative">
      <h2 id="cw-start-title" className={h2Dark}>
        Switching pool companies takes one conversation.
      </h2>
      <p className={`${subDark} max-w-[36rem]`}>
        Buying on the island, settling into the mainland, or done doing it yourself? From first call to first visit is
        usually under a week.
      </p>

      <ol className={`grid gap-5 min-[960px]:grid-cols-3 ${headerGap}`}>
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-[12px] bg-white/[0.06] p-7 ring-1 ring-inset ring-white/10">
            <span
              aria-hidden="true"
              className="grid h-[38px] w-[38px] place-items-center rounded-full step-disc text-[16px] font-bold"
            >
              {i + 1}
            </span>
            <h3 className={`mt-[18px] ${cardTitleType} text-white`}>{step.title}</h3>
            <p className={`mt-2 ${cardBodyType} text-white/[0.72]`}>{step.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
        {/* Plain text, a check in front: no pill. */}
        <ul className="flex flex-wrap gap-x-6 gap-y-2.5">
          {['Always Blue Guarantee', 'Photo report every visit', 'GPS-verified service'].map((t) => (
            <li key={t} className="inline-flex items-center gap-2 text-[13.5px] font-medium text-white">
              <Check aria-hidden="true" className="h-4 w-4 text-sc-glacier" strokeWidth={2.5} />
              {t}
            </li>
          ))}
        </ul>
        {/* Phones: the sticky bar covers these. */}
        <div className="flex flex-wrap gap-3 max-md:hidden">
          <PhoneButton onDark />
          <QuoteButton />
        </div>
      </div>
    </Container>
  </section>
);

// ── F. Service area ───────────────────────────────────────────────────────

// Named on this page and in its schema. None has a page of its own yet; give
// one a `to` and its chip becomes a link.
type Area = { name: string; to?: string };
const BEACH_AREAS: Area[] = [{ name: 'Clearwater Beach' }, { name: 'Sand Key' }, { name: 'Island Estates' }];
const MAINLAND_AREAS: Area[] = [
  { name: 'Countryside' },
  { name: 'Morningside' },
  { name: 'Del Oro' },
  { name: 'Skycrest' },
  { name: 'Harbor Oaks' },
  { name: 'Coachman' },
  { name: 'Sunset Point' },
  { name: 'Eastwood' },
  { name: 'Feather Sound' },
];
const ZIPS = ['33755', '33756', '33759', '33761', '33762', '33763', '33764', '33765', '33767'];

const chip = 'inline-flex rounded-full bg-sc-mist px-[13px] py-[7px] text-[14px] font-medium text-sc-navy ring-1 ring-sc-navy/10';

const AreaCard = ({ title, areas, children }: { title: string; areas: Area[]; children?: React.ReactNode }) => (
  <div className="rounded-[16px] bg-white px-[26px] py-6 shadow-[0_0_0_1px_rgba(36,58,85,0.08)]">
    <div className="flex items-baseline justify-between gap-4">
      <h3 className={`${eyebrowType} text-sc-blue`}>{title}</h3>
      <p className={finePrint}>{areas.length} areas</p>
    </div>
    <ul className="mt-4 flex flex-wrap gap-2">
      {areas.map((a) => (
        <li key={a.name}>
          {a.to ? (
            <Link to={a.to} className={`${chip} transition hover:ring-sc-blue/40 ${focusRing}`}>
              {a.name}
            </Link>
          ) : (
            <span className={chip}>{a.name}</span>
          )}
        </li>
      ))}
    </ul>
    {children}
  </div>
);

// Padding stretches the tap target to 44px; the negative margin keeps the line.
const areaLink = `-my-3 inline-block py-3 font-semibold text-sc-blue underline decoration-sc-blue/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-blue ${focusRing}`;

const ServiceArea = () => (
  <section aria-labelledby="cw-area-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start gap-8 min-[960px]:grid-cols-[0.9fr_1.1fr] min-[960px]:gap-x-16">
      <div>
        <h2 id="cw-area-title" className={h2}>
          Clearwater neighborhoods we serve, on a set day.
        </h2>
        <p className={sub}>
          Our pool cleaning routes cross the Memorial Causeway and work the mainland every week, from Belcher out to the beach and
          Sunset Point down to Belleair Road.
        </p>
        <p className={`mt-[22px] text-[15px] leading-[1.6] ${muted}`}>
          Don&rsquo;t see your neighborhood? If your pool has a Clearwater address, a truck likely already passes your
          street. We also serve{' '}
          <Link to="/largo-fl/" className={areaLink}>
            Largo
          </Link>
          ,{' '}
          <Link to="/belleair-beach-fl/" className={areaLink}>
            Belleair Beach
          </Link>{' '}
          and{' '}
          <Link to="/palm-harbor-fl/" className={areaLink}>
            Palm Harbor
          </Link>
          , and offer{' '}
          <Link to="/seminole-fl/" className={areaLink}>
            pool cleaning in Seminole
          </Link>
          .
        </p>
        <QuoteButton label="Check my address" className="mt-[26px]" />
      </div>

      <div className="grid gap-4">
        <AreaCard title="The beach & islands" areas={BEACH_AREAS} />
        <AreaCard title="The mainland" areas={MAINLAND_AREAS}>
          <p className={`mt-4 ${finePrint}`}>
            <span className="font-semibold text-sc-navy">ZIP codes:</span> {ZIPS.join(' · ')}
          </p>
        </AreaCard>
      </div>
    </Container>
  </section>
);

// ── G. FAQ ────────────────────────────────────────────────────────────────

const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="cw-faq-title" className={`bg-white ${sectionPad}`}>
      <Container className="grid items-start gap-8 min-[960px]:grid-cols-[0.8fr_1.2fr] min-[960px]:gap-x-16">
        <div>
          <h2 id="cw-faq-title" className={h2}>
            Clearwater pool service questions, answered.
          </h2>
          <div className="mt-7 rounded-[12px] bg-sc-mist p-[22px]">
            <p className={cardTitle}>Rather talk to a person?</p>
            <p className={`mt-1 ${cardBody}`}>{HOURS_SHORT}. Same-day reply on texts.</p>
            <a
              href={PHONE_HREF}
              className={`mt-2 inline-flex min-h-11 items-center gap-2 text-[18px] font-semibold text-sc-navy ${focusRing}`}
            >
              <Phone aria-hidden="true" className="h-[18px] w-[18px] text-sc-blue" />
              {PHONE_DISPLAY}
            </a>
          </div>
        </div>

        {/* Every answer ships in the prerendered HTML: closed panels collapse to
            zero height (.faq-answer) rather than unmounting. */}
        <div className="border-t border-sc-navy/10">
          {clearwaterFaqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={faq.q} className={`faq-item border-b border-sc-navy/10 ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`cw-faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`cw-faq-a-${i}`}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-[16.5px] font-semibold text-sc-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue"
                  >
                    {faq.q}
                    <span
                      aria-hidden="true"
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sc-mist text-sc-blue transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                  </button>
                </h3>
                <div className="faq-answer">
                  <div className="faq-answer-inner">
                    <p
                      id={`cw-faq-a-${i}`}
                      role="region"
                      aria-labelledby={`cw-faq-q-${i}`}
                      className={`mb-5 max-w-[40rem] text-[15.5px] leading-[1.65] ${muted}`}
                    >
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
};

// ── H. Quote ──────────────────────────────────────────────────────────────

// Same fields, names and values as the form this replaced; the submit is
// useQuoteFormSubmit, shared with ServiceQuoteForm, so the lead arrives as
// before.
const AREA_OPTIONS = [
  { value: 'beach', label: 'Clearwater Beach' },
  { value: 'sand-key', label: 'Sand Key' },
  { value: 'island-estates', label: 'Island Estates' },
  { value: 'mainland', label: 'Mainland Clearwater' },
  { value: 'countryside', label: 'Countryside' },
  { value: 'other', label: 'Other / not sure' },
];
const SANITIZER_OPTIONS = [
  { value: 'salt', label: 'Salt system' },
  { value: 'chlorine', label: 'Chlorine' },
  { value: 'unsure', label: 'Not sure' },
];

const fieldLabel = `mb-1.5 mt-4 block text-[12px] font-semibold ${muted}`;
// 16px on phones so iOS doesn't zoom into the field on focus.
const inputClass =
  'h-[46px] w-full rounded-[10px] bg-white px-3.5 text-base text-sc-navy ring-1 ring-inset ring-sc-navy/15 transition outline-none placeholder:text-sc-navy/45 focus:ring-2 focus:ring-sc-blue min-[960px]:text-[15px]';

const QuoteSection = () => {
  const { submitted, setSubmitted, loading, error, turnstile, handleSubmit } =
    useQuoteFormSubmit('clearwater-quote-form');
  const [sanitizer, setSanitizer] = useState('');

  return (
    <section id="quote" aria-labelledby="cw-quote-title" className={`cw-dark scroll-mt-24 ${sectionPad}`}>
      <Container className="grid items-center gap-8 min-[960px]:grid-cols-2 min-[960px]:gap-x-14">
        <div>
          <h2 id="cw-quote-title" className={h2Dark}>
            Clearwater pool service at one flat rate.
          </h2>
          <p className={`${subDark} max-w-[36rem]`}>
            Weekly service in Clearwater averages about $150 a month with chemicals included. Tell us where your pool is
            and what it runs on, and we'll send your flat monthly price the same day.
          </p>
          <ul className="mt-6 grid gap-3">
            {[
              'A set service day on a route through your part of town',
              'Chemistry matched to beach or mainland conditions',
              'Chemicals included, no contract, photo report every visit',
              'Two weeks to try us, or a full refund',
            ].map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15.5px] leading-snug text-white/90">
                <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-sc-glacier" strokeWidth={2.5} />
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[14.5px] leading-[1.6] text-white/70">
            Prefer to talk? Call or text{' '}
            <a
              href={PHONE_HREF}
              className="-my-3 inline-block whitespace-nowrap py-3 font-bold text-white underline decoration-white/40 underline-offset-[3px] hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {PHONE_DISPLAY}
            </a>
            . Text a photo of your pool and equipment for a tighter number.
          </p>
        </div>

        {/* #quote-form: the phone bar scrolls here, and hides while it's on screen. */}
        <div
          id="quote-form"
          className="scroll-mt-24 rounded-[16px] bg-white p-6 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] sm:p-[30px]"
        >
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle aria-hidden="true" className="mx-auto h-12 w-12 text-ok" />
              <h3 className={`mt-4 ${cardTitle}`}>Got it — we will be in touch today.</h3>
              <p className={`mt-2 ${cardBody}`}>
                We will come back with your flat weekly rate and the day you would be on our Clearwater route.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className={`mt-6 text-[15px] font-semibold text-sc-blue underline decoration-sc-blue/30 underline-offset-[3px] hover:decoration-sc-blue ${focusRing}`}
              >
                Send another request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="relative">
              {/* Honeypot: off-screen and out of the tab order; bots fill it. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] h-px w-px"
              />
              <div ref={turnstile.containerRef} aria-hidden="true" className="absolute -left-[9999px] h-px w-px" />
              <input type="hidden" name="service" value="weekly" />

              <h3 className={cardTitle}>Get my Clearwater price</h3>
              <p className={`mt-1 ${cardBody}`}>Takes about a minute. No obligation.</p>

              {/* Required: name, phone and the pool address only. */}
              <label htmlFor="quote-area" className={fieldLabel}>
                Which part of Clearwater? <span className="font-normal">(optional)</span>
              </label>
              <div className="relative">
                <select id="quote-area" name="area" defaultValue="" className={`${inputClass} appearance-none pr-10`}>
                  <option value="">Choose one</option>
                  {AREA_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sc-navy/50"
                />
              </div>

              <p id="quote-sanitizer-label" className={fieldLabel}>
                Salt or chlorine? <span className="font-normal">(optional)</span>
              </p>
              {/* Buttons write the same `sanitizer` value the old select did,
                  carried by the hidden input. Tapping the chosen one again
                  clears it. */}
              <div role="group" aria-labelledby="quote-sanitizer-label" className="grid grid-cols-3 gap-2">
                {SANITIZER_OPTIONS.map((o) => {
                  const on = sanitizer === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSanitizer(on ? '' : o.value)}
                      className={`min-h-11 rounded-[10px] px-1 py-[11px] text-[14px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue ${
                        on ? 'bg-sc-navy text-white' : 'text-sc-navy ring-1 ring-inset ring-sc-navy/15 hover:ring-sc-navy/30'
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
              <input type="hidden" name="sanitizer" value={sanitizer} />

              {/* Name and phone side by side from 640px; the address and
                  email full width. */}
              <div className="grid gap-x-2.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="quote-name" className={fieldLabel}>
                    Full name
                  </label>
                  <input id="quote-name" type="text" name="name" required autoComplete="name" className={inputClass} />
                </div>
                <div className="min-w-0">
                  <label htmlFor="quote-phone" className={fieldLabel}>
                    Phone
                  </label>
                  <input id="quote-phone" type="tel" name="phone" required autoComplete="tel" className={inputClass} />
                </div>
              </div>

              {/* Sent as `address`: the lead email shows it, and it goes to
                  PoolLogic as the street address. Suggestions rank
                  Clearwater first. */}
              <label htmlFor="quote-address" className={fieldLabel}>
                Pool address
              </label>
              <AddressAutocomplete
                id="quote-address"
                name="address"
                required
                autoComplete="street-address"
                placeholder="Street address, Clearwater, FL"
                near="clearwater"
                inputClassName={inputClass}
              />

              <label htmlFor="quote-email" className={fieldLabel}>
                Email
              </label>
              <input id="quote-email" type="email" name="email" autoComplete="email" className={inputClass} />

              {error && (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-[10px] bg-red-50 px-4 py-3 text-[14px] text-red-700">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className={`${buttonClass.primary} mt-5 w-full disabled:cursor-wait`}>
                {loading ? 'Sending…' : 'Get my price'}
                {!loading && (
                  <ArrowRight
                    className="h-[18px] w-[18px] transition-transform duration-150 group-hover:translate-x-[3px]"
                    strokeWidth={2.5}
                  />
                )}
              </button>
              <p className={`mt-3 ${finePrint}`}>
                By submitting, you agree to get texts about your request from Suncoast Pool Pros. Msg &amp; data rates
                may apply. Reply STOP to opt out.
              </p>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
};

// ── I. Free guides ────────────────────────────────────────────────────────

const GUIDES = [
  { to: '/pool-care/salt-water-vs-chlorine/', title: 'Salt water vs. chlorine', line: 'The honest comparison, costs and all.' },
  {
    to: '/pool-care/cyanuric-acid/',
    title: 'Cyanuric acid & your chlorine',
    line: 'Why Gulf sun makes stabilizer climb, and how to fix it.',
  },
  { to: '/pool-care/variable-speed-pumps/', title: 'Variable-speed pumps', line: 'What a swap does to your electric bill.' },
  { to: '/pool-care/green-pool/', title: 'How to clear a green pool', line: 'From swamp back to swimmable, step by step.' },
];

const Guides = () => (
  <section aria-labelledby="cw-guides-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <h2 id="cw-guides-title" className={h2}>
        Pool care guides, free to keep.
      </h2>
      <ul className={`grid gap-4 min-[960px]:grid-cols-4 ${headerGap}`}>
        {GUIDES.map((g) => (
          <li key={g.to}>
            <Link
              to={g.to}
              className="block h-full rounded-[12px] p-5 shadow-[0_0_0_1px_rgba(36,58,85,0.08)] transition-shadow hover:shadow-[0_0_0_1px_rgba(38,118,182,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue"
            >
              <span className={`block ${cardTitle}`}>{g.title}</span>
              <span className={`mt-1.5 block ${cardBody}`}>{g.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

const ClearwaterBelowFold = () => (
  <>
    {/* White and gray alternate; the two dark sections break the run. */}
    <Services />
    <Guarantees />
    <ClearwaterStandard
      title="What's included in every weekly pool cleaning visit."
      lead="Six things, every visit, beach or mainland. A photo report hits your inbox before we leave the driveway."
      reportAlt="Sample pool service report for a Clearwater pool on a phone, showing the visit time and water chemistry readings"
      splitOnTablet
      footerFromTablet
      background="white"
    />
    <TwoTowns />
    <Reviews />
    <GettingStarted />
    <ServiceArea />
    <Faq />
    <QuoteSection />
    <Guides />
  </>
);

export default ClearwaterBelowFold;
