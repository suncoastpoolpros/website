import { Download, LoaderCircle } from "lucide-react";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/contact";

/*
 * The pieces the quote page and the confirm-and-sign screen share, so the two
 * read as one site: the letterhead across the top, and the download link.
 */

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
