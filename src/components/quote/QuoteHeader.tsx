import { Download, LoaderCircle } from "lucide-react";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/contact";

/*
 * The pieces every screen of a quote shares (loading, the proposal, confirm
 * and sign, accepted, errors), so they read as one page that fills in rather
 * than as screens swapping: the letterhead, the column, the loading
 * placeholder and the download link.
 */

/** The white page every quote screen sits on. */
export const QUOTE_PAGE =
  "force-static-motion min-h-dvh bg-white font-sans text-[#0a1628] antialiased";

/** The reading column under the letterhead. */
export const QUOTE_COLUMN =
  "mx-auto w-full max-w-[760px] px-4 pb-[calc(48px+env(safe-area-inset-bottom))] pt-9 sm:max-w-[880px] sm:px-6 sm:pb-[calc(64px+env(safe-area-inset-bottom))] sm:pt-[52px]";

export const QUOTE_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1669AE]";

/**
 * Logo left, phone right. On a phone the rule runs the full width of the
 * screen and the number stands alone; from 640px the rule stops at the 880px
 * column's edges, "Text or call" leads the number, and everything is a size
 * up (46x30 logo, 18px name, 16px phone, 20px padding).
 */
export const QuoteHeader = () => (
  <header className="border-b border-[#e6e9ee] sm:border-b-0">
    <div className="mx-auto w-full max-w-[880px] px-4 sm:px-6">
      <div className="flex items-center justify-between gap-4 py-4 sm:border-b sm:border-[#e6e9ee] sm:py-5">
        <span className="flex items-center gap-2.5 sm:gap-3">
          <img src="/icon-mark.svg" alt="" width={34} height={22} className="h-[22px] w-[34px] sm:h-[30px] sm:w-[46px]" />
          <span className="text-[15px] font-[550] tracking-[-0.01em] text-[#0a1628] sm:text-[18px]">Suncoast Pool Pros</span>
        </span>
        <a
          href={PHONE_HREF}
          className={`-my-3 inline-flex min-h-11 items-center gap-1.5 rounded-sm py-3 text-[14px] font-medium text-[#0a1628] underline-offset-[3px] hover:underline sm:gap-2 sm:text-[16px] ${QUOTE_FOCUS}`}
        >
          <span className="hidden text-[#5b6472] sm:inline">Text or call</span>
          <span className="tabular-nums">{PHONE_DISPLAY}</span>
        </a>
      </div>
    </div>
  </header>
);

/**
 * "Download full proposal" (its accessible name): a "PDF" badge, "Save", a
 * hairline and the download icon, outlined like Decline (the same border and
 * hover). Shared by the quote page and the confirm and sign screen; each
 * places it.
 *
 * From 640px: 44px tall. Phones: a 30px chip with the badge and the icon only,
 * whose tap area a transparent ::before stretches to 44px tall without
 * changing what shows. On hover the icon turns blue and drops 2px.
 */
export const DownloadProposalButton = ({
  onDownload,
  pdfState,
  className = "",
}: {
  onDownload: () => void;
  pdfState: "idle" | "working" | "error";
  className?: string;
}) => (
  <button
    type="button"
    onClick={onDownload}
    disabled={pdfState === "working"}
    aria-label="Download full proposal"
    className={`group relative inline-flex h-[30px] shrink-0 items-center gap-[7px] rounded-[8px] border border-[#dfe4ea] bg-white pl-[5px] pr-[9px] text-[#0a1628] transition-colors duration-150 before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:border-[#c3ccd6] hover:bg-[#f6f8fa] disabled:opacity-60 sm:h-11 sm:gap-2.5 sm:rounded-[10px] sm:pl-2.5 sm:pr-[14px] sm:text-[15px] sm:font-semibold sm:before:hidden ${QUOTE_FOCUS} ${className}`}
  >
    <span className="rounded-[5px] bg-[linear-gradient(var(--color-sc-azure-light),var(--color-sc-azure-dark))] px-1.5 py-[3px] text-[10.5px] font-bold leading-none tracking-[0.03em] text-white sm:text-[11px]">
      PDF
    </span>
    <span className="hidden sm:inline">{pdfState === "working" ? "Preparing your PDF…" : "Save"}</span>
    {/* 10px gap plus 2px: 12px between the hairline and the icon. */}
    <span aria-hidden="true" className="hidden h-5 w-px bg-[#dfe4ea] sm:mr-0.5 sm:block" />
    {pdfState === "working" ? (
      <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin sm:h-[18px] sm:w-[18px]" />
    ) : (
      <Download
        aria-hidden="true"
        className="h-4 w-4 text-[#0a1628] transition-[translate,color] duration-[180ms] ease-[ease] group-hover:translate-y-0.5 group-hover:text-sc-azure sm:h-[18px] sm:w-[18px]"
      />
    )}
  </button>
);

const Bar = ({ className }: { className: string }) => <div className={`rounded-[6px] bg-[#eef1f5] ${className}`} />;

/**
 * What stands in for the proposal while it loads: the same column with quiet
 * blocks where the title, the details and the first sections will be. This is
 * also what the prerendered HTML carries, so it is on screen before any script
 * runs, and the proposal then fills in underneath a header that never moves.
 * No spinner and no animation: nothing here should catch the eye.
 */
export const QuoteSkeleton = () => (
  <main className={QUOTE_COLUMN} aria-busy="true">
    <h1 className="sr-only">Your proposal</h1>
    <p role="status" className="sr-only">
      Loading your proposal…
    </p>
    <div aria-hidden="true">
      <Bar className="h-[13px] w-[124px]" />
      <Bar className="mt-3 h-[34px] w-[62%] max-w-[300px]" />
      <Bar className="mt-3.5 h-4 w-[84%] max-w-[380px]" />
      <div className="mt-8 border-t border-[#e6e9ee] pt-6 sm:mt-10 sm:pt-7">
        <Bar className="h-4 w-[150px]" />
        <Bar className="mt-2.5 h-4 w-[240px] max-w-[80%]" />
        <Bar className="mt-2.5 h-4 w-[190px] max-w-[64%]" />
      </div>
      <div className="mt-10 h-[150px] rounded-[12px] bg-[#f6f8fb] sm:mt-12 sm:h-[132px]" />
      <Bar className="mt-[52px] h-6 w-[230px] max-w-[70%] sm:mt-14" />
      <Bar className="mt-6 h-4 w-full" />
      <Bar className="mt-2.5 h-4 w-[92%]" />
      <Bar className="mt-2.5 h-4 w-[78%]" />
    </div>
  </main>
);
