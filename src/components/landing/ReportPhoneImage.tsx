import React from 'react';
import { PhoneFrame } from '@/components/landing/PhoneFrame';
import { GMAIL_CONTENT_BOTTOM, GmailReplyBar, GmailToolbar } from '@/components/landing/GmailChrome';

/*
 * A service-report phone with a picture of the email on its screen: the
 * shared PhoneFrame and Gmail chrome around public/report-screen-{location}-
 * {252,504,756}.avif/.webp, the email area of the old phone pictures (cropped
 * below Gmail's toolbar, above the Reply bar).
 *   st-pete-beach, snell-isle  the hero phones (each shows its own address)
 *   clearwater                 ClearwaterStandard's still frame (the pool
 *                              photo over the water chemistry; no address
 *                              shows, so Clearwater, Largo and Palm Harbor
 *                              share it)
 *
 * Never lazy-loaded: the hero phones sit above the fold on desktop. The phone
 * keeps the old picture's 300 x 654 layout box, with the 270px PhoneFrame
 * centred in it, so the pages around it lay out as before. `shadow` is the
 * surface it sits on. `alt` is required: each page names its own location.
 */
export type ReportPhoneLocation = 'st-pete-beach' | 'snell-isle' | 'clearwater';

// Each picture's status-bar time and toolbar state, as the old pictures had them.
const SCREENS: Record<ReportPhoneLocation, { time: string; scrolled: boolean }> = {
  'st-pete-beach': { time: '11:48', scrolled: false },
  'snell-isle': { time: '11:48', scrolled: false },
  clearwater: { time: '10:14', scrolled: true },
};

const WIDTHS = [252, 504, 756];
const srcSet = (location: ReportPhoneLocation, ext: 'avif' | 'webp') =>
  WIDTHS.map((w) => `/report-screen-${location}-${w}.${ext} ${w}w`).join(', ');

export const ReportPhoneImage = ({
  location,
  alt,
  shadow = 'dark',
}: {
  location: ReportPhoneLocation;
  alt: string;
  shadow?: 'dark' | 'light';
}): React.ReactElement => {
  const { time, scrolled } = SCREENS[location];
  return (
    <div className="relative flex h-[654px] w-[300px] items-center justify-center">
      <PhoneFrame surface={shadow} time={time}>
        <div className={`absolute inset-0 flex flex-col bg-white ${GMAIL_CONTENT_BOTTOM}`}>
          <GmailToolbar scrolled={scrolled} />
          <div className="min-h-0 flex-1 overflow-hidden">
            <picture>
              <source type="image/avif" srcSet={srcSet(location, 'avif')} sizes="252px" />
              <img
                src={`/report-screen-${location}-504.webp`}
                srcSet={srcSet(location, 'webp')}
                sizes="252px"
                width={756}
                height={1385}
                alt={alt}
                className="block h-auto w-full"
              />
            </picture>
          </div>
        </div>
        <GmailReplyBar />
      </PhoneFrame>
    </div>
  );
};
