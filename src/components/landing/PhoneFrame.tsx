import React from 'react';

/*
 * The one phone mockup on the site. Every phone (the homepage's report phone,
 * the report phones on Clearwater, Largo, Palm Harbor, St. Pete Beach and
 * Snell Isle, and the old unrouted hero) is this frame with its own screen.
 *
 * The frame draws the body, the metallic edge, the side buttons, the dynamic
 * island, the white status bar (time, signal, wifi, battery) and the home
 * indicator. The children are the screen BELOW the status bar: a box that
 * starts under it and runs to the bottom edge of the screen, white, clipped
 * to the screen's corners. The home indicator sits above them, 7px from the
 * bottom, so a bottom bar in the content should sit at least 20px up.
 *
 * Geometry and colours live in index.css (.pf-*). The spec is at 270px wide,
 * the size every phone uses; `size` scales the whole frame proportionally.
 * The frame's own layout box is its rendered size (270 x 588.6px by default).
 *
 * `surface` picks the edge and drop shadow for the background it sits on.
 * The chrome is aria-hidden; the content decides what a screen reader gets.
 */

/** iOS-style status icons at full strength: signal, wifi, battery. */
const StatusIcons = () => (
  <span className="flex items-center gap-[5px]">
    <svg width="15" height="10" viewBox="0 0 17 12" fill="currentColor">
      <rect x="0" y="8" width="3" height="4" rx="0.8" />
      <rect x="4.5" y="5.5" width="3" height="6.5" rx="0.8" />
      <rect x="9" y="3" width="3" height="9" rx="0.8" />
      <rect x="13.5" y="0" width="3" height="12" rx="0.8" />
    </svg>
    <svg width="13" height="9" viewBox="0 0 15 11" fill="currentColor">
      <path d="M7.5 0C4.7 0 2.1 1 0 2.8l1.4 1.7C3.1 3 5.2 2.2 7.5 2.2s4.4.8 6.1 2.3L15 2.8C12.9 1 10.3 0 7.5 0zm0 4.5c-1.9 0-3.6.7-4.9 1.9l1.4 1.7c.9-.9 2.2-1.4 3.5-1.4 1.4 0 2.6.5 3.5 1.4l1.4-1.7C11.1 5.2 9.4 4.5 7.5 4.5zm0 4.5c-.9 0-1.7.3-2.4.9L7.5 12l2.4-2.1c-.7-.6-1.5-.9-2.4-.9z" />
    </svg>
    {/* Battery at normal charge: a solid black pill, the percentage in white.
        font-semibold (the preloaded 600), never 700, so the mockup can't pull
        another font file into the page's critical chain. */}
    <span className="flex items-center">
      <span className="flex h-[10px] w-[22px] items-center justify-center rounded-[3px] bg-black">
        <span className="text-[7px] font-semibold leading-none tracking-tight tabular-nums text-white">78</span>
      </span>
      <span className="ml-[0.5px] h-[3.5px] w-px rounded-r-sm bg-black" />
    </span>
  </span>
);

// The side buttons at their long-standing positions on the 300px device:
// action button and volume up / down on the left, the side button on the right.
const BUTTONS = [
  { side: 'left', top: 'top-[110px]', height: 'h-8' },
  { side: 'left', top: 'top-[160px]', height: 'h-14' },
  { side: 'left', top: 'top-[225px]', height: 'h-14' },
  { side: 'right', top: 'top-[180px]', height: 'h-20' },
] as const;

export type PhoneSurface = 'dark' | 'light';

export const PhoneFrame = ({
  surface = 'dark',
  time,
  size,
  className = '',
  children,
}: {
  /** The background the phone sits on: sets its edge and drop shadow. */
  surface?: PhoneSurface;
  /** The status bar's clock ("9:42"); may be '' until the visitor's clock is read. */
  time: string;
  /** Rendered width in px (default 270, the spec size). */
  size?: number;
  className?: string;
  /** The screen below the status bar. */
  children: React.ReactNode;
}) => (
  <div
    className={`pf pf--${surface} ${className}`}
    // Only when a size is asked for: a custom property (never a colour or a
    // shadow), so the prerendered style attribute hydrates unchanged.
    style={size && size !== 270 ? ({ '--pf-scale': size / 300 } as React.CSSProperties) : undefined}
  >
    <div className="pf-device">
      {BUTTONS.map(({ side, top, height }) => (
        <span key={top} aria-hidden="true" className={`pf-button pf-button--${side} ${top} ${height}`} />
      ))}
      <div className="pf-body">
        <div className="pf-screen">
          <div className="pf-content">{children}</div>
          <div aria-hidden="true" className="pf-status">
            <span className="pf-ear pf-ear--left">
              <span className="pf-time">{time}</span>
            </span>
            <span className="pf-ear pf-ear--right">
              <StatusIcons />
            </span>
          </div>
          <span aria-hidden="true" className="pf-island" />
          <span aria-hidden="true" className="pf-home" />
        </div>
      </div>
    </div>
  </div>
);
