/**
 * The builders' floating-label fields in the admin palette. Same component and
 * same names as `@/components/FormField`, so a builder only changes its import:
 * the public forms keep the site skin, the admin gets white controls with the
 * standard border, radius and focus ring (see `adminTheme.ts`).
 */
import { FieldShell as SiteFieldShell, fieldClassesFor, type FieldShellProps } from '@/components/FormField';
import { ADMIN_CONTROL_SKIN, ADMIN_LABEL_TONE } from './adminTheme';

export const { fieldClass, selectClass, textareaClass } = fieldClassesFor(ADMIN_CONTROL_SKIN);

export const FieldShell = (props: Omit<FieldShellProps, 'labelTone'>) => (
  <SiteFieldShell {...props} labelTone={ADMIN_LABEL_TONE} />
);
