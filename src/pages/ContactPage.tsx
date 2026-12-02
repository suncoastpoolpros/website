import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle, Clock, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Footer } from '@/components/Footer';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { LandingQuoteSheetProvider, useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';
import { amberButton } from '@/components/landing/HeroQuoteForm';
import { sendContact } from '@/lib/contactSubmit';
import { trackEvent, trackQuoteConversion } from '@/lib/analytics';
import { usePageMeta, FONTS } from '@/lib/usePageMeta';
import {
  PHONE_DISPLAY,
  PHONE_HREF,
  SMS_HREF,
  EMAIL,
  EMAIL_HREF,
  ADDRESS_LINE,
  ADDRESS_CITY_STATE_ZIP,
  HOURS_PLAIN,
} from '@/lib/contact';

/*
 * /contact: the light design of the Treasure Island and Seminole pages. The
 * shared light header and footer, the phone bottom bar, and the city pages'
 * quote popup for "Get my price".
 *
 * Breakpoints, from the brief: a phone is 640px and below, a tablet 641 to
 * 900px, desktop 901px up. Tailwind's max-[N] means "narrower than N", hence
 * max-[641px] for a phone and max-[901px] for a tablet. Ads send clicks here, so the form reports a lead
 * like the quote forms, and every tel: and sms: link is counted by the
 * site-wide listeners (App.tsx and analytics.ts), not wired one by one.
 */

const PAGE_TITLE = 'Contact Suncoast Pool Pros | Pool Service in St. Petersburg, FL';
const PAGE_DESC =
  'Call or text (727) 295-3621 or send a message. Suncoast Pool Pros replies the same day, Monday through Saturday. Most pools $145 to $155 a month.';

// The Treasure Island H1's blue gradient text.
const gradientText = 'bg-[linear-gradient(90deg,#2676b6,#3f95cc)] box-decoration-clone bg-clip-text text-transparent';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';

const card = 'rounded-[24px] bg-white ring-1 ring-sc-navy/[0.07] max-[641px]:rounded-[20px]';

// Fields: 48px (50px on a phone), 16px text everywhere so no iPhone or iPad
// zooms in on focus.
const fieldBase =
  'w-full rounded-[12px] border border-sc-navy/[0.16] bg-white px-4 text-[16px] text-sc-navy shadow-[0_1px_2px_rgba(16,32,52,0.04)] outline-none transition-[border-color,box-shadow] placeholder:text-sc-navy/40 hover:border-sc-navy/[0.28] focus:border-[#2f86c4] focus:shadow-[0_0_0_4px_rgba(47,134,196,0.12)]';
const inputClass = `${fieldBase} h-12 max-[641px]:h-[50px]`;
const textareaClass = `${fieldBase} block h-32 resize-y py-3 leading-[1.5] max-[641px]:h-28`;
const labelClass = 'mb-1.5 block text-[13px] font-semibold text-sc-navy';

// The two phone-only buttons under the hero, and the small pills in the contact card.
const bigButton = `inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] text-[16px] font-semibold transition-colors ${focusRing}`;
const pill = `inline-flex h-[34px] items-center justify-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors ${focusRing}`;

const Hero = () => (
  <section className="mx-auto w-full max-w-[1040px] px-6 pb-11 pt-[68px] text-center max-[901px]:pb-9 max-[901px]:pt-14 max-[641px]:px-5 max-[641px]:pb-6 max-[641px]:pt-9">
    <p className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-3 pr-3.5 text-[13px] font-medium text-sc-navy/80 ring-1 ring-sc-navy/10">
      <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#22c55e]" />
      We reply the same day
    </p>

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
      <span className="text-sc-navy/65 max-[641px]:hidden">Locally owned in St. Petersburg</span>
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

const ContactForm = () => {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const data = new FormData(e.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    try {
      await sendContact({
        name: value('name'),
        email: value('email'),
        phone: value('phone'),
        message: value('message'),
        source: 'contact-page',
        submittedAt: new Date().toISOString(),
      });
      // A lead, reported like the quote forms': once, and only after the
      // server has accepted it.
      trackEvent('generate_lead', { source: 'contact-page' });
      trackQuoteConversion();
      setSubmitted(true);
    } catch (err) {
      setError(`We couldn't send your message. Please try again, or call us at ${PHONE_DISPLAY}.`);
      console.error('Contact form submit failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      // `quote`: the phone bottom bar steps aside while the form is on screen,
      // so it never sits over the Send button.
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
          <h2 className="text-[22px] font-bold leading-tight text-sc-navy">Send us a message</h2>
          <p className="mt-1.5 text-[14.5px] text-sc-navy/[0.62]">Most pools run $145 to $155 a month, chemicals included.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-[18px]">
            <div>
              <label htmlFor="name" className={labelClass}>
                Full name
              </label>
              <input type="text" id="name" name="name" required autoComplete="name" className={inputClass} />
            </div>

            <div className="grid grid-cols-2 gap-4 max-[641px]:grid-cols-1 max-[641px]:gap-[18px]">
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

            <div>
              <label htmlFor="message" className={labelClass}>
                How can we help?
              </label>
              <textarea id="message" name="message" required rows={4} className={textareaClass} />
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
              className={`${amberButton} h-[52px] w-full rounded-[12px] text-[16px] ${focusRing}`}
            >
              {loading ? (
                'Sending…'
              ) : (
                <>
                  Send message
                  <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={2.5} />
                </>
              )}
            </button>

            <p className="text-center text-[11.5px] leading-[1.5] text-sc-navy/[0.42]">
              By sending, you agree to get texts about your message from Suncoast Pool Pros. Msg &amp; data rates may apply. Reply STOP to opt out.
            </p>
          </form>
        </>
      )}
    </div>
  );
};

const Row = ({
  Icon,
  label,
  children,
}: {
  Icon: typeof Phone;
  label: string;
  children: React.ReactNode;
}) => (
  <div className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-3.5 py-4 first:pt-0">
    <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[#eaf3fb]">
      <Icon aria-hidden="true" className="h-[18px] w-[18px] text-[#2676b6]" strokeWidth={2} />
    </span>
    <div className="min-w-0">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-sc-navy/50">{label}</p>
      <div className="mt-0.5 text-[16px] font-medium leading-[1.45] text-sc-navy">{children}</div>
    </div>
  </div>
);

// On a phone a link also stretches to a 44px tap target.
const rowLink = `rounded-sm underline-offset-[3px] hover:underline max-[641px]:-my-3 max-[641px]:inline-block max-[641px]:py-3 ${focusRing}`;

const ContactCard = () => (
  <div className={`${card} px-[30px] pb-3 pt-7 max-[641px]:px-5 max-[641px]:pt-6`}>
    <div className="divide-y divide-sc-navy/[0.08]">
      <Row Icon={Phone} label="Call or text">
        <a href={PHONE_HREF} className={`${rowLink} text-[19px] font-semibold`}>
          {PHONE_DISPLAY}
        </a>
        {/* The phone's own Call and Text us buttons sit under the hero. */}
        <div className="mt-2.5 flex gap-2 max-[641px]:hidden">
          <a href={PHONE_HREF} className={`${pill} bg-sc-navy text-white hover:bg-[#1c2f46]`}>
            Call
          </a>
          <a href={SMS_HREF} className={`${pill} bg-white text-sc-navy ring-1 ring-inset ring-sc-navy/[0.16] hover:ring-sc-navy/30`}>
            Text us
          </a>
        </div>
      </Row>
      <Row Icon={Mail} label="Email">
        {/* One line from 641px; a phone may wrap it rather than scroll sideways. */}
        <a href={EMAIL_HREF} className={`${rowLink} [overflow-wrap:anywhere] min-[641px]:whitespace-nowrap`}>
          {EMAIL}
        </a>
      </Row>
      <Row Icon={Clock} label="Hours">
        {HOURS_PLAIN}
        <span className="block text-sc-navy/55">Sunday closed</span>
      </Row>
      <Row Icon={MapPin} label="Office">
        {ADDRESS_LINE}
        <span className="block">{ADDRESS_CITY_STATE_ZIP}</span>
      </Row>
    </div>
  </div>
);

/**
 * "Get my price" opens the city pages' quote popup (LandingQuoteSheet),
 * pre-mounted once the link is on screen, like their QuoteButton.
 */
const PriceCard = () => {
  const { open, warm } = useLandingQuoteSheet();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        warm();
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [warm]);

  return (
    <div className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-[24px] bg-[radial-gradient(280px_200px_at_100%_0%,rgba(63,149,204,0.32),transparent_70%),linear-gradient(135deg,#243a55,#1c3350)] px-[30px] py-7 text-white max-[641px]:rounded-[20px] max-[641px]:px-5 max-[641px]:py-6">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white/60">Want a price?</p>
      <p className="mt-2 text-[19px] font-semibold leading-[1.35]">
        Send your address or two photos and get a flat monthly price.
      </p>
      <button
        ref={ref}
        type="button"
        onClick={open}
        className="group mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-sm text-[15px] font-semibold text-[#ffc93c] hover:text-[#ffd76a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Get my price
        <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.5} />
      </button>
    </div>
  );
};

// The phone bar's Quote opens the same popup (it needs the provider above it).
const PopupStickyCta = () => <StickyMobileCta quote={useLandingQuoteSheet()} />;

export const ContactPage = () => {
  usePageMeta({
    title: PAGE_TITLE,
    description: PAGE_DESC,
    canonicalPath: '/contact/',
    fontPreload: [FONTS.geist, FONTS.montserrat],
  });

  // overflow-x-clip, not -hidden: hidden makes the wrapper a scroll
  // container, and the sticky header would stop sticking.
  return (
    <LandingQuoteSheetProvider>
      <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-[#f5f9fd] font-sans text-sc-navy antialiased">
        <LandingHeader />
        <main className="bg-[radial-gradient(900px_420px_at_50%_-80px,#e3f0fa_0%,transparent_70%)] bg-no-repeat">
          <Hero />
          {/* Desktop: form left, contact and price right, equal height. A
              tablet: the form full width, the two cards side by side under it.
              A phone: one column, room at the foot for the bottom bar. */}
          <div className="mx-auto w-full max-w-[1040px] px-6 pb-[104px] max-[901px]:max-w-[720px] max-[901px]:pb-[72px] max-[641px]:px-4 max-[641px]:pb-24">
            <div className="grid gap-6 min-[901px]:grid-cols-[1.15fr_0.85fr] max-[901px]:gap-5 max-[641px]:gap-4">
              <ContactForm />
              <div className="flex flex-col gap-5 min-[641px]:max-[901px]:grid min-[641px]:max-[901px]:grid-cols-[1.3fr_0.7fr] max-[641px]:gap-4">
                <ContactCard />
                <PriceCard />
              </div>
            </div>
          </div>
        </main>
        <Footer />
        <PopupStickyCta />
      </div>
    </LandingQuoteSheetProvider>
  );
};
