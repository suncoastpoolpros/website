import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, ClipboardCheck, Droplet, Minus, Plus, ShieldCheck } from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { Footer } from '@/components/Footer';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { LandingQuoteSheetProvider } from '@/components/landing/LandingQuoteSheet';
import { StickyQuoteBar } from '@/components/landing/StickyQuoteBar';
import { Container } from '@/components/landing/sectionKit';
import { QuoteLink, scrollToQuote } from '@/components/landing/locationKit';
import { OtherServices, ServiceQuoteCard, type ServiceQuoteCardProps } from '@/components/landing/ServiceLanding';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { BUSINESS_ID } from '@/lib/businessSchema';
import { breadcrumbSchema } from '@/lib/breadcrumbSchema';
import { cardTitle, h2, h2Dark, headerGap, sectionPad, sub, subDark } from '@/lib/designTokens';

/*
 * /services/commercial-pool-service/, for property managers, condo boards,
 * hotel operators and facility directors. It sells certification, records
 * and a proposal, so every call to action is "Request a proposal" (the
 * header button, the Service Areas menu and the phone bar too, on this page
 * only), and each one scrolls to the proposal form (#quote).
 *
 * Wording rules from the owner: "CPO certified", never licensed or license;
 * nothing about insurance yet (a certificate of insurance row is coming to
 * the vendor file card); nothing that says or implies we repair commercial
 * equipment (we check it, log it and flag it).
 *
 * Sections 2 to 10 are this page's own. Shared: the header and footer, the
 * #quote link button (locationKit), the service pages' form card
 * (ServiceQuoteCard, here with a property type question, a property
 * address and a work email) and the "More from the same local team" tiles.
 */

const PATH = '/services/commercial-pool-service/';
const URL_ = `https://suncoastpoolpros.com${PATH}`;
const TITLE = 'Commercial pool service | St. Petersburg & Pinellas County';
const DESCRIPTION =
  'Commercial pool cleaning in St. Petersburg & Pinellas County for hotels, condos, apartments and gyms. CPO certified. Up to daily visits, every visit logged.';

const hair = 'border-[rgba(36,58,85,0.14)]';
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
// Small caps labels. Muted ink rather than the fainter label grey, so the
// 12px text keeps its contrast (4.5:1) on white and on #f7f9fc.
const smallCaps = 'text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted';
const headBlock = 'max-w-[700px]';

// Plain green stroke check, no circle.
const Tick = ({ className = '', color = 'text-[oklch(0.62_0.16_162)]' }: { className?: string; color?: string }) => (
  <Check aria-hidden="true" className={`h-[18px] w-[18px] shrink-0 ${color} ${className}`} strokeWidth={2.5} />
);

// The page's button pair: "Request a proposal" (to the form) and the white
// call button with a hairline border. Phones: stacked full width, the
// primary on top.
const callButton = `btn-white border-[rgba(36,58,85,0.18)] ${focusRing} max-sm:w-full`;
const Buttons = ({ className = '', heroId }: { className?: string; heroId?: string }) => (
  <div className={`flex flex-col gap-3 sm:flex-row sm:gap-4 ${className}`}>
    <div id={heroId} className="scroll-mt-24 max-sm:w-full">
      <QuoteLink label="Request a proposal" className="max-sm:w-full" />
    </div>
    <a href={PHONE_HREF} className={callButton}>
      Call {PHONE_DISPLAY}
    </a>
  </div>
);

const SectionHead = ({
  id,
  title,
  lead,
  center = false,
  dark = false,
}: {
  id: string;
  title: string;
  lead?: string;
  center?: boolean;
  dark?: boolean;
}) => (
  <div className={center ? 'mx-auto max-w-[860px] text-center' : headBlock}>
    <h2 id={id} className={dark ? h2Dark : h2}>
      {title}
    </h2>
    {lead && <p className={dark ? subDark : sub}>{lead}</p>}
  </div>
);

// ── 1. Hero (light tint) ──────────────────────────────────────────────────

const GLANCE = [
  'CPO certified for Florida public pools',
  '3 or 5 visits a week, or daily',
  'Every pool and spa on site',
  'Salt, chlorine or bromine',
  'A logged report after every visit',
];

// The fact row: a value over its label. Phones: 2x2, no dividers. From
// 640px: one row of four with thin dividers.
const FACTS: { value: ReactNode; label: string }[] = [
  { value: 'CPO certified', label: 'For public pools' },
  { value: '3×, 5× or daily', label: 'Visits each week' },
  { value: 'Every visit logged', label: 'Readings, chemicals, photos' },
  {
    value: (
      <>
        5.0{' '}
        <span aria-hidden="true" className="text-[14px] tracking-[1px] text-[#F5A524]">
          ★★★★★
        </span>
        <span className="sr-only"> out of 5</span>
      </>
    ),
    label: 'Rated on Google',
  },
];

// The service pages' hero layout (breadcrumb, text left, card right) on the
// same tint, with the fact row under both columns.
const Hero = () => (
  <section className="bg-[#f5f9fd]">
    <Container className="grid items-center gap-10 pb-16 pt-8 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-x-16 lg:pb-24 lg:pt-14">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-[13px] text-sc-navy/[0.72]">
          <ol className="flex flex-wrap items-center gap-1">
            <li>
              <Link to="/" className="hover:text-sc-navy hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            </li>
            <li>
              <Link to="/services/" className="hover:text-sc-navy hover:underline">
                Services
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            </li>
            <li aria-current="page" className="text-sc-navy/80">
              Commercial pool service
            </li>
          </ol>
        </nav>
        <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink lg:text-[46px]">
          Commercial pool service in St. Petersburg and Pinellas County
        </h1>
        <p className="mt-4 max-w-[36rem] text-pretty text-[17px] leading-[1.6] text-ink-muted lg:mt-5 lg:text-[18px]">
          Commercial pool cleaning and service for hotels, condos, apartment communities and gyms. CPO certified for
          Florida public pools, on a schedule from three visits a week to daily, with every reading logged for your
          records.
        </p>
        {/* #get-price: the phone bar appears once this scrolls away. */}
        <Buttons className="mt-7 lg:mt-8" heroId="get-price" />
      </div>

      <div className="rounded-[12px] border border-card-line bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:p-7">
        <p className="text-[17px] font-semibold tracking-[-0.015em] text-ink">At a glance</p>
        <ul className="mt-4 grid gap-3">
          {GLANCE.map((g) => (
            <li key={g} className="flex items-start gap-2.5 text-[15px] leading-snug text-ink-muted">
              <Tick />
              {g}
            </li>
          ))}
        </ul>
      </div>

      <dl className={`grid grid-cols-2 gap-x-4 gap-y-5 border-t pt-6 sm:grid-cols-4 sm:gap-x-0 lg:col-span-2 ${hair}`}>
        {FACTS.map((f, i) => (
          <div
            key={f.label}
            className={`flex flex-col-reverse ${i > 0 ? `sm:border-l sm:pl-6 ${hair}` : ''} ${i < FACTS.length - 1 ? 'sm:pr-6' : ''}`}
          >
            <dt className="mt-1 text-[13px] leading-[1.4] text-ink-muted">{f.label}</dt>
            <dd className="text-[17px] font-semibold leading-[1.3] text-ink">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  </section>
);

// ── 2. Property types (white) ─────────────────────────────────────────────

const PROPERTIES = [
  {
    title: 'Hotels and resorts',
    against: 'Guests swim from breakfast to midnight, and one cloudy afternoon ends up in a review.',
    how: 'Visit frequency set to your occupancy, with spas and wading pools on the same schedule as the main pool.',
  },
  {
    title: 'Condos and condo associations',
    against: 'The board answers to every owner, and to the health inspector.',
    how: 'A dated report after each visit that your manager can forward straight to the board.',
  },
  {
    title: 'Apartment communities',
    against: 'Heavy weekend use, and often nobody on site watching the water.',
    how: 'Chemistry dosed for the weekend load, and equipment problems flagged before they close the pool.',
  },
  {
    title: 'Gyms and fitness clubs',
    against: 'Indoor pools and spas run warm and busy from open to close.',
    how: 'Chlorine or bromine, with controllers and feeders checked at every visit.',
  },
];
const COL_AGAINST = 'What the pool is up against';
const COL_HOW = 'How we run it';

// A table built from rows, not cards. Desktop: three columns under a small
// caps header (decorative there: each cell keeps its label for screen
// readers). Below 1024px each row stacks, each paragraph under its label.
const PropertyTypes = () => (
  <section aria-labelledby="cps-types-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="cps-types-title"
        title="Pool service for hotels, condos, apartments and gyms."
        lead="Every commercial pool has more swimmers and more rules than a backyard pool. How it gets used decides how we run it."
      />
      <div className={`${headerGap} border-t-2 border-ink`}>
        <div aria-hidden="true" className="hidden grid-cols-[3fr_4fr_5fr] gap-x-10 py-3.5 lg:grid">
          <p className={smallCaps}>Property</p>
          <p className={smallCaps}>{COL_AGAINST}</p>
          <p className={smallCaps}>{COL_HOW}</p>
        </div>
        <ul>
          {PROPERTIES.map((p, i) => (
            <li
              key={p.title}
              className={`grid gap-y-3 py-6 lg:grid-cols-[3fr_4fr_5fr] lg:gap-x-10 ${i > 0 ? `border-t ${hair}` : `lg:border-t ${hair}`}`}
            >
              <h3 className={cardTitle}>{p.title}</h3>
              <div>
                <p className={`${smallCaps} mb-1 lg:sr-only`}>{COL_AGAINST}</p>
                <p className="text-[15px] leading-[1.55] text-ink-muted">{p.against}</p>
              </div>
              <div>
                <p className={`${smallCaps} mb-1 lg:sr-only`}>{COL_HOW}</p>
                <p className="text-[15px] leading-[1.55] text-ink-muted">{p.how}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-6 flex flex-col items-start gap-3">
        {[
          { to: '/services/hoa-pool-service/', text: 'Managing an HOA pool? See HOA pool service' },
          {
            to: '/services/vacation-rental-pool-service/',
            text: 'Running a vacation rental? See vacation rental pool service',
          },
        ].map((l) => (
          <Link
            key={l.to}
            to={l.to}
            // sc-blue, the links colour: 4.8:1 on white (the brand blue is 4.1:1).
            className={`group inline-flex items-center gap-1.5 text-[15px] font-semibold text-sc-blue ${focusRing}`}
          >
            {l.text}
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-[3px]"
              strokeWidth={2.25}
            />
          </Link>
        ))}
      </div>
    </Container>
  </section>
);

// ── 3. What maintenance covers (light gray) ───────────────────────────────

const COVERS = [
  {
    title: 'Water chemistry',
    lines: ['Tested and balanced at every visit', 'Salt, chlorine and bromine systems', 'Automated controllers and feeders'],
  },
  {
    title: 'Every body of water',
    lines: ['Main pools, spas and wading pools', 'Indoor and outdoor', 'One schedule for the whole site'],
  },
  {
    title: 'Equipment',
    lines: ['Pumps, filters and feeders checked', 'Filter pressure logged', 'Problems flagged before they close the pool'],
  },
  {
    title: 'Records',
    lines: ['Readings logged at every visit', 'Photos of how we left the pool', 'GPS-verified, time-stamped visits'],
  },
];

// No boxes: each column hangs from a 2px ink rule (a hairline on phones).
const Covers = () => (
  <section aria-labelledby="cps-covers-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <SectionHead
        id="cps-covers-title"
        title="What commercial pool maintenance covers at every visit."
        lead="The same careful routine as our weekly service, scaled to more water and more swimmers."
      />
      <ul className={`${headerGap} grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10 lg:grid-cols-4`}>
        {COVERS.map((c) => (
          <li key={c.title} className={`border-t pb-6 pt-5 sm:border-t-2 sm:border-ink sm:pb-0 ${hair}`}>
            <h3 className={cardTitle}>{c.title}</h3>
            <ul className="mt-3 grid gap-2">
              {c.lines.map((l) => (
                <li key={l} className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-ink-muted">
                  <Tick className="mt-0.5" />
                  {l}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 4. CPO certified (white) ──────────────────────────────────────────────

// The vendor file card. A fifth row, "Certificate of insurance", is to come
// (owner's note): not before then.
const VENDOR_FILE = [
  // Each technician holds their own CPO certificate; the number of whoever
  // serviced the pool goes on the service sheet kept there.
  {
    title: 'CPO certification',
    body: "Your technician's certificate number is on the service sheet at the pool, so you can verify it.",
  },
  {
    title: 'Proof of certification for the equipment room',
    body: 'A copy to keep on site for the health inspector.',
  },
  { title: 'Background-checked technicians', body: 'The same vetted people on your property each visit.' },
  {
    title: 'A record of every visit',
    body: 'Readings, chemicals added and photos, time-stamped at your property.',
  },
];

const cardShadow = 'shadow-[0_1px_2px_rgba(16,24,40,0.04),0_16px_40px_-20px_rgba(16,24,40,0.18)]';

const Certified = () => (
  <section aria-labelledby="cps-cpo-title" className={`bg-white ${sectionPad}`}>
    <Container className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
      <div>
        <SectionHead
          id="cps-cpo-title"
          title="CPO certified for Florida public pools, with the paperwork on hand."
          lead="Florida requires anyone who services a public pool to be certified, and expects proof of it at the pool. We hand you what your vendor file needs before the first visit."
        />
        <Buttons className="mt-7" />
      </div>
      <div className={`rounded-[16px] border bg-white ${cardShadow} ${hair}`}>
        <p className={`border-b px-6 py-4 text-[16px] font-semibold text-ink ${hair}`}>For your vendor file</p>
        <ul>
          {VENDOR_FILE.map((r) => (
            <li key={r.title} className={`flex gap-3 border-b px-6 py-4 last:border-b-0 ${hair}`}>
              <Tick className="mt-0.5" />
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold leading-[1.4] text-ink">{r.title}</h3>
                <p className="mt-0.5 text-[14px] leading-[1.5] text-ink-muted">{r.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 5. Logs and inspections (dark, .cps-logs-dark) ─────────────────────────

const LOG_POINTS = [
  'Chlorine or bromine, pH and the other readings we take',
  'Every chemical added, and how much',
  'Filter pressure and equipment notes',
  'Photos of how we left the pool',
];
// An example week. "None" on days nothing was added.
const LOG = [
  { date: 'Mon, Dec 7', time: '7:42 AM', cl: '3.0 ppm', ph: '7.5', added: '' },
  { date: 'Tue, Dec 8', time: '7:38 AM', cl: '2.5 ppm', ph: '7.6', added: '½ gal acid' },
  { date: 'Wed, Dec 9', time: '7:51 AM', cl: '3.5 ppm', ph: '7.4', added: '' },
  { date: 'Thu, Dec 10', time: '7:40 AM', cl: '3.0 ppm', ph: '7.5', added: '1 gal chlorine' },
  { date: 'Fri, Dec 11', time: '7:45 AM', cl: '3.0 ppm', ph: '7.5', added: '' },
];
const INSPECTOR = [
  {
    title: 'The water',
    line: 'Clarity, sanitizer level and pH.',
    bold: 'We test and correct all three at every visit.',
    Icon: Droplet,
  },
  {
    title: 'The records',
    line: 'The reading log and proof that your service company is certified.',
    bold: 'We supply both.',
    Icon: ClipboardCheck,
  },
  {
    title: 'The site',
    line: 'Signs, safety equipment and the deck.',
    bold: 'If we see something that would fail, it goes in your report that day.',
    Icon: ShieldCheck,
  },
];

const th = `px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted sm:px-4`;
const td = 'px-3 py-3 sm:px-4';

// A real <table>. Phones drop the Time column so it fits; the wrapper
// scrolls sideways only as a safety net. data-nosnippet: an example, not a
// record.
const LogCard = () => (
  <div
    data-nosnippet
    className="relative z-[1] overflow-hidden rounded-[16px] border border-[rgba(255,255,255,0.10)] bg-white shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_40px_80px_-28px_rgba(0,0,0,0.75),0_0_110px_-18px_rgba(31,127,219,0.55)]"
  >
    <div className={`flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-5 ${hair}`}>
      <p className="text-[15px] font-semibold text-ink">Main pool · visit log</p>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Example</p>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[14px] leading-[1.4]">
        <caption className="sr-only">
          Example visit log for a main pool: the date, time, free chlorine, pH and chemicals added at each visit
        </caption>
        <thead className="bg-surface-alt">
          <tr>
            <th scope="col" className={th}>
              Date
            </th>
            <th scope="col" className={`${th} max-sm:hidden`}>
              Time
            </th>
            <th scope="col" className={th}>
              Free chlorine
            </th>
            {/* Not uppercased: "PH" would misread the unit. */}
            <th scope="col" className={`${th} normal-case`}>
              pH
            </th>
            <th scope="col" className={th}>
              Added
            </th>
          </tr>
        </thead>
        <tbody>
          {LOG.map((r) => (
            <tr key={r.date} className={`border-t ${hair}`}>
              <th scope="row" className={`${td} whitespace-nowrap text-left font-medium text-ink`}>
                {r.date}
              </th>
              <td className={`${td} whitespace-nowrap text-ink-muted max-sm:hidden`}>{r.time}</td>
              <td className={`${td} whitespace-nowrap font-semibold tabular-nums text-ink`}>{r.cl}</td>
              <td className={`${td} font-semibold tabular-nums text-ink`}>{r.ph}</td>
              <td className={`${td} text-ink-muted`}>{r.added || 'None'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className={`border-t bg-surface-alt px-4 py-3 text-[13px] leading-[1.5] text-ink-muted sm:px-5 ${hair}`}>
      GPS-verified and time-stamped at your property, with photos attached to each visit.
    </p>
  </div>
);

// The inspector cards (Dec 17 2026 spec). One grid, three layouts:
//   phones   icon | title + line, the promise full width under a hairline;
//   640px+   icon | title + line | the promise, behind a vertical hairline;
//   1024px+  a column: icon and number, title, line, the promise pinned to
//            the foot so the three hairlines line up (min 62px, the
//            spec's two lines; 82px below 1280px, where one promise wraps
//            to three lines and moved its hairline 20px).
// The icon and number sit in a wrapper that is display:contents below 1024px,
// so the icon is a grid cell there and the number is hidden.
const inspectorCard =
  'grid grid-cols-[42px_minmax(0,1fr)] gap-x-4 rounded-[16px] border border-[rgba(255,255,255,0.09)] bg-[linear-gradient(180deg,rgba(255,255,255,0.065),rgba(255,255,255,0.02))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_20px_40px_-28px_rgba(0,0,0,0.8)] sm:grid-cols-[42px_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:px-6 sm:py-[22px] lg:flex lg:flex-col lg:items-stretch lg:p-6 lg:transition-[transform,border-color] lg:duration-200 lg:ease-[ease] lg:hover:-translate-y-[3px] lg:hover:border-[rgba(154,208,240,0.35)] lg:motion-reduce:hover:translate-y-0';
const inspectorPromise =
  'col-span-2 row-start-3 mt-4 flex gap-2.5 border-t border-[rgba(255,255,255,0.09)] pt-3.5 text-[15px] leading-[1.45] sm:col-span-1 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:ml-2 sm:mt-0 sm:self-center sm:border-l sm:border-t-0 sm:border-[rgba(255,255,255,0.10)] sm:pl-5 sm:pt-0 lg:ml-0 lg:min-h-[82px] lg:self-auto xl:min-h-[62px] lg:border-l-0 lg:border-t lg:border-[rgba(255,255,255,0.09)] lg:pl-0 lg:pt-4';

// Desktop: the log card left, the text right. Below 1024px the text first.
// Then what an inspector checks, as three cards. Dark since Dec 17 2026 (the
// homepage's .report-bg feel); the log card stays white, with its glow and
// grid behind it from .cps-log-glow wherever the card sits.
const Logs = () => (
  <section aria-labelledby="cps-logs-title" className={`cps-logs-dark relative overflow-hidden ${sectionPad}`}>
    <Container>
      <div className="grid items-center gap-10 lg:grid-cols-[6fr_5fr] lg:gap-16">
        <div className="lg:order-2">
          <SectionHead
            dark
            id="cps-logs-title"
            title="Chemical logs and visit reports, ready for a health department inspection."
            lead="Inspectors look at the water, then they ask for the records. Every visit we make goes into a report your team receives the same day."
          />
          <ul className="mt-6 grid gap-2.5">
            {LOG_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-white/[0.72]">
                <Tick className="mt-0.5" color="text-sc-glacier" />
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-r-[10px] border-l-2 border-brand bg-[linear-gradient(90deg,rgba(31,127,219,0.12),rgba(31,127,219,0))] px-4 py-3.5 text-[15px] leading-[1.55] text-white/[0.72]">
            <strong className="font-semibold text-white">On days we're not on site:</strong> Florida puts the daily
            chlorine and pH reading on the pool's owner. On our visit days, our reading goes in the log. On the
            others, the reading is your staff's.
          </p>
        </div>
        <div className="cps-log-glow relative lg:order-1">
          <LogCard />
        </div>
      </div>

      <div className="mt-12 flex items-center gap-4 text-[12px] font-semibold uppercase tracking-[0.1em] text-sc-glacier lg:mt-16">
        <span>What an inspector checks</span>
        <i aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,rgba(255,255,255,0.18),rgba(255,255,255,0))]" />
      </div>
      <ul className="mt-5 grid gap-3 lg:grid-cols-3 lg:gap-4">
        {INSPECTOR.map((x, i) => (
          <li key={x.title} className={inspectorCard}>
            <div aria-hidden="true" className="contents lg:mb-[18px] lg:flex lg:items-center lg:justify-between">
              <span className="col-start-1 row-span-2 row-start-1 flex h-[42px] w-[42px] items-center justify-center self-start rounded-[12px] border border-[rgba(154,208,240,0.22)] bg-[rgba(31,127,219,0.18)] text-sc-glacier sm:self-center">
                <x.Icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="hidden text-[13px] font-semibold tabular-nums tracking-[0.08em] text-white/[0.32] lg:block">
                {String(i + 1).padStart(2, '0')}
              </span>
            </div>
            <h3 className="col-start-2 row-start-1 text-[18px] font-semibold leading-[1.3] text-white lg:text-[19px]">
              {x.title}
            </h3>
            <p className="col-start-2 row-start-2 mt-1 text-[15px] leading-[1.5] text-white/[0.72] lg:mt-1.5 lg:flex-1 lg:pb-[18px]">
              {x.line}
            </p>
            <div className={inspectorPromise}>
              <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-sc-glacier" strokeWidth={2.5} />
              <strong className="font-semibold text-white">{x.bold}</strong>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 6. How often (white) ──────────────────────────────────────────────────

const SCHEDULES = [
  { figure: '3×', title: 'Steady, lighter use', line: 'Often fits quieter condo and apartment pools.' },
  { figure: '5×', title: 'Busy every day', line: 'Often fits large communities, and hotels in season.' },
  { figure: '7×', title: 'Daily', line: 'For hotels, gyms and any site with a spa in constant use.' },
];

// One bordered panel, three cells: across with vertical dividers from
// 768px, stacked with horizontal dividers below.
const HowOften = () => (
  <section aria-labelledby="cps-often-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="cps-often-title"
        title="How often should a commercial pool be serviced?"
        lead="It comes down to how many people swim and how fast the water changes. These are the three schedules we run."
      />
      <ul className={`${headerGap} overflow-hidden rounded-[16px] border bg-white md:grid md:grid-cols-3 ${hair}`}>
        {SCHEDULES.map((s, i) => (
          <li key={s.figure} className={`p-7 ${i > 0 ? `border-t md:border-l md:border-t-0 ${hair}` : ''}`}>
            <p className="flex items-baseline gap-2">
              <span className="text-[40px] font-semibold leading-none tracking-[-0.02em] text-brand">{s.figure}</span>
              <span className="text-[15px] font-medium text-ink">a week</span>
            </p>
            <h3 className={`mt-4 ${cardTitle}`}>{s.title}</h3>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-ink-muted">{s.line}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-[780px] text-[15px] leading-[1.55] text-ink-muted">
        One schedule covers every pool and spa on site. On the beaches, salt air and full hotels tend to push a pool
        toward the busier schedules. We confirm what your facility requires before we quote.
      </p>
    </Container>
  </section>
);

// ── 7. Switching: three steps (light gray) ────────────────────────────────

const STEPS = [
  {
    title: 'Tell us about the site',
    body: 'How many pools and spas, indoor or outdoor, the sanitizer, and how chemicals are fed.',
  },
  {
    title: 'We walk the site and confirm the schedule',
    body: 'We agree how often the pools need service and what each visit covers, then send one clear proposal.',
  },
  {
    title: 'Service starts',
    body: 'Your team gets a report after every visit, so you always know the state of the water.',
  },
];

// From 768px: three columns, a hairline joining the circles (from the first
// circle's centre to the last's: the last column starts a third of the
// width, less the 2 x 32px gaps, from the right). Below: a list with the
// circle to the left of each step.
const Switching = () => (
  <section aria-labelledby="cps-switch-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <SectionHead
        id="cps-switch-title"
        title="Switching commercial pool companies takes three steps."
        lead="We confirm what your facility needs before we put a number on it."
      />
      <ol className={`${headerGap} relative grid gap-7 md:grid-cols-3 md:gap-8`}>
        <span
          aria-hidden="true"
          className="absolute left-[18px] right-[calc((100%-64px)/3-18px)] top-[18px] hidden h-px bg-[rgba(36,58,85,0.14)] md:block"
        />
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative grid grid-cols-[36px_minmax(0,1fr)] gap-x-4 md:block">
            <span
              aria-hidden="true"
              className="row-span-2 grid h-9 w-9 place-items-center rounded-full bg-brand text-[15px] font-semibold text-white md:mb-4"
            >
              {i + 1}
            </span>
            <h3 className={cardTitle}>{s.title}</h3>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-ink-muted">{s.body}</p>
          </li>
        ))}
      </ol>
      <Buttons className="mt-10" />
    </Container>
  </section>
);

// ── 8. FAQ (white) ────────────────────────────────────────────────────────

// Word for word from the owner's brief; the FAQPage data reads this list.
// Question 8 deliberately has no link to the pool repair page.
const FAQS = [
  {
    q: 'What kinds of commercial pools do you service?',
    a: 'Pools and spas at hotels, apartment and condo communities, gyms and other businesses across St. Petersburg and Pinellas County, indoor or outdoor.',
  },
  {
    q: 'Are you certified to service commercial pools in Florida?',
    a: "Yes. Florida requires anyone who services a public pool to be certified, and our technicians hold the Certified Pool Operator (CPO) certification. Each technician's certificate number is on the service sheet at the pool.",
  },
  {
    q: 'How often can you service a commercial pool?',
    a: 'Three or five visits a week, or daily. We confirm what your facility requires before we quote.',
  },
  {
    q: 'How much does commercial pool service cost?',
    a: 'It depends on how many pools and spas you have, their size, and how often we visit. You get one monthly figure in writing before anything starts.',
  },
  {
    q: 'What records do we get?',
    a: 'A report after every visit with the readings, the chemicals added and photos, GPS-verified and time-stamped at your property.',
  },
  {
    q: "Who takes the daily reading on days you're not on site?",
    a: "Florida puts the daily chlorine and pH reading on the pool's owner. On our visit days, our reading goes in the log. On the others, the reading is your staff's.",
  },
  {
    q: 'Do you work with bromine and chemical controllers?',
    a: 'Yes. We service salt, chlorine and bromine pools, including ones fed by automated controllers, feeders or by hand.',
  },
  {
    q: 'Do you repair commercial pool equipment?',
    a: 'No. We service the water and check the pumps, filters, heaters and feeders at every visit. If something needs repair, we tell you that day, with photos and readings, so your repair contractor knows exactly what to fix.',
  },
];

// Every answer ships in the prerendered HTML: closed panels collapse to zero
// height (.faq-answer) rather than unmounting.
const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="cps-faq-title" className={`bg-white ${sectionPad}`}>
      <Container>
        <SectionHead center id="cps-faq-title" title="Commercial pool service questions, answered." />
        <div className={`${headerGap} mx-auto max-w-[860px] border-t ${hair}`}>
          {FAQS.map((f, i) => {
            const isOpen = openIndex === i;
            const Icon = isOpen ? Minus : Plus;
            return (
              <div key={f.q} className={`faq-item border-b ${hair} ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`cps-faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`cps-faq-a-${i}`}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className={`flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold leading-[1.4] text-ink ${focusRing}`}
                  >
                    {f.q}
                    <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" strokeWidth={2.25} />
                  </button>
                </h3>
                <div className="faq-answer">
                  <div className="faq-answer-inner">
                    <p
                      id={`cps-faq-a-${i}`}
                      role="region"
                      aria-labelledby={`cps-faq-q-${i}`}
                      className="pb-6 text-[16px] leading-[1.6] text-ink-muted"
                    >
                      {f.a}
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

// ── 9. Proposal form (dark) ───────────────────────────────────────────────

const PROPOSAL_POINTS = [
  'CPO certified for Florida public pools',
  'Visits up to daily',
  'Readings logged every visit',
  'One point of contact',
];

// The service pages' form card, with a property type question first (its
// buttons sized to their labels, so "Apartments" fits), the property
// address in place of the ZIP (sent as `address`, which the lead email shows
// and PoolLogic gets) and a required work email.
const FORM: ServiceQuoteCardProps = {
  source: 'commercial-service-form',
  service: 'commercial',
  formTitle: 'Your commercial pool proposal',
  segments: [
    {
      name: 'propertyType',
      label: 'What kind of property?',
      options: [
        { value: 'Hotel', label: 'Hotel' },
        { value: 'Condo', label: 'Condo' },
        { value: 'Apartments', label: 'Apartments' },
        { value: 'Gym', label: 'Gym' },
        { value: 'Other', label: 'Other' },
      ],
      missingText: 'Choose one, or Other.',
      layout: 'wrap',
    },
    {
      name: 'poolCount',
      label: 'How many pools and spas?',
      options: [
        { value: 'One', label: 'One' },
        { value: 'Two', label: 'Two' },
        { value: 'Three or more', label: '3+' },
      ],
      missingText: 'Choose how many.',
    },
    {
      name: 'frequency',
      label: 'How often do you need service?',
      options: [
        { value: '3 visits a week', label: '3× a week' },
        { value: '5 visits a week', label: '5× a week' },
        { value: 'Daily', label: 'Daily' },
        { value: 'Not sure', label: 'Not sure' },
      ],
      missingText: 'Choose one, or Not sure.',
    },
  ],
  address: { label: 'Property address', placeholder: 'Street address, city' },
  email: { label: 'Work email', required: true },
  submitLabel: 'Request my proposal',
  successTitle: 'Got it. We’ll be in touch.',
  successBody: 'We’ll confirm what your facility needs and come back with a clear proposal.',
};

// #quote: every "Request a proposal" lands here. #quote-form: the phone bar
// scrolls to it and steps aside while it's on screen.
const Proposal = () => (
  <section id="quote" aria-labelledby="cps-quote-title" className={`cps-dark scroll-mt-24 ${sectionPad}`}>
    <Container className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
      <div>
        <h2 id="cps-quote-title" className={h2Dark}>
          Request a commercial pool service proposal.
        </h2>
        <p className={subDark}>
          Three quick questions about the site and your contact details. We reply the same day to set up a walk-through.
        </p>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/[0.72]">
          <strong className="font-semibold text-white">Already have a pool company?</strong> Send us your current scope or
          last month's service reports and we'll price the same work.
        </p>
        <ul className="mt-6 grid gap-3">
          {PROPOSAL_POINTS.map((p) => (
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
          .
        </p>
      </div>
      <div id="quote-form" className="scroll-mt-24">
        <ServiceQuoteCard f={FORM} />
      </div>
    </Container>
  </section>
);

// ── 10. Areas (white) ─────────────────────────────────────────────────────

const AREAS = [
  { name: 'St. Petersburg', to: '/' },
  { name: 'Clearwater', to: '/clearwater-fl/' },
  { name: 'Largo', to: '/largo-fl/' },
  { name: 'Seminole', to: '/seminole-fl/' },
  { name: 'Palm Harbor', to: '/palm-harbor-fl/' },
  { name: 'St. Pete Beach', to: '/st-pete-beach-fl/' },
  { name: 'Treasure Island', to: '/treasure-island-fl/' },
  { name: 'Belleair Beach', to: '/belleair-beach-fl/' },
  { name: 'Gulfport', to: '/gulfport-fl/' },
];

const Areas = () => (
  <section aria-labelledby="cps-areas-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="cps-areas-title"
        title="Commercial pool service across Pinellas County."
        lead="Based in St. Petersburg, with routes through the beaches and up the county."
      />
      <ul className={`${headerGap} flex flex-wrap gap-2.5`}>
        {AREAS.map((a) => (
          <li key={a.to}>
            <Link
              to={a.to}
              className={`inline-flex rounded-[10px] border bg-white px-4 py-2.5 text-[15px] font-semibold text-ink transition hover:border-brand hover:text-brand ${hair} ${focusRing}`}
            >
              {a.name}
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── Page ──────────────────────────────────────────────────────────────────

const PAGE_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Commercial pool service',
    serviceType: 'Commercial pool service',
    url: URL_,
    provider: { '@id': BUSINESS_ID },
    areaServed: [
      { '@type': 'City', name: 'St. Petersburg, FL' },
      { '@type': 'AdministrativeArea', name: 'Pinellas County, FL' },
    ],
    audience: ['Hotels', 'Condominiums', 'Apartment communities', 'Fitness facilities'].map((audienceType) => ({
      '@type': 'BusinessAudience',
      audienceType,
    })),
    description:
      'Commercial pool cleaning and service for hotels, condominiums, apartment communities and fitness facilities in St. Petersburg and Pinellas County, FL. CPO certified, from three visits a week to daily, with every reading logged in a report after each visit.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services/' },
    { name: 'Commercial pool service', path: PATH },
  ]),
];

export const CommercialPoolServicePage = () => {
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
        <LandingHeader quoteLabel="Request a proposal" onQuote={scrollToQuote} />
        <main>
          <Hero />
          <PropertyTypes />
          <Covers />
          <Certified />
          <Logs />
          <HowOften />
          <Switching />
          <Faq />
          <Proposal />
          <Areas />
          <OtherServices path={PATH} surface="alt" />
        </main>
        <Footer />
        {/* Phones and tablets: Call + Request a proposal, after the hero's
            button scrolls away, stepping aside while the form is on screen. */}
        <StickyQuoteBar label="Request a proposal" formId="quote-form" />
      </div>
    </LandingQuoteSheetProvider>
  );
};
