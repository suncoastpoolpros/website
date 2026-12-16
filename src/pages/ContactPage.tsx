import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  ChevronDown,
  ClipboardList,
  Clock,
  Mail,
  MessageSquare,
  Phone,
  TriangleAlert,
} from 'lucide-react';
import { LightShell, gradientText, lightFocus, navyPanel } from '@/components/landing/lightKit';
import { sendContact } from '@/lib/contactSubmit';
import { trackEvent, trackQuoteConversion } from '@/lib/analytics';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import { eyebrowType, panelRadius } from '@/lib/designTokens';
import { PHONE_DISPLAY, PHONE_HREF, SMS_HREF, EMAIL, EMAIL_HREF, HOURS_PLAIN } from '@/lib/contact';

/*
 * /contact: the light design of the Treasure Island and Seminole pages. The
 * shared light header and footer, and the phone bottom bar. The form is the
 * page's one main button: it asks what the visit is about first (CONTACT_TOPICS)
 * and shows only that topic's fields. The street address is in the footer.
 *
 * Breakpoints (lightKit): a phone is 640px and below (max-[641px]), a
 * tablet 641 to 900px (max-[901px]), desktop 901px up. Ads send clicks here, so the form reports a lead
 * like the quote forms, and every tel: and sms: link is counted by the
 * site-wide listeners (App.tsx and analytics.ts), not wired one by one.
 */

const PAGE_TITLE = 'Contact Suncoast Pool Pros | Pool Service in St. Petersburg, FL';
const PAGE_DESC =
  'Call or text (727) 295-3621 or send a message. Suncoast Pool Pros replies the same day, Monday through Saturday. Most pools $145 to $155 a month.';

const focusRing = lightFocus;

// The form, contact and price cards: large container cards, 16px corners.
const card = `${panelRadius} bg-white ring-1 ring-card-line`;

// Fields: 48px (50px on a phone), 16px text everywhere so no iPhone or iPad
// zooms in on focus.
const fieldBase =
  'w-full rounded-[12px] border border-sc-navy/[0.16] bg-white px-4 text-[16px] text-sc-navy shadow-[0_1px_2px_rgba(16,32,52,0.04)] outline-none transition-[border-color,box-shadow] placeholder:text-sc-navy/40 hover:border-sc-navy/[0.28] focus:border-[#2f86c4] focus:shadow-[0_0_0_4px_rgba(47,134,196,0.12)]';
const inputClass = `${fieldBase} h-12 max-[641px]:h-[50px]`;
// A select is an input with its arrow drawn by us (Chevron), centred on the right.
const selectClass = `${inputClass} cursor-pointer appearance-none pr-11`;
const textareaBase = `${fieldBase} block resize-y py-3 leading-[1.5]`;
const textareaHeight = {
  short: 'h-[72px]',
  normal: 'h-32 max-[641px]:h-28',
  tall: 'h-44 max-[641px]:h-36',
};
const labelText = 'text-[13px] font-semibold text-sc-navy';
const labelClass = `mb-1.5 block ${labelText}`;
// Two fields side by side, one column on a phone (the Phone / Email row's rule).
const pairRow = 'grid grid-cols-2 gap-4 max-[641px]:grid-cols-1 max-[641px]:gap-[18px]';

// The two phone-only buttons under the hero.
const bigButton = `inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] text-[16px] font-semibold transition-colors ${focusRing}`;

const Hero = () => (
  <section className="mx-auto w-full max-w-[1040px] px-6 pb-11 pt-[68px] text-center max-[901px]:pb-9 max-[901px]:pt-14 max-[641px]:px-5 max-[641px]:pb-6 max-[641px]:pt-9">
    {/* A plain label, in the h1's navy. */}
    <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-sc-navy">Same-day reply</p>

    {/* The page's one h1. */}
    <h1 className="mt-5 text-[clamp(34px,4.6vw,52px)] font-bold leading-[1.05] tracking-[-0.035em] text-sc-navy max-[641px]:text-[38px]">
      Contact <br className="min-[641px]:hidden" />
      <span className={gradientText}>Suncoast Pool Pros</span>
    </h1>

    <p className="mx-auto mt-4 max-w-[40rem] text-[17px] leading-[1.6] text-sc-navy/70 max-[641px]:text-[16px]">
      Call, text or send a message. A real person answers, Monday through Saturday.
    </p>

    <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[14px] text-sc-navy">
      <span aria-hidden="true" className="text-[13px] tracking-[-0.02em] text-[#e8a100]">
        ★★★★★
      </span>
      <span>
        <span className="sr-only">Rated </span>
        <span className="font-semibold">5.0 on Google</span>
      </span>
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-sc-navy/25 max-[641px]:hidden" />
      <span className="text-sc-navy/[0.72] max-[641px]:hidden">Locally owned in St. Petersburg</span>
    </p>

    {/* Phones only: the two fastest ways to reach us, one tap each. */}
    <div className="mt-5 grid grid-cols-2 gap-2.5 min-[641px]:hidden">
      <a href={PHONE_HREF} className={`${bigButton} bg-sc-navy text-white hover:bg-[#1c2f46]`}>
        <Phone aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.25} />
        Call
      </a>
      <a href={SMS_HREF} className={`${bigButton} bg-white text-sc-navy ring-1 ring-inset ring-sc-navy/[0.16] hover:ring-sc-navy/30`}>
        <MessageSquare aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.25} />
        Text us
      </a>
    </div>
  </section>
);

// ── The form ────────────────────────────────────────────────────────────────

// What the visit is about: the form's first question. Each topic adds its own
// fields after Phone / Email (`fields`, in order; two share a row), then the
// message with its own label, and its own button. A field that isn't shown is
// neither checked nor sent. The topic's label is sent as `topic`, and
// functions/api/contact.ts puts it in the email's subject.
//
// No photo upload on cleanups yet: /api/contact takes a small JSON message, not
// a file (owner's spec, Dec 16 2026: leave it out rather than fake it).
type ExtraField = 'address' | 'poolType' | 'repairItem';
type Topic = {
  id: string;
  label: string;
  fields: ExtraField[];
  message: string;
  messageRequired: boolean;
  messageSize: keyof typeof textareaHeight;
  button: string;
};

export const CONTACT_TOPICS: Topic[] = [
  {
    id: 'price',
    label: 'Weekly service price',
    fields: ['address', 'poolType'],
    message: 'Anything we should know? (optional)',
    messageRequired: false,
    messageSize: 'short',
    button: 'Get my price',
  },
  {
    id: 'cleanup',
    label: 'Green pool or storm cleanup',
    fields: ['address'],
    message: 'What does the pool look like right now?',
    messageRequired: true,
    messageSize: 'normal',
    button: 'Request cleanup',
  },
  {
    id: 'repair',
    label: 'Repair',
    fields: ['repairItem', 'address'],
    message: 'What is it doing?',
    messageRequired: true,
    messageSize: 'normal',
    button: 'Request repair',
  },
  {
    id: 'customer',
    label: "I'm a current customer",
    fields: ['address'],
    message: 'How can we help?',
    messageRequired: true,
    messageSize: 'normal',
    button: 'Send message',
  },
  {
    id: 'other',
    label: 'Something else',
    fields: [],
    message: 'How can we help?',
    messageRequired: true,
    messageSize: 'tall',
    button: 'Send message',
  },
];

const POOL_TYPES = ['Chlorine', 'Saltwater', 'Bromine', 'Not sure'];
const REPAIR_ITEMS = ['Pump', 'Filter', 'Heater', 'Salt system', 'Automation', 'Not sure'];

const FIELD_LABELS: Record<ExtraField, string> = {
  address: 'Service address',
  poolType: 'Pool type',
  repairItem: 'What needs attention?',
};

// A select with our chevron, vertically centred on the right. An empty choice
// ("Select one") reads muted, like a placeholder, still at a passing contrast.
const Select = ({
  id,
  value,
  onChange,
  children,
  label,
  labelHidden = false,
}: {
  key?: React.Key;
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  label: string;
  labelHidden?: boolean;
}) => (
  <div>
    <label htmlFor={id} className={labelHidden ? 'sr-only' : labelClass}>
      {label}
    </label>
    <div className="relative">
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectClass}${value ? '' : ' text-sc-navy/[0.72]!'}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-sc-navy/55"
        strokeWidth={2}
      />
    </div>
  </div>
);

const EMPTY_EXTRAS: Record<ExtraField | 'message', string> = { address: '', poolType: '', repairItem: '', message: '' };

const ContactForm = () => {
  const [topicId, setTopicId] = useState(CONTACT_TOPICS[0].id);
  // Kept across topic changes, so switching back never loses what was typed.
  // Only the fields on screen are sent.
  const [extras, setExtras] = useState(EMPTY_EXTRAS);
  // Read to screen readers after a topic change: what the form now asks.
  const [announcement, setAnnouncement] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topic = CONTACT_TOPICS.find((t) => t.id === topicId) ?? CONTACT_TOPICS[0];
  const setExtra = (key: keyof typeof EMPTY_EXTRAS) => (value: string) => setExtras((x) => ({ ...x, [key]: value }));

  const chooseTopic = (id: string) => {
    const next = CONTACT_TOPICS.find((t) => t.id === id) ?? CONTACT_TOPICS[0];
    setTopicId(next.id);
    const asks = [...next.fields.map((f) => FIELD_LABELS[f]), next.message];
    setAnnouncement(`${next.label}. After your name, phone and email, the form asks: ${asks.join(', ')}`);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    // Every field on screen, in the form's order, empty ones left out; the
    // topic as its label.
    const fields: Record<string, string> = {};
    for (const [key, raw] of new FormData(e.currentTarget)) {
      const value = String(raw).trim();
      if (value) fields[key] = key === 'topic' ? topic.label : value;
    }
    try {
      await sendContact({
        ...fields,
        source: 'contact-page',
        submittedAt: new Date().toISOString(),
      });
      // A lead, reported like the quote forms': once, and only after the
      // server has accepted it.
      trackEvent('generate_lead', { source: 'contact-page', topic: topic.label });
      trackQuoteConversion();
      setSubmitted(true);
      setExtras(EMPTY_EXTRAS);
      setTopicId(CONTACT_TOPICS[0].id);
      setAnnouncement('');
    } catch (err) {
      setError(`We couldn't send your message. Please try again, or call us at ${PHONE_DISPLAY}.`);
      console.error('Contact form submit failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const field = (f: ExtraField) => {
    if (f === 'address') {
      return (
        <div key={f}>
          <label htmlFor="address" className={labelClass}>
            {FIELD_LABELS.address}
          </label>
          <input
            type="text"
            id="address"
            name="address"
            required
            autoComplete="street-address"
            placeholder="Street address or ZIP"
            value={extras.address}
            onChange={(e) => setExtra('address')(e.target.value)}
            className={inputClass}
          />
        </div>
      );
    }
    const options = f === 'poolType' ? POOL_TYPES : REPAIR_ITEMS;
    return (
      <Select key={f} id={f} label={FIELD_LABELS[f]} value={extras[f]} onChange={setExtra(f)}>
        <option value="">Select one</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </Select>
    );
  };

  return (
    <div
      // `quote`: the phone bottom bar steps aside while the form is on screen,
      // so it never sits over the submit button.
      id="quote"
      className={`${card} p-9 shadow-[0_30px_60px_-36px_rgba(36,58,85,0.3)] max-[641px]:px-5 max-[641px]:pb-[22px] max-[641px]:pt-6`}
    >
      {submitted ? (
        <div className="flex h-full flex-col items-center justify-center py-8 text-center" role="status">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e7f8ee] ring-1 ring-[#22c55e]/30">
            <CheckCircle aria-hidden="true" className="h-8 w-8 text-[#16a34a]" />
          </span>
          <h2 className="mt-5 text-[22px] font-bold text-sc-navy">Message sent!</h2>
          <p className="mt-2 max-w-[26rem] text-[15.5px] leading-[1.6] text-sc-navy/70">
            Thanks for reaching out to Suncoast Pool Pros. We&apos;ll get back to you the same day during business
            hours.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className={`mt-6 inline-flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold text-sc-blue hover:text-sc-navy ${focusRing}`}
          >
            Send another message
          </button>
        </div>
      ) : (
        <>
          <h2 className="text-[22px] font-bold leading-tight text-sc-navy">How can we help?</h2>

          <form onSubmit={handleSubmit} className="mt-6 space-y-[18px]">
            <Select id="topic" label="How can we help?" labelHidden value={topicId} onChange={chooseTopic}>
              {CONTACT_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
            <p role="status" className="sr-only">
              {announcement}
            </p>

            <div>
              <label htmlFor="name" className={labelClass}>
                Full name
              </label>
              <input type="text" id="name" name="name" required autoComplete="name" className={inputClass} />
            </div>

            <div className={pairRow}>
              <div>
                <label htmlFor="phone" className={labelClass}>
                  Phone
                </label>
                <input type="tel" id="phone" name="phone" required autoComplete="tel" className={inputClass} />
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <input type="email" id="email" name="email" autoComplete="email" className={inputClass} />
              </div>
            </div>

            {topic.fields.length === 2 ? (
              <div className={pairRow}>{topic.fields.map(field)}</div>
            ) : (
              topic.fields.map(field)
            )}

            <div>
              <label htmlFor="message" className={labelClass}>
                {topic.message}
              </label>
              <textarea
                id="message"
                name="message"
                required={topic.messageRequired}
                rows={topic.messageSize === 'short' ? 2 : 4}
                value={extras.message}
                onChange={(e) => setExtra('message')(e.target.value)}
                className={`${textareaBase} ${textareaHeight[topic.messageSize]}`}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-[12px] border border-[#f0c8c8] bg-[#fdf1f0] px-4 py-3 text-[14px] leading-[1.5] text-[#9b2c2c]"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary btn-primary-lg w-full disabled:cursor-wait"
            >
              {loading ? (
                'Sending…'
              ) : (
                <>
                  {topic.button}
                  <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.5} />
                </>
              )}
            </button>

            <p className="text-center text-[11.5px] leading-[1.5] text-sc-navy/[0.72]">
              By sending, you agree to get texts about your message from Suncoast Pool Pros. Msg &amp; data rates may apply. Reply STOP to opt out.
            </p>
          </form>
        </>
      )}
    </div>
  );
};

// ── Contact details ─────────────────────────────────────────────────────────

// A row: a bare 20px icon, centred on the row, then the label in the form's
// label style and the value in its input text style. Every row has the same
// padding.
const Row = ({
  Icon,
  label,
  tone = 'normal',
  children,
}: {
  Icon: typeof Phone;
  label: string;
  /** The after-hours row: its label and icon in red. */
  tone?: 'normal' | 'alert';
  children: React.ReactNode;
}) => (
  <div className="grid grid-cols-[20px_minmax(0,1fr)] items-center gap-3.5 py-[18px]">
    <Icon
      aria-hidden="true"
      className={`h-5 w-5 ${tone === 'alert' ? 'text-[#ef4444]' : 'text-sc-azure'}`}
      strokeWidth={2}
    />
    <div className="min-w-0">
      <p className={`text-[13px] font-semibold leading-[1.4] ${tone === 'alert' ? 'text-[#dc2626]' : 'text-sc-navy'}`}>
        {label}
      </p>
      <div className="mt-1 text-[16px] leading-[1.45] text-sc-navy">{children}</div>
    </div>
  </div>
);

const secondary = 'mt-0.5 block text-[14px] leading-[1.45] text-ink-muted';

// The phone and email look like the other values. On a phone each link's tap
// area reaches 12px above and below it (an ::after), so the row keeps the
// Hours row's spacing.
const rowLink = `relative rounded-sm underline-offset-[3px] hover:underline max-[641px]:after:absolute max-[641px]:after:inset-x-0 max-[641px]:after:-inset-y-3 max-[641px]:after:content-[''] ${focusRing}`;

const ContactCard = () => (
  <div className={`${card} px-[30px] py-1.5 max-[641px]:px-5`}>
    <div className="divide-y divide-sc-navy/[0.08]">
      <Row Icon={Phone} label="Call or text">
        <a href={PHONE_HREF} className={rowLink}>
          {PHONE_DISPLAY}
        </a>
      </Row>
      <Row Icon={Mail} label="Email">
        {/* Breaks only if a very narrow screen can't fit it, never sideways. */}
        <a href={EMAIL_HREF} className={`${rowLink} [overflow-wrap:anywhere]`}>
          {EMAIL}
        </a>
      </Row>
      <Row Icon={Clock} label="Hours">
        {HOURS_PLAIN}
        <span className={secondary}>Closed Sunday</span>
      </Row>
      {/* No number here: current customers have it on their service report. */}
      <Row Icon={TriangleAlert} label="After-hours emergency line" tone="alert">
        For current customers
        <span className={secondary}>Call or text the number on your service report.</span>
      </Row>
    </div>
  </div>
);

// ── Price card ──────────────────────────────────────────────────────────────

// The three ways to a price. The first two are links (the whole row); the
// form is right here. No price and no button: the form's is the page's one.
const priceRow = 'flex items-center gap-3 py-3.5 text-[15.5px] leading-[1.4]';
const priceIcon = 'h-[18px] w-[18px] shrink-0 text-sc-ice';

const PriceCard = () => (
  <div className={`relative overflow-hidden ${panelRadius} ${navyPanel} px-[30px] py-7 max-[641px]:px-5 max-[641px]:py-6`}>
    <p className={`${eyebrowType} text-white/60`}>Weekly pool service</p>
    <p className="mt-2 text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-white">
      Get your flat monthly price
    </p>
    <p className="mt-2 text-[15px] leading-[1.5] text-white/70">Your exact price the same day. Chemicals included.</p>
    <ul className="mt-5 divide-y divide-white/[0.12] border-y border-white/[0.12]">
      <li>
        <a href={SMS_HREF} className={`group ${priceRow} rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
          <MessageSquare aria-hidden="true" className={priceIcon} strokeWidth={2} />
          <span>
            <span className="font-semibold text-white underline-offset-[3px] group-hover:underline">Text two photos</span>{' '}
            <span className="text-white/70">of your pool and equipment</span>
          </span>
        </a>
      </li>
      <li>
        <a href={PHONE_HREF} className={`group ${priceRow} rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
          <Phone aria-hidden="true" className={priceIcon} strokeWidth={2} />
          <span className="font-semibold text-white underline-offset-[3px] group-hover:underline">
            Call <span className="whitespace-nowrap">{PHONE_DISPLAY}</span>
          </span>
        </a>
      </li>
      <li className={priceRow}>
        <ClipboardList aria-hidden="true" className={priceIcon} strokeWidth={2} />
        <span>
          <span className="font-semibold text-white">Fill out the form</span>{' '}
          <span className="text-white/70">on this page</span>
        </span>
      </li>
    </ul>
    <p className="mt-4 text-[13.5px] leading-[1.5] text-white/65">Month-to-month · 2-week money-back guarantee</p>
  </div>
);

export const ContactPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/contact/',
    fontPreload: [FONTS.geist, FONTS.montserrat],
  });

  return (
    <LightShell>
      <Hero />
      {/* Desktop: the form left, the contact and price cards stacked right,
          top-aligned, each card only as tall as its content (the form's
          height changes with its topic). Tablets and phones: one column,
          form, contact, price (side by side, the email didn't fit its row).
          A phone keeps room at the foot for the bottom bar. It sits on the
          canvas with the hero (one band); the foot is the standard section
          padding, 88px / 112px (96px on a phone, for the bar). */}
      <div className="mx-auto w-full max-w-[1040px] px-6 pb-24 max-[901px]:max-w-[720px] max-[641px]:px-4 sm:pb-[88px] lg:pb-[112px]">
        <div className="grid gap-6 min-[901px]:grid-cols-[1.15fr_0.85fr] min-[901px]:items-start max-[901px]:gap-5 max-[641px]:gap-4">
          <ContactForm />
          <div className="flex flex-col gap-5 max-[641px]:gap-4">
            <ContactCard />
            <PriceCard />
          </div>
        </div>
      </div>
    </LightShell>
  );
};
