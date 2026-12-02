/**
 * Labels-above fields for the admin builders (the New Proposal builder first).
 *
 * Same names as `adminFields.tsx`, so a builder switches by its import. The
 * label sits above the box instead of floating inside it: 13px, always visible,
 * so a half-filled form on a phone still says what every box is.
 *
 * Mobile first: 48px boxes with 16px text on a phone (iOS Safari zooms the page
 * when a focused field is under 16px), 46px and 15px from 640px.
 */
import React from 'react';
import { SELECT_CHEVRON_IMAGE } from '@/components/FormField';
import { ADMIN_CONTROL_PAINT } from './adminTheme';

const BOX = `w-full border ${ADMIN_CONTROL_PAINT} text-[16px] placeholder-[#8a95a3] transition-[border-color,box-shadow] sm:text-[15px]`;

export const fieldClass = `${BOX} h-12 px-3.5 text-[#0a1628] sm:h-[46px]`;

/**
 * A select's text colour says whether it has been answered (see selectTone), so
 * none is set here. Its options are always dark: some browsers paint the open
 * list in the select's own colour.
 */
export const selectClass = `${BOX} h-12 cursor-pointer appearance-none bg-no-repeat bg-[right_0.875rem_center] bg-[length:0.75rem_0.75rem] pl-3.5 pr-10 sm:h-[46px] [&_option]:text-[#0a1628] [&_optgroup]:text-[#0a1628] ${SELECT_CHEVRON_IMAGE}`;

/** Placeholder grey while the select still shows "Select…", dark once answered. */
export const selectTone = (value: string): string => (value ? 'text-[#0a1628]' : 'text-[#8a95a3]');

export const textareaClass = `${BOX} resize-y px-3.5 py-[11px] leading-[1.5] text-[#0a1628]`;

/**
 * Helper text under a field: 6px below it inside a stacked section, whose rows
 * are 18px apart (so the hint pulls up 12px), and the full 18px stays between
 * the hint and the next label, so the two can never overlap.
 */
export const hintClass = '-mt-3 text-[13px] leading-[1.45] text-[#5b6676]';

/** A field label, and the label over a group of choice pills. */
export const labelClass = 'block text-[13px] font-medium leading-[1.35] text-[#3d4a5c]';

export const FieldShell = ({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={className}>
    <label htmlFor={id} className={`${labelClass} mb-1.5`}>
      {label}
    </label>
    {children}
  </div>
);
