import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { ReportPhoneImage } from '@/components/landing/ReportPhoneImage';
import { QuoteButton } from '@/components/landing/sectionKit';
import { cardBody, cardTitle, eyebrowType, finePrint, h2, sectionPad, sub } from '@/lib/designTokens';

/*
 * The weekly standard: six weekly steps around the sample report email, on
 * every city page built on Clearwater's design (Clearwater, Largo, Palm
 * Harbor). Each passes its own heading, intro and the report picture's alt
 * text (`reportAlt`, naming its location). The six steps
 * default to the weekly visit's standard list; a page can pass its own
 * (`steps`, Largo's equipment-led list) and its own line beside the closing
 * button (`footnote`). Styles: .cs-* in index.css.
 *
 * Desktop (1000px and up): three steps either side of the phone. Below that,
 * the six steps first, then the phone, cropped to its top 400px and faded
 * out. The phone is a picture (ReportPhoneImage, `clearwater`): one frame of
 * the report email, the pool photo above the water chemistry.
 *
 * Two opt-in layouts (Clearwater uses both): `splitOnTablet` sets the steps
 * as two lists of three side by side, above the phone, from 768 to 999px,
 * and `footerFromTablet` drops the closing button and its line on phones,
 * where the page's sticky bar already offers it.
 *
 * The section padding, background and type follow the site-wide standard
 * (src/lib/designTokens.ts); .cs-* keeps the stage layout and the reveal.
 */

export type Step = { title: string; line: string };

const LEFT: Step[] = [
  { title: 'Full water test & balance', line: 'Chlorine, pH, alkalinity, stabilizer, salt' },
  { title: 'All standard chemicals', line: 'Included in your flat rate, no add-ons' },
  { title: 'Skim, brush & vacuum', line: 'Walls, floor, waterline and baskets' },
];
const RIGHT: Step[] = [
  { title: 'Filter & equipment check', line: 'Pump, filter, heater and salt cell' },
  { title: 'Photo of your pool', line: 'See it clear, even when you’re away' },
  { title: 'Always Blue Guarantee', line: 'Drifts under our care? We come back free' },
];

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Steps fade up once the stage is 35% on screen (desktop and tablets, motion
// allowed). Progressive: the hidden state only applies once this has run
// (data-armed), so without JS everything is simply visible, and a stage
// already on screen is shown at once.
const useStepReveal = (stageRef: React.RefObject<HTMLDivElement | null>) => {
  useBeforePaint(() => {
    const stage = stageRef.current;
    if (!stage || !('IntersectionObserver' in window)) return;
    if (!window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)').matches) return;
    const r = stage.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    // A stage taller than the screen could never be 35% visible.
    const threshold = Math.min(0.35, (window.innerHeight * 0.9) / Math.max(1, r.height));
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        stage.setAttribute('data-in', '');
        io.disconnect();
      },
      { threshold },
    );
    stage.setAttribute('data-armed', '');
    io.observe(stage);
    return () => io.disconnect();
  }, []);
};

const CheckBadge = () => (
  <span aria-hidden="true" className="check-badge mt-[3px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full">
    <Check className="h-[11px] w-[11px]" strokeWidth={3.25} />
  </span>
);

const StepList = ({ steps, side }: { steps: Step[]; side: 'l' | 'r' }) => (
  <ul className={`cs-col cs-col--${side}`}>
    {steps.map((step) => (
      <li key={step.title} className="cs-step">
        <CheckBadge />
        <span>
          <span className={`block ${cardTitle}`}>{step.title}</span>
          <span className={`mt-1 block ${cardBody}`}>{step.line}</span>
        </span>
      </li>
    ))}
  </ul>
);

type StandardProps = {
  /** The small label above the heading; none when omitted. */
  eyebrow?: string;
  title: React.ReactNode;
  lead: string;
  /** Alt text for the report picture: "Sample pool service report for a
   *  {Location} pool on a phone, showing ...". */
  reportAlt: string;
  /** The heading's id (the section's accessible name). */
  titleId?: string;
  /** 768–999px: two lists of three side by side, instead of one column. */
  splitOnTablet?: boolean;
  /** Hide the closing "Get my price" and its line below 768px. */
  footerFromTablet?: boolean;
  /** Three steps either side of the phone; the standard six when omitted. */
  steps?: { left: Step[]; right: Step[] };
  /** The line beside the closing button. */
  footnote?: string;
  /** The section background: the light gray (default) or white, whichever
   *  keeps the page's white and gray sections alternating. */
  background?: 'alt' | 'white';
};

export const ClearwaterStandard = ({
  eyebrow,
  title,
  lead,
  reportAlt,
  titleId = 'cw-standard-title',
  splitOnTablet = false,
  footerFromTablet = false,
  steps = { left: LEFT, right: RIGHT },
  footnote = 'All six steps, one flat rate.',
  background = 'alt',
}: StandardProps) => {
  const stageRef = useRef<HTMLDivElement>(null);
  useStepReveal(stageRef);

  return (
    <section
      aria-labelledby={titleId}
      className={`overflow-x-clip ${background === 'white' ? 'bg-white' : 'bg-surface-alt'} ${sectionPad}`}
    >
      <div className="cs-container page-container px-4">
        <div className="mx-auto max-w-[40rem] text-center">
          {eyebrow && (
            <p
              className={`inline-flex items-center gap-3 text-sc-blue ${eyebrowType} before:h-px before:w-6 before:bg-current before:opacity-50 after:h-px after:w-6 after:bg-current after:opacity-50`}
            >
              {eyebrow}
            </p>
          )}
          <h2 id={titleId} className={`${eyebrow ? 'mt-3 ' : ''}${h2}`}>
            {title}
          </h2>
          <p className={`${sub} mx-auto max-w-[34rem]`}>{lead}</p>
        </div>

        {/* mt-8 lg:mt-12: the section's header gap. */}
        <div ref={stageRef} className={`cs-stage mt-8 lg:mt-12${splitOnTablet ? ' cs-stage--split' : ''}`}>
          <div aria-hidden="true" className="cs-glow" />
          <StepList steps={steps.left} side="l" />
          {/* The centering wrapper stays inside .cs-phone: below 1000px that
              box is capped at 400px, and as a flex box itself it would squash
              the phone's 654px box and shift the 90% scale. */}
          <div className="cs-phone">
            <div className="flex justify-center">
              <ReportPhoneImage location="clearwater" shadow="light" alt={reportAlt} />
            </div>
          </div>
          <StepList steps={steps.right} side="r" />
        </div>

        <div className={`cs-footer${footerFromTablet ? ' cs-footer--from-tablet' : ''}`}>
          <QuoteButton />
          <p className={finePrint}>{footnote}</p>
        </div>
      </div>
    </section>
  );
};
