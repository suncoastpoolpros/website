import React, { useRef, useState } from 'react';
import { HomeHeroPhone, useLiveClock, type ReportImage } from '@/components/Hero';

/*
 * The homepage's phone mockup (Hero.tsx): an iPhone showing the real Gmail
 * service-report email, for the homepage's report tour (Report in
 * LandingBelowFold), which drives the email's scroll through `scrollRef`.
 * (The city pages' phones are pictures now: ReportPhoneImage.)
 *
 * A picture of a report, not a UI. The phone takes no pointer or touch of its
 * own, so it can never trap the page scroll, and the whole mockup is inert +
 * aria-hidden: the sample email's footer has real tel/mailto links, and a
 * hidden element must not hold anything focusable.
 *
 * `reportImage` (the homepage): a picture of the report in place of the HTML
 * one, which the homepage scrolls through `scrollRef`. The phone is then NOT
 * hidden as a whole: its chrome is aria-hidden (HomeHeroPhone) and the
 * picture's alt text describes the report. It still takes no pointer, and
 * holds nothing focusable.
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
  /** A picture of the report in place of the HTML one. */
  reportImage?: ReportImage;
};

export const PhoneReport = ({
  address,
  shadow = 'dark',
  glare = false,
  time,
  scrollRef,
  phoneRef,
  reportPhoto = WATERFRONT_REPORT_PHOTO,
  reportImage,
}: PhoneReportProps) => {
  const clock = useLiveClock();
  const [gmailScrolled, setGmailScrolled] = useState(false);
  const ownBodyRef = useRef<HTMLDivElement>(null);
  const bodyRef = scrollRef ?? ownBodyRef;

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

  // With a report picture, only the chrome is hidden (the picture's alt is
  // read); otherwise the whole mockup.
  const hidden = reportImage ? {} : ({ 'aria-hidden': true, inert: true } as const);
  return (
    <div
      className={`phone-drop pointer-events-none relative flex justify-center${shadow === 'light' ? ' phone-drop--light' : ''}`}
      {...hidden}
      data-nosnippet=""
    >
      {phone}
    </div>
  );
};
