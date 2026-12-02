/**
 * The admin area's shared standards: one column, one white page, three
 * containers, one palette. Every admin screen takes its look from here, so a
 * change is made once and nothing drifts page by page.
 *
 * THE COLUMN is the customer quote page's (880px with 24px side padding, 16px
 * on a phone), so the left and right edges line up between what the owner
 * sees and what the customer sees. The builders with a live preview beside
 * the form (inspection) uses the wide column, because two usable columns do
 * not fit in 832px; the New Proposal builder is one column with its preview in
 * a panel, so it is on the standard column. The Lead Finder's app shell runs
 * full width.
 * The shared header (adminKit's AdminHeader) takes the width of the page under it.
 *
 * THREE CONTAINERS, and no others: default (white), blue (a selected choice,
 * or a box asking for action) and green (approved or successful). Radius 12px
 * for cards, 10px for controls; no shadows at rest, a soft one on hover.
 *
 * COLOUR. Blue is for things that can be clicked; prices and plain data are
 * never blue. Every green is the homepage's emerald (#10b981).
 */

export const ADMIN_COLOR = {
  text: '#0a1628',
  strong: '#3d4a5c',
  secondary: '#5b6676',
  faint: '#8a95a3',
  blue: '#1669AE',
  blueHover: '#135d9b',
  green: '#10b981',
  red: '#d64545',
  controlBorder: '#dfe4ea',
} as const;

/** The white page every admin screen sits on. */
export const ADMIN_PAGE = 'min-h-dvh bg-white font-sans text-[#0a1628] antialiased';

/** The standard content column: 832px of content, centred. */
export const ADMIN_COLUMN = 'mx-auto w-full max-w-[880px] px-4 sm:px-6';

/** The builders with a live preview beside the form: 1152px of content, centred. */
export const ADMIN_WIDE_COLUMN = 'mx-auto w-full max-w-[1216px] px-4 md:px-8';

/**
 * The height left under the shared header (64px plus its 1px hairline), for a
 * screen that centres in what remains: a full 100dvh would scroll by 65px.
 */
export const ADMIN_BELOW_HEADER = 'min-h-[calc(100dvh-65px)]';

/** The three containers. */
export const CONTAINER = {
  default: 'rounded-[12px] border border-[#e3e8ef] bg-white',
  blue: 'rounded-[12px] border border-[#b9d3ea] bg-[#f4f8fc]',
  /** A selected tab or tile. */
  blueSelected: 'rounded-[10px] border border-[#1669AE] bg-[#edf5fc]',
  green: 'rounded-[12px] border border-[#a7f3d0] bg-[#f6fefa]',
} as const;

export const ADMIN_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1669AE]';

/**
 * The paint every admin control shares: white, the control border, 10px
 * radius, a blue focus ring. No border width or placeholder colour here: the
 * floating-label fields need a transparent placeholder.
 */
export const ADMIN_CONTROL_SKIN =
  'rounded-[10px] border-[#dfe4ea] bg-white text-[#0a1628] hover:border-[#c3ccd6] focus:border-[#1669AE] focus:outline-none focus:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]';

/** The same paint without a text colour, for a select whose colour shows whether it is answered. */
export const ADMIN_CONTROL_PAINT =
  'rounded-[10px] border-[#dfe4ea] bg-white hover:border-[#c3ccd6] focus:border-[#1669AE] focus:outline-none focus:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]';

/** The floating label's colour on an admin field. */
export const ADMIN_LABEL_TONE = 'text-[#5b6676]';

/** A text input or select: white, 44px, the control border. */
export const ADMIN_CONTROL = `h-11 border ${ADMIN_CONTROL_SKIN} text-[14px] placeholder-[#8a95a3] transition-[border-color,box-shadow]`;

/** A plain input without a floating label (the builders' compact rows). */
export const ADMIN_ROW_INPUT = `h-12 w-full border ${ADMIN_CONTROL_SKIN} px-4 placeholder-[#8a95a3] transition-[border-color,box-shadow]`;

/** The secondary button: white, outlined. */
export const ADMIN_BUTTON_OUTLINE = `inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#dfe4ea] bg-white font-medium text-[#0a1628] transition-colors hover:border-[#c3ccd6] hover:bg-[#f6f8fa] disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_FOCUS}`;

/** The primary button: brand blue. */
export const ADMIN_BUTTON_PRIMARY = `inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#1669AE] font-semibold text-white transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#1669AE] ${ADMIN_FOCUS}`;
