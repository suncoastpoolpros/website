import React from 'react';

/*
 * A service-report phone (an iPhone showing the Gmail report email) as a
 * picture instead of HTML: public/service-report-{location}-{300,600,900}
 * .avif/.webp, an element screenshot of the old mockup's phone frame alone
 * (Playwright, 3x, transparent outside the frame).
 *   st-pete-beach, snell-isle  the hero phones (each shows its own address)
 *   clearwater                 ClearwaterStandard's still frame (the pool
 *                              photo over the water chemistry; no address
 *                              shows, so Clearwater, Largo and Palm Harbor
 *                              share it)
 *
 * Never lazy-loaded: the hero phones sit above the fold on desktop. The
 * frame's shadow is CSS (it isn't in the picture): `dark` is the hero
 * phones' drop shadow; `light`, for light sections, the layered contact
 * shadow plus a soft floor shadow (.phone-frame-light / .phone-floor). The
 * box is the old mockup's: 300 x 654, scaled to 90% (270 x 589 on screen).
 * `alt` is required: each page names its own location.
 */
export type ReportPhoneLocation = 'st-pete-beach' | 'snell-isle' | 'clearwater';

const WIDTHS = [300, 600, 900];
const srcSet = (location: ReportPhoneLocation, ext: 'avif' | 'webp') =>
  WIDTHS.map((w) => `/service-report-${location}-${w}.${ext} ${w}w`).join(', ');

const DARK_SHADOW = 'shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.04)]';

export const ReportPhoneImage = ({
  location,
  alt,
  shadow = 'dark',
}: {
  location: ReportPhoneLocation;
  alt: string;
  shadow?: 'dark' | 'light';
}) => (
  <div className="relative w-[300px] scale-90">
    {shadow === 'light' && <span aria-hidden="true" className="phone-floor" />}
    <picture>
      <source type="image/avif" srcSet={srcSet(location, 'avif')} sizes="300px" />
      <img
        src={`/service-report-${location}-600.webp`}
        srcSet={srcSet(location, 'webp')}
        sizes="300px"
        width={300}
        height={654}
        alt={alt}
        className={`relative z-[1] block h-auto w-[300px] rounded-[3rem] ${shadow === 'light' ? 'phone-frame-light' : DARK_SHADOW}`}
      />
    </picture>
  </div>
);
