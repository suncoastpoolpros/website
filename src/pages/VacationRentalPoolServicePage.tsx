import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Check, ChevronDown, ChevronRight, ChevronUp, Minus, Plus } from 'lucide-react';
import { SmartLink as Link } from '@/components/SmartLink';
import { Footer } from '@/components/Footer';
import { HomeHeroPhone } from '@/components/Hero';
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
import { h2, h2Dark, headerGap, sectionPad, sub, subDark } from '@/lib/designTokens';

/*
 * /services/vacation-rental-pool-service/, for hosts, property managers and
 * out-of-town owners of Airbnb, Vrbo and other short-term rental homes.
 *
 * Sections 1 to 8 are this page's own layouts (from the owner's approved
 * mockup). Sections 9 to 12 follow the commercial page's FAQ accordion, dark
 * quote section, area links and the shared "More from the same local team"
 * tiles. Every "Get a rental pool quote" (and the header and phone bar
 * buttons) scrolls to the form at #quote, which records the lead as a
 * vacation rental (service slug "vacation-rental", humanized in
 * functions/api/contact.ts) with the form's own three answers.
 *
 * Section backgrounds: hero mist, white, gray, white, gray, mist, white,
 * gray, then the FAQ white, the form dark, the areas white, the tiles gray.
 *
 * TODO(owner): the page has no photo of a rental pool of its own yet.
 */

const PATH = '/services/vacation-rental-pool-service/';
const URL_ = `https://suncoastpoolpros.com${PATH}`;
const TITLE = 'Guest-Ready Airbnb & Vacation Rental Pool Service | St. Pete';
const DESCRIPTION =
  'One bad pool day can cost your rental a 5-star review. Weekly or twice-weekly pool service in St. Petersburg, with photo proof of every visit. Get a quote.';
const CTA = 'Get a rental pool quote';

const hair = 'border-[rgba(36,58,85,0.14)]';
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const smallCaps = 'text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted';
const h3 = 'text-[16px] font-semibold leading-[1.35] text-ink';
const card =
  'rounded-[16px] border border-card-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03),0_12px_32px_-16px_rgba(36,58,85,0.18)]';
// The technician's note, in the phone and in the week of reports: pale blue
// box, navy text, one weight.
const techNote = 'rounded-[10px] border border-[#d6e6f5] bg-sc-mist font-normal text-ink';

// Plain green stroke check, no circle.
const Tick = ({ className = '' }: { className?: string }) => (
  <Check
    aria-hidden="true"
    className={`h-[18px] w-[18px] shrink-0 text-[oklch(0.62_0.16_162)] ${className}`}
    strokeWidth={2.5}
  />
);

// The button pair: "Get a rental pool quote" (to the form) and the white
// call button with a hairline border. Phones: stacked full width.
const callButton = `btn-white border-[rgba(36,58,85,0.18)] ${focusRing} max-sm:w-full`;
const Buttons = ({ className = '', heroId }: { className?: string; heroId?: string }) => (
  <div className={`flex flex-col gap-3 sm:flex-row sm:gap-4 ${className}`}>
    <div id={heroId} className="scroll-mt-24 max-sm:w-full">
      <QuoteLink label={CTA} className="max-sm:w-full" />
    </div>
    <a href={PHONE_HREF} className={callButton}>
      Call {PHONE_DISPLAY}
    </a>
  </div>
);

const SectionHead = ({ id, title, lead, center = false }: { id: string; title: string; lead?: string; center?: boolean }) => (
  <div className={center ? 'mx-auto max-w-[860px] text-center' : 'max-w-[700px]'}>
    <h2 id={id} className={h2}>
      {title}
    </h2>
    {lead && <p className={sub}>{lead}</p>}
  </div>
);

// ── 1. Hero (mist) ────────────────────────────────────────────────────────

const REPORT_SRC = '/pool-service-report-st-petersburg.webp';
const REPORT_ALT =
  'Sample pool service report for a vacation rental pool in St. Pete Beach, FL, with a technician note, water test results and photos';
const REPORT_DATE = { long: 'Sandpiper Cottage, December 3, 2026', short: 'Dec 3' };
const SCROLL_ID = 'vr-report-scroll';

// The homepage's report picture (800 x 4562), made a rental's: cut at row
// 735, between the "Serviced by Alex" row (ends at 712) and "Water
// Chemistry" (starts at 828), with the technician's note in the cut, and the
// rental's name over "Your Name Here" and its address (rows 495 to 625, x 100
// to 700). Sizes on the picture are in cqw (hundredths of its width), so they
// stay on it at any scale. The overlays are aria-hidden: the alt says it all.
const ReportContent = () => (
  <div className="[container-type:inline-size]">
    <div className="relative aspect-[800/735] overflow-hidden">
      <img src={REPORT_SRC} alt={REPORT_ALT} width={800} height={4562} loading="lazy" decoding="async" className="block h-auto w-full" />
      {/* TODO(owner): "Sandpiper Cottage" is an invented placeholder name. */}
      <div
        aria-hidden="true"
        className="absolute left-[12.5%] right-[12.5%] top-[67.35%] flex h-[17.69%] flex-col items-center bg-white pt-[2.1cqw] text-center"
      >
        <p className="whitespace-nowrap text-[length:5.6cqw] font-bold leading-[1.12] tracking-[-0.01em] text-[#111]">
          Sandpiper Cottage
        </p>
        <p className="mt-[2.4cqw] whitespace-nowrap text-[length:3.7cqw] leading-[1.12] text-[#6b6b6b]">
          Vacation rental · St. Pete Beach, FL
        </p>
      </div>
    </div>
    <div aria-hidden="true" className="vr-report-gap px-[8.75%] pt-[1.2cqw]">
      <div className={`${techNote} px-3 py-2.5`}>
        <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-sc-blue">Note from Alex</p>
        <p className="mt-1 text-[11px] leading-[1.45]">
          Skimmer basket was busted. We replaced it with a new one on this visit.
        </p>
      </div>
    </div>
    <div className="aspect-[800/3827] overflow-hidden">
      <img
        src={REPORT_SRC}
        alt=""
        width={800}
        height={4562}
        loading="lazy"
        decoding="async"
        className="-mt-[91.875%] block h-auto w-full"
      />
    </div>
  </div>
);

// The phone, scaled as one box (.vr-phone in index.css: 0.8 below 1024px,
// from the window height above). With a mouse the report scrolls in place
// (wheel, overscroll contained, scrollbar hidden, keyboard on focus). On
// touch screens and below 1024px the phone takes no touch at all, so a swipe
// on it scrolls the page, and the report scrolls only from the handle beside
// it: drag the thumb, or tap the track to jump there. The thumb follows the
// report however it scrolls.
const ReportPhone = () => {
  const [gmailScrolled, setGmailScrolled] = useState(false);
  const [now, setNow] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const grab = useRef<number | null>(null);

  useEffect(() => {
    const body = bodyRef.current;
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (!body || !rail || !thumb) return;
    const sync = () => {
      const max = body.scrollHeight - body.clientHeight;
      const r = max > 0 ? Math.min(1, body.scrollTop / max) : 0;
      thumb.style.transform = `translateY(${Math.round(r * (rail.clientHeight - thumb.offsetHeight))}px)`;
      setNow(Math.round(r * 100));
    };
    sync();
    body.addEventListener('scroll', sync, { passive: true });
    const imgs = [...body.querySelectorAll('img')];
    imgs.forEach((img) => img.addEventListener('load', sync));
    const ro = new ResizeObserver(sync);
    ro.observe(body);
    ro.observe(rail);
    return () => {
      body.removeEventListener('scroll', sync);
      imgs.forEach((img) => img.removeEventListener('load', sync));
      ro.disconnect();
    };
  }, []);

  const max = () => {
    const body = bodyRef.current;
    return body ? body.scrollHeight - body.clientHeight : 0;
  };
  const scrollTo = (top: number) => {
    const body = bodyRef.current;
    if (body) body.scrollTop = Math.max(0, Math.min(max(), top));
  };
  // The report's position for a pointer at clientY, holding the thumb at the
  // point it was grabbed.
  const follow = (clientY: number) => {
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (!rail || !thumb || grab.current === null) return;
    const box = rail.getBoundingClientRect();
    const travel = box.height - thumb.offsetHeight;
    if (travel > 0) scrollTo(((clientY - box.top - grab.current) / travel) * max());
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const thumb = thumbRef.current;
    if (!thumb) return;
    const t = thumb.getBoundingClientRect();
    // On the thumb: hold it where it was grabbed. On the track: centre it
    // under the finger, which jumps the report there.
    grab.current = e.clientY >= t.top && e.clientY <= t.bottom ? e.clientY - t.top : t.height / 2;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('is-dragging');
    e.preventDefault();
    follow(e.clientY);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => follow(e.clientY);
  const release = (e: PointerEvent<HTMLDivElement>) => {
    grab.current = null;
    e.currentTarget.classList.remove('is-dragging');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const body = bodyRef.current;
    if (!body) return;
    const page = body.clientHeight * 0.9;
    const step: Record<string, number> = {
      ArrowDown: 60,
      ArrowRight: 60,
      ArrowUp: -60,
      ArrowLeft: -60,
      PageDown: page,
      PageUp: -page,
    };
    if (e.key === 'Home') scrollTo(0);
    else if (e.key === 'End') scrollTo(max());
    else if (e.key in step) scrollTo(body.scrollTop + step[e.key]);
    else return;
    e.preventDefault();
  };

  return (
    <div className="flex flex-col items-center" data-nosnippet="">
      <div className="vr-phone flex items-center justify-center gap-[14px]">
        <div className="vr-phone-box">
          <div className="vr-phone-scale">
            <HomeHeroPhone
              clock="9:48"
              gmailScrolled={gmailScrolled}
              setGmailScrolled={setGmailScrolled}
              interactive
              containScroll
              annotation={false}
              shadow="light"
              reportDate={REPORT_DATE}
              reportContent={<ReportContent />}
              scrollBodyRef={bodyRef}
              scrollBodyId={SCROLL_ID}
            />
          </div>
        </div>
        <div
          ref={railRef}
          role="scrollbar"
          tabIndex={0}
          aria-label="Scroll the sample report"
          aria-controls={SCROLL_ID}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={now}
          className="vr-rail"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onKeyDown={onKeyDown}
        >
          <span ref={thumbRef} aria-hidden="true" className="vr-thumb">
            <ChevronUp className="-mb-0.5 h-4 w-4" strokeWidth={2.5} />
            <ChevronDown className="-mt-0.5 h-4 w-4" strokeWidth={2.5} />
          </span>
        </div>
      </div>
      <p className="vr-railhint mt-[14px] text-center text-[13px] text-ink-muted">Drag the handle to scroll the report</p>
    </div>
  );
};

const FLOW = ['Inventory first', 'Weekly or twice weekly', 'Damage documented', 'Emergency call-outs'];

// Desktop: exactly one screen under the 64px header, the text left and the
// phone right, both centred. Below 1024px the phone follows the text.
const Hero = () => (
  <section className="bg-sc-mist pb-[72px] pt-8 lg:flex lg:min-h-[calc(100dvh-64px)] lg:items-center lg:py-7">
    <Container className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-[72px]">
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
              Vacation rental pool service
            </li>
          </ol>
        </nav>
        {/* Three lines from 640px, with real spaces between them in the
            text. Phones: one balanced paragraph, since a full line is
            wider than a phone at 32px. */}
        <h1 className="mt-[18px] text-balance text-[clamp(32px,3.7vw,50px)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
          <span className="sm:block">Airbnb and vacation</span> <span className="sm:block">rental pool service</span>{' '}
          <span className="sm:block">in St. Petersburg, FL</span>
        </h1>
        {/* text-balance! (important): the unlayered `.landing-canvas p { text-wrap: pretty }`
            in index.css beats a plain utility, so without the ! this stays pretty. */}
        <p className="mt-4 max-w-[36rem] text-balance! text-[18px] leading-[1.6] text-ink-muted">
          Hire the wrong pool company and your guests find the problem before you do. We keep rental pools guest-ready
          once or twice a week, with photo proof of every visit.
        </p>
        {/* #get-price: the phone bar appears once this scrolls away. */}
        <Buttons className="mt-7 lg:mt-8" heroId="get-price" />
        <ol className="mt-9 grid gap-x-7 gap-y-2.5 text-[14px] font-semibold text-ink min-[460px]:grid-cols-[repeat(2,max-content)]">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-ink text-[12px] text-white"
              >
                {i + 1}
              </span>
              {f}
            </li>
          ))}
        </ol>
      </div>
      <ReportPhone />
    </Container>
  </section>
);

// ── 2. Reviews (white) ────────────────────────────────────────────────────

const COMPARE = {
  backyard: [
    'The same family swims in it all year.',
    'The owner sees the water every day.',
    'If a valve gets turned, someone knows who did it.',
    'A cloudy afternoon is an annoyance.',
  ],
  rental: [
    'A new group arrives every few days.',
    'The owner may be hours away.',
    'Guests move things, and nobody mentions it.',
    'A cloudy afternoon ends up in a review.',
  ],
};

const WHY = [
  {
    title: 'The same routine at every visit.',
    body: 'Every visit follows the same five steps, so the pool your Friday guests find is as good as the one your last guests found.',
  },
  {
    title: 'Set days, built around your bookings.',
    body: 'Weekly or twice weekly, on days chosen so the pool is ready before guests arrive.',
  },
  {
    title: 'Proof, every time.',
    body: 'A GPS-verified, time-stamped photo report after every visit, so you can see the work was done.',
  },
];

// Three columns, each hanging from a 2px navy rule (sections 2 and 7).
const RuleColumns = ({ items, className = '' }: { items: { title: string; body: string }[]; className?: string }) => (
  <ul className={`grid gap-7 md:grid-cols-3 md:gap-10 ${className}`}>
    {items.map((w) => (
      <li key={w.title} className="border-t-2 border-ink pt-4">
        <h3 className={h3}>{w.title}</h3>
        <p className="mt-2 text-[15px] leading-[1.55] text-ink-muted">{w.body}</p>
      </li>
    ))}
  </ul>
);

const Reviews = () => (
  <section aria-labelledby="vr-reviews-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-[72px]">
        <div>
          <h2 id="vr-reviews-title" className={h2}>
            One bad pool day can cost your vacation rental a five-star review.
          </h2>
          <p className={sub}>
            Guests don't review the pool company. They review you. A pool that's green, cloudy or closed when
            they arrive goes into your listing's reviews, and it stays there. That's why rental pool service
            isn't something to hand to just any company. It takes the same high-quality work at every visit, every
            week.
          </p>
        </div>
        {/* Decorative: an illustration of a rating, not a review. */}
        <div aria-hidden="true" className={`${card} p-7 text-center`}>
          <p className="text-[44px] leading-none tracking-[4px] text-[#F5A524]">
            ★★★★<span className="text-[rgba(36,58,85,0.14)]">★</span>
          </p>
          <p className="mt-4 text-[17px] font-semibold leading-[1.35] text-ink">
            Guests rate the stay, not the pool company.
          </p>
          <p className="mt-2 text-[14.5px] leading-[1.55] text-ink-muted">
            The pool is one of the first things they look at, and the first thing they mention.
          </p>
        </div>
      </div>

      <div className={`mt-10 grid overflow-hidden rounded-[16px] border md:grid-cols-2 ${hair}`}>
        <div className="bg-surface-alt px-7 py-[26px]">
          <h3 className={h3}>A backyard pool</h3>
          <ul className="mt-3">
            {COMPARE.backyard.map((l) => (
              <li key={l} className="border-t border-[rgba(36,58,85,0.1)] py-3 text-[15.5px] leading-[1.45] text-ink-muted">
                {l}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-ink px-7 py-[26px]">
          <h3 className="text-[16px] font-semibold leading-[1.35] text-white">A rental pool</h3>
          <ul className="mt-3">
            {COMPARE.rental.map((l) => (
              <li key={l} className="border-t border-white/[0.16] py-3 text-[15.5px] leading-[1.45] text-white/[0.92]">
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <RuleColumns items={WHY} className="mt-12" />
    </Container>
  </section>
);

// ── 3. Emergency service (gray) ───────────────────────────────────────────

// TODO(owner): emergency response time, after-hours availability and
// emergency pricing are not decided. The copy below promises none of the
// three; fill them in here once they are.
const INCIDENTS = [
  {
    title: 'Poop or vomit in the pool.',
    body: 'We remove it, raise the chlorine to the level the CDC sets for that kind of accident, and hold it there for the required time. A diarrhea accident takes much longer to clear than a solid one, and we tell you that up front.',
  },
  {
    title: 'Broken glass in or around the pool.',
    body: 'Glass is almost invisible underwater. We tell you plainly what it will take before anyone swims again.',
  },
  {
    title: 'Green or cloudy water mid-stay.',
    body: 'After a big group or a storm, we test, treat and tell you when the water is ready.',
  },
  {
    title: 'Equipment that stopped running.',
    body: 'We find out why, photograph it, and quote any repair before the work starts.',
  },
];
const EMERGENCY_STEPS = [
  { title: 'Close the pool.', body: 'Ask your guests to stay out, then call or text us.' },
  { title: 'We treat and document.', body: 'What happened and what we did goes in a report with photos.' },
  { title: 'You get the all-clear.', body: 'We tell you when the pool is safe to reopen, so you can tell your guests.' },
];

const Emergency = () => (
  <section aria-labelledby="vr-emergency-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[72px]">
        <div>
          <SectionHead
            id="vr-emergency-title"
            title="Emergency pool service for vacation rentals, when a guest has an accident."
            lead="Poop in the pool, broken glass, water that turns green in the middle of a stay. On a rental these can't wait for the next regular visit, because the guests are still there. Call or text, and we'll tell you when we can be there and what it takes to make the pool safe again."
          />
          <a
            href={PHONE_HREF}
            className={`mt-[26px] inline-flex items-center gap-3 rounded-[12px] bg-ink px-[18px] py-[14px] text-[15px] leading-[1.35] text-white transition-colors hover:bg-ink/90 ${focusRing}`}
          >
            <span aria-hidden="true" className="vr-dot ml-1" />
            <span>
              Pool emergency? Call or text{' '}
              <b className="whitespace-nowrap text-[19px] font-semibold">{PHONE_DISPLAY}</b>
            </span>
          </a>
        </div>
        <div className={card}>
          <p className={`rounded-t-[16px] border-b bg-surface-alt px-[22px] py-3.5 ${smallCaps} ${hair}`}>
            What we get called for
          </p>
          <ul>
            {INCIDENTS.map((x) => (
              <li key={x.title} className="border-b border-[rgba(36,58,85,0.08)] px-[22px] py-[18px] last:border-b-0">
                <h3 className={h3}>{x.title}</h3>
                <p className="mt-[5px] text-[14.5px] leading-[1.55] text-ink-muted">{x.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ol className="mt-11 grid gap-3.5 min-[800px]:grid-cols-3">
        {EMERGENCY_STEPS.map((s, i) => (
          <li
            key={s.title}
            className={`flex gap-3 rounded-[12px] border bg-white px-[18px] py-4 text-[15px] leading-[1.5] ${hair}`}
          >
            <span
              aria-hidden="true"
              className="mt-px grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-ink text-[12px] font-semibold text-white"
            >
              {i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="inline font-semibold text-ink">{s.title}</h3> <p className="inline text-ink-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

// ── 4. Start-up inventory (white) ─────────────────────────────────────────

const INVENTORY = [
  {
    title: 'Equipment we list.',
    line: 'Each item with its condition and a photo.',
    chips: ['Pump', 'Filter', 'Heater', 'Salt system', 'Pool cleaner', 'Automation', 'Valves', 'Timer'],
  },
  {
    title: 'Property we photograph.',
    line: 'As we found it, before any guest of yours is in question.',
    chips: ['Pool surface', 'Tile and waterline', 'Deck', 'Pool lights', 'Spa', 'Equipment pad'],
  },
];

const Inventory = () => (
  <section aria-labelledby="vr-inventory-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="vr-inventory-title"
        title="We inventory your pool equipment and property before service starts."
        lead="On a rental, nobody can say when something broke unless someone wrote down how it looked first. Before the first regular visit we go through the pool, the equipment and the area around it, and send you the record."
      />
      <div className="mt-10 grid gap-5 min-[900px]:grid-cols-2">
        {INVENTORY.map((b) => (
          <div key={b.title} className={`${card} px-[26px] py-6`}>
            <h3 className={h3}>{b.title}</h3>
            <p className="mt-1 text-[14.5px] leading-[1.55] text-ink-muted">{b.line}</p>
            <ul className="mt-[18px] flex flex-wrap gap-2">
              {b.chips.map((c) => (
                <li
                  key={c}
                  className="rounded-full border border-card-line bg-sc-mist px-3 py-[7px] text-[14px] font-medium leading-tight text-ink"
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-5 grid items-center gap-[18px] rounded-[16px] bg-ink px-7 py-[26px] text-white min-[900px]:grid-cols-[auto_1fr] min-[900px]:gap-7">
        <p className="max-w-[17rem] text-[19px] font-semibold leading-[1.25]">Existing damage goes on record from day one.</p>
        <p className="text-[15.5px] leading-[1.55] text-white/[0.85]">
          Cracks, stains, leaks and worn parts are written down and photographed, so there's no question later about
          what was already there. At every later visit, anything new is checked against the inventory.
        </p>
      </div>
    </Container>
  </section>
);

// ── 5. Guest damage (gray) ────────────────────────────────────────────────

const DAMAGE_POINTS = [
  'Anything damaged, missing or moved, with photos',
  'Chlorine, pH and the other readings we take',
  'Every chemical added, and how much',
  'Photos of how we left the pool',
];
const WEEK_OF_REPORTS = [
  { day: 'Fri, Dec 4 · before arrivals', time: '7:51 AM', cl: '4.0', ph: '7.4', photos: 4 },
  {
    day: 'Mon, Dec 7 · after the weekend',
    time: '7:40 AM',
    cl: '2.0',
    ph: '7.6',
    photos: 7,
    note: 'Found: heater left on, and the cleaner out of the pool on the deck. Photographed, then reset.',
  },
  { day: 'Fri, Dec 11 · before arrivals', time: '7:45 AM', cl: '4.0', ph: '7.5', photos: 4 },
];

// Desktop: the text left, a week of example reports right, on a thin line.
// data-nosnippet: an example, not a record.
const GuestDamage = () => (
  <section aria-labelledby="vr-damage-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container className="grid items-start gap-11 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[72px]">
      <div>
        <SectionHead
          id="vr-damage-title"
          title="Guest damage at your rental pool, documented with photos at every visit."
          lead="Guests pull cleaners out, turn valves and leave things in the water. We photograph what we find before we fix it, and it goes into a report you receive the same day."
        />
        <ul className="mt-6 grid gap-2.5">
          {DAMAGE_POINTS.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-ink-muted">
              <Tick className="mt-0.5" />
              {p}
            </li>
          ))}
        </ul>
        <Buttons className="mt-7" />
      </div>
      <figure data-nosnippet="">
        <figcaption className={`mb-4 ${smallCaps}`}>Example · one week of reports</figcaption>
        <ol className="vr-feed">
          {WEEK_OF_REPORTS.map((r) => (
            <li key={r.day} className={r.note ? 'is-flag' : undefined}>
              <div className={`${card} px-[18px] py-4`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <p className="text-[15px] font-semibold text-ink">{r.day}</p>
                  <p className="text-[13px] text-ink-muted">{r.time}</p>
                </div>
                <p className="mt-2 text-[13.5px] text-ink-muted">
                  Chlorine <b className="font-semibold text-ink">{r.cl}</b> · pH <b className="font-semibold text-ink">{r.ph}</b>{' '}
                  · {r.photos} photos
                </p>
                {r.note ? (
                  <p className={`mt-2.5 px-3 py-2.5 text-[14px] leading-[1.5] ${techNote}`}>{r.note}</p>
                ) : (
                  <p className="vr-ok mt-2.5 text-[14px] font-medium">Nothing to report. Pool ready.</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </figure>
    </Container>
  </section>
);

// ── 6. How often (mist) ───────────────────────────────────────────────────

type Plan = 'weekly' | 'twice';
const PLANS: { id: Plan; figure: string; title: string; body: string }[] = [
  {
    id: 'twice',
    figure: '2×',
    title: 'Booked most weeks.',
    body: 'What most higher-volume rental pools need: one visit to recover the pool after the weekend, and one to get it ready before the next arrivals.',
  },
  {
    id: 'weekly',
    figure: '1×',
    title: 'Lighter bookings.',
    body: 'Fits rentals with gaps between guests, longer stays or a slow season. One visit on a set day each week keeps the water ready.',
  },
];
const TOGGLE: { id: Plan; label: string }[] = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'twice', label: 'Twice weekly' },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_COL = ['col-start-1', 'col-start-2', 'col-start-3', 'col-start-4', 'col-start-5', 'col-start-6', 'col-start-7'];
// Guest bars and visits for each plan, by grid column.
const WEEK: Record<Plan, { bars: { label: string; col: string; out?: boolean }[]; visits: { label: string; col: string }[] }> = {
  twice: {
    bars: [
      { label: 'Checkout', col: 'col-[1/2]', out: true },
      { label: 'Midweek guests', col: 'col-[2/5]' },
      { label: 'Weekend guests', col: 'col-[5/8]' },
    ],
    visits: [
      { label: 'Recovery visit', col: 'col-start-1' },
      { label: 'Prep visit', col: 'col-start-5' },
    ],
  },
  weekly: {
    bars: [
      { label: 'Checkout', col: 'col-[1/2]', out: true },
      { label: 'Weekend guests', col: 'col-[5/8]' },
    ],
    visits: [{ label: 'Weekly visit', col: 'col-start-4' }],
  },
};

// Both plans' text is always there; the one not picked is dimmed, never
// hidden. The example week under them follows the toggle (decorative: the
// plan text says the same).
const HowOften = () => {
  const [plan, setPlan] = useState<Plan>('twice');
  const week = WEEK[plan];
  return (
    <section aria-labelledby="vr-often-title" className={`bg-sc-mist ${sectionPad}`}>
      <Container>
        <SectionHead
          id="vr-often-title"
          title="How often should an Airbnb or vacation rental pool be serviced?"
          lead="It comes down to how often the home is booked. Some rentals do fine on a weekly visit. Most busy ones need two."
        />
        <div role="group" aria-label="Visit plan" className={`mt-8 inline-flex rounded-[12px] border bg-white p-1 ${hair}`}>
          {TOGGLE.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={plan === t.id}
              onClick={() => setPlan(t.id)}
              className={`rounded-[9px] px-[18px] py-2.5 text-[15px] font-semibold transition-colors ${focusRing} ${
                plan === t.id ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* The plan not picked is dimmed by colour, not opacity: the
            figure goes from brand blue to the faint ink (3.1:1, enough for
            40px type) and the title from ink to muted ink (5:1). Half
            opacity would take every line of it under 4.5:1 (2:1 for the
            description). */}
        <div className={`${card} mt-5 px-5 pb-[26px] pt-6 sm:px-[26px]`}>
          {PLANS.map((p, i) => {
            const on = plan === p.id;
            return (
              <div
                key={p.id}
                className={`flex flex-wrap items-baseline gap-x-[18px] gap-y-2 ${
                  i > 0 ? 'mt-[18px] border-t border-card-line pt-[18px]' : ''
                }`}
              >
                <p
                  className={`shrink-0 text-[40px] font-semibold leading-none tracking-[-0.03em] transition-colors duration-150 sm:min-w-[92px] ${
                    on ? 'text-brand' : 'text-ink-faint'
                  }`}
                >
                  {p.figure}
                  <span className="ml-[3px] text-[14px] font-medium tracking-normal text-ink-muted"> a week</span>
                </p>
                <div className="min-w-[15rem] flex-1">
                  <h3
                    className={`text-[16px] font-semibold leading-[1.35] transition-colors duration-150 ${
                      on ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {p.title}
                  </h3>
                  <p className="mt-1 text-[15px] leading-[1.55] text-ink-muted">{p.body}</p>
                </div>
              </div>
            );
          })}

          <div aria-hidden="true" className={`mt-[26px] grid grid-cols-7 gap-y-2.5 border-t pt-4 ${hair}`}>
            {DAYS.map((d, i) => (
              <p
                key={d}
                className={`row-start-1 ${DAY_COL[i]} text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted sm:text-[12px]`}
              >
                {d}
              </p>
            ))}
            {/* Bar text in sc-azure-dark (4.75:1 on the 12% tint; sc-blue
                is 4.2:1). The one-day checkout bar is too narrow for its
                word on phones: "Out" there, centred. */}
            {week.bars.map((b) => (
              <p
                key={b.label}
                className={`row-start-2 ${b.col} mx-[3px] flex h-[34px] items-center overflow-hidden whitespace-nowrap rounded-[8px] text-[11px] font-semibold text-sc-azure-dark md:px-3 md:text-[13px] ${
                  b.out ? 'vr-bar-out max-sm:justify-center max-sm:px-1 sm:px-1.5' : 'vr-bar px-2'
                }`}
              >
                {b.out ? (
                  <>
                    <span className="sm:hidden">Out</span>
                    <span className="max-sm:hidden">{b.label}</span>
                  </>
                ) : (
                  b.label
                )}
              </p>
            ))}
            {week.visits.map((v) => (
              <div
                key={v.label}
                className={`row-start-3 ${v.col} justify-self-center text-center text-[12px] font-semibold leading-[1.3] text-ink sm:text-[12.5px]`}
              >
                <span className="vr-visit-dot mx-auto mb-1.5 grid h-[34px] w-[34px] place-items-center rounded-full text-white">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                {v.label}
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13px] leading-[1.5] text-ink-muted">
            Example week. Your visit days are set around how your rental is booked.
          </p>
        </div>

        <p className="mt-6 max-w-[780px] text-[15px] leading-[1.55] text-ink-muted">
          On the beaches, full calendars and salt air tend to push a pool toward two visits a week. We look at how your
          rental is booked before we quote.
        </p>
      </Container>
    </section>
  );
};

// ── 7. Who it's for (white) ───────────────────────────────────────────────

const WHO = [
  {
    title: 'Hosts who manage their own rental.',
    body: 'One company that looks after the water and tells you what each group left behind.',
  },
  {
    // TODO(owner): confirm rental reports can go to a property manager (and
    // be forwarded to each owner), as this says.
    title: 'Property managers with several rentals.',
    body: 'One point of contact, and a separate dated report for each property that you can forward to its owner.',
  },
  {
    title: 'Owners who live out of town.',
    body: 'Photos after every visit, and anything damaged flagged the same day, so you hear it from us first.',
  },
];

// sc-blue, the links colour (4.8:1 on white; the brand blue is 4.1:1).
const textLink = `font-semibold text-sc-blue underline decoration-sc-blue/30 underline-offset-[3px] hover:decoration-sc-blue ${focusRing}`;

const WhoItsFor = () => (
  <section aria-labelledby="vr-who-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="vr-who-title"
        title="Pool service for Airbnb, Vrbo and short-term rental homes."
        lead="Whether you run one rental or look after a dozen, the service is built around someone who isn't at the pool."
      />
      <RuleColumns items={WHO} className={headerGap} />
      <p className="mt-10 text-[15px] leading-[1.6] text-ink-muted">
        Managing a hotel, condo or apartment pool? See{' '}
        <Link to="/services/commercial-pool-service/" className={textLink}>
          commercial pool service
        </Link>
        . For a home you live in, see{' '}
        <Link to="/services/weekly-pool-service/" className={textLink}>
          weekly pool service
        </Link>
        .
      </p>
    </Container>
  </section>
);

// ── 8. Every visit (gray) ─────────────────────────────────────────────────

const RUN = [
  {
    title: 'Look first.',
    body: 'We photograph how the last guests left the pool and equipment before we touch anything.',
  },
  { title: 'Clean.', body: 'Surface skimmed, walls and waterline brushed, pool vacuumed, baskets emptied.' },
  { title: 'Test and balance.', body: 'A full water test, dosed for heavy guest use. Salt or chlorine.' },
  {
    title: 'Check and reset.',
    body: 'Pump, filter and heater checked. Valves and settings put back where they belong.',
  },
  { title: 'Report.', body: 'Readings, chemicals and photos, sent before we leave the driveway.' },
];

// From 900px: five across, a thin line joining the circles. Below: stacked.
const EveryVisit = () => (
  <section aria-labelledby="vr-visit-title" className={`bg-surface-alt ${sectionPad}`}>
    <Container>
      <SectionHead
        id="vr-visit-title"
        title="What vacation rental pool cleaning and maintenance covers at every visit."
        lead="The same careful routine as our weekly service, in an order built for rentals: we look before we clean."
      />
      <ol className="mt-11 grid gap-7 min-[900px]:grid-cols-5 min-[900px]:gap-0">
        {RUN.map((s, i) => (
          <li key={s.title} className="relative pr-[22px]">
            {i < RUN.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-9 right-0 top-[17px] hidden h-[1.5px] bg-[rgba(36,58,85,0.25)] min-[900px]:block"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-[1] grid h-9 w-9 place-items-center rounded-full border-[1.5px] border-ink text-[15px] font-semibold ${
                i === 0 ? 'bg-ink text-white' : 'bg-white text-ink'
              }`}
            >
              {i + 1}
            </span>
            <h3 className={`mt-4 ${h3}`}>{s.title}</h3>
            <p className="mt-1.5 text-[14.5px] leading-[1.55] text-ink-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

// ── 9. FAQ (white) ────────────────────────────────────────────────────────

// Word for word from the owner's brief; the FAQPage data reads this list.
const FAQS = [
  {
    q: 'Do you service Airbnb and Vrbo pools?',
    a: 'Yes. We service pools at Airbnb, Vrbo and other short-term rental homes across St. Petersburg and Pinellas County, for owners and for property managers.',
  },
  {
    q: 'How often does a vacation rental pool need service?',
    a: 'Some rentals with lighter bookings do fine on one visit a week. Most higher-volume pools need two. We look at how the home is booked before we quote.',
  },
  {
    q: 'What is the start-up inventory?',
    a: 'Before regular service starts, we list the pool equipment and the property around the pool, with photos and the condition of each item. Anything already damaged is written down, so there is a record of how things were on day one.',
  },
  {
    q: 'What happens if a guest damages something?',
    a: "We photograph it before we touch it, note it in that day's report and tell you the same day. You have a dated record to work from.",
  },
  {
    q: 'How much does vacation rental pool service cost?',
    a: "It depends on the pool, whether there's a spa, and whether we visit once or twice a week. You get one monthly figure in writing before anything starts.",
  },
  {
    q: 'What do I get after each visit?',
    a: 'A report with the readings, the chemicals added and photos, GPS-verified and time-stamped at your property.',
  },
  {
    q: 'Does anyone need to be at the property?',
    a: 'No. We need access to the pool and the equipment, and nobody has to be home.',
  },
  {
    q: 'What if a guest has an accident in the pool?',
    a: 'Ask your guests to stay out of the water and call or text us. For poop or vomit we remove it, raise the chlorine to the level the CDC sets for that kind of accident and hold it for the required time. We tell you when the pool is safe to reopen, and it all goes in a report.',
  },
];

// The commercial page's accordion. Every answer ships in the prerendered
// HTML: closed panels collapse to zero height (.faq-answer), never unmount.
const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <section aria-labelledby="vr-faq-title" className={`bg-white ${sectionPad}`}>
      <Container>
        <SectionHead center id="vr-faq-title" title="Airbnb and vacation rental pool service questions, answered." />
        <div className={`${headerGap} mx-auto max-w-[860px] border-t ${hair}`}>
          {FAQS.map((f, i) => {
            const isOpen = openIndex === i;
            const Icon = isOpen ? Minus : Plus;
            return (
              <div key={f.q} className={`faq-item border-b ${hair} ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`vr-faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`vr-faq-a-${i}`}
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
                      id={`vr-faq-a-${i}`}
                      role="region"
                      aria-labelledby={`vr-faq-q-${i}`}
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

// ── 10. Quote form (dark) ─────────────────────────────────────────────────

const QUOTE_POINTS = [
  'Equipment and property inventoried',
  'Weekly or twice-weekly visits',
  'Damage documented with photos',
  'One point of contact',
];

// The service pages' form card with the rental's three questions (the
// first sized to its labels), the property address in place of the ZIP and
// a required email. Sent as a vacation rental lead: contact.ts turns the
// slug and these field names into the email's labels.
const FORM: ServiceQuoteCardProps = {
  source: 'vacation-rental-form',
  service: 'vacation-rental',
  formTitle: 'Your rental pool quote',
  segments: [
    {
      name: 'rentalType',
      label: 'What kind of rental?',
      options: [
        { value: 'House', label: 'House' },
        { value: 'Condo', label: 'Condo' },
        { value: 'Duplex', label: 'Duplex' },
        { value: 'Several', label: 'Several' },
        { value: 'Other', label: 'Other' },
      ],
      missingText: 'Choose one, or Other.',
      layout: 'wrap',
    },
    {
      name: 'poolOrSpa',
      label: 'Pool, spa or both?',
      options: [
        { value: 'Pool', label: 'Pool' },
        { value: 'Spa', label: 'Spa' },
        { value: 'Both', label: 'Both' },
      ],
      missingText: 'Choose one.',
    },
    {
      name: 'bookings',
      label: 'How often is it booked?',
      options: [
        { value: 'Most weeks', label: 'Most weeks' },
        { value: 'Some weeks', label: 'Some weeks' },
        { value: 'Seasonal', label: 'Seasonal' },
        { value: 'Not sure', label: 'Not sure' },
      ],
      missingText: 'Choose one, or Not sure.',
    },
  ],
  address: { label: 'Property address', placeholder: 'Street address, city' },
  email: { label: 'Email', required: true },
  submitLabel: 'Get my rental pool quote',
  successTitle: "Got it. We'll be in touch.",
  successBody: "We'll look at how your rental is booked and get back to you the same day.",
};

// #quote: every "Get a rental pool quote" lands here. #quote-form: the phone
// bar scrolls to it and steps aside while it's on screen.
const QuoteSection = () => (
  <section id="quote" aria-labelledby="vr-quote-title" className={`cps-dark scroll-mt-24 ${sectionPad}`}>
    <Container className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
      <div>
        <h2 id="vr-quote-title" className={h2Dark}>
          Request a vacation rental pool service quote.
        </h2>
        <p className={subDark}>Three quick questions about the rental and your contact details. We reply the same day.</p>
        <p className="mt-4 text-[15px] leading-[1.55] text-white/[0.72]">
          <strong className="font-semibold text-white">Already have a pool company?</strong> Send us your last few service
          reports and we'll quote the same work, with the start-up inventory included.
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
      <div id="quote-form" className="scroll-mt-24">
        <ServiceQuoteCard f={FORM} />
      </div>
    </Container>
  </section>
);

// ── 11. Areas (white) ─────────────────────────────────────────────────────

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
  <section aria-labelledby="vr-areas-title" className={`bg-white ${sectionPad}`}>
    <Container>
      <SectionHead
        id="vr-areas-title"
        title="Short-term rental pool service across Pinellas County and the beaches."
        lead="Based in St. Petersburg, with routes through St. Pete Beach, Treasure Island and up the county."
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
    name: 'Vacation rental pool service',
    serviceType: 'Vacation rental pool service',
    url: URL_,
    provider: { '@id': BUSINESS_ID },
    areaServed: [
      { '@type': 'City', name: 'St. Petersburg, FL' },
      { '@type': 'AdministrativeArea', name: 'Pinellas County, FL' },
    ],
    description:
      'Pool service for Airbnb, Vrbo and other short-term rental homes in St. Petersburg and Pinellas County, FL: weekly or twice-weekly visits, a start-up inventory of the equipment and property, guest damage documented with photos, and a GPS-verified photo report after every visit.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
  breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services/' },
    { name: 'Vacation rental pool service', path: PATH },
  ]),
];

export const VacationRentalPoolServicePage = () => {
  usePageMeta({
    title: TITLE,
    description: DESCRIPTION,
    canonicalPath: PATH,
    fontPreload: [FONTS.geist, FONTS.montserrat],
    // The report picture fills the phone in the desktop hero.
    imagePreload: [{ srcSet: `${REPORT_SRC} 800w`, sizes: '400px', media: '(min-width: 1024px)', type: 'image/webp' }],
    jsonLd: PAGE_SCHEMA,
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion min-h-screen overflow-x-clip bg-white font-sans text-sc-navy antialiased">
        <LandingHeader quoteLabel={CTA} onQuote={scrollToQuote} />
        <main>
          <Hero />
          <Reviews />
          <Emergency />
          <Inventory />
          <GuestDamage />
          <HowOften />
          <WhoItsFor />
          <EveryVisit />
          <Faq />
          <QuoteSection />
          <Areas />
          <OtherServices path={PATH} surface="alt" />
        </main>
        <Footer />
        {/* Phones and tablets: Call + the quote button, after the hero's
            button scrolls away, stepping aside while the form is on screen. */}
        <StickyQuoteBar label={CTA} formId="quote-form" />
      </div>
    </LandingQuoteSheetProvider>
  );
};
