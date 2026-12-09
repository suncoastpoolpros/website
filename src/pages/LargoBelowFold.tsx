import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Check,
  CheckCircle,
  ChevronDown,
  Gauge,
  Hammer,
  Phone,
  Plus,
  Receipt,
  Scale,
  Settings,
  Wrench,
} from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { useQuoteFormSubmit } from '@/components/ServiceQuoteForm';
import { ClearwaterStandard, type Step } from '@/pages/ClearwaterStandard';
import {
  Container,
  PhoneButton,
  QuoteButton,
  buttonClass,
  h2,
  lead,
  leadOnDark,
  sectionY,
} from '@/components/landing/sectionKit';
import { largoFaqs, type LargoFaq } from '@/pages/largoFaqs';
import { HOURS_SHORT, PHONE_DISPLAY, PHONE_HREF, SMS_HREF } from '@/lib/contact';
import { REVIEWS } from '@/lib/reviews';

/*
 * Everything below the Largo hero, on the homepage design system (sectionKit,
 * the sc-* tokens, the cw-* styles), in Largo's own order: review card,
 * equipment, the visit (ClearwaterStandard with Largo's steps), switching,
 * coverage, FAQ, quote, guides. No services grid, guarantee cards or reviews
 * row on this page.
 *
 * Phones get a sticky Call / Get my price bar (LargoPage), so the buttons it
 * duplicates (the equipment banner, the visit section, switching) are hidden
 * below 768px. Every other "Get my price" opens the quote popup.
 *
 * Techs alternate, so nothing here promises one permanent person: the fixed
 * things are the day, the route and the written-up visit.
 */

const muted = 'text-sc-muted';
const focusRing = 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';

// The neighborhoods named in the hero's Serving bar, the coverage card and the
// FAQ. None has a page of its own yet; give one a `to` and it becomes a link.
type Area = { name: string; to?: string };
export const LARGO_AREAS: Area[] = [
  { name: 'Largo Central' },
  { name: 'Harbor Bluffs' },
  { name: 'East Bay' },
  { name: 'Highland Lakes' },
  { name: 'Ridgecrest' },
  { name: 'Belcher' },
  { name: 'Walsingham' },
  { name: 'Rosery' },
];
const ZIPS = ['33770', '33771', '33773', '33774', '33778'];

// ── 2. Review card ────────────────────────────────────────────────────────

const REVIEW = REVIEWS.find((r) => r.name === 'Jack K.') ?? REVIEWS[0];

// Title only: each icon sits centered on its single line.
const TRUST_POINTS = [
  { icon: Wrench, title: 'Your equipment looked over weekly' },
  { icon: Receipt, title: 'Repairs quoted before any work' },
  { icon: Ban, title: 'No commission on parts' },
];

const ReviewCard = () => (
  <section aria-label="Why Largo pool owners switch to us" className="bg-white pb-2 pt-14">
    <Container>
      <div className="grid gap-8 rounded-[20px] bg-sc-mist px-6 py-7 shadow-[0_0_0_1px_rgba(36,58,85,0.06)] sm:px-9 sm:py-8 md:grid-cols-[1.2fr_1fr] md:items-center md:gap-10">
        <figure className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="cw-tile grid h-11 w-11 shrink-0 place-items-center rounded-full text-[17px] font-semibold text-white"
          >
            {REVIEW.name.charAt(0)}
          </span>
          <div>
            <p role="img" aria-label="Rated 5 out of 5" className="text-[14px] leading-none tracking-[0.06em] text-sc-gold">
              ★★★★★
            </p>
            <blockquote className="mt-2.5 text-[17px] font-medium leading-[1.5] text-sc-navy">“{REVIEW.quote}”</blockquote>
            <figcaption className={`mt-3 flex items-center gap-2 text-[13.5px] ${muted}`}>
              <span
                aria-hidden="true"
                className="grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-bold text-sc-blue shadow-[0_0_0_1px_rgba(36,58,85,0.1)]"
              >
                G
              </span>
              {REVIEW.name} · Google review
            </figcaption>
          </div>
        </figure>

        <ul className="grid gap-3.5 self-center border-t border-sc-navy/10 pt-5 md:border-l md:border-t-0 md:pl-10 md:pt-0">
          {TRUST_POINTS.map(({ icon: Icon, title }) => (
            <li key={title} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-white shadow-[0_0_0_1px_rgba(36,58,85,0.08)]"
              >
                <Icon className="h-4 w-4 text-sc-blue" strokeWidth={2.25} />
              </span>
              <span className="text-[15px] font-semibold leading-snug text-sc-navy">{title}</span>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  </section>
);

// ── 3. Equipment ──────────────────────────────────────────────────────────

type EquipmentCard = { icon: typeof Gauge; title: string; body: string };

const EQUIPMENT_ROWS: { label: string; cards: [EquipmentCard, EquipmentCard] }[] = [
  {
    label: 'Weekly checks',
    cards: [
      {
        icon: Gauge,
        title: 'Equipment checked every week',
        body: "Pumps and heaters rarely quit without warning. We listen for the bearing that's about to go, so slow failures get caught while they're cheap.",
      },
      {
        icon: Wrench,
        title: 'Small fixes before big failures',
        body: "A weeping union, a worn lid o-ring or a tired filter is a quick fix when it's caught early. Left alone, it's why a pump seizes in July.",
      },
    ],
  },
  {
    label: 'Repairs',
    cards: [
      {
        icon: Scale,
        title: 'Repair or replace, explained plainly',
        body: "When something starts to go, you get a plain explanation and a recommendation. If a $40 part buys you two more seasons, that's what we'll tell you.",
      },
      {
        icon: Receipt,
        title: 'Every repair quoted first',
        body: "Nothing beyond normal weekly care happens without a price and your approval. Our techs aren't paid commission.",
      },
    ],
  },
  {
    label: 'Existing setups',
    cards: [
      {
        icon: Settings,
        title: 'We work with the setup you have',
        body: 'Mismatched plumbing, a mechanical timer, a quirky valve layout: plenty of Largo pools have them, and we keep them running.',
      },
      {
        icon: Hammer,
        title: 'We fix before we replace',
        body: 'A new pump is the easy sale and rarely the right first move. We recommend replacing only when a repair no longer makes sense.',
      },
    ],
  },
];

// A render function, not a component: the list's `key` goes on the root.
const equipmentItem = (card: EquipmentCard) => (
  <div key={card.title} className="flex h-full items-start gap-4 rounded-[18px] bg-white p-6 shadow-[0_0_0_1px_rgba(36,58,85,0.08)]">
    <span aria-hidden="true" className="cw-tile grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white">
      <card.icon className="h-5 w-5" strokeWidth={2} />
    </span>
    <div>
      <h3 className="text-[17px] font-[650] leading-snug text-sc-navy">{card.title}</h3>
      <p className={`mt-1 text-[15px] leading-[1.55] ${muted}`}>{card.body}</p>
    </div>
  </div>
);

const Equipment = () => (
  <section
    aria-labelledby="lg-equipment-title"
    className="bg-[linear-gradient(#fff,#f5f9fd)] pb-16 pt-16 lg:pb-28 lg:pt-[88px]"
  >
    <Container>
      <div className="mx-auto max-w-[44rem] text-center">
        <h2 id="lg-equipment-title" className={`${h2} text-sc-navy`}>
          Largo pool service that looks after your equipment
        </h2>
        <p className={`${lead} mx-auto max-w-[36rem]`}>
          Most pump, heater and filter problems give a warning weeks before they get expensive. We check the equipment on
          every visit and tell you plainly what&rsquo;s worth fixing.
        </p>
      </div>

      {/* Each row: its label, then two cards side by side from 768px. */}
      <div className="mt-12 grid gap-10 min-[860px]:mt-16">
        {EQUIPMENT_ROWS.map((row) => (
          <div key={row.label}>
            <p className="mb-4 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-sc-blue">{row.label}</p>
            <div className="grid gap-4 md:grid-cols-2">
              {row.cards.map(equipmentItem)}
            </div>
          </div>
        ))}
      </div>

      <div className="cw-dark relative mt-14 grid items-center gap-6 overflow-hidden rounded-[24px] px-6 py-8 sm:px-12 sm:py-11 min-[860px]:grid-cols-[1fr_auto]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[0.3em] right-[-0.04em] select-none text-[180px] font-extrabold leading-none tracking-[-0.06em] text-white/5"
        >
          clear
        </span>
        <div className="relative">
          <h3 className="text-[24px] font-[650] leading-[1.15] tracking-[-0.03em] text-white sm:text-[28px]">
            Straight answers.
            <br />
            Clear water.
          </h3>
          <p className="mt-2.5 text-[16px] text-white/75">
            Every week, on the same day, from a tech who knows your equipment.
          </p>
        </div>
        {/* Phones: the sticky bar covers this. */}
        <QuoteButton className="relative justify-self-start max-md:hidden min-[860px]:justify-self-end" />
      </div>
    </Container>
  </section>
);

// ── 4. The visit ──────────────────────────────────────────────────────────

const VISIT_STEPS: { left: Step[]; right: Step[] } = {
  left: [
    { title: 'Pump listened to and looked over', line: 'Bearing noise and seal leaks, checked weekly' },
    { title: 'Filter pressure recorded', line: 'On every report, so a slow climb shows' },
    { title: 'Heater, valves and unions checked', line: 'Weeps and corrosion flagged early' },
  ],
  right: [
    { title: 'Water chemistry tested and adjusted', line: 'Standard chemicals included in your rate' },
    { title: 'Surface skimmed, walls brushed, floor vacuumed', line: 'Both baskets cleared out' },
    { title: 'Photo report sent', line: 'Readings, what we added, and photos' },
  ],
};

// ── 5. Switching ──────────────────────────────────────────────────────────

const STEPS = [
  {
    title: 'Send us the basics',
    body: 'Call or text us, or fill in the form below. A couple of questions about the pool and its equipment, and you get a flat monthly price, usually the same day.',
  },
  {
    title: 'We set your day and take over',
    body: 'You get a weekly day and an assigned tech. We handle the switch from your old service with no gap, and rebalance the water if it has drifted.',
  },
  {
    title: 'A report lands every week',
    body: 'Same day each week, a familiar tech, and a photo report after every visit with the equipment check on it.',
  },
];

const Switching = () => (
  <section aria-labelledby="lg-switch-title" className={`cw-dark relative overflow-hidden ${sectionY}`}>
    <div aria-hidden="true" className="cw-dark-glow absolute inset-0" />
    <Container className="relative">
      <h2 id="lg-switch-title" className={`${h2} text-white`}>
        Switching pool service in Largo: three steps
      </h2>
      <p className={`${leadOnDark} max-w-[36rem]`}>
        Fed up with your current service, or just inherited a pool you&rsquo;d rather not babysit? One call starts it.
      </p>

      <ol className="mt-12 grid gap-5 min-[960px]:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-[20px] bg-white/[0.06] p-7 ring-1 ring-inset ring-white/10">
            <span
              aria-hidden="true"
              className="grid h-[38px] w-[38px] place-items-center rounded-full step-disc text-[16px] font-bold"
            >
              {i + 1}
            </span>
            <h3 className="mt-[18px] text-[19px] font-[650] leading-snug text-white">{step.title}</h3>
            <p className="mt-2 text-[15px] leading-[1.6] text-white/[0.72]">{step.body}</p>
          </li>
        ))}
      </ol>

      {/* Phones: the sticky bar covers these. */}
      <div className="mt-8 flex flex-wrap gap-3 max-md:hidden">
        <PhoneButton onDark />
        <QuoteButton />
      </div>
    </Container>
  </section>
);

// ── 6. Coverage ───────────────────────────────────────────────────────────

const chip = 'inline-flex rounded-full bg-sc-mist px-[13px] py-[7px] text-[14px] font-medium text-sc-navy ring-1 ring-sc-navy/10';

// Padding stretches the tap target to 44px; the negative margin keeps the line.
const areaLink = `-my-3 inline-block py-3 font-semibold text-sc-blue underline decoration-sc-blue/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-blue ${focusRing}`;

const Coverage = () => (
  <section aria-labelledby="lg-area-title" className={`bg-sc-mist ${sectionY}`}>
    <Container className="grid items-start gap-12 min-[960px]:grid-cols-[0.9fr_1.1fr] min-[960px]:gap-16">
      <div>
        <h2 id="lg-area-title" className={`${h2} text-sc-navy`}>
          Largo neighborhoods we serve, on a set day.
        </h2>
        <p className={lead}>
          Largo sits in the middle of our service area, so routes through it are short and service days hold.
        </p>
        <p className={`mt-[22px] text-[15px] leading-[1.6] ${muted}`}>
          Not a full list. If you have a pool in Largo, we almost certainly cover your street. Just over the city line?
          The same trucks run{' '}
          <Link to="/clearwater-fl/" className={areaLink}>
            pool service in Clearwater
          </Link>{' '}
          and{' '}
          <Link to="/seminole-fl/" className={areaLink}>
            pool cleaning in Seminole
          </Link>{' '}
          every week.
        </p>
      </div>

      <div className="rounded-[20px] bg-white px-[26px] py-6 shadow-[0_0_0_1px_rgba(36,58,85,0.08)]">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-sc-blue">Largo</h3>
          <p className={`text-[13px] ${muted}`}>{LARGO_AREAS.length} areas</p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {LARGO_AREAS.map((a) => (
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
        <p className={`mt-4 text-[13.5px] leading-[1.6] ${muted}`}>
          <span className="font-semibold text-sc-navy">ZIP codes:</span> {ZIPS.join(' · ')}
        </p>
      </div>
    </Container>
  </section>
);

// ── 7. FAQ ────────────────────────────────────────────────────────────────

const softLink =
  'text-sc-navy underline decoration-sc-navy/30 decoration-1 underline-offset-[3px] transition hover:decoration-sc-navy';

const Answer = ({ faq }: { faq: LargoFaq }) => {
  const at = faq.link ? faq.a.indexOf(faq.link.text) : -1;
  if (!faq.link || at < 0) return <>{faq.a}</>;
  return (
    <>
      {faq.a.slice(0, at)}
      <Link to={faq.link.to} className={softLink}>
        {faq.link.text}
      </Link>
      {faq.a.slice(at + faq.link.text.length)}
    </>
  );
};

const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="lg-faq-title" className={`bg-white ${sectionY}`}>
      <Container className="grid items-start gap-10 min-[960px]:grid-cols-[0.8fr_1.2fr] min-[960px]:gap-16">
        <div>
          <h2 id="lg-faq-title" className={`${h2} text-sc-navy`}>
            Largo pool service questions, answered.
          </h2>
          <div className="mt-7 rounded-[18px] bg-sc-mist p-[22px]">
            <p className="text-[16px] font-bold text-sc-navy">Want to ask about your equipment?</p>
            <p className={`mt-1 text-[14px] ${muted}`}>Call or text, {HOURS_SHORT}.</p>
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
          {largoFaqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={faq.q} className={`faq-item border-b border-sc-navy/10 ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`lg-faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`lg-faq-a-${i}`}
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
                      id={`lg-faq-a-${i}`}
                      role="region"
                      aria-labelledby={`lg-faq-q-${i}`}
                      className={`mb-5 max-w-[40rem] text-[15.5px] leading-[1.65] ${muted}`}
                    >
                      <Answer faq={faq} />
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

// ── 8. Quote ──────────────────────────────────────────────────────────────

// The same two questions, field names and values as the form this replaced,
// and the same source, so leads arrive exactly as before.
const EQUIPMENT_AGE = [
  { value: 'under-5', label: 'Under 5 years' },
  { value: '5-10', label: '5 to 10 years' },
  { value: 'over-10', label: 'Over 10 years' },
  { value: 'unsure', label: 'Not sure' },
];
const REASONS = [
  { value: 'switching', label: 'Switching from another service' },
  { value: 'first-time', label: 'First time hiring a service' },
  { value: 'catch-up', label: 'The pool needs catching up' },
  { value: 'new-home', label: 'Just moved in' },
];

const fieldLabel = `mb-1.5 mt-4 block text-[12px] font-semibold ${muted}`;
// 16px on phones so iOS doesn't zoom into the field on focus.
const inputClass =
  'h-[46px] w-full rounded-[10px] bg-white px-3.5 text-base text-sc-navy ring-1 ring-inset ring-sc-navy/15 transition outline-none focus:ring-2 focus:ring-sc-blue min-[960px]:text-[15px]';

const Select = ({ id, label, options }: { id: string; label: string; options: { value: string; label: string }[] }) => (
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

const QuoteSection = () => {
  const { submitted, setSubmitted, loading, error, turnstile, handleSubmit } = useQuoteFormSubmit('largo-quote-form');

  return (
    <section id="quote" aria-labelledby="lg-quote-title" className={`cw-dark scroll-mt-24 ${sectionY}`}>
      <Container className="grid items-center gap-12 min-[960px]:grid-cols-2 min-[960px]:gap-14">
        <div>
          <h2 id="lg-quote-title" className={`${h2} text-white`}>
            Largo pool service at one flat rate.
          </h2>
          <p className={`${leadOnDark} max-w-[36rem]`}>
            Tell us roughly how old the equipment is and why you&rsquo;re looking. You&rsquo;ll get one monthly number the
            same day.
          </p>
          <ul className="mt-6 grid gap-3">
            {[
              'Equipment checked on every visit',
              'Chemicals included in one flat monthly rate',
              'No contract, and no pressure to replace what still works',
            ].map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15.5px] leading-snug text-white/90">
                <Check aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0 text-sc-glacier" strokeWidth={2.5} />
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[14.5px] leading-[1.6] text-white/70">
            A photo of the equipment pad helps. Text it to{' '}
            <a
              href={SMS_HREF}
              className="-my-3 inline-block whitespace-nowrap py-3 font-bold text-white underline decoration-white/40 underline-offset-[3px] hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {PHONE_DISPLAY}
            </a>
            .
          </p>
        </div>

        {/* #quote-form: the phone bar scrolls here, and hides while it's on screen. */}
        <div
          id="quote-form"
          className="scroll-mt-24 rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.5)] sm:p-[30px]"
        >
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle aria-hidden="true" className="mx-auto h-12 w-12 text-[#0e9f57]" />
              <h3 className="mt-4 text-[20px] font-[650] text-sc-navy">Got it. We will be in touch today.</h3>
              <p className={`mt-2 text-[15px] leading-[1.6] ${muted}`}>
                We will come back with your flat weekly rate and an honest read on anything we would want to watch.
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

              <h3 className="text-[20px] font-[650] leading-tight text-sc-navy">Get my Largo price</h3>
              <p className={`mt-1 text-[14px] ${muted}`}>Four quick questions. No obligation.</p>

              <Select id="equipmentAge" label="Roughly how old is the pool equipment?" options={EQUIPMENT_AGE} />
              <Select id="reason" label="What has you looking?" options={REASONS} />

              <div className="grid gap-x-2.5 min-[960px]:grid-cols-2">
                <div>
                  <label htmlFor="quote-name" className={fieldLabel}>
                    Full name
                  </label>
                  <input id="quote-name" type="text" name="name" required autoComplete="name" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="quote-phone" className={fieldLabel}>
                    Phone
                  </label>
                  <input id="quote-phone" type="tel" name="phone" required autoComplete="tel" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="quote-zip" className={fieldLabel}>
                    ZIP code
                  </label>
                  <input
                    id="quote-zip"
                    type="text"
                    name="zip"
                    required
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={5}
                    autoComplete="postal-code"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="quote-email" className={fieldLabel}>
                    Email
                  </label>
                  <input id="quote-email" type="email" name="email" autoComplete="email" className={inputClass} />
                </div>
              </div>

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
              <p className="mt-3 text-[11.5px] leading-relaxed text-[#6b7280]">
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

// ── 9. Guides ─────────────────────────────────────────────────────────────

const GUIDES = [
  {
    to: '/pool-care/variable-speed-pumps/',
    title: 'Variable-speed pumps',
    line: "If your single-speed pump is on its way out, here's how the replacement pays for itself.",
  },
  {
    to: '/pool-care/pool-service-vs-diy/',
    title: 'Pool service vs. DIY',
    line: 'The math on doing it yourself versus handing it off: chemicals, time, and the cost of one mistake.',
  },
  {
    to: '/pool-care/cyanuric-acid/',
    title: 'Cyanuric acid & your chlorine',
    line: "Stabilizer climbs in inland pools until chlorine stops working. Here's how to keep it in line.",
  },
  {
    to: '/pool-care/green-pool/',
    title: 'How to clear a green pool',
    line: "Let it slip over a long weekend? Here's how a green pool gets back to blue.",
  },
];

const Guides = () => (
  <section aria-labelledby="lg-guides-title" className="bg-white py-[72px]">
    <Container>
      <h2 id="lg-guides-title" className="text-[24px] font-[650] leading-tight tracking-[-0.03em] text-sc-navy">
        Pool care answers for Largo homeowners
      </h2>
      <ul className="mt-7 grid gap-4 min-[960px]:grid-cols-4">
        {GUIDES.map((g) => (
          <li key={g.to}>
            <Link
              to={g.to}
              className="block h-full rounded-2xl p-5 shadow-[0_0_0_1px_rgba(36,58,85,0.08)] transition-shadow hover:shadow-[0_0_0_1px_rgba(38,118,182,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue"
            >
              <span className="block text-[15.5px] font-semibold text-sc-navy">{g.title}</span>
              <span className={`mt-1.5 block text-[13.5px] leading-snug ${muted}`}>{g.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

const LargoBelowFold = () => (
  <>
    <ReviewCard />
    <Equipment />
    <ClearwaterStandard
      title="What happens at every Largo pool visit"
      lead="The pool gets cleaned and the equipment gets checked. You get the report by email before the truck pulls away."
      reportAlt="Sample pool service report for a Largo pool on a phone, showing the visit time and water chemistry readings"
      titleId="lg-visit-title"
      steps={VISIT_STEPS}
      footnote="Every visit, one flat rate."
      splitOnTablet
      footerFromTablet
    />
    <Switching />
    <Coverage />
    <Faq />
    <QuoteSection />
    <Guides />
  </>
);

export default LargoBelowFold;
