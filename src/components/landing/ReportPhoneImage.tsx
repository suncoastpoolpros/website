import React from 'react';

/*
 * The hero's service-report phone (an iPhone showing the Gmail report email),
 * as a picture instead of HTML. Each location has its own capture, since the
 * report shows a local address: public/service-report-{location}-{300,600,900}
 * .avif/.webp, an element screenshot of the old mockup's phone frame alone
 * (Playwright, 3x, transparent outside the frame).
 *
 * It sits above the fold on desktop, so it is never lazy-loaded. The frame's
 * shadow is CSS (it isn't in the picture), and scale-90 keeps the old
 * mockup's on-screen size (270 x 589). `alt` is required: each page names its
 * own location.
 */
export type ReportPhoneLocation = 'st-pete-beach' | 'snell-isle';

const WIDTHS = [300, 600, 900];
const srcSet = (location: ReportPhoneLocation, ext: 'avif' | 'webp') =>
  WIDTHS.map((w) => `/service-report-${location}-${w}.${ext} ${w}w`).join(', ');

export const ReportPhoneImage = ({ location, alt }: { location: ReportPhoneLocation; alt: string }) => (
  <picture>
    <source type="image/avif" srcSet={srcSet(location, 'avif')} sizes="300px" />
    <img
      src={`/service-report-${location}-600.webp`}
      srcSet={srcSet(location, 'webp')}
      sizes="300px"
      width={300}
      height={654}
      alt={alt}
      className="block h-auto w-[300px] scale-90 rounded-[3rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.04)]"
    />
  </picture>
);
