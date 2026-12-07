import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HomeHeroPhone, useLiveClock, type ReportImage } from '@/components/Hero';

/*
 * The homepage's phone mockup (Hero.tsx): an iPhone showing the real Gmail
 * service-report email. Shared by the homepage's report tour (Report in
 * LandingBelowFold) and Clearwater's standard section (ClearwaterStandard).
 * Whoever renders it drives the email's scroll through `scrollRef`.
 *
 * Default (the homepage): a picture of a report, not a UI. The phone takes no
 * pointer or touch of its own, so it can never trap the page scroll, and the
 * whole mockup is inert + aria-hidden: the sample email's footer has real
 * tel/mailto links, and a hidden element must not hold anything focusable.
 *
 * `interactive`: the phone takes the pointer (its owner can let the visitor
 * scroll the email) and is announced as one image. Its footer links stay
 * unfocusable (inert), since an image holds nothing to tab to.
 *
 * `still`: no scrolling at all. The email holds one frame, the pool photo
 * moved up above the water chemistry (CSS: .report-still in index.css), and
 * is scrolled to it and kept there. Used by Clearwater. With `reportImage`
 * the frame is the top of the picture instead.
 *
 * `reportImage` (the homepage): a picture of the report in place of the HTML
 * one. The phone is then NOT hidden as a whole: its chrome is aria-hidden
 * (HomeHeroPhone) and the picture's alt text describes the report. It still
 * takes no pointer, and holds nothing focusable.
 *
 * The handwritten note is off (these pages don't load that script font), and
 * the report shows the homepage's waterfront pool photo. No mobile `.jpg`
 * exists for it; every browser this site supports takes the .webp sources
 * first.
 */
export const WATERFRONT_REPORT_PHOTO = {
  base: '/pool-waterfront-800',
  mobileWebp: '/pool-waterfront-800.webp',
  mobileJpg: '/pool-waterfront-800.jpg',
  webp: '/pool-waterfront-640.webp',
  wideWebp: '/pool-waterfront-1120.webp',
  alt: 'A sparkling blue backyard pool and spa on the water',
};

type PhoneReportProps = {
  interactive?: boolean;
  /** The sample customer's address in the report. */
  address?: React.ReactNode;
  /** 'dark' (default) for dark sections, 'light' for light ones: see
   *  HomeHeroPhone. */
  shadow?: 'dark' | 'light';
  glare?: boolean;
  /** A fixed status-bar time; the visitor's live clock when unset. */
  time?: string;
  /** The email's scroll container (the part below Gmail's top bar). */
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  /** The phone itself, for measuring it on screen. */
  phoneRef?: React.RefObject<HTMLDivElement | null>;
  reportPhoto?: React.ComponentProps<typeof HomeHeroPhone>['reportPhoto'];
  /** One fixed frame: the pool photo above the water chemistry, or the top
   *  of reportImage. */
  still?: boolean;
  /** A picture of the report in place of the HTML one. */
  reportImage?: ReportImage;
};

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// `still`: scroll the email to just above the photo (or to the top of the
// report picture, whose own margin is the gap) and keep it there.
// Re-measured once fonts load and on resize, since text above it can reflow.
const STILL_ABOVE_PHOTO = 12;
const useStillFrame = (bodyRef: React.RefObject<HTMLDivElement | null>, enabled: boolean) => {
  useBeforePaint(() => {
    const body = bodyRef.current;
    if (!enabled || !body) return;
    const pin = () => {
      const image = body.querySelector('[data-report-image]');
      const target = image ?? body.querySelector('.sr-photo-wrap');
      if (!target) return;
      const box = body.getBoundingClientRect();
      const scale = box.height / body.offsetHeight || 1;
      const y = (target.getBoundingClientRect().top - box.top) / scale + body.scrollTop;
      body.scrollTop = Math.max(0, y - (image ? 0 : STILL_ABOVE_PHOTO));
    };
    pin();
    let live = true;
    document.fonts?.ready.then(() => live && pin());
    window.addEventListener('resize', pin);
    return () => {
      live = false;
      window.removeEventListener('resize', pin);
    };
  }, [bodyRef, enabled]);
};

export const PhoneReport = ({
  interactive = false,
  address,
  shadow = 'dark',
  glare = false,
  time,
  scrollRef,
  phoneRef,
  reportPhoto = WATERFRONT_REPORT_PHOTO,
  still = false,
  reportImage,
}: PhoneReportProps) => {
  const clock = useLiveClock();
  const [gmailScrolled, setGmailScrolled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const ownBodyRef = useRef<HTMLDivElement>(null);
  const bodyRef = scrollRef ?? ownBodyRef;
  useStillFrame(bodyRef, still);
  const stillClass = still ? ' report-still' : '';

  useEffect(() => {
    if (!interactive) return;
    rootRef.current?.querySelector('.sr-footer')?.setAttribute('inert', '');
  }, [interactive]);

  const phone = (
    <div ref={phoneRef} className="relative">
      <HomeHeroPhone
        clock={time ?? clock}
        gmailScrolled={gmailScrolled}
        setGmailScrolled={setGmailScrolled}
        interactive={false}
        scrollBodyRef={bodyRef}
        annotation={false}
        reportPhoto={reportPhoto}
        address={address}
        shadow={shadow}
        glare={glare}
        reportImage={reportImage}
      />
    </div>
  );

  if (interactive) {
    return (
      <div
        ref={rootRef}
        role="img"
        aria-label="Sample Suncoast Pool Pros service report email"
        className={`phone-drop relative flex justify-center${shadow === 'light' ? ' phone-drop--light' : ''}${stillClass}`}
        data-nosnippet=""
      >
        {phone}
      </div>
    );
  }
  // With a report picture, only the chrome is hidden (the picture's alt is
  // read); otherwise the whole mockup.
  const hidden = reportImage ? {} : ({ 'aria-hidden': true, inert: true } as const);
  return (
    <div
      ref={rootRef}
      className={`phone-drop pointer-events-none relative flex justify-center${shadow === 'light' ? ' phone-drop--light' : ''}${stillClass}`}
      {...hidden}
      data-nosnippet=""
    >
      {phone}
    </div>
  );
};
