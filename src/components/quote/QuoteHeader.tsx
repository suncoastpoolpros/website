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
 * column's edges and "Text or call" leads the number.
 */
export const QuoteHeader = () => (
  <header className="border-b border-[#e6e9ee] sm:border-b-0">
    <div className="mx-auto w-full max-w-[880px] px-4 sm:px-6">
      <div className="flex items-center justify-between gap-4 py-4 sm:border-b sm:border-[#e6e9ee]">
        <span className="flex items-center gap-2.5">
          <img src="/icon-mark.svg" alt="" width={34} height={22} className="h-[22px] w-[34px]" />
          <span className="text-[15px] font-[550] tracking-[-0.01em] text-[#0a1628]">Suncoast Pool Pros</span>
        </span>
        <a
          href={PHONE_HREF}
          className={`-my-3 inline-flex min-h-11 items-center gap-1.5 rounded-sm py-3 text-[14px] font-medium text-[#0a1628] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
        >
          <span className="hidden text-[#5b6472] sm:inline">Text or call</span>
          <span className="tabular-nums">{PHONE_DISPLAY}</span>
        </a>
      </div>
    </div>
  </header>
);

/**
 * "Download full proposal": a 44px icon button on a phone, a black text link
 * with its icon from 640px.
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
    className={`-mr-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-[#0a1628] disabled:opacity-60 sm:mr-0 sm:flex sm:w-auto sm:items-center sm:gap-2 sm:rounded-sm sm:text-[15px] sm:font-semibold sm:underline-offset-[3px] sm:hover:underline ${QUOTE_FOCUS} ${className}`}
  >
    {pdfState === "working" ? (
      <LoaderCircle aria-hidden="true" className="h-[22px] w-[22px] animate-spin sm:h-[18px] sm:w-[18px]" />
    ) : (
      <Download aria-hidden="true" className="h-[22px] w-[22px] sm:h-[18px] sm:w-[18px]" />
    )}
    <span className="hidden sm:inline">{pdfState === "working" ? "Preparing your PDF…" : "Download full proposal"}</span>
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
