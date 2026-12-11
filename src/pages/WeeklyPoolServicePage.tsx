import React from 'react';
import {
  CalendarDays,
  Check,
  ChevronRight,
  Droplet,
  Mail,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  WavesLadder,
  Wrench,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { Footer } from '@/components/Footer';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingQuoteSheetProvider } from '@/components/landing/LandingQuoteSheet';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';
import { Container, QuoteButton } from '@/components/landing/sectionKit';
import { ServiceQuoteCard, type ServiceQuoteCardProps } from '@/components/landing/ServiceLanding';
import { reviewCard } from '@/components/landing/ReviewCard';
import { REVIEWS } from '@/lib/reviews';
import { HOURS_SHORT, PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import {
  cardTitle,
  eyebrowType,
  h2,
  h2Dark,
  headerGap,
  sectionPad,
  sectionPadTop,
  sub,
  subDark,
} from '@/lib/designTokens';

/*
 * /services/weekly-pool-service/: the county-wide page for the core service,
 * built from the owner's reference (weekly-pool-service.html). The city pages
 * own their cities, so no city goes in the title, the h1 or any heading; the
 * service-area tiles link out to them.
 *
 * Shared pieces: the site header and footer, the sticky phone bar
 * (StickyQuoteBar, so the reference's own bar isn't added), the quote popup
 * button, the service pages' quote form card (ServiceQuoteCard: same fields,
 * names and lead source as before), the Google reviews (REVIEWS + reviewCard)
 * and the homepage's dark background (.report-bg). Everything else is laid
 * out here, on the site's tokens.
 *
 * Breakpoints are the reference's, tested there: phone up to 720px, tablet
 * 721 to 960px, desktop from 961px (What's included goes 4-up from 1101px).
 * All in px, so they sort predictably against each other.
 *
 * Techs alternate, so nothing promises one permanent person: the fixed
 * things are the day, the route and the report.
 */

const PATH = '/services/weekly-pool-service/';
const URL_ = `https://suncoastpoolpros.com${PATH}`;
const TITLE = 'Weekly Pool Service in Pinellas County, FL | Suncoast Pool Pros';
const DESCRIPTION =
  'Weekly pool service across Pinellas County from $140/month, chemicals included. Photo report after every visit, no contract, 2-week money-back guarantee.';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const textLink = `font-semibold text-ink underline decoration-ink/30 underline-offset-[3px] transition hover:decoration-ink ${focusRing}`;

// Green stroke check (the reference's #10B981, the site's `ok`).
const Tick = () => <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ok" strokeWidth={2.4} />;

// The small label over a section heading, its heading and the line under it.
const SectionHead = ({
  id,
  eyebrow,
  title,
  lead,
  center = false,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: React.ReactNode;
  center?: boolean;
}) => (
  <div className={`max-w-[680px] ${center ? 'mx-auto text-center' : ''}`}>
    <p className={`${eyebrowType} text-ink-muted`}>{eyebrow}</p>
    <h2 id={id} className={`mt-3.5 ${h2}`}>
      {title}
    </h2>
    {lead && <p className={sub}>{lead}</p>}
  </div>
);

// "or call or text" over the number, beside a quote button.
const CallBlock = ({ dark = false }: { dark?: boolean }) => (
  <p className={dark ? 'text-center min-[721px]:text-left' : ''}>
    <span className={`block text-[13px] ${dark ? 'text-white/60' : 'text-ink-muted'}`}>or call or text</span>
    <a
      href={PHONE_HREF}
      className={`text-[18px] font-semibold underline-offset-[3px] hover:underline ${dark ? 'text-white' : 'text-ink'} ${focusRing}`}
    >
      {PHONE_DISPLAY}
    </a>
  </p>
);

// ── 1. Hero (light gray) ──────────────────────────────────────────────────

const RATE_POINTS = [
  '$0 chemical surcharges, even in summer',
  'Familiar faces, same day every week',
  "Month to month, cancel with 30 days' notice",
  '2-week money-back guarantee',
];

// The price card. Tablets (721 to 960px): full width, the price on the left
// and the checklist on the right.
const RateCard = () => (
  <aside
    aria-label="Weekly pool service at a glance"
    className="rounded-[16px] border border-card-line bg-white p-[22px] shadow-[0_20px_40px_-20px_rgba(36,58,85,0.25)] min-[721px]:p-7 min-[721px]:max-[960px]:grid min-[721px]:max-[960px]:grid-cols-2 min-[721px]:max-[960px]:items-start min-[721px]:max-[960px]:gap-x-9"
  >
    <p className="text-[13px] text-ink-muted min-[721px]:max-[960px]:col-start-1">Most pools pay</p>
    <p className="mb-0.5 mt-1.5 text-[34px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink min-[721px]:max-[960px]:col-start-1 min-[721px]:text-[40px]">
      <span className="whitespace-nowrap">$140 to $160</span>{' '}
      <span className="text-[16px] font-normal tracking-normal text-ink-muted">a month</span>
    </p>
    <p className="text-[13px] leading-[1.5] text-ink-muted min-[721px]:max-[960px]:col-start-1">
      One flat monthly rate. Larger pools are quoted individually. Exact price the same day from two photos.
    </p>
    <ul className="mt-5 grid gap-2.5 min-[721px]:max-[960px]:col-start-2 min-[721px]:max-[960px]:row-span-3 min-[721px]:max-[960px]:row-start-1 min-[721px]:max-[960px]:mt-1">
      {RATE_POINTS.map((p) => (
        <li key={p} className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-ink-muted">
          <Tick />
          {p}
        </li>
      ))}
    </ul>
    <p className="mt-5 flex items-center gap-2 border-t border-card-line pt-4 text-[13px] text-ink-muted min-[721px]:max-[960px]:col-span-2">
      <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={2} />
      St. Pete Beach to Palm Harbor, plus South Tampa
    </p>
  </aside>
);

const Hero = () => (
  <section className="bg-surface-alt">
    <Container className="grid items-center gap-10 py-14 min-[721px]:py-[clamp(56px,8vw,96px)] min-[961px]:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] min-[961px]:gap-14">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-[14px] text-ink-muted">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li>
              <Link to="/" className={`hover:text-ink ${focusRing}`}>
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/services/" className={`hover:text-ink ${focusRing}`}>
                Services
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">Weekly pool service</li>
          </ol>
        </nav>
        <h1 className="mt-5 text-balance text-[clamp(34px,4.6vw,46px)] font-semibold leading-[1.07] tracking-[-0.02em] text-ink">
          Weekly pool service in Pinellas County, at one flat rate.
        </h1>
        <p className="mt-5 max-w-[520px] text-pretty text-[18px] leading-[1.6] text-ink-muted">
          Your pool cleaned, balanced and checked on the same day every week, from St. Pete Beach to Palm Harbor. Every
          standard chemical is included, and a photo report lands in your inbox before we leave.
        </p>

        {/* #get-price: the phone bar appears once this scrolls away. */}
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3.5">
          <div id="get-price" className="scroll-mt-24 max-[720px]:w-full">
            <QuoteButton label="Get my free quote" className="max-[720px]:w-full" />
          </div>
          <CallBlock />
        </div>

        <ul className="mt-8 flex flex-wrap items-center gap-x-[22px] gap-y-2 border-t border-card-line pt-6 text-[14px] text-ink-muted">
          <li>
            <span aria-hidden="true" className="mr-1 tracking-[1px] text-[#F5A524]">
              ★★★★★
            </span>
            <span className="sr-only">Rated </span>
            <strong className="font-semibold text-ink">5.0</strong>
            <span className="sr-only"> out of 5</span> on Google
          </li>
          <li>Always Blue Guarantee</li>
          <li>No contract</li>
        </ul>
      </div>

      <RateCard />
    </Container>
  </section>
);

// ── 2. What's included (white) ────────────────────────────────────────────

const INCLUDED = [
  {
    icon: WavesLadder,
    title: 'Weekly cleaning',
    items: ['Surface skimmed', 'Walls and waterline brushed', 'Pool vacuumed', 'Skimmer and pump baskets emptied'],
  },
  {
    icon: Droplet,
    title: 'Water chemistry',
    items: ['Full water test and balance', 'Every standard chemical included', 'Salt cell care and salinity checks on salt pools'],
  },
  {
    icon: Wrench,
    title: 'Equipment check',
    items: ['Pump, filter and salt system looked over', 'Filter pressure read and logged', 'Issues flagged early, before they get costly'],
  },
  {
    icon: Mail,
    title: 'Visit report',
    items: ['Readings, chemicals added and photos', 'GPS-verified at your address', 'Sent before we leave your driveway'],
  },
];
const EXTRAS = ['Filter cleaning', 'Salt cell acid washing', 'Stabilizer top-offs', 'Algaecide treatments'];

// 1 column on phones, 2 from 721px, 4 from 1101px. The icon sits beside
// each card's title.
const Included = () => (
  <section aria-labelledby="wps-included-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="wps-included-title"
        eyebrow="What's included"
        title="What every weekly pool service visit includes."
        lead="Four parts, every visit, all covered by your flat rate. Nothing is billed by the bottle."
      />
      <ul className={`${headerGap} grid gap-3 min-[721px]:grid-cols-2 min-[721px]:gap-4 min-[1101px]:grid-cols-4`}>
        {INCLUDED.map(({ icon: Icon, title, items }) => (
          <li key={title} className="rounded-[12px] border border-card-line bg-white p-5 min-[721px]:p-6">
            <div className="mb-3 flex items-center gap-3">
              <Icon aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-brand" strokeWidth={1.8} />
              <h3 className={cardTitle}>{title}</h3>
            </div>
            <ul className="grid list-disc gap-1.5 pl-[18px] text-[15px] leading-[1.5] text-ink-muted marker:text-ink/40">
              {items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-2 min-[721px]:gap-2.5">
        <p className="mr-1.5 font-semibold text-ink max-[720px]:w-full">Also included. Most companies charge extra:</p>
        <ul className="flex flex-wrap gap-2 min-[721px]:gap-2.5">
          {EXTRAS.map((e) => (
            <li key={e} className="rounded-full bg-[#e8f1fc] px-3 py-1.5 text-[14px] font-medium text-[#1a5fd6]">
              {e}
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 3. Visit report (dark) ────────────────────────────────────────────────

const REPORT_FEATS = [
  { title: 'GPS-verified', body: 'Time-stamped at your address, so you can see we were there.' },
  { title: 'Every reading', body: 'Chlorine, pH, alkalinity, salt and filter pressure, plus a balance score.' },
  { title: 'Every chemical, logged', body: 'What we added and how much. Standard chemicals are covered by your flat rate.' },
  { title: 'Photos of your pool', body: "See how we left your pool, even on days you're not home." },
];
const READINGS = [
  { label: 'Chlorine', value: '3.5' },
  { label: 'pH', value: '7.4' },
  { label: 'Alkalinity', value: '98' },
  { label: 'Salt', value: '2,950' },
];
const rptLine = 'flex flex-wrap items-center gap-1.5 pt-2.5 text-[13px] text-ink-muted';

// An example report, built in HTML. data-nosnippet: an illustration, not a
// record, so it stays out of search snippets.
const ReportCard = () => (
  <figure className="mx-auto mt-2 w-full max-w-[400px] min-[961px]:mr-0 min-[961px]:mt-0">
    <div data-nosnippet className="rounded-[16px] bg-white px-[22px] py-5 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between gap-4 border-b border-card-line pb-3.5">
        <div>
          <p className="text-[16px] font-semibold">Visit complete</p>
          <p className="text-[12.5px] text-ink-muted">Thu, 9:42 AM · Serviced by Alex</p>
        </div>
        <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ok text-white">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </div>
      <dl className="grid grid-cols-4 gap-2 border-b border-card-line py-3.5">
        {READINGS.map((r) => (
          <div key={r.label}>
            <dt className="text-[11.5px] text-ink-muted">{r.label}</dt>
            <dd className="text-[17px] font-semibold min-[721px]:text-[18px]">{r.value}</dd>
          </div>
        ))}
      </dl>
      <p className={rptLine}>
        <span className="font-semibold text-[#047857]">Water balanced</span> · LSI −0.03
      </p>
      <p className={rptLine}>
        Added ½ scoop sodium bicarbonate{' '}
        <span className="rounded-full bg-[#e8f1fc] px-2 py-0.5 text-[11px] font-semibold text-[#1a5fd6]">Included</span>
      </p>
      <p className={rptLine}>Filter pressure 14 psi · Pump and salt cell OK</p>
      <p className="mt-3.5 border-t border-card-line pt-3 text-[12px] text-ink-muted">
        GPS-verified at your address · Sent before we leave
      </p>
    </div>
    <figcaption className="mt-2.5 text-center text-[12px] text-white/55">Example report</figcaption>
  </figure>
);

const Report = () => (
  <section aria-labelledby="wps-report-title" className={`report-bg ${sectionPad}`}>
    <Container className="grid items-center gap-10 min-[961px]:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] min-[961px]:gap-16">
      <div>
        <p className={`${eyebrowType} text-white/55`}>Your visit report</p>
        <h2 id="wps-report-title" className={`mt-3.5 ${h2Dark}`}>
          Proof of every weekly visit, before we leave your driveway.
        </h2>
        <p className={subDark}>
          After every visit you get a report with your water test results, every chemical we added and photos of your
          pool. Anything that needs attention, like low water or an equipment issue, is flagged right there.
        </p>
        <ul className="mt-7 grid gap-[18px] min-[721px]:mt-9 min-[721px]:grid-cols-2 min-[721px]:gap-x-8 min-[721px]:gap-y-6">
          {REPORT_FEATS.map((f) => (
            <li key={f.title}>
              <h3 className="border-l-2 border-[#53a5d3] pl-3.5 text-[16px] font-semibold leading-[1.3] text-white">
                {f.title}
              </h3>
              <p className="mt-1.5 pl-4 text-[14.5px] leading-[1.55] text-white/[0.62]">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
      <ReportCard />
    </Container>
  </section>
);

// ── 4. Service areas (white) ──────────────────────────────────────────────

// Link text is the city plus "Pool service": each tile points at its city
// page, which owns that city. The last two have no page yet (plain text);
// give one a `to` when it does.
const AREAS: { name: string; line?: string; to?: string }[] = [
  { name: 'St. Petersburg', line: 'Pool service · home base', to: '/' },
  { name: 'Clearwater', line: 'Pool service', to: '/clearwater-fl/' },
  { name: 'Largo', line: 'Pool service', to: '/largo-fl/' },
  { name: 'Seminole', line: 'Pool service', to: '/seminole-fl/' },
  { name: 'Palm Harbor', line: 'Pool service', to: '/palm-harbor-fl/' },
  { name: 'Gulfport', line: 'Pool service', to: '/gulfport-fl/' },
  { name: 'St. Pete Beach', line: 'Pool service', to: '/st-pete-beach-fl/' },
  { name: 'Treasure Island', line: 'Pool service', to: '/treasure-island-fl/' },
  { name: 'Snell Isle', line: 'Pool service', to: '/snell-isle-fl/' },
  { name: 'Belleair Beach', line: 'Pool service', to: '/belleair-beach-fl/' },
  { name: 'Dunedin & Safety Harbor' },
  { name: 'South Tampa & Davis Islands' },
];

// 2 across on phones (no chevrons), 3 on tablets, 4 on desktop.
const Areas = () => (
  <section id="service-areas" aria-labelledby="wps-areas-title" className={`scroll-mt-24 bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="wps-areas-title"
        eyebrow="Service areas"
        title="Weekly pool service across Pinellas County."
        lead="Our routes are concentrated in Pinellas, which is how visits stay on schedule. Pick your city for local pricing, neighborhoods and service days."
      />
      <ul className={`${headerGap} grid grid-cols-2 gap-2.5 min-[721px]:grid-cols-3 min-[721px]:gap-3 min-[961px]:grid-cols-4`}>
        {AREAS.map((a) => (
          <li key={a.name} className={a.to ? 'flex' : 'col-span-2 flex min-[721px]:col-span-1'}>
            {a.to ? (
              <Link
                to={a.to}
                className={`flex w-full items-center justify-between gap-3 rounded-[10px] border border-card-line bg-white px-3.5 py-[13px] text-[15px] font-medium leading-[1.3] text-ink transition hover:border-brand hover:shadow-[0_4px_14px_rgba(31,127,219,0.12)] min-[721px]:px-[18px] min-[721px]:py-4 min-[721px]:text-[16px] ${focusRing}`}
              >
                <span>
                  {a.name}{' '}
                  <span className="block text-[13px] font-normal text-ink-muted">{a.line}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-brand max-[720px]:hidden" strokeWidth={2} />
              </Link>
            ) : (
              <p className="flex w-full items-center rounded-[10px] border border-dashed border-ink/20 px-3.5 py-3 text-[15px] font-medium leading-[1.3] text-ink-muted min-[721px]:px-[18px] min-[721px]:py-4 min-[721px]:text-[16px]">
                {a.name}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-[18px] text-[14px] text-ink-muted">
        Don't see your neighborhood? Call or text{' '}
        <a href={PHONE_HREF} className={`whitespace-nowrap ${textLink}`}>
          {PHONE_DISPLAY}
        </a>{' '}
        and we'll confirm.
      </p>
    </Container>
  </section>
);

// ── 5. Guarantees (light gray) ────────────────────────────────────────────

// Terms restated from the Service Agreement: if one changes there, change it
// here (and on the homepage and Clearwater, which state the same terms).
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
    icon: CalendarDays,
    title: 'Month to month. No contract.',
    body: "Stop any time with 30 days' notice. There's no cancellation penalty.",
    fine: 'Billed monthly, by bank transfer (free) or card.',
  },
];

// Desktop: heading left, the rows right. Below 961px, stacked.
const Guarantees = () => (
  <section aria-labelledby="wps-guarantees-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start gap-7 min-[961px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] min-[961px]:gap-16">
      <div>
        <h2 id="wps-guarantees-title" className={h2}>
          Our weekly pool service guarantees, in writing.
        </h2>
        <p className={sub}>
          Every term below is written into our{' '}
          <Link to="/service-agreement/" className={`font-medium text-[#1553c4] underline underline-offset-[3px] ${focusRing}`}>
            Service Agreement
          </Link>
          .
        </p>
      </div>
      <ul className="border-t border-card-line">
        {GUARANTEES.map(({ icon: Icon, title, body, fine }, i) => (
          <li key={title} className="flex gap-4 border-b border-card-line py-[22px] min-[721px]:py-7">
            <Icon
              aria-hidden="true"
              className={`mt-0.5 h-[22px] w-[22px] shrink-0 ${i === 0 ? 'text-ok' : 'text-brand'}`}
              strokeWidth={1.8}
            />
            <div className="min-w-0">
              <h3 className={cardTitle}>{title}</h3>
              <p className="mt-2 text-[16px] leading-[1.6] text-ink-muted">{body}</p>
              <p className="mt-2 text-[13px] leading-[1.5] text-ink-muted">{fine}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 6. Reviews (white) ────────────────────────────────────────────────────

const PAGE_REVIEWS = ['Praxitelis', 'Michelle M.', 'Jack K.'].flatMap((name) => REVIEWS.filter((r) => r.name === name));

// Desktop: three across. Below 961px a swipe row running to the screen
// edges: about two cards on tablets, one and a peek on phones. The row is
// focusable so it can be scrolled from the keyboard. Its layout and paint
// containment keeps the cards past the edge inside the row: without it,
// mobile Chrome widened the whole page to the second card (672px at 390).
const Reviews = () => (
  <section aria-labelledby="wps-reviews-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="wps-reviews-title"
        eyebrow="Reviews"
        title="What Pinellas pool owners say about our weekly service."
        lead="Rated 5.0 on Google."
      />
      <div
        role="region"
        aria-label="Google reviews"
        tabIndex={0}
        className={`${headerGap} -mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] min-[640px]:-mx-8 min-[640px]:scroll-px-8 min-[640px]:px-8 min-[768px]:-mx-[var(--gutter)] min-[768px]:scroll-px-[var(--gutter)] min-[768px]:px-[var(--gutter)] min-[961px]:mx-0 min-[961px]:overflow-visible min-[961px]:p-0 max-[960px]:[contain:layout_paint] [&::-webkit-scrollbar]:hidden ${focusRing}`}
      >
        <ul className="flex items-start gap-3.5 min-[961px]:grid min-[961px]:grid-cols-3 min-[961px]:gap-4 [&>li]:shrink-0 [&>li]:basis-[84%] [&>li]:snap-start min-[721px]:[&>li]:basis-[46%]">
          {PAGE_REVIEWS.map(reviewCard)}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 7. Getting started + quote form (light gray, one band) ────────────────

const STEPS = [
  {
    title: 'Tell us about your pool',
    body: 'Answer two quick questions, or text two photos: one of the pool, one of the equipment pad.',
  },
  {
    title: 'Get your flat monthly rate',
    body: 'One clear number, usually the same day, Monday to Saturday. Often no site visit needed, and no obligation.',
  },
  {
    title: 'We take it from here',
    body: 'You get a set weekly day, and we usually start within days. We handle the switch from your current company.',
  },
];

// Three across from 721px; on phones the number sits beside each step.
const Start = () => (
  <section aria-labelledby="wps-start-title" className={`bg-surface-alt ${sectionPadTop}`}>
    <Container>
      <SectionHead
        id="wps-start-title"
        eyebrow="Getting started"
        title="Starting weekly pool service takes about a minute."
        lead="No contract to sign, and you don't need to be home for any of it."
      />
      <ol className={`${headerGap} grid gap-[22px] min-[721px]:grid-cols-3 min-[721px]:gap-6 min-[961px]:gap-8`}>
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[30px_minmax(0,1fr)] gap-x-3.5 min-[721px]:block">
            <span
              aria-hidden="true"
              className={`row-span-2 grid h-[30px] w-[30px] place-items-center rounded-full border-[1.5px] text-[13px] font-semibold min-[721px]:mb-3.5 ${
                i === STEPS.length - 1 ? 'border-brand bg-brand text-white' : 'border-card-line bg-white text-ink'
              }`}
            >
              {i + 1}
            </span>
            <h3 className={cardTitle}>{s.title}</h3>
            <p className="mt-1 text-[15px] leading-[1.5] text-ink-muted min-[721px]:mt-2">{s.body}</p>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

// The service pages' form card, with this page's fields as before: pool size
// and salt or chlorine, then name, phone, ZIP and an optional email.
const FORM: ServiceQuoteCardProps = {
  source: 'weekly-service-form',
  service: 'weekly',
  formTitle: 'Your weekly pool service quote',
  segments: [
    {
      name: 'poolSize',
      label: 'About how big is your pool?',
      options: [
        { value: 'Small', label: 'Small' },
        { value: 'Medium', label: 'Medium' },
        { value: 'Large', label: 'Large' },
        { value: 'Not sure', label: 'Not sure' },
      ],
      missingText: 'Choose a size, or Not sure.',
    },
    {
      name: 'sanitizer',
      label: 'Saltwater or chlorine?',
      options: [
        { value: 'Saltwater', label: 'Saltwater' },
        { value: 'Chlorine', label: 'Chlorine' },
        { value: 'Not sure', label: 'Not sure' },
      ],
      missingText: 'Choose one, or Not sure.',
    },
  ],
  successTitle: 'Got it. We’ll be in touch today.',
  successBody: 'We’ll come back with your flat monthly rate and the day your pool would be on our route.',
};

const QUOTE_POINTS = [
  'Every standard chemical in the price',
  "Month to month, cancel with 30 days' notice",
  'A photo report after every visit',
];

// #quote: the page's form. #quote-form: the phone bar scrolls there and
// steps aside while it's on screen.
const QuoteSection = () => (
  <section id="quote" aria-labelledby="wps-quote-title" className={`scroll-mt-24 bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start gap-10 min-[961px]:grid-cols-2 min-[961px]:gap-14">
      <div>
        <SectionHead
          id="wps-quote-title"
          eyebrow="Free quote"
          title="Get your weekly pool service price."
          lead="Two quick questions and your contact details. We reply with one flat monthly price."
        />
        <ul className="mt-6 grid gap-2.5">
          {QUOTE_POINTS.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-ink-muted">
              <Tick />
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[16px] leading-[1.6] text-ink-muted">
          Prefer to talk? Call or text{' '}
          <a href={PHONE_HREF} className={`whitespace-nowrap ${textLink}`}>
            {PHONE_DISPLAY}
          </a>
          , {HOURS_SHORT}.
        </p>
      </div>
      <div id="quote-form" className="scroll-mt-24">
        <ServiceQuoteCard f={FORM} />
      </div>
    </Container>
  </section>
);

// ── 8. FAQ + related services (white, one band) ───────────────────────────

// Each answer is text with links; the same parts give the visible answer and
// the FAQPage data (plain text), so the two can't drift.
type Part = string | { to: string; text: string };
const FAQS: { q: string; a: Part[] }[] = [
  {
    q: 'What does weekly pool service include?',
    a: [
      'Every visit we skim the surface, brush the walls and waterline, vacuum the pool and empty the skimmer and pump baskets. We test and balance the water, check the pump, filter and salt system, and send a photo report before we leave. Filter cleaning, salt cell acid washing, stabilizer top-offs and algaecide treatments are included too.',
    ],
  },
  {
    q: 'How much does weekly pool service cost?',
    a: [
      "It's one flat monthly rate with every standard chemical included. Most pools fall between $140 and $160 a month; larger pools are quoted individually. Text us two photos and we'll send your exact price the same day.",
    ],
  },
  {
    q: 'Are chemicals included in the price?',
    a: ['Yes. Every standard chemical is covered by your flat rate, with no chemical surcharges, even in summer.'],
  },
  {
    q: 'Which areas do you cover?',
    a: [
      'All of Pinellas County, from St. Pete Beach to Palm Harbor, plus South Tampa and Davis Islands. See ',
      { to: '#service-areas', text: 'our service areas' },
      ' for your city.',
    ],
  },
  {
    q: 'Do I need to be home?',
    a: [
      'No. We just need access to the pool and equipment. Your report shows the visit was done, with a GPS-verified time stamp and photos.',
    ],
  },
  {
    q: 'Is there a contract?',
    a: [
      "No. Service is month to month, and you can stop any time with 30 days' notice. New customers also get our 2-week money-back guarantee.",
    ],
  },
  {
    q: 'Do you service saltwater pools?',
    a: [
      'Yes. Salt cell care and salinity checks are part of every visit on a salt pool. See ',
      { to: '/services/saltwater-pool-service/', text: 'saltwater pool service' },
      '.',
    ],
  },
  {
    q: 'What costs extra?',
    a: [
      "Repairs and parts are quoted separately, and nothing is done until you approve it. A pool that's already green gets a flat ",
      { to: '/services/green-pool-cleanup/', text: 'green pool cleanup' },
      ' quote before weekly service starts.',
    ],
  },
  {
    q: 'How soon can you start?',
    a: ['Usually within days of your quote. We handle the switch from your current company.'],
  },
];
const faqText = (a: Part[]) => a.map((p) => (typeof p === 'string' ? p : p.text)).join('');

const answerLink = `font-medium text-[#1553c4] underline underline-offset-[3px] ${focusRing}`;
const FaqAnswer = ({ a }: { a: Part[] }) => (
  <>
    {a.map((p, i) =>
      typeof p === 'string' ? (
        <React.Fragment key={i}>{p}</React.Fragment>
      ) : p.to.startsWith('#') ? (
        <a key={i} href={p.to} className={answerLink}>
          {p.text}
        </a>
      ) : (
        <Link key={i} to={p.to} className={answerLink}>
          {p.text}
        </Link>
      ),
    )}
  </>
);

const RELATED = [
  { name: 'Saltwater pool service', to: '/services/saltwater-pool-service/' },
  { name: 'Green pool cleanup', to: '/services/green-pool-cleanup/' },
  { name: 'Storm cleanup', to: '/services/storm-cleanup/' },
  { name: 'Pool repair', to: '/services/pool-repair/' },
  { name: 'Commercial pool service', to: '/services/commercial-pool-service/' },
  { name: 'HOA pool service', to: '/services/hoa-pool-service/' },
  { name: 'Recreation and therapy pools', to: '/services/recreation-therapy-pools/' },
];

// Native <details>: every answer is in the prerendered HTML, and the first
// starts open.
const FaqAndRelated = () => (
  <section aria-labelledby="wps-faq-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        center
        id="wps-faq-title"
        eyebrow="FAQ"
        title="Weekly pool service questions, answered."
        lead={
          <>
            Something else? Call{' '}
            <a href={PHONE_HREF} className={`whitespace-nowrap ${textLink}`}>
              {PHONE_DISPLAY}
            </a>{' '}
            or see{' '}
            <Link to="/faq/" className={textLink}>
              all our FAQs
            </Link>
            .
          </>
        }
      />
      <div className={`${headerGap} mx-auto max-w-[780px]`}>
        {FAQS.map((f, i) => (
          <details key={f.q} open={i === 0} className="group border-b border-card-line">
            <summary
              className={`flex cursor-pointer list-none items-center justify-between gap-4 py-[18px] min-[721px]:py-5 [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              <h3 className="text-[16px] font-semibold leading-[1.4] text-ink min-[721px]:text-[17px]">{f.q}</h3>
              <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-muted group-open:hidden" strokeWidth={2} />
              <Minus aria-hidden="true" className="hidden h-5 w-5 shrink-0 text-ink-muted group-open:block" strokeWidth={2} />
            </summary>
            <p className="pb-5 text-[16px] leading-[1.65] text-ink-muted">
              <FaqAnswer a={f.a} />
            </p>
          </details>
        ))}

        <div className="pt-10">
          <h3 className={`mb-4 ${cardTitle}`}>More from the same local team</h3>
          <ul className="flex flex-wrap gap-2.5">
            {RELATED.map((r) => (
              <li key={r.to}>
                <Link
                  to={r.to}
                  className={`inline-flex rounded-full border border-card-line bg-white px-3.5 py-2 text-[14px] text-ink transition hover:border-brand ${focusRing}`}
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Container>
  </section>
);

// ── 9. Closing CTA (dark) ─────────────────────────────────────────────────

const Closing = () => (
  <section aria-labelledby="wps-closing-title" className={`report-bg text-center ${sectionPad}`}>
    <Container>
      <h2 id="wps-closing-title" className={h2Dark}>
        Get your flat monthly pool service price today.
      </h2>
      <p className="mx-auto mt-3 max-w-[40rem] text-[17px] leading-[1.55] text-white/[0.72]">
        Try us for two weeks. If you're not happy, we refund everything you've paid.
      </p>
      <div className="mt-7 flex flex-col items-center justify-center gap-3.5 min-[721px]:flex-row min-[721px]:gap-6">
        <QuoteButton label="Get my free quote" className="max-[720px]:w-full" />
        <CallBlock dark />
      </div>
      <ul className="mt-7 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[14px] text-white/70 min-[721px]:gap-x-5">
        <li>No contract</li>
        <li>Same-day reply, Mon to Sat</li>
        <li>
          <span aria-hidden="true">★ </span>Rated 5.0 on Google
        </li>
      </ul>
    </Container>
  </section>
);

// ── Page ──────────────────────────────────────────────────────────────────

// The reference's Service (with every area served) and BreadcrumbList, as one
// graph; provider is the site-wide LocalBusiness (#business, index.html).
// Plus the FAQPage, built from the FAQ the page renders.
const PAGE_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${URL_}#service`,
        name: 'Weekly pool service',
        serviceType: 'Weekly pool cleaning and maintenance',
        url: URL_,
        provider: { '@id': 'https://suncoastpoolpros.com/#business' },
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Pinellas County, FL' },
          ...[
            'St. Petersburg',
            'Clearwater',
            'Largo',
            'Seminole',
            'Gulfport',
            'St. Pete Beach',
            'Treasure Island',
            'Belleair Beach',
            'Palm Harbor',
            'Dunedin',
            'Safety Harbor',
          ].map((city) => ({ '@type': 'City', name: `${city}, FL` })),
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://suncoastpoolpros.com/' },
          { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://suncoastpoolpros.com/services/' },
          { '@type': 'ListItem', position: 3, name: 'Weekly pool service', item: URL_ },
        ],
      },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: faqText(f.a) },
    })),
  },
];

export const WeeklyPoolServicePage = () => {
  usePageMeta({
    title: TITLE,
    description: DESCRIPTION,
    canonicalPath: PATH,
    fontPreload: [FONTS.geist, FONTS.montserrat],
    jsonLd: PAGE_SCHEMA,
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased">
        <LandingHeader />
        <main>
          <Hero />
          <Included />
          <Report />
          <Areas />
          <Guarantees />
          <Reviews />
          <Start />
          <QuoteSection />
          <FaqAndRelated />
          <Closing />
        </main>
        <Footer />
        {/* The site's sticky phone bar (phones only): Call + Get my price,
            after the hero's button scrolls away, stepping aside while the
            form is on screen. */}
        <StickyQuoteBar label="Get my price" formId="quote-form" hideFrom="md" />
      </div>
    </LandingQuoteSheetProvider>
  );
};
