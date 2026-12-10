import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle,
  CloudLightning,
  Droplet,
  FileText,
  MapPin,
  MessageSquareText,
  Phone,
  Plus,
  RefreshCw,
  Wrench,
  X,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { AddressAutocomplete } from '@/components/landing/AddressAutocomplete';
import { QuoteSegment as Segment } from '@/components/landing/QuoteSegment';
import { Container, PhoneButton, QuoteButton, buttonClass } from '@/components/landing/sectionKit';
import { seminoleFaqs } from '@/pages/seminoleFaqs';
import { HOURS_SHORT, PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { REVIEWS } from '@/lib/reviews';
import {
  cardBody,
  cardBodyType,
  cardRadius,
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

/*
 * Everything below the Seminole hero, written for this page alone: families
 * who live at the pool and use it every day. Its own sections, on the shared
 * tokens (src/lib/designTokens.ts) and the shared container, so every section
 * keeps one left and right edge (the FAQ is a centered 860px column).
 *
 * In order: services (white), the 14-day guarantee (gray), the service report
 * (white), Seminole pool problems (gray), pricing (white), how it works
 * (dark), areas (gray), FAQ (white), quote (dark), guides (white). No eyebrow
 * labels above the headings. The two dark sections are .sem-dark.
 *
 * Checks are plain green strokes (GREEN); the one filled check is the
 * report card's "Visit complete" badge. No price beside any button: the one
 * dollar figure on the page is in the FAQ.
 *
 * Techs alternate, so nothing here promises one permanent person: the fixed
 * things are the day, the route and the checklist.
 */

const GREEN = 'text-[oklch(0.62_0.16_162)]';
const muted = 'text-ink-muted';
const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';
const panel = 'rounded-[16px] border border-card-line bg-white';

const Tick = ({ className = 'h-[18px] w-[18px]' }: { className?: string }) => (
  <Check aria-hidden="true" className={`shrink-0 ${GREEN} ${className}`} strokeWidth={2.5} />
);

/** Named in the hero bar, the service area and the schema. */
export const NEIGHBORHOODS = [
  'Bardmoor',
  'Seminole Lake',
  'Oakhurst',
  'Bay Pines',
  'Lake Seminole',
  'Boca Ciega',
  'Pine Hills',
  'Ridgewood',
];
export const ZIPS = ['33772', '33776', '33777', '33778'];

// ── 2. Services ───────────────────────────────────────────────────────────

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Weekly pool cleaning',
    body: 'Brushed, skimmed, vacuumed and balanced on your set day, with the chemicals a daily-use pool goes through built into the rate.',
  },
  {
    icon: Droplet,
    title: 'Saltwater pool service',
    body: 'Cell output checked and scale cleaned off as part of the visit, so the cell lasts as long as it should.',
  },
  {
    icon: RefreshCw,
    title: 'Green pool cleanup',
    body: 'Algae after a long trip or a dead pump? We bring it back without draining and give you one number up front.',
  },
  {
    icon: Wrench,
    title: 'Pool repair',
    body: 'Pumps, heaters, filters and timers. We spot the problem on a weekly visit and quote the fix before we touch it.',
  },
  {
    icon: CloudLightning,
    title: 'Storm cleanup',
    body: 'Oak limbs and screen debris after a summer storm, cleared and the water rebalanced, usually in two visits.',
  },
  {
    icon: Building2,
    title: 'HOA and community pools',
    body: 'Seminole community pools on a fixed schedule, with a written report your board can keep on file.',
  },
];

// One bordered panel cut into six cells by 1px lines (the panel's line color
// showing through a 1px grid gap): three across on desktop, two on tablets,
// one on phones. The first cell is tinted.
const Services = () => (
  <section aria-labelledby="sem-services-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="max-w-[44rem]">
        <h2 id="sem-services-title" className={h2}>
          Pool cleaning, salt systems and repairs for Seminole homes.
        </h2>
        <p className={sub}>
          Most of our Seminole customers start with weekly cleaning. The rest is here for the day a pump quits or the
          water turns.
        </p>
        <Link
          to="/services/"
          className={`mt-4 inline-block text-[15px] font-semibold text-brand hover:underline hover:underline-offset-[3px] ${focusRing}`}
        >
          All pool services →
        </Link>
      </div>

      <div className={`${headerGap} overflow-hidden rounded-[16px] border border-card-line`}>
        <ul className="grid gap-px bg-card-line sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => (
            <li key={s.title} className={`p-6 lg:p-7 ${i === 0 ? 'bg-surface-alt' : 'bg-white'}`}>
              <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#e8f2fc]">
                <s.icon className="h-[18px] w-[18px] text-brand" strokeWidth={2} />
              </span>
              <h3 className={`mt-4 ${cardTitle}`}>{s.title}</h3>
              <p className={`mt-2 ${cardBody}`}>{s.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 3. Guarantee ──────────────────────────────────────────────────────────

// The Service Agreement's money-back guarantee: within fourteen days of the
// first visit (on weekly service, any time before the third), everything paid
// is refunded.
const GUARANTEE_CHECKS = ['Full refund, not a credit', 'No contract to cancel', 'Month to month after that'];

// One wide card. Desktop: the number | the heading and text | the checks
// stacked on the right. Tablet: the number | the heading and text, the
// checks stacked under the text. Phones: stacked, "14 DAY GUARANTEE" on one
// line at the top.
const Guarantee = () => (
  <section aria-labelledby="sem-guarantee-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div
        className={`${panel} grid gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-8 sm:p-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-10 lg:p-10`}
      >
        <div className="flex items-center gap-3 sm:row-span-2 sm:block sm:self-stretch sm:border-r sm:border-card-line sm:pr-8 lg:row-span-1 lg:pr-10">
          <p className="text-[56px] font-semibold leading-none tracking-[-0.03em] text-ink">14</p>
          <p className={`${eyebrowType} text-ink-faint sm:mt-2.5`}>Day guarantee</p>
        </div>

        <div className="min-w-0">
          <h2 id="sem-guarantee-title" className={h2}>
            Not sold after two visits? You get every dollar back.
          </h2>
          <p className={`${sub} max-w-[38rem]`}>
            You live with this pool, so you&rsquo;ll know fast whether we&rsquo;re any good. Tell us before our third
            visit and we refund everything you&rsquo;ve paid. It&rsquo;s in our{' '}
            <Link
              to="/service-agreement/"
              className={`underline decoration-ink/25 underline-offset-[3px] hover:decoration-ink/60 ${focusRing}`}
            >
              Service Agreement
            </Link>
            .
          </p>
        </div>

        <ul className="grid gap-3 sm:col-start-2 lg:col-start-3 lg:row-start-1">
          {GUARANTEE_CHECKS.map((c) => (
            <li key={c} className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
              <Tick />
              {c}
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 4. Service report ─────────────────────────────────────────────────────

const REVIEW = REVIEWS.find((r) => r.name === 'Michelle M.') ?? REVIEWS[0];

const REPORT_POINTS = [
  {
    title: 'Dosed for daily use',
    body: 'Kids after school, grandkids on weekends, your morning laps. We set your levels for that traffic, with margin to hold until the next visit.',
  },
  {
    title: 'Built for owners who look',
    body: "Most Seminole customers are home when we come. A skipped corner gets noticed the same day, so we don't skip them.",
  },
  {
    title: 'Nothing tacked on',
    body: 'Standard chemicals are in the rate. Anything beyond weekly care is quoted and approved first.',
  },
];

const READINGS = [
  { label: 'Chlorine', value: '3.0', unit: 'ppm' },
  { label: 'pH', value: '7.5' },
  { label: 'Hardness', value: '280', unit: 'ppm' },
  { label: 'Stabilizer', value: '45', unit: 'ppm' },
];
const TASKS = ['Skimmed', 'Brushed walls and tile line', 'Vacuumed', 'Baskets emptied', 'Filter pressure checked'];

// A sample visit report, drawn in HTML: this page's own card, not the phone
// the other pages show. One photo (the hero's pool, so it costs nothing
// extra on wide screens) with a "1 of 2 photos" badge.
const ReportCard = () => (
  <figure
    aria-label="Sample visit report"
    data-nosnippet=""
    className={`${panel} p-5 shadow-[0_28px_56px_-32px_rgba(16,32,52,0.4)] sm:p-6`}
  >
    <div className="flex items-center gap-3">
      <img src="/icon-mark.svg" alt="" width={34} height={22} className="h-[22px] w-[34px] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[15.5px] font-semibold leading-tight text-ink">Visit complete</p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-ink-muted">
          Thu, Dec 10 · 9:42 AM · <span className="whitespace-nowrap">Serviced by Alex</span>
        </p>
      </div>
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[oklch(0.62_0.16_162)]">
        <Check className="h-4 w-4 text-white" strokeWidth={3} />
      </span>
    </div>

    <p className="mt-4 border-t border-card-line pt-3.5 text-[13.5px] text-ink-muted">
      Your address, Seminole, FL · Screened pool
    </p>

    <dl className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {READINGS.map((r) => (
        <div key={r.label} className="rounded-[10px] bg-surface-alt px-3 py-2.5">
          <dt className="text-[12px] text-ink-muted">{r.label}</dt>
          <dd className="mt-0.5 text-[16px] font-semibold leading-tight text-ink">
            {r.value}
            {r.unit && <span className="ml-1 text-[12px] font-medium text-ink-faint">{r.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>

    <div className="mt-3.5 flex flex-col gap-1.5 text-[13.5px] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className={`flex items-center gap-1.5 font-semibold ${GREEN}`}>
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[oklch(0.62_0.16_162)]" />
        Water balanced · LSI +0.05
      </p>
      <p className="text-ink-muted">
        Added ½ gal muriatic acid
        <span className="ml-1.5 rounded-full bg-[#e8f2fc] px-2 py-0.5 text-[11.5px] font-semibold text-brand">Included</span>
      </p>
    </div>

    <ul className="mt-3.5 flex flex-wrap gap-1.5">
      {TASKS.map((t) => (
        <li
          key={t}
          className="inline-flex items-center gap-1 rounded-full border border-card-line px-2.5 py-1 text-[12.5px] text-ink"
        >
          <Tick className="h-3.5 w-3.5" />
          {t}
        </li>
      ))}
    </ul>

    <p className="mt-3.5 rounded-[10px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13.5px] leading-[1.5] text-amber-900">
      <strong className="font-semibold">Heads-up:</strong> one screen panel by the door is starting to tear. Photo
      attached. Nothing urgent.
    </p>

    <div className="relative mt-3.5 overflow-hidden rounded-[12px]">
      <picture>
        <source
          type="image/webp"
          srcSet="/seminole-fl-screened-pool.webp 1280w, /seminole-fl-screened-pool-1920.webp 1920w"
          sizes="(min-width: 1024px) 520px, 100vw"
        />
        <img
          src="/seminole-fl-screened-pool.jpg"
          alt="Photo from the sample report: a clear, freshly cleaned screened pool in Seminole, FL"
          width={1280}
          height={853}
          loading="lazy"
          decoding="async"
          className="block aspect-[16/9] w-full object-cover object-[50%_40%]"
        />
      </picture>
      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-[rgba(8,15,28,0.74)] px-2.5 py-1 text-[12px] font-medium text-white">
        <Camera aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.25} />1 of 2 photos
      </span>
    </div>

    <p className="mt-3 text-[12.5px] text-ink-faint">Sent before we leave your driveway.</p>
  </figure>
);

// Desktop: the text left, the card right. Tablets and phones: the text, then
// the card at the container's full width. The review runs across the bottom.
const ServiceReport = () => (
  <section aria-labelledby="sem-report-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16">
        <div>
          <h2 id="sem-report-title" className={h2}>
            Weekly pool service with a photo report after every visit.
          </h2>
          <p className={`${sub} max-w-[36rem]`}>
            You live here, so you&rsquo;ll spot a cloudy corner before anyone. The report shows what we found and what
            we did about it, within the hour.
          </p>
          <ul className="mt-8 grid gap-6">
            {REPORT_POINTS.map((p) => (
              <li key={p.title} className="border-l-2 border-[#cfe3f7] pl-5">
                <h3 className={cardTitle}>{p.title}</h3>
                <p className={`mt-1.5 ${cardBody}`}>{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <ReportCard />
      </div>

      <figure className="mt-12 grid gap-3 border-t border-card-line pt-8 lg:mt-16 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <div>
          <p role="img" aria-label="Rated 5 out of 5" className="text-[15px] leading-none tracking-[0.06em] text-sc-gold">
            ★★★★★
          </p>
          <figcaption className={`mt-2 text-[13.5px] ${muted}`}>{REVIEW.name} · Google review</figcaption>
        </div>
        <blockquote className="text-[16px] leading-[1.6] text-ink">“{REVIEW.quote}”</blockquote>
      </figure>
    </Container>
  </section>
);

// ── 5. Seminole pool problems ─────────────────────────────────────────────

const PROBLEMS = [
  {
    title: 'Screen-cage debris',
    problem: 'Fine debris still blows through the mesh and collects at the waterline.',
    fix: 'We clear the waterline, skimmers and pump basket, and flag a torn panel or sagging door early.',
  },
  {
    title: 'Oak pollen and leaves',
    problem: 'Tree cover around Lake Seminole and Bardmoor drops a steady load into the water.',
    fix: 'Weekly brushing, skimming and the right sanitizer level keep ahead of it.',
  },
  {
    title: 'Hard water and stabilizer',
    problem: 'Pinellas fill water runs hard, and stabilizer climbs until chlorine stops working.',
    fix: 'We track hardness and stabilizer over time and correct the drift before the water turns.',
  },
  {
    title: 'Salt cell scale',
    problem: 'Scale builds on the cell until it dies years early. Most services skip this step.',
    fix: 'On salt pools we check output and clean off scale as part of the visit.',
  },
];

// Four cards: four across on desktop, two by two on tablets, stacked on
// phones. Each card is two rows of the list's grid (subgrid), so the green
// "what we do" panels start at the same height across a row.
const PoolProblems = () => (
  <section aria-labelledby="sem-problems-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div className="max-w-[44rem]">
        <h2 id="sem-problems-title" className={h2}>
          Screened pool cleaning for oak pollen, leaves and hard water.
        </h2>
        <p className={sub}>
          A pool under oaks and a screen cage doesn&rsquo;t fight salt air the way a beach pool does. It fights these
          four things.
        </p>
      </div>

      <ol className={`${headerGap} grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
        {PROBLEMS.map((p, i) => (
          <li
            key={p.title}
            className={`${cardRadius} row-span-2 grid grid-rows-subgrid gap-0 overflow-hidden border border-card-line bg-white`}
          >
            <div className="p-6">
              <p aria-hidden="true" className="text-[13px] font-semibold tabular-nums text-ink-faint">
                0{i + 1}
              </p>
              <h3 className={`mt-2.5 ${cardTitle}`}>{p.title}</h3>
              <p className={`mt-2 ${cardBody}`}>{p.problem}</p>
            </div>
            <div className="border-t border-[oklch(0.62_0.16_162/0.18)] bg-[oklch(0.62_0.16_162/0.07)] px-6 py-5">
              <p className={`flex items-center gap-1.5 ${eyebrowType} ${GREEN}`}>
                <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />
                What we do
              </p>
              <p className={`mt-2 ${cardBodyType} text-ink/[0.85]`}>{p.fix}</p>
            </div>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

// ── 6. Pricing ────────────────────────────────────────────────────────────

const NEVER = [
  '“Extra chlorine” line items',
  '“High-demand month” surcharges',
  'Per-visit chemical add-ons',
  'Long-term contracts',
];
const IN_THE_RATE = [
  'Weekly visit on a set day',
  'All standard chemicals',
  'Brushing, skimming and vacuuming',
  'Full water chemistry balance',
  'Skimmer and pump basket cleaning',
  'Filter and equipment check',
  'Salt-cell check on salt pools',
  'Photo report after every visit',
];

// No dollar figure here. Desktop: the heading, the subhead and the "never"
// list left, the receipt right with the fine print under it. Tablets and
// phones: the same, stacked.
const Pricing = () => (
  <section aria-labelledby="sem-pricing-title" className={`bg-white ${sectionPad}`}>
    <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <div>
        <h2 id="sem-pricing-title" className={h2}>
          What pool service costs in Seminole: one flat monthly rate.
        </h2>
        <p className={`${sub} max-w-[34rem]`}>
          The price we quote is the price you pay. Here&rsquo;s what&rsquo;s in it, and what you&rsquo;ll never find
          added to it.
        </p>
        <p className={`mt-8 ${eyebrowType} text-ink-faint`}>Never on your bill</p>
        <ul className="mt-4 grid gap-3">
          {NEVER.map((n) => (
            <li key={n} className="flex items-center gap-2.5 text-[15px] text-ink-muted">
              <X aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-faint" strokeWidth={2.25} />
              <span className="line-through decoration-ink/30">{n}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className={`${panel} overflow-hidden`}>
          <div className="flex items-baseline justify-between gap-4 border-b border-card-line px-6 py-4">
            <h3 className={cardTitle}>In your flat rate</h3>
            <span className="text-[12.5px] text-ink-faint">Every month</span>
          </div>
          <ul className="px-6">
            {IN_THE_RATE.map((item) => (
              <li
                key={item}
                className="flex items-center justify-between gap-4 border-b border-dotted border-[rgba(36,58,85,0.25)] py-3 text-[15px] text-ink last:border-b-0"
              >
                {item}
                <span className={`inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold ${GREEN}`}>
                  <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />
                  Included
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1 border-t border-card-line bg-surface-alt px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <span className={`text-[14px] ${muted}`}>Your bill each month</span>
            <span className="text-[15px] font-semibold text-ink">One number. The one we quoted.</span>
          </div>
        </div>
        <p className={`mt-4 ${finePrint}`}>
          Anything beyond weekly care, like clearing a green pool, carries its own number, and you sign off on it first.
          If equipment needs attention, we flag it in your report.
        </p>
      </div>
    </Container>
  </section>
);

// ── 7. How it works ───────────────────────────────────────────────────────

const STEPS = [
  {
    icon: CalendarCheck,
    title: 'Same day, every week',
    body: 'Your pool sits on a set route with a set day and a set list of work. Nothing to remind us about, nothing to chase.',
  },
  {
    icon: FileText,
    title: 'Photo report when we leave',
    body: 'An email lands within the hour: where your numbers sat, the work that got done, and photos to prove it.',
  },
  {
    icon: MessageSquareText,
    title: 'A real person to text',
    body: 'A question, a heads-up, an extra clean before company comes? Text or call us for a same-day reply.',
  },
];

const darkChip =
  'inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3.5 py-2 text-[13.5px] font-medium text-white ring-1 ring-inset ring-white/14';

const HowItWorks = () => (
  <section aria-labelledby="sem-runs-title" className={`sem-dark ${sectionPad}`}>
    <Container>
      <h2 id="sem-runs-title" className={h2Dark}>
        How weekly pool cleaning works.
      </h2>
      <p className={`${subDark} max-w-[36rem]`}>
        Weekly service earns its keep by disappearing. A few minutes at the start, and after that your pool stops being
        something you think about.
      </p>

      {/* A thread through the three steps on wide screens, running behind
          the discs. */}
      <ol className={`relative ${headerGap} grid gap-10 min-[960px]:grid-cols-3 min-[960px]:gap-8`}>
        <span
          aria-hidden="true"
          className="absolute left-[22px] right-[22px] top-[22px] hidden h-px bg-[linear-gradient(90deg,rgba(142,203,255,0.6),rgba(142,203,255,0.15))] min-[960px]:block"
        />
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative">
            <span
              aria-hidden="true"
              className="relative grid h-11 w-11 place-items-center rounded-full step-disc"
            >
              <s.icon className="h-5 w-5" strokeWidth={2.25} />
            </span>
            <p className={`mt-5 ${eyebrowType} text-sc-glacier`}>Step {i + 1}</p>
            <h3 className={`mt-1.5 ${cardTitleType} text-white`}>{s.title}</h3>
            <p className={`mt-2 max-w-[22rem] ${cardBodyType} text-white/[0.72]`}>{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-8">
        <ul className="flex flex-wrap gap-2.5">
          {['Always Blue Guarantee', 'Photo report every visit', 'GPS-verified service'].map((t) => (
            <li key={t} className={darkChip}>
              <Tick className="h-4 w-4" />
              {t}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <PhoneButton onDark />
          <QuoteButton />
        </div>
      </div>
    </Container>
  </section>
);

// ── 8. Areas ──────────────────────────────────────────────────────────────

const chip = 'inline-flex rounded-full bg-white px-[13px] py-[7px] text-[14px] font-medium text-sc-navy ring-1 ring-sc-navy/10';
// Padding stretches the tap target to 44px; the negative margin keeps the line.
const areaLink = `-my-3 inline-block py-3 font-semibold text-sc-blue underline decoration-sc-blue/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-blue ${focusRing}`;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SET_DAY = 'Thu';
const WEEKS = [1, 2, 3, 4];

// An example month: Mon to Sat across, four weeks down, the set day's column
// highlighted with a check in every week. Desktop only, like the map it
// replaced; tablets and phones show the text alone.
const SetDayCard = () => (
  <div className={`${panel} p-6 shadow-[0_28px_56px_-32px_rgba(16,32,52,0.35)] lg:p-7`}>
    <div className="flex items-baseline justify-between gap-4">
      <h3 className="text-[17px] font-semibold text-ink">Your pool, on a set day</h3>
      <span className={`${eyebrowType} text-ink-faint`}>Example</span>
    </div>
    <p className="sr-only">An example month: the pool is serviced every Thursday.</p>
    <div aria-hidden="true" className="mt-6 grid grid-cols-[64px_repeat(6,minmax(0,1fr))]">
      <span />
      {DAYS.map((d) => (
        <span
          key={d}
          className={`grid h-9 place-items-center text-[12.5px] font-semibold ${
            d === SET_DAY ? 'rounded-t-[10px] bg-[#e8f2fc] text-brand' : 'text-ink-faint'
          }`}
        >
          {d}
        </span>
      ))}
      {WEEKS.map((w) => (
        <div key={w} className="contents">
          <span className="flex h-12 items-center text-[12.5px] text-ink-muted">Week {w}</span>
          {DAYS.map((d) => (
            <span
              key={d}
              className={`grid h-12 place-items-center ${
                d === SET_DAY ? `bg-[#e8f2fc] ${w === WEEKS.length ? 'rounded-b-[10px]' : ''}` : ''
              }`}
            >
              {d === SET_DAY ? (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand">
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                </span>
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-[rgba(36,58,85,0.18)]" />
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
    <p className={`mt-6 border-t border-card-line pt-4 text-[14px] leading-[1.55] ${muted}`}>
      <strong className="font-semibold text-ink">Same day, every week.</strong> Yours is set when you start, and it stays
      yours.
    </p>
  </div>
);

const Areas = () => (
  <section aria-labelledby="sem-area-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <div className="hidden lg:block">
        <SetDayCard />
      </div>

      <div>
        <h2 id="sem-area-title" className={h2}>
          Pool cleaning in Bardmoor, Oakhurst, Bay Pines and across Seminole.
        </h2>
        <p className={sub}>
          Structured weekly routes through mid-Pinellas mean your pool gets a set day every week, not a vague
          &ldquo;sometime this week.&rdquo;
        </p>

        <ul aria-label="Seminole neighborhoods we serve" className="mt-7 flex flex-wrap gap-2">
          {NEIGHBORHOODS.map((n) => (
            <li key={n} className={chip}>
              {n}
            </li>
          ))}
        </ul>
        <p className={`mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] ${muted}`}>
          <MapPin aria-hidden="true" className="h-4 w-4 text-sc-blue" />
          <span className="font-semibold text-sc-navy">ZIP codes:</span> {ZIPS.join(' · ')}
        </p>

        <p className={`mt-6 text-[15px] leading-[1.6] ${muted}`}>
          Don&rsquo;t see your street? If your pool has a Seminole address, a truck likely already passes it. We also
          serve{' '}
          <Link to="/largo-fl/" className={areaLink}>
            Largo
          </Link>{' '}
          and offer{' '}
          <Link to="/treasure-island-fl/" className={areaLink}>
            pool cleaning in Treasure Island
          </Link>
          .
        </p>
        <QuoteButton label="Check my address" className="mt-[26px]" />
      </div>
    </Container>
  </section>
);

// ── 9. FAQ ────────────────────────────────────────────────────────────────

// One centered column, 860px, the "talk to a person" box above the questions.
const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="sem-faq-title" className={`bg-white ${sectionPad}`}>
      <Container>
        <div className="mx-auto max-w-[860px]">
          <h2 id="sem-faq-title" className={`${h2} text-center`}>
            Weekly pool service questions, answered.
          </h2>

          <div
            className={`${headerGap} flex flex-col gap-2 ${cardRadius} bg-surface-alt p-[22px] sm:flex-row sm:items-center sm:justify-between sm:gap-6`}
          >
            <div>
              <p className="text-[16px] font-bold text-sc-navy">Rather talk to a person?</p>
              <p className={`mt-1 text-[14px] ${muted}`}>{HOURS_SHORT}. Same-day reply on texts.</p>
            </div>
            <a
              href={PHONE_HREF}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 text-[18px] font-semibold text-sc-navy ${focusRing}`}
            >
              <Phone aria-hidden="true" className="h-[18px] w-[18px] text-sc-blue" />
              {PHONE_DISPLAY}
            </a>
          </div>

          {/* Every answer ships in the prerendered HTML: closed panels collapse
              to zero height (.faq-answer) rather than unmounting. */}
          <div className="mt-6 border-t border-sc-navy/10">
            {seminoleFaqs.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div key={faq.q} className={`faq-item border-b border-sc-navy/10 ${isOpen ? 'is-open' : ''}`}>
                  <h3>
                    <button
                      type="button"
                      id={`sem-faq-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`sem-faq-a-${i}`}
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
                        id={`sem-faq-a-${i}`}
                        role="region"
                        aria-labelledby={`sem-faq-q-${i}`}
                        className={`mb-5 max-w-[44rem] text-[15.5px] leading-[1.65] ${muted}`}
                      >
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
};

// ── 10. Quote ─────────────────────────────────────────────────────────────

// Same field names and values as before (enclosure, usage); the home address
// replaces the ZIP and goes out as `address`, which the contact function
// passes to the PoolLogic ticket as the street address. The submit is
// useQuoteFormSubmit, shared with ServiceQuoteForm.
const ENCLOSURE_OPTIONS = [
  { value: 'screened', label: 'Screened' },
  { value: 'open', label: 'Open' },
  { value: 'partial', label: 'Partly' },
];
const USAGE_OPTIONS = [
  { value: 'daily', label: 'Most days' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'occasionally', label: 'Now & then' },
];
const QUOTE_POINTS = [
  'Screen-enclosure debris cleared, not just the water',
  'Chemistry kept for daily swimming, not a showroom',
  'The price we quote is the price you pay',
  'Two visits to decide, or every dollar back',
];

const fieldLabel = `mb-1.5 mt-4 block text-[12px] font-semibold ${muted}`;
// 16px on phones so iOS doesn't zoom into the field on focus.
const inputClass =
  'h-[46px] w-full rounded-[10px] bg-white px-3.5 text-base text-sc-navy ring-1 ring-inset ring-sc-navy/15 transition outline-none placeholder:text-sc-navy/45 focus:ring-2 focus:ring-sc-blue lg:text-[15px]';

// Desktop: the form left, the text right. Tablets and phones: the text, then
// the form.
const QuoteSection = () => {
  const { submitted, setSubmitted, loading, error, turnstile, handleSubmit } = useQuoteFormSubmit('seminole-quote-form');

  return (
    <section id="quote" aria-labelledby="sem-quote-title" className={`sem-dark scroll-mt-24 ${sectionPad}`}>
      <Container className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="lg:col-start-2 lg:row-start-1">
          <h2 id="sem-quote-title" className={h2Dark}>
            Get your Seminole pool cleaning price the same day.
          </h2>
          <p className={`${subDark} max-w-[36rem]`}>
            A pool used most days needs different care than one that sits. Tell us whether it&rsquo;s screened and how
            often the family&rsquo;s in it, and you&rsquo;ll have one flat monthly price the same day.
          </p>
          <ul className="mt-6 grid gap-3">
            {QUOTE_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15.5px] leading-snug text-white/90">
                <Tick className="mt-0.5 h-[18px] w-[18px]" />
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
            . Text a photo of the pool for a tighter number.
          </p>
        </div>

        <div
          className={`rounded-[16px] bg-white p-6 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] sm:p-[30px] lg:col-start-1 lg:row-start-1`}
        >
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle aria-hidden="true" className="mx-auto h-12 w-12 text-[#0e9f57]" />
              <h3 className={`mt-4 ${cardTitle}`}>Got it — we will be in touch today.</h3>
              <p className={`mt-2 ${cardBody}`}>
                We will come back with your flat weekly rate and the day your pool would be on our Seminole route.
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

              <h3 className={cardTitle}>Get your Seminole pool cleaning price</h3>
              <p className={`mt-1 text-[14px] ${muted}`}>Takes about a minute. No obligation.</p>

              <Segment
                name="enclosure"
                label="Is the pool screened in?"
                options={ENCLOSURE_OPTIONS}
                missingText="Choose screened, open or partly."
              />
              <Segment
                name="usage"
                label="How often does it get used?"
                options={USAGE_OPTIONS}
                missingText="Choose how often it gets used."
              />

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

              <label htmlFor="quote-address" className={fieldLabel}>
                Home address
              </label>
              <AddressAutocomplete
                id="quote-address"
                name="address"
                required
                autoComplete="street-address"
                placeholder="Street address, Seminole, FL"
                near="seminole"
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

// ── 11. Free guides ───────────────────────────────────────────────────────

// Matched to inland pools: stabilizer creep, cloudy water, salt, pumps.
const GUIDES = [
  {
    to: '/pool-care/cyanuric-acid/',
    title: 'Cyanuric acid & your chlorine',
    line: 'Why stabilizer climbs, and how to fix it.',
  },
  { to: '/pool-care/cloudy-pool-water/', title: 'Why is my pool cloudy?', line: 'The usual causes, and the fixes.' },
  { to: '/pool-care/salt-water-vs-chlorine/', title: 'Salt water vs. chlorine', line: 'The honest comparison, costs and all.' },
  { to: '/pool-care/variable-speed-pumps/', title: 'Variable-speed pumps', line: 'What a swap does to your electric bill.' },
];

const Guides = () => (
  <section aria-labelledby="sem-guides-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <h2 id="sem-guides-title" className={h2}>
        Free pool care guides.
      </h2>
      <ul className={`${headerGap} grid gap-4 min-[960px]:grid-cols-4`}>
        {GUIDES.map((g) => (
          <li key={g.to}>
            <Link
              to={g.to}
              className={`block h-full ${cardRadius} border border-card-line p-5 transition-colors hover:border-sc-blue/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue`}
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

const SeminoleBelowFold = () => (
  <>
    <Services />
    <Guarantee />
    <ServiceReport />
    <PoolProblems />
    <Pricing />
    <HowItWorks />
    <Areas />
    <Faq />
    <QuoteSection />
    <Guides />
  </>
);

export default SeminoleBelowFold;
