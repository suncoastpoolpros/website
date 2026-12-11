import { useState } from 'react';
import { AlertCircle, ArrowRight, Check, CheckCircle, ChevronDown, Minus, Plus, ShieldCheck } from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { AddressAutocomplete } from '@/components/landing/AddressAutocomplete';
import { Container, QuoteButton, buttonClass } from '@/components/landing/sectionKit';
import { snellIsleFaqs } from '@/pages/snellIsleFaqs';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import {
  cardBody,
  cardBodyType,
  cardTitle,
  cardTitleType,
  finePrint,
  h2,
  h2Dark,
  headerGap,
  sectionPad,
  sub,
  subDark,
} from '@/lib/designTokens';

/*
 * Everything below the Snell Isle hero. Every section here is this page's
 * own: no layout or copy is shared with the homepage or the other city
 * pages, only the site's tokens (designTokens, the ink/brand/surface
 * colors) and its buttons and form controls.
 *
 * In order: services (white), guarantee (gray), canopy and finish (white),
 * consistency (gray), pricing (white), away for the season (dark), FAQ
 * (white), quote (dark). No eyebrows, no price, no Service Agreement link.
 * Headings sit left, capped at 680px, except the guarantee and the FAQ,
 * which are centered.
 *
 * Techs alternate, so nothing here promises one permanent person: the fixed
 * things are the day, the route and the written report.
 */

const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';
// The 1px hairline between rows, items and ledger columns.
const hair = 'border-[rgba(36,58,85,0.14)]';
// The section header block: heading and intro, left, capped at 680px.
const headBlock = 'max-w-[680px]';

// Plain green stroke check, no circle. Decorative: the text says it.
const Tick = ({ className = '' }: { className?: string }) => (
  <Check
    aria-hidden="true"
    className={`h-[18px] w-[18px] shrink-0 text-[oklch(0.62_0.16_162)] ${className}`}
    strokeWidth={2.5}
  />
);

// The white call button, as in the hero (solid white, navy text, no icon).
const CallButton = () => (
  <a href={PHONE_HREF} className="btn-white max-sm:w-full">
    Call {PHONE_DISPLAY}
  </a>
);

// ── 2. Services (white) ───────────────────────────────────────────────────

const WEEKLY_CHECKS = [
  'Standard chemicals in the flat rate',
  'A familiar, vetted technician',
  'Photo report after every visit',
];

const OTHER_SERVICES = [
  {
    title: 'Saltwater pool service',
    body: 'Salt cell checked and cleaned as part of the visit, with chemistry held where the finish stays safe.',
  },
  {
    title: 'Pool repair',
    body: 'Pumps, filters, heaters and spa equipment. We find it on a weekly visit and quote it before any work starts.',
  },
  {
    title: 'Green pool recovery',
    body: 'Back from a season away to a green pool? We clear it, and you get the price before we begin.',
  },
  {
    title: 'Storm and flood cleanup',
    body: 'After a named storm or a surge off Coffee Pot Bayou, Snell Isle customers go to the front of the line.',
  },
];

// Desktop: the weekly panel left (5fr), the other four right (7fr, 2x2).
// The section's one link sits under the four.
const Services = () => (
  <section aria-labelledby="si-services-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className={headBlock}>
        <h2 id="si-services-title" className={h2}>
          One pool company for cleaning, repairs and storm cleanup.
        </h2>
        <p className={sub}>
          Weekly service is where nearly every Snell Isle customer starts. The same team handles the rest, so nobody
          new shows up at your gate.
        </p>
      </div>

      <div className={`${headerGap} grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-14`}>
        <div className="rounded-[16px] bg-surface-alt p-7 sm:p-9">
          <h3 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink">Weekly pool service</h3>
          <p className={`mt-3 ${cardBody}`}>
            Skimming, brushing, vacuuming, baskets and a full chemistry balance on the same day each week, sized to the
            pool you have: spa, sun shelf, water features and all.
          </p>
          <ul className="mt-6 grid gap-3">
            {WEEKLY_CHECKS.map((c) => (
              <li key={c} className="flex items-start gap-2.5 text-[15px] font-semibold leading-[1.45] text-ink">
                <Tick className="mt-px" />
                {c}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {OTHER_SERVICES.map((s) => (
              <li key={s.title} className={`border-t py-[22px] ${hair}`}>
                <h3 className={cardTitle}>{s.title}</h3>
                <p className={`mt-2 ${cardBody}`}>{s.body}</p>
              </li>
            ))}
          </ul>
          <Link
            to="/services/"
            className={`group mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand ${focusRing}`}
          >
            All pool services
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]"
              strokeWidth={2.25}
            />
          </Link>
        </div>
      </div>
    </Container>
  </section>
);

// ── 3. Guarantee (gray) ───────────────────────────────────────────────────

const GUARANTEE_POINTS = ['Always Blue Guarantee', 'No contract, month to month', 'All of it in writing'];

// A short, centered break: the badge, the promise, three checks.
const Guarantee = () => (
  <section aria-labelledby="si-guarantee-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div className="mx-auto max-w-[760px] text-center">
        <span
          aria-hidden="true"
          className="mx-auto grid h-[60px] w-[60px] place-items-center rounded-full bg-ok shadow-[0_10px_24px_-8px_oklch(0.696_0.17_162.48/0.6)]"
        >
          <ShieldCheck className="h-[30px] w-[30px] text-white" strokeWidth={2} />
        </span>
        <h2 id="si-guarantee-title" className={`mt-[22px] ${h2}`}>
          Two weeks to decide. A full refund if we fall short.
        </h2>
        <p className={sub}>Tell us before your third weekly visit and we return everything you've paid.</p>
        <ul className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-8">
          {GUARANTEE_POINTS.map((p) => (
            <li key={p} className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Tick />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 4. Canopy and finish (white) ──────────────────────────────────────────

type Band = { title: string; body: string; action: string; listTitle: string; list: string[] };

const ABOVE: Band = {
  title: 'Above: old oaks and royal palms feed the water.',
  body: 'Leaves, fronds, pollen and catkins fall all year and break down into phosphates, the nutrient algae lives on. A pool that looks clear on Monday can be hazy by the weekend, however much chlorine goes in.',
  action: 'clear the debris, keep baskets and circulation open, and manage phosphates so the chlorine holds.',
  listTitle: 'What the canopy causes',
  list: [
    'Recurring green or hazy water',
    'Tannin stains on the finish',
    'Chlorine that vanishes too fast',
    'Clogged baskets and weak circulation',
  ],
};

const BELOW: Band = {
  title: 'Below: unbalanced water wears the finish.',
  body: "Water that's slightly off etches plaster, scales glass tile and stains stone coping, a little each week. On a pebble or glass-tile pool, that ends in a five-figure repair.",
  action: 'hold calcium, pH and alkalinity in the range that protects the surface, not only the range that looks clear.',
  listTitle: 'What it costs later',
  list: [
    'Etched or roughened plaster',
    'Calcium scale on glass tile',
    'Stains on natural-stone coping',
    'Resurfacing years early',
  ],
};

const NOTES = [
  {
    title: 'Bigger pools, more equipment',
    body: 'Spas, sun shelves and raised water features mean more circulation to manage and more equipment to watch. We size the visit to the pool.',
  },
  {
    title: 'Screened lanais',
    body: 'A screen stops the big debris but traps pollen and humidity and softens the sun, which changes how sanitizer behaves. We adjust for it, and watch enclosure hardware, which corrodes near the bay.',
  },
];

// The panel's padding, shared by both bands and the waterline: 28px phone,
// 36px tablet, 44px desktop.
const bandX = 'px-7 sm:px-9 lg:px-11';

const PanelBand = ({ band, className = '' }: { band: Band; className?: string }) => (
  <div className={`grid gap-7 py-7 sm:py-9 lg:grid-cols-[7fr_4fr] lg:gap-16 lg:py-11 ${bandX} ${className}`}>
    <div>
      <h3 className="text-[20px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">{band.title}</h3>
      <p className={`mt-3 ${cardBody}`}>{band.body}</p>
      <p className="mt-4 text-[15px] leading-[1.55] text-ink">
        <strong className="font-semibold">What we do:</strong> {band.action}
      </p>
    </div>
    <div>
      <p className="text-[13px] font-semibold text-ink">{band.listTitle}</p>
      <ul className="mt-3">
        {band.list.map((item) => (
          <li key={item} className={`border-t py-2.5 text-[15px] leading-[1.45] text-ink-muted ${hair}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

// One bordered panel: the canopy above the waterline, the finish below it.
const CanopyAndFinish = () => (
  <section aria-labelledby="si-canopy-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className={headBlock}>
        <h2 id="si-canopy-title" className={h2}>
          Snell Isle pools have two slow problems: the canopy and the finish.
        </h2>
        <p className={sub}>
          A pool rarely fails overnight. It slips slowly, from the trees over it and from the chemistry working on its
          finish.
        </p>
      </div>

      <div className={`${headerGap} overflow-hidden rounded-[16px] border ${hair}`}>
        <PanelBand band={ABOVE} className="bg-white" />
        {/* The waterline: a 2px blue line across the panel, its label set in
            near the left. White above the line, the water's blue below. */}
        <div
          aria-hidden="true"
          className="flex items-center bg-[linear-gradient(to_bottom,#fff_50%,#eaf3fd_50%)]"
        >
          <span className="h-[2px] w-7 shrink-0 bg-brand sm:w-9 lg:w-11" />
          <span className="px-3 text-[11px] font-semibold uppercase leading-none tracking-[0.12em] text-brand">
            Waterline
          </span>
          <span className="h-[2px] flex-1 bg-brand" />
        </div>
        <PanelBand band={BELOW} className="bg-[linear-gradient(#eaf3fd,#f6fafe)]" />
      </div>

      <div className="mt-8 grid sm:grid-cols-2 sm:gap-x-10">
        {NOTES.map((n) => (
          <div key={n.title} className={`border-t py-[22px] ${hair}`}>
            <h3 className={cardTitle}>{n.title}</h3>
            <p className={`mt-2 ${cardBody}`}>{n.body}</p>
          </div>
        ))}
      </div>
    </Container>
  </section>
);

// ── 5. Consistency (gray) ─────────────────────────────────────────────────

const CONSISTENCY = [
  {
    title: 'A technician who learns the property',
    body: 'A vetted, background-checked tech on a consistent route. After a few visits they know your equipment pad, your enclosure and how the pool behaves under that canopy.',
  },
  {
    title: 'A written report after every visit',
    body: 'Readings, the work performed and photographs of the water and the finish, emailed as the visit ends. Owners and property managers keep a continuous record.',
  },
  {
    title: 'A local person who answers',
    // A no-break space keeps "St. Pete" on one line.
    body: 'A spa heater question, guests arriving, a storm on the way: you reach someone here in St. Pete and hear back the same day.',
  },
];

const VISITS = [
  { date: 'Tue, Dec 8', time: '11:42 AM' },
  { date: 'Tue, Dec 1', time: '11:38 AM' },
  { date: 'Tue, Nov 24', time: '11:51 AM' },
  { date: 'Tue, Nov 17', time: '11:40 AM' },
];

// An example log, built in HTML (no image). data-nosnippet: its dates are
// an illustration, not a record.
const VisitsCard = () => (
  <div
    data-nosnippet
    className={`overflow-hidden rounded-[16px] border bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_16px_40px_-20px_rgba(16,24,40,0.18)] ${hair}`}
  >
    <div className={`flex items-center justify-between gap-4 border-b px-6 py-4 ${hair}`}>
      <p className="text-[16px] font-semibold text-ink">Your weekly visits</p>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Example</p>
    </div>
    <ul>
      {VISITS.map((v) => (
        <li key={v.date} className={`flex items-center justify-between gap-4 border-b px-6 py-4 last:border-b-0 ${hair}`}>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink">{v.date}</p>
            <p className="mt-0.5 text-[13.5px] leading-[1.45] text-ink-muted">
              Serviced by Alex · report sent <span className="whitespace-nowrap">{v.time}</span>
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[oklch(0.55_0.15_162)]">
            <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.75} />
            Done
          </span>
        </li>
      ))}
    </ul>
    <p className="bg-surface-alt px-6 py-4 text-[14px] leading-[1.5] text-ink-muted">
      Every Tuesday. A familiar technician, and a report each time.
    </p>
  </div>
);

// Desktop: three rows left (7fr), the visits card right (5fr). Below that,
// the rows, then the card at full width.
const Consistency = () => (
  <section aria-labelledby="si-consistency-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div className={headBlock}>
        <h2 id="si-consistency-title" className={h2}>
          When consistency matters, we're the pool company to call.
        </h2>
        <p className={sub}>A familiar technician, on the same day, with a written report after every visit.</p>
      </div>

      <div className={`${headerGap} grid items-start gap-10 lg:grid-cols-[7fr_5fr] lg:gap-16`}>
        <ul>
          {CONSISTENCY.map((row) => (
            <li key={row.title} className={`border-t py-[22px] last:border-b ${hair}`}>
              <h3 className={cardTitle}>{row.title}</h3>
              <p className={`mt-2 ${cardBody}`}>{row.body}</p>
            </li>
          ))}
        </ul>
        <VisitsCard />
      </div>
    </Container>
  </section>
);

// ── 6. Pricing (white) ────────────────────────────────────────────────────

const IN_THE_RATE = [
  'Weekly visit on a set day',
  'Standard weekly chemicals',
  'Skimming, brushing, vacuuming and baskets',
  'Chemistry balanced for your finish',
  'Equipment check',
  'Photo report by email',
];
const QUOTED_FIRST = ['Green pool recovery', 'Parts and equipment repairs', 'Named-storm and flood response'];

// A ledger, not a card: a 2px ink rule on top, a hairline at the foot.
// Desktop: two columns with a hairline between (44px either side). Below
// that, stacked with a hairline between.
const Pricing = () => (
  <section aria-labelledby="si-pricing-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className={headBlock}>
        <h2 id="si-pricing-title" className={h2}>
          One flat monthly rate, priced to your pool.
        </h2>
        <p className={sub}>We look at your pool once, give you one monthly figure, and bill that figure every month.</p>
      </div>

      <div className={`${headerGap} grid border-b border-t-2 border-t-ink lg:grid-cols-[7fr_5fr] ${hair}`}>
        <div className="py-7 lg:py-9 lg:pr-11">
          <h3 className="text-[16px] font-semibold text-ink">In the monthly rate</h3>
          <ul className="mt-4">
            {IN_THE_RATE.map((item) => (
              <li key={item} className={`flex items-start gap-3 border-t py-3 text-[15px] leading-[1.45] text-ink ${hair}`}>
                <Tick className="mt-px" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className={`border-t py-7 lg:border-l lg:border-t-0 lg:py-9 lg:pl-11 ${hair}`}>
          <h3 className="text-[16px] font-semibold text-ink">Quoted first, approved by you</h3>
          <ul className="mt-4">
            {QUOTED_FIRST.map((item) => (
              <li key={item} className={`border-t py-3 text-[15px] leading-[1.45] text-ink-muted ${hair}`}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-6 max-w-[680px] text-[15px] leading-[1.55] text-ink-muted">
        No large-pool surcharge and no extra-chemical line. If it isn't on your quote, it isn't on your bill.
      </p>
    </Container>
  </section>
);

// ── 7. Away for the season (dark) ─────────────────────────────────────────

const AWAY = [
  {
    title: 'See it from anywhere',
    body: 'The report reaches your inbox after each visit, photographs included, wherever you are.',
  },
  {
    title: 'Problems caught early',
    body: "An algae bloom starting, a stain forming on the finish, a part beginning to fail: found long before you're home.",
  },
  {
    title: 'Storms handled',
    body: 'Ordinary rain and wind are part of normal service. After a named storm or surge, Snell Isle customers move to the front of the line.',
  },
];

const AwaySeason = () => (
  <section aria-labelledby="si-away-title" className={`si-dark ${sectionPad}`}>
    <Container>
      <div className={headBlock}>
        <h2 id="si-away-title" className={h2Dark}>
          Away for the season? The pool is still looked after.
        </h2>
        <p className={subDark}>
          Many owners here spend part of the year elsewhere. Give us safe access and your technician keeps the schedule
          without you.
        </p>
      </div>

      <ul className={`${headerGap} grid sm:grid-cols-3 sm:gap-x-10`}>
        {AWAY.map((a) => (
          <li key={a.title} className="border-t border-white/[0.16] py-[22px]">
            <h3 className={`${cardTitleType} text-white`}>{a.title}</h3>
            <p className={`mt-2 ${cardBodyType} text-white/[0.72]`}>{a.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:gap-4">
        <QuoteButton className="max-sm:w-full" />
        <CallButton />
      </div>
    </Container>
  </section>
);

// ── 8. FAQ (white) ────────────────────────────────────────────────────────

const faqLink = `font-semibold text-brand underline decoration-brand/30 underline-offset-[3px] transition hover:decoration-brand ${focusRing}`;

// Centered, one column. Every answer ships in the prerendered HTML: closed
// panels collapse to zero height (.faq-answer) rather than unmounting. The
// questions and answers are snellIsleFaqs, word for word (the page's
// FAQPage data reads the same list).
const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="si-faq-title" className={`bg-white ${sectionPad}`}>
      <Container>
        <div className="mx-auto max-w-[860px]">
          <h2 id="si-faq-title" className={`${h2} text-center`}>
            Questions Snell Isle pool owners ask us.
          </h2>

          <div className={`${headerGap} border-t ${hair}`}>
            {snellIsleFaqs.map((faq, i) => {
              const isOpen = openIndex === i;
              const Icon = isOpen ? Minus : Plus;
              return (
                <div key={faq.q} className={`faq-item border-b ${hair} ${isOpen ? 'is-open' : ''}`}>
                  <h3>
                    <button
                      type="button"
                      id={`si-faq-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`si-faq-a-${i}`}
                      onClick={() => setOpenIndex(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold leading-[1.4] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue"
                    >
                      {faq.q}
                      <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" strokeWidth={2.25} />
                    </button>
                  </h3>
                  <div className="faq-answer">
                    <div className="faq-answer-inner">
                      <p
                        id={`si-faq-a-${i}`}
                        role="region"
                        aria-labelledby={`si-faq-q-${i}`}
                        className="pb-6 text-[16px] leading-[1.6] text-ink-muted"
                      >
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-center text-[15px] leading-[1.6] text-ink-muted">
            We also look after pools in{' '}
            <Link to="/gulfport-fl/" className={faqLink}>
              Gulfport
            </Link>
            ,{' '}
            <Link to="/st-pete-beach-fl/" className={faqLink}>
              St. Pete Beach
            </Link>{' '}
            and{' '}
            <Link to="/treasure-island-fl/" className={faqLink}>
              Treasure Island
            </Link>
            .
          </p>
        </div>
      </Container>
    </section>
  );
};

// ── 9. Quote (dark) ───────────────────────────────────────────────────────

const QUOTE_POINTS = [
  'Chemistry held to protect the finish, not just to clear the water',
  'Leaf and canopy debris handled every visit',
  'One flat monthly rate, documented in a photo report',
  "A full refund if you're not happy after two weeks",
];

// The same fields, names and values as the form this replaced (poolFinish,
// treeCover), except the pool address, sent as `address` in place of the
// ZIP: the lead email shows it and PoolLogic gets it as the street address.
const FINISH_OPTIONS = [
  { value: 'pebble', label: 'Pebble (PebbleTec or similar)' },
  { value: 'quartz', label: 'Quartz' },
  { value: 'plaster', label: 'Plaster / marcite' },
  { value: 'tile', label: 'Glass or full tile' },
  { value: 'unsure', label: 'Not sure' },
];
const TREE_OPTIONS = [
  { value: 'heavy', label: 'Heavy canopy' },
  { value: 'some', label: 'Some trees nearby' },
  { value: 'open', label: 'Mostly open' },
];

const fieldLabel = 'mb-1.5 mt-4 block text-[12px] font-semibold text-ink-muted';
// 16px on phones so iOS doesn't zoom into the field on focus.
const inputClass =
  'h-[46px] w-full rounded-[10px] bg-white px-3.5 text-base text-ink ring-1 ring-inset ring-sc-navy/15 transition outline-none placeholder:text-sc-navy/45 focus:ring-2 focus:ring-sc-blue lg:text-[15px]';

const Select = ({
  id,
  label,
  options,
}: {
  id: string;
  label: string;
  options: { value: string; label: string }[];
}) => (
  <>
    <label htmlFor={`quote-${id}`} className={fieldLabel}>
      {label}
    </label>
    <div className="relative">
      <select id={`quote-${id}`} name={id} required defaultValue="" className={`${inputClass} appearance-none pr-10`}>
        <option value="" disabled>
          Choose one
        </option>
        {options.map((o) => (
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
  </>
);

// Desktop: text left (5fr), form right (6fr). Below that, text then form.
const QuoteSection = () => {
  const { submitted, setSubmitted, loading, error, turnstile, handleSubmit } =
    useQuoteFormSubmit('snell-isle-quote-form');

  return (
    <section id="quote" aria-labelledby="si-quote-title" className={`si-dark scroll-mt-24 ${sectionPad}`}>
      <Container className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <h2 id="si-quote-title" className={h2Dark}>
            Get your Snell Isle pool price today.
          </h2>
          <p className={subDark}>
            Pebble, quartz and older plaster each want their chemistry held differently, and a mature canopy changes how
            often the pool needs attention. Tell us both and we'll price it properly.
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

        {/* #quote-form: the phone bar scrolls here. A solid white card, the
            same as the forms on the other pages. */}
        <div
          id="quote-form"
          className="scroll-mt-24 rounded-[16px] bg-white p-6 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] sm:p-[30px]"
        >
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle aria-hidden="true" className="mx-auto h-12 w-12 text-ok" />
              <h3 className={`mt-4 ${cardTitle}`}>Got it — we will be in touch today.</h3>
              <p className={`mt-2 ${cardBody}`}>
                We will come back with your flat weekly rate and how we would care for that finish.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className={`mt-6 text-[15px] font-semibold text-brand underline decoration-brand/30 underline-offset-[3px] hover:decoration-brand ${focusRing}`}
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

              <div className="-mt-4">
                <Select id="poolFinish" label="What is the pool finish?" options={FINISH_OPTIONS} />
                <Select id="treeCover" label="How much tree cover is over the pool?" options={TREE_OPTIONS} />
              </div>

              {/* Name and phone side by side from 640px; the address and email
                  full width. */}
              <div className="grid gap-x-2.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="quote-name" className={fieldLabel}>
                    Full Name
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
                Pool address
              </label>
              <AddressAutocomplete
                id="quote-address"
                name="address"
                required
                autoComplete="street-address"
                placeholder="Street address, St. Petersburg, FL"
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
                {loading ? 'Sending…' : 'Get My Snell Isle Quote'}
                {!loading && (
                  <ArrowRight
                    aria-hidden="true"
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

const SnellIsleBelowFold = () => (
  <>
    {/* White and gray alternate; the two dark sections close the page. */}
    <Services />
    <Guarantee />
    <CanopyAndFinish />
    <Consistency />
    <Pricing />
    <AwaySeason />
    <Faq />
    <QuoteSection />
  </>
);

export default SnellIsleBelowFold;
