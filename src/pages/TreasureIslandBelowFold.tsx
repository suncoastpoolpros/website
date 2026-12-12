import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle,
  CheckCircle2,
  CloudLightning,
  Droplet,
  Home,
  KeyRound,
  MapPin,
  MessageSquareText,
  Phone,
  Plane,
  Plus,
  RefreshCw,
  Wrench,
  XCircle,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { HomeHeroPhone, type ReportImage } from '@/components/Hero';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { AddressAutocomplete } from '@/components/landing/AddressAutocomplete';
import { QuoteSegment } from '@/components/landing/QuoteSegment';
import { ShieldTick } from '@/components/landing/ShieldTick';
import { Container, PhoneButton, QuoteButton, buttonClass } from '@/components/landing/sectionKit';
import { treasureIslandFaqs } from '@/pages/treasureIslandFaqs';
import { HOURS_SHORT, PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { REVIEWS } from '@/lib/reviews';
import {
  cardBody,
  cardBodyType,
  cardBorder,
  cardRadius,
  cardTitle,
  cardTitleType,
  eyebrowType,
  finePrint,
  h2,
  h2Dark,
  headerGap,
  panelRadius,
  sectionPad,
  sub,
  subDark,
} from '@/lib/designTokens';

/*
 * Everything below the Treasure Island hero, on the site-wide section
 * standard (src/lib/designTokens.ts), written for this page's owners: most
 * don't live at the pool. In order: services (gray), the 2-week guarantee
 * (white), the sample report and what owners get (gray), what usually goes
 * wrong (white), how it works (dark), neighborhoods (gray), FAQ (white),
 * quote (dark), guides (white). No eyebrow labels above the headings.
 *
 * Every "Get my price" opens the quote popup. The one price on the page is in
 * the quote section (and the meta description).
 *
 * Techs alternate, so nothing here promises one permanent person: the fixed
 * things are the day, the route and the documented checklist.
 */

const muted = 'text-ink-muted';
const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';
const card = `${cardRadius} ${cardBorder} bg-white`;
// The hairline between list rows.
const rule = 'border-[rgba(36,58,85,0.12)]';

/** Named in the hero bar, the service area and the schema. */
export const NEIGHBORHOODS = ['Sunset Beach', 'Isle of Capri', 'Isle of Palms', 'Paradise Island', 'Sunshine Beach'];
export const ZIPS = ['33706'];

// ── 2. Services ───────────────────────────────────────────────────────────

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Weekly pool service',
    body: 'Familiar faces on the same day each week, scheduled around your check-ins, with chemicals in the price.',
  },
  {
    icon: Droplet,
    title: 'Saltwater pool service',
    body: 'We clean the salt cell, test the generator and top up the salt on every visit, so it keeps making chlorine.',
  },
  {
    icon: CalendarPlus,
    title: 'Turnover cleans',
    tag: 'For rentals',
    body: "Booking lands between visits? Text us the date and we'll add a paid clean before check-in.",
  },
  {
    icon: RefreshCw,
    title: 'Green pool cleanup',
    body: 'Pool turned green while the house sat empty? We clear it without draining, at a flat price quoted from your photos.',
  },
  {
    icon: CloudLightning,
    title: 'Storm cleanup',
    body: "When a Gulf storm fills the pool with debris, we clear it and rebalance the water, even while you're away.",
  },
  {
    icon: Wrench,
    title: 'Pool repair',
    body: 'A failing pump or heater gets flagged in your report, then fixed at a price you approve first.',
  },
];

// Desktop: the header block left, the list right (0.78fr / 1.22fr). An open
// list, no boxes: a hairline over every item, and under the last row (the
// last item on phones, the last two from 640px, where the list is two
// columns).
const Services = () => (
  <section aria-labelledby="ti-services-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-16">
      <div>
        <h2 id="ti-services-title" className={h2}>
          Pool cleaning, repair and storm cleanup in Treasure Island.
        </h2>
        <p className={sub}>
          One crew handles the weekly visits and everything else an island pool throws at you, from salt cells to storm
          debris to a clean before the next guests arrive.
        </p>
        <div className="mt-7 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:gap-6">
          <QuoteButton />
          <Link
            to="/services/"
            className={`self-center text-[15px] font-semibold text-brand hover:underline hover:underline-offset-[3px] sm:self-auto ${focusRing}`}
          >
            See all pool services →
          </Link>
        </div>
      </div>

      <ul className="grid sm:grid-cols-2 sm:gap-x-8">
        {SERVICES.map((s, i) => (
          <li
            key={s.title}
            className={`border-t py-5 ${rule} ${i === SERVICES.length - 1 ? 'border-b' : ''} ${
              i === SERVICES.length - 2 ? 'sm:border-b' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <s.icon aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-brand" strokeWidth={2} />
              <h3 className={cardTitle}>{s.title}</h3>
              {s.tag && <span className={`ml-auto text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-faint`}>{s.tag}</span>}
            </div>
            <p className={`mt-2 ${cardBody}`}>{s.body}</p>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 3. Guarantee ──────────────────────────────────────────────────────────

// The Service Agreement's money-back guarantee: on weekly service, any time
// before the third visit, everything paid is refunded.
const GUARANTEE_FACTS = ['2-week money-back guarantee', 'No contract', 'Written into our Service Agreement'];

const Guarantee = () => (
  <section aria-labelledby="ti-guarantee-title" className={`bg-white text-center ${sectionPad}`}>
    <Container>
      <span aria-hidden="true" className="mx-auto grid h-[52px] w-[52px] place-items-center rounded-full bg-ok/[0.14]">
        <ShieldTick className="h-7 w-7" />
      </span>
      {/* One sentence per line. From 640px each is whole on its line; on
          phones a sentence may wrap. */}
      <h2 id="ti-guarantee-title" className={`mt-5 ${h2}`}>
        <span className="block sm:whitespace-nowrap">Two visits to judge us.</span>{' '}
        <span className="block sm:whitespace-nowrap">A full refund if you&rsquo;re not happy.</span>
      </h2>
      <p className={`${sub} mx-auto max-w-[40rem]`}>
        You get a photo report after each visit, so you can see the work for yourself even from another state. If it
        isn&rsquo;t what you expected, tell us before the third visit and we&rsquo;ll refund everything you&rsquo;ve paid.
      </p>
      {/* One row from 640px, a 1px rule between items; stacked on phones.
          The row is 568px of text, so from 640 to 767px it reaches 20px into
          the container's side padding and the rules sit 10px from the text. */}
      <ul className="mt-7 flex flex-col items-center gap-2 sm:-mx-5 sm:flex-row sm:justify-center sm:gap-0 md:mx-0">
        {GUARANTEE_FACTS.map((f, i) => (
          <li
            key={f}
            className={`text-[15px] font-semibold leading-[1.4] text-ink sm:whitespace-nowrap ${
              i > 0 ? 'sm:ml-2.5 sm:border-l sm:border-card-line sm:pl-2.5 md:ml-5 md:pl-5 lg:ml-6 lg:pl-6' : ''
            }`}
          >
            {f}
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

// ── 4. The report, and what owners get ────────────────────────────────────

const REVIEW = REVIEWS.find((r) => r.name === 'Jack K.') ?? REVIEWS[0];

// A picture of the report (rendered once from the report email's layout),
// dated to match the email's subject line.
const REPORT_IMAGE: ReportImage = {
  src: '/pool-service-report-treasure-island.webp',
  alt: 'Sample pool service report for a Treasure Island, FL pool, showing a note from the tech, water chemistry readings, chemicals added, tasks completed and photos',
  width: 800,
  height: 5174,
};
const REPORT_DATE = { long: 'Thursday, December 10, 2026', short: 'Dec 10' };

const BENEFITS = [
  {
    icon: Camera,
    title: 'Photo proof every visit',
    body: 'Time-stamped photos, water readings and what we did. Forward it to a guest or your property manager.',
  },
  {
    icon: KeyRound,
    title: 'The same familiar crew',
    body: 'Background-checked techs on a set route who know your gate code and your equipment.',
  },
  {
    icon: Home,
    title: 'Ready for every booking',
    body: 'Weekly visits keep the water balanced and clear going into your busy days.',
  },
  {
    icon: Plane,
    title: 'Off-season care',
    body: 'Away for the summer? We catch algae, salt-cell wear and low water early.',
  },
];

// The shared phone (light edge) with the homepage's mail chrome. The email
// scrolls under a finger or a wheel, scrollbar hidden, and never carries the
// page along with it. The 300 x 654 box around the 270px phone is trimmed to
// the phone itself, so the caption sits under the phone, not under the box.
const ReportPhone = () => {
  const [scrolled, setScrolled] = useState(false);
  return (
    <figure className="flex flex-col items-center" data-nosnippet="">
      <div className="-mx-[15px] -my-[33px]">
        <HomeHeroPhone
          clock="9:48"
          gmailScrolled={scrolled}
          setGmailScrolled={setScrolled}
          interactive
          containScroll
          annotation={false}
          shadow="light"
          reportImage={REPORT_IMAGE}
          reportDate={REPORT_DATE}
        />
      </div>
      <figcaption className={`mt-5 text-center ${finePrint}`}>
        Sample report. Scroll inside the phone to see all of it.
      </figcaption>
    </figure>
  );
};

// Desktop: the phone left, the text right (0.8fr / 1.2fr, 72px apart). Tablet:
// the same, the benefits in one column. Phones: the text first, then the phone.
const ReportAndBenefits = () => (
  <section aria-labelledby="ti-report-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-center gap-12 sm:grid-cols-[270px_minmax(0,1fr)] sm:gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-[72px]">
      <div className="min-w-0 sm:col-start-2 sm:row-start-1">
        <h2 id="ti-report-title" className={h2}>
          Pool service for Treasure Island vacation rentals and second homes.
        </h2>
        <p className={`${sub} max-w-[36rem]`}>
          Most of our customers here don&rsquo;t live at the pool we look after. Every visit ends with a report in your
          inbox, so you can check on it from anywhere.
        </p>
        <p className={`mt-4 max-w-[36rem] ${cardBody}`}>
          Renting it out on Airbnb or Vrbo? See{' '}
          <Link
            to="/services/vacation-rental-pool-service/"
            className={`font-semibold text-sc-blue underline decoration-sc-blue/30 underline-offset-[3px] hover:decoration-sc-blue ${focusRing}`}
          >
            vacation rental pool service
          </Link>
          , with a start-up inventory and guest damage documented at every visit.
        </p>

        <ul className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-7">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-4">
              <b.icon aria-hidden="true" className="mt-[2px] h-[22px] w-[22px] shrink-0 text-brand" strokeWidth={2} />
              <div className="min-w-0">
                <h3 className={cardTitle}>{b.title}</h3>
                <p className={`mt-1.5 ${cardBody}`}>{b.body}</p>
              </div>
            </li>
          ))}
        </ul>

        <figure className={`mt-[34px] border-t pt-[26px] ${rule}`}>
          <p role="img" aria-label="Rated 5 out of 5" className="text-[14px] leading-none tracking-[0.06em] text-sc-gold">
            ★★★★★
          </p>
          <blockquote className="mt-3 text-[15px] leading-[1.6] text-ink">“{REVIEW.quote}”</blockquote>
          <figcaption className={`mt-3 text-[13.5px] ${muted}`}>{REVIEW.name} · Google review</figcaption>
        </figure>
      </div>

      <div className="flex justify-center sm:col-start-1 sm:row-start-1">
        <ReportPhone />
      </div>
    </Container>
  </section>
);

// ── 5. What usually goes wrong ────────────────────────────────────────────

const PAIRS = [
  {
    failure: 'You don’t know if anyone came',
    failureDetail: "No report, no photo. You find out from a guest’s review whether the pool was serviced.",
    us: 'A report in your inbox every visit',
    usDetail: 'Photos and water readings after every clean. Forward them, or keep the paper trail.',
  },
  {
    failure: 'Nobody knows your property',
    failureDetail: "Whoever shows up doesn’t know the gate code, or that the salt cell needs a closer look.",
    us: 'Familiar faces and a checklist',
    usDetail: 'Background-checked techs on a set route, working from the same checklist every visit.',
  },
  {
    failure: 'Surcharges at month-end',
    failureDetail: '“High demand” fees and “extra acid” lines you can’t verify from a distance.',
    us: 'One flat monthly rate',
    usDetail: 'Weekly chemicals are in the price. Anything beyond weekly care is approved by you first.',
  },
  {
    failure: 'Missed visits you hear about late',
    failureDetail: 'The pool got skipped, and a guest texts you a green-pool photo on day one of their stay.',
    us: 'GPS-verified weekly visits',
    usDetail: "Every visit is GPS-confirmed at the property. If something’s off, we tell you that day.",
  },
];

const THEM = 'What usually happens';
const US = 'How we run it';

// One table. From 640px two equal columns under a header row; on phones each
// row becomes a stacked pair (what usually happens, then how we run it), each
// cell with its own small label, the pairs apart. The phone labels are hidden
// from 640px, where the header row names the columns.
const cell = 'block align-top sm:table-cell sm:w-1/2 p-6 sm:p-5 lg:px-7 lg:py-6';
const phoneLabel = `mb-2.5 block sm:hidden ${eyebrowType}`;

const WhatGoesWrong = () => (
  <section aria-labelledby="ti-wrong-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="mx-auto max-w-[44rem] text-center">
        <h2 id="ti-wrong-title" className={h2}>
          Four ways rental owners get burned by pool companies.
        </h2>
        <p className={`${sub} mx-auto max-w-[38rem]`}>
          If you&rsquo;ve owned a Treasure Island rental for a while, you&rsquo;ve probably hit one of these. Here&rsquo;s
          how we&rsquo;re set up to stop them.
        </p>
      </div>

      <div className={`${headerGap} mx-auto max-w-[980px] sm:overflow-hidden sm:rounded-[16px] sm:border sm:border-card-line`}>
        <table className="block w-full border-collapse text-left sm:table sm:table-fixed">
          <thead className="hidden sm:table-header-group">
            <tr>
              <th scope="col" className={`bg-surface-alt px-5 py-4 lg:px-7 ${eyebrowType} text-ink-faint`}>
                {THEM}
              </th>
              <th scope="col" className={`border-l border-card-line bg-[#eef4fb] px-5 py-4 lg:px-7 ${eyebrowType} text-ink`}>
                {US}
              </th>
            </tr>
          </thead>
          <tbody className="grid gap-4 sm:table-row-group">
            {PAIRS.map((p) => (
              <tr
                key={p.failure}
                className={`block overflow-hidden ${cardRadius} border border-card-line sm:table-row sm:rounded-none sm:border-x-0 sm:border-b-0 sm:border-t`}
              >
                <td className={cell}>
                  <span className={`${phoneLabel} text-ink-faint`}>{THEM}</span>
                  <div className="flex gap-3">
                    <XCircle aria-hidden="true" className="mt-[3px] h-5 w-5 shrink-0 text-ink-faint" strokeWidth={2} />
                    <div>
                      <p className={`${cardTitleType} text-ink/[0.78]`}>{p.failure}</p>
                      <p className={`mt-1.5 ${cardBody}`}>{p.failureDetail}</p>
                    </div>
                  </div>
                </td>
                <td className={`${cell} border-t border-card-line bg-[#fbfdff] sm:border-l sm:border-t-0`}>
                  <span className={`${phoneLabel} text-ink`}>{US}</span>
                  <div className="flex gap-3">
                    <CheckCircle2 aria-hidden="true" className="mt-[3px] h-5 w-5 shrink-0 text-ok" strokeWidth={2} />
                    <div>
                      <p className={cardTitle}>{p.us}</p>
                      <p className={`mt-1.5 ${cardBody}`}>{p.usDetail}</p>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Container>
  </section>
);

// ── 6. How it works ───────────────────────────────────────────────────────

const STEPS = [
  {
    icon: CalendarCheck,
    title: 'A set day, every week',
    body: "Your pool is on a set route with a set day and the same checklist. You don't have to coordinate, remind us or check in. It just happens.",
  },
  {
    icon: Camera,
    title: 'Photo report after every visit',
    body: 'Within the hour you get a report by email: chemistry readings, what was done, condition photos. Forward it to whoever needs it.',
  },
  {
    icon: MessageSquareText,
    title: 'A real person, wherever you are',
    body: 'Need a turnover clean, a heads-up before guests arrive, or us to coordinate with your cleaner? Text or call for a same-day reply.',
  },
];

const darkChip =
  'inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3.5 py-2 text-[13.5px] font-medium text-white ring-1 ring-inset ring-white/14';

const HowItRuns = () => (
  <section aria-labelledby="ti-runs-title" className={`cw-dark ${sectionPad}`}>
    <Container>
      <h2 id="ti-runs-title" className={h2Dark}>
        How weekly pool service works when you&rsquo;re not there.
      </h2>
      <p className={`${subDark} max-w-[36rem]`}>
        The whole point of weekly service is one less thing in your inbox. Here&rsquo;s how it runs in the background.
      </p>

      <ol className={`${headerGap} grid gap-5 min-[960px]:grid-cols-3`}>
        {STEPS.map((s, i) => (
          <li key={s.title} className={`${cardRadius} bg-white/[0.06] p-7 ring-1 ring-inset ring-white/10`}>
            <div className="flex items-center justify-between">
              <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full step-disc">
                <s.icon className="h-5 w-5" strokeWidth={2.25} />
              </span>
              <span aria-hidden="true" className="text-[34px] font-[650] leading-none tracking-[-0.04em] text-white/15">
                0{i + 1}
              </span>
            </div>
            <h3 className={`mt-5 ${cardTitleType} text-white`}>{s.title}</h3>
            <p className={`mt-2 ${cardBodyType} text-white/[0.72]`}>{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-8">
        <ul className="flex flex-wrap gap-2.5">
          {['Always Blue Guarantee', 'Photo report every visit', 'GPS-verified service'].map((t) => (
            <li key={t} className={darkChip}>
              <Check aria-hidden="true" className="h-4 w-4 text-sc-glacier" strokeWidth={2.5} />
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

// ── 7. Neighborhoods ──────────────────────────────────────────────────────

const chip = 'inline-flex rounded-full bg-surface-alt px-[13px] py-[7px] text-[14px] font-medium text-sc-navy ring-1 ring-sc-navy/10';
// Padding stretches the tap target to 44px; the negative margin keeps the line.
const areaLink = `-my-3 inline-block py-3 font-semibold text-sc-blue underline decoration-sc-blue/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-blue ${focusRing}`;

const ServiceArea = () => (
  <section aria-labelledby="ti-area-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start gap-8 min-[960px]:grid-cols-[0.95fr_1.05fr] min-[960px]:gap-16">
      <div>
        <h2 id="ti-area-title" className={h2}>
          Pool cleaning across Treasure Island and Madeira Beach.
        </h2>
        <p className={sub}>
          From the beach side to the bayside canals, on a set day every week, whether the house is full of guests or
          sitting empty.
        </p>
        <p className={`mt-6 text-[15px] leading-[1.6] ${muted}`}>
          Our trucks also run{' '}
          <Link to="/st-pete-beach-fl/" className={areaLink}>
            pool service in St. Pete Beach
          </Link>{' '}
          and{' '}
          <Link to="/seminole-fl/" className={areaLink}>
            pool cleaning in Seminole
          </Link>
          , just across the bridges.
        </p>
        <QuoteButton label="Check my address" className="mt-[26px]" />
      </div>

      <div className={`${card} px-[26px] py-6`}>
        <div className="flex items-baseline justify-between gap-4">
          <h3 className={`${eyebrowType} text-sc-blue`}>Treasure Island neighborhoods</h3>
          <p className={`text-[13px] ${muted}`}>{NEIGHBORHOODS.length} areas</p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {NEIGHBORHOODS.map((n) => (
            <li key={n} className={chip}>
              {n}
            </li>
          ))}
        </ul>
        <p className={`mt-3 text-[13px] ${muted}`}>Also serving Madeira Beach.</p>
        <p className={`mt-5 flex items-center gap-2 text-[14px] ${muted}`}>
          <MapPin aria-hidden="true" className="h-4 w-4 text-sc-blue" />
          <span className="font-semibold text-sc-navy">ZIP code:</span> {ZIPS.join(' · ')}
        </p>
        <p className={`mt-4 border-t border-card-line pt-4 text-[14px] leading-[1.6] ${muted}`}>
          Don&rsquo;t see your street? If the pool has a Treasure Island address, a truck likely already passes it.
        </p>
      </div>
    </Container>
  </section>
);

// ── 8. FAQ ────────────────────────────────────────────────────────────────

const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="ti-faq-title" className={`bg-white ${sectionPad}`}>
      <Container className="grid items-start gap-8 min-[960px]:grid-cols-[0.8fr_1.2fr] min-[960px]:gap-16">
        <div>
          <h2 id="ti-faq-title" className={h2}>
            Vacation rental pool service FAQ.
          </h2>
          <div className={`mt-8 ${cardRadius} bg-surface-alt p-[22px]`}>
            <p className="text-[16px] font-bold text-sc-navy">Rather talk to a person?</p>
            <p className={`mt-1 text-[14px] ${muted}`}>{HOURS_SHORT}. Same-day reply on texts.</p>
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
          {treasureIslandFaqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={faq.q} className={`faq-item border-b border-sc-navy/10 ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`ti-faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`ti-faq-a-${i}`}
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
                      id={`ti-faq-a-${i}`}
                      role="region"
                      aria-labelledby={`ti-faq-q-${i}`}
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

// ── 9. Quote ──────────────────────────────────────────────────────────────

// homeUse decides the follow-up: a rental is asked when guests arrive
// (guestTurnover), a seasonal home when it sits empty (emptySeason), our home
// nothing. Only the question on screen is in the form, so changing the first
// answer drops the other one; each follow-up sits in its own slot and mounts
// empty whenever it comes back.
// The submit is useQuoteFormSubmit (shared with ServiceQuoteForm), and
// functions/api/contact.ts labels these keys and values in the email.
const USE_OPTIONS = [
  { value: 'own-home', label: 'Our home' },
  { value: 'rental', label: 'Rental' },
  { value: 'seasonal', label: 'Seasonal' },
];
const TURNOVER_OPTIONS = [
  { value: 'weekend', label: 'Fri / Sat' },
  { value: 'midweek', label: 'Midweek' },
  { value: 'varies', label: 'It varies' },
];
const EMPTY_OPTIONS = [
  { value: 'summer', label: 'Summer' },
  { value: 'winter', label: 'Winter' },
  { value: 'varies', label: 'It varies' },
];

const QUOTE_POINTS = [
  'Service day set around check-ins, not the other way round',
  'A photo report after every visit you can forward to your manager',
  'Most pools about $160 a month, chemicals included, no contract',
  'Give us 2 weeks. Love it, or get a full refund.',
];

const fieldLabel = `mb-1.5 mt-4 block text-[12px] font-semibold ${muted}`;
// 16px on phones so iOS doesn't zoom into the field on focus.
const inputClass =
  'h-[46px] w-full rounded-[10px] bg-white px-3.5 text-base text-sc-navy ring-1 ring-inset ring-sc-navy/15 transition outline-none placeholder:text-sc-navy/45 focus:ring-2 focus:ring-sc-blue min-[960px]:text-[15px]';

const QuoteSection = () => {
  const { submitted, setSubmitted, loading, error, turnstile, handleSubmit } =
    useQuoteFormSubmit('treasure-island-quote-form');
  const [use, setUse] = useState('');

  return (
    <section id="quote" aria-labelledby="ti-quote-title" className={`cw-dark scroll-mt-24 ${sectionPad}`}>
      <Container className="grid items-center gap-8 min-[960px]:grid-cols-2 min-[960px]:gap-14">
        <div>
          <h2 id="ti-quote-title" className={h2Dark}>
            Guest-ready pool service, priced before you book.
          </h2>
          <p className={`${subDark} max-w-[36rem]`}>
            Tell us whether it&rsquo;s your home or a rental and when guests usually arrive. We&rsquo;ll set the service
            day around your calendar and send one flat monthly price the same day.
          </p>
          <ul className="mt-6 grid gap-3">
            {QUOTE_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15.5px] leading-snug text-white/90">
                <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-sc-glacier" strokeWidth={2.5} />
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[14.5px] leading-[1.6] text-white/70">
            Photos of the pool and equipment pad help. Text them to{' '}
            <a
              href={PHONE_HREF}
              className="-my-3 inline-block whitespace-nowrap py-3 font-bold text-white underline decoration-white/40 underline-offset-[3px] hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {PHONE_DISPLAY}
            </a>
            .
          </p>
        </div>

        <div className={`${panelRadius} bg-white p-6 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] sm:p-[30px]`}>
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle aria-hidden="true" className="mx-auto h-12 w-12 text-[#0e9f57]" />
              <h3 className={`mt-4 ${cardTitle}`}>Got it — we will be in touch today.</h3>
              <p className={`mt-2 ${cardBody}`}>
                We will come back with your flat weekly rate and a service day that lands ahead of your guests.
              </p>
              <button
                type="button"
                onClick={() => {
                  setUse('');
                  setSubmitted(false);
                }}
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

              <h3 className={cardTitle}>Get your Treasure Island pool cleaning price</h3>
              <p className={`mt-1 text-[14px] ${muted}`}>Takes about a minute. No obligation.</p>

              <QuoteSegment
                name="homeUse"
                label="How is the property used?"
                options={USE_OPTIONS}
                missingText="Choose how the property is used."
                onChange={setUse}
              />
              {use === 'rental' && (
                <QuoteSegment
                  name="guestTurnover"
                  label="When do guests usually arrive?"
                  options={TURNOVER_OPTIONS}
                  missingText="Choose when guests usually arrive."
                />
              )}
              {use === 'seasonal' && (
                <QuoteSegment
                  name="emptySeason"
                  label="When is the home usually empty?"
                  options={EMPTY_OPTIONS}
                  missingText="Choose when the home is usually empty."
                />
              )}

              <div className="grid grid-cols-2 gap-x-2.5">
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
                Property address
              </label>
              <AddressAutocomplete
                id="quote-address"
                name="address"
                required
                autoComplete="street-address"
                placeholder="Street address, city, ZIP"
                near="treasure-island"
                inputClassName={inputClass}
              />
              <p className={`mt-1.5 ${finePrint}`}>Used only to look at your pool and price it.</p>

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

// ── 10. Free guides ───────────────────────────────────────────────────────

// Matched to island pools: storms, salt, sun-driven stabilizer, recoveries.
const GUIDES = [
  { to: '/pool-care/hurricane-pool-prep/', title: 'Hurricane pool prep', line: 'What to do before and after a storm.' },
  { to: '/pool-care/salt-water-vs-chlorine/', title: 'Salt water vs. chlorine', line: 'The honest comparison, costs and all.' },
  {
    to: '/pool-care/cyanuric-acid/',
    title: 'Cyanuric acid & your chlorine',
    line: 'Why Gulf sun makes stabilizer climb.',
  },
  { to: '/pool-care/green-pool/', title: 'How to clear a green pool', line: 'From swamp back to swimmable, step by step.' },
];

const Guides = () => (
  <section aria-labelledby="ti-guides-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <h2 id="ti-guides-title" className={h2}>
        Pool care guides, free to keep.
      </h2>
      <ul className={`${headerGap} grid gap-4 min-[960px]:grid-cols-4`}>
        {GUIDES.map((g) => (
          <li key={g.to}>
            <Link
              to={g.to}
              className={`block h-full ${cardRadius} ${cardBorder} p-5 transition-colors hover:border-sc-blue/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue`}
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

const TreasureIslandBelowFold = () => (
  <>
    <Services />
    <Guarantee />
    <ReportAndBenefits />
    <WhatGoesWrong />
    <HowItRuns />
    <ServiceArea />
    <Faq />
    <QuoteSection />
    <Guides />
  </>
);

export default TreasureIslandBelowFold;
