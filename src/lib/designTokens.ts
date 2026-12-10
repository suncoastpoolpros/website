/**
 * The site-wide section standard (Dec 2026): one set of section paddings, one
 * type scale and two card radii for every page. The colors are theme tokens in
 * src/index.css (text-ink, text-ink-muted, text-ink-faint, text-brand,
 * bg-surface-alt, border-card-line, text-ok); these are the class strings that
 * use them. Change a value here and every section that uses it follows.
 *
 * Breakpoints: phone under 640px, tablet 640 to 1023px (sm), desktop 1024px
 * and up (lg).
 *
 * Hero sections keep their own, larger type and are exempt. FAQ question rows
 * keep their own size.
 *
 * Backgrounds: light sections alternate white and bg-surface-alt (#f7f9fc), so
 * two adjacent sections never share a light background. Dark sections stay
 * dark. No borders between sections.
 */

/** Section vertical padding: 72px phone, 88px tablet, 112px desktop. */
export const sectionPad = 'py-[72px] sm:py-[88px] lg:py-[112px]';
/** Top padding only, for a section that continues the one above it. */
export const sectionPadTop = 'pt-[72px] sm:pt-[88px] lg:pt-[112px]';
/** Bottom padding only. */
export const sectionPadBottom = 'pb-[72px] sm:pb-[88px] lg:pb-[112px]';

/** Section headline (h2): 27px phone, 30px from tablet; 600; 1.18; -0.02em. Add a color. */
export const h2Type = 'text-balance text-[27px] font-semibold leading-[1.18] tracking-[-0.02em] sm:text-[30px]';
/** The h2 on a light section (navy). */
export const h2 = `${h2Type} text-ink`;
/** The h2 on a dark section. */
export const h2Dark = `${h2Type} text-white`;

/** Subhead under an h2: 16px apart, 17px (16px phone), 1.55. Add a color. */
export const subType = 'mt-4 text-pretty text-[16px] leading-[1.55] sm:text-[17px]';
/** The subhead on a light section (muted navy). */
export const sub = `${subType} text-ink-muted`;
/** The subhead on a dark section. */
export const subDark = `${subType} text-white/[0.72]`;

/** The gap from a section's header block (h2 + subhead) to its content: 32px, 48px desktop. */
export const headerGap = 'mt-8 lg:mt-12';

/** Card and step titles (h3 level): 18px, 600. Add a color (text-ink on light). */
export const cardTitleType = 'text-[18px] font-semibold leading-[1.3] tracking-[-0.01em]';
export const cardTitle = `${cardTitleType} text-ink`;
/** Card and step descriptions: 15px, 1.55. Add a color (text-ink-muted on light). */
export const cardBodyType = 'text-[15px] leading-[1.55]';
export const cardBody = `${cardBodyType} text-ink-muted`;

/** Eyebrow labels: 12px, 600, uppercase, 0.09em. Add a color (text-ink-faint on light). */
export const eyebrowType = 'text-[12px] font-semibold uppercase tracking-[0.09em]';
export const eyebrow = `${eyebrowType} text-ink-faint`;

/** Fine print: 13.5px, muted. */
export const finePrint = 'text-[13.5px] leading-[1.5] text-ink-muted';

/** Small cards (service, review, guarantee): 12px corners. */
export const cardRadius = 'rounded-[12px]';
/** Large container cards (the pricing card): 16px corners. */
export const panelRadius = 'rounded-[16px]';
/** The card border. */
export const cardBorder = 'border border-card-line';
