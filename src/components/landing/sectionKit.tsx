import React, { useEffect, useRef } from 'react';
import { ArrowRight, Phone } from 'lucide-react';
import { PHONE_DISPLAY, PHONE_HREF } from '@/lib/contact';
import { useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';

/*
 * The homepage design system's section pieces, shared by the homepage's
 * below-the-fold (LandingBelowFold) and the city pages built on it
 * (Clearwater): the container, the section label, the h2 and lead styles,
 * the section padding, and the buttons (the primary is .btn-primary in
 * index.css, shared by every page).
 */

export const Container = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <div className={`page-container mx-auto w-full px-4 sm:px-8 ${className}`}>{children}</div>
);

// A 22px rule before the label (and after it too when the heading is centered).
// `light` is the homepage's sky-blue label on dark; `ice` the city pages'
// brighter one on dark (it was gold).
export const Eyebrow = ({
  children,
  light = false,
  ice = false,
  centered = false,
}: {
  children: React.ReactNode;
  light?: boolean;
  ice?: boolean;
  centered?: boolean;
}) => (
  <p
    className={`inline-flex items-center gap-2.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] before:h-px before:w-[22px] before:bg-current before:opacity-60 ${
      centered ? 'after:h-px after:w-[22px] after:bg-current after:opacity-60' : ''
    } ${ice ? 'text-sc-ice' : light ? 'text-sc-sky' : 'text-sc-blue'}`}
  >
    {children}
  </p>
);

export const h2 = 'mt-3 text-balance text-[30px] font-[650] leading-[1.12] tracking-[-0.035em] sm:text-[40px]';
export const lead = 'mt-4 text-pretty text-[17px] leading-[1.6] text-sc-navy/[0.78]';
export const leadOnDark = 'mt-4 text-pretty text-[17px] leading-[1.6] text-white/75';
// Section padding: 112px top and bottom on desktop.
export const sectionY = 'py-20 sm:py-24 lg:py-28';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2';
const buttonBase = `group inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[22px] text-base font-semibold transition ${focusRing}`;

export const buttonClass = {
  // The site's one primary button, large (index.css). Layout classes only on top.
  primary: 'btn-primary btn-primary-lg',
  outline: `${buttonBase} text-sc-navy ring-1 ring-inset ring-sc-navy/[0.18] hover:ring-sc-navy/40 focus-visible:outline-sc-blue`,
  outlineOnDark: `${buttonBase} text-white ring-1 ring-inset ring-white/30 hover:ring-white/55 focus-visible:outline-white`,
};

const ButtonArrow = () => (
  <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
);

/**
 * A CTA that opens the quote popup (LandingQuoteSheet), so the page must sit
 * inside <LandingQuoteSheetProvider>. The popup is pre-mounted once the button
 * is on screen, so the tap only runs the open transition. Not on pointerdown:
 * changing the DOM mid-tap made iOS swallow the first click.
 */
export const QuoteButton = ({
  label = 'Get my price',
  className = '',
}: {
  label?: string;
  className?: string;
}) => {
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
    <button ref={ref} type="button" onClick={open} className={`${buttonClass.primary} ${className}`}>
      {label}
      <ButtonArrow />
    </button>
  );
};

export const PhoneButton = ({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) => (
  <a href={PHONE_HREF} className={`${onDark ? buttonClass.outlineOnDark : buttonClass.outline} ${className}`}>
    <Phone className={`h-[18px] w-[18px] ${onDark ? 'text-white/70' : 'text-sc-navy/60'}`} />
    {PHONE_DISPLAY}
  </a>
);
