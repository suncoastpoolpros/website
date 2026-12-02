import React from 'react';

/**
 * Shared form field styling used by the signup page and the homepage quote form.
 * Light "almost white" fields with a floating label that starts centered inside
 * an empty field and animates up on focus / when filled.
 */

// The colours, radius and focus treatment of a field. The public forms use the
// site skin; the admin passes its own (see `admin/adminFields.tsx`), so both
// share one floating-label component and only the paint differs.
const SITE_SKIN =
  'rounded-xl border-stone-300 bg-stone-100 text-stone-900 hover:border-stone-400 focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/50';

// Native <select>: the browser chevron sits inconsistently far to the right, so
// it is hidden and a custom SVG chevron is painted 1.25rem from the right edge.
// The image on its own is exported for selects that place it themselves.
export const SELECT_CHEVRON_IMAGE = `bg-[image:url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 12%27 fill=%27none%27 stroke=%27%23737373%27 stroke-width=%271.75%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27><polyline points=%273 4.5 6 7.5 9 4.5%27/></svg>")]`;
const SELECT_CHEVRON = `cursor-pointer appearance-none pr-12 bg-no-repeat bg-[right_1.25rem_center] bg-[length:0.75rem_0.75rem] ${SELECT_CHEVRON_IMAGE}`;

/**
 * The input, select and textarea classes for one skin.
 * `h-14` (56px) locks inputs, selects, and the date field to one height so a
 * row of mixed controls lines up exactly. `pt-6 pb-2` leaves room for the
 * floated label and keeps the value text in the lower portion of the field.
 * The textarea has no fixed height (it grows with rows).
 */
export const fieldClassesFor = (skin: string) => {
  const shape = 'peer w-full border px-5 pt-6 pb-2 focus:outline-none transition-all';
  const base = `${shape} h-14 ${skin}`;
  return {
    fieldClass: `${base} placeholder-transparent`,
    selectClass: `${base} ${SELECT_CHEVRON}`,
    textareaClass: `${shape} ${skin} placeholder-transparent resize-y`,
  };
};

export const { fieldClass, selectClass, textareaClass } = fieldClassesFor(SITE_SKIN);

// Floating label base (its colour comes from the skin's label tone).
const floatLabelBase = 'pointer-events-none absolute left-5 transition-all duration-150';
const SITE_LABEL_TONE = 'text-stone-500';
// Forced small/top position — used for selects & date inputs that never report
// `placeholder-shown`.
const floatLabelFloating = 'top-2 text-xs font-semibold';
const floatLabelFloatOnFill =
  'peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-xs peer-focus:font-semibold peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-semibold';
// Single-line resting state: vertically centered when empty.
const floatLabelResting = `top-1/2 -translate-y-1/2 text-base ${floatLabelFloatOnFill}`;
// Multiline (textarea) resting state: anchored near the top, not centered.
const floatLabelRestingMultiline = `top-4 text-base ${floatLabelFloatOnFill}`;

export interface FieldShellProps {
  id: string;
  label: React.ReactNode;
  /** When true, the label stays in the small top position (selects, date). */
  floated?: boolean;
  /** Anchor the resting label to the top instead of centering (textarea). */
  multiline?: boolean;
  className?: string;
  /** The label's colour class; the admin passes its own palette. */
  labelTone?: string;
  children: React.ReactNode;
}

// Wraps a control + its floating label. The control is passed as children so
// inputs, selects, and textareas can all reuse the same shell.
export const FieldShell = ({
  id,
  label,
  floated,
  multiline,
  className,
  labelTone = SITE_LABEL_TONE,
  children,
}: FieldShellProps) => {
  const labelState = floated
    ? floatLabelFloating
    : multiline
      ? floatLabelRestingMultiline
      : floatLabelResting;
  return (
    <div className={`relative ${className ?? ''}`}>
      {children}
      <label htmlFor={id} className={`${floatLabelBase} ${labelTone} ${labelState}`}>
        {label}
      </label>
    </div>
  );
};
