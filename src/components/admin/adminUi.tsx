/**
 * Small shared chrome for the admin document builders: the dark form section
 * card, and the light preview blocks/rows that mirror the PDF.
 *
 * PreviewRow renders NOTHING when its value is blank — the PDF does the same, so
 * an unfilled field never leaves a stray label behind on either side.
 */
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * `stacked`: the spacing of a labels-above form (the New Proposal builder):
 * 24px padding (18px by 16px on a phone) and 18px between rows.
 */
const sectionBox = (stacked?: boolean) =>
  stacked
    ? 'border border-[#e3e8ef] bg-white rounded-[12px] px-4 py-[18px] sm:p-6'
    : 'border border-[#e3e8ef] bg-white rounded-[12px] p-5 sm:p-6';
const sectionRows = (stacked?: boolean) => (stacked ? 'space-y-[18px]' : 'space-y-5');

export const Section = ({
  title,
  stacked,
  children,
}: {
  title: string;
  stacked?: boolean;
  children: React.ReactNode;
}) => (
  <section className={sectionBox(stacked)}>
    <h2 className={`${stacked ? 'mb-[18px]' : 'mb-5'} font-display text-base font-bold text-[#0a1628]`}>{title}</h2>
    <div className={sectionRows(stacked)}>{children}</div>
  </section>
);

/**
 * A Section that starts SHUT for input that is usually skipped.
 *
 * Pool size is optional and most quotes are written off site, where nobody has
 * the dimensions — so the section spent its height asking a question the
 * operator could not answer. Collapsed, it is one row that says it is optional;
 * a draft that already has data in it mounts open (pass defaultOpen), so
 * collapsing never hides something typed.
 *
 * State is deliberately component-local rather than in the draft: whether a
 * panel is open is about THIS sitting, not about the proposal.
 */
export const CollapsibleSection = ({
  title,
  hint,
  defaultOpen = false,
  stacked,
  children,
}: {
  title: string;
  /** Muted note beside the chevron while shut, e.g. "Optional". */
  hint?: string;
  defaultOpen?: boolean;
  stacked?: boolean;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={sectionBox(stacked)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-3 text-left ${stacked ? 'min-h-11 -my-2.5' : ''}`}
      >
        <h2 className="font-display text-base font-bold text-[#0a1628]">{title}</h2>
        <span className="flex shrink-0 items-center gap-2">
          {!open && hint ? <span className="text-xs text-[#5b6676]">{hint}</span> : null}
          <ChevronDown
            className={`h-4 w-4 text-[#5b6676] transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>
      {open ? <div className={`${stacked ? 'mt-[18px]' : 'mt-5'} ${sectionRows(stacked)}`}>{children}</div> : null}
    </section>
  );
};

export const PreviewBlock = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-brand-blue-dark">{label}</div>
    <div className="space-y-1">{children}</div>
  </div>
);

export const PreviewRow = ({ label, value }: { label: string; value?: string }) => {
  const v = (value ?? '').trim();
  if (!v) return null;
  return (
    <div className="flex gap-3">
      <span className="w-28 shrink-0 text-stone-500">{label}</span>
      <span className="flex-1 text-stone-800">{v}</span>
    </div>
  );
};
