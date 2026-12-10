/*
 * The Gmail app's chrome around the service-report email, shared by every
 * phone that shows it (HomeHeroPhone's HTML report and ReportPhoneImage's
 * pictures): the toolbar under the status bar and the Reply / Forward bar.
 * Both decorative and aria-hidden. Sized for the 300px PhoneFrame device.
 */

export const GMAIL_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/** Back, archive, delete, unread, more. White; a hairline once the email has scrolled. */
export const GmailToolbar = ({ scrolled = false }: { scrolled?: boolean }) => (
  <div
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-between border-b bg-white px-3 pb-1.5 pt-2 transition-colors duration-150 ${
      scrolled ? 'border-black/20' : 'border-transparent'
    }`}
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
    <div className="flex items-center gap-3.5 text-[#5f6368]">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="4" rx="0.5" />
        <path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8" />
        <line x1="10" y1="13" x2="14" y2="13" />
      </svg>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
        <path d="M10 11v6M14 11v6" />
      </svg>
      <div className="relative">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8]" />
      </div>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="12" r="1.6" />
        <circle cx="12" cy="12" r="1.6" />
        <circle cx="19" cy="12" r="1.6" />
      </svg>
    </div>
  </div>
);

/**
 * The email's space below the toolbar ends this far above the screen's bottom
 * edge: clear of the Reply / Forward bar (22px up, ~30px tall), which in turn
 * clears the home indicator.
 */
export const GMAIL_CONTENT_BOTTOM = 'pb-[64px]';

const pill =
  'flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#3c4043]';

/** Reply / Forward / react, pinned 20px (rendered) above the screen's bottom edge. */
export const GmailReplyBar = () => (
  <div
    aria-hidden="true"
    className="absolute inset-x-0 bottom-[22.22px] z-30 flex items-center gap-2 px-3"
    style={{ fontFamily: GMAIL_FONT }}
  >
    <div className={pill}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 17 3 11 9 5" />
        <path d="M3 11h11a6 6 0 016 6v2" />
      </svg>
      Reply
    </div>
    <div className={pill}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="15 17 21 11 15 5" />
        <path d="M21 11H10a6 6 0 00-6 6v2" />
      </svg>
      Forward
    </div>
    <div className="flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[#dadce0] bg-white text-[#5f6368]">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <circle cx="9" cy="10" r="0.6" fill="currentColor" />
        <circle cx="15" cy="10" r="0.6" fill="currentColor" />
        <path d="M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" strokeLinecap="round" />
      </svg>
    </div>
  </div>
);
