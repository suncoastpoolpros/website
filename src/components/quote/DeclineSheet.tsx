import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { DECLINE_REASONS, type DeclineReasonKey } from "@/components/admin/declineReasons";
import { useScrollLock } from "@/lib/useScrollLock";
import { QUOTE_FOCUS } from "@/components/quote/QuoteHeader";

/*
 * "Going a different route?": the reason sheet behind the quote's Decline
 * button, in the quote page's own type, colours and controls.
 *
 * One question, one tap, and an optional note nobody is obliged to fill in.
 * Every extra field here is a reason to close the tab instead, so there is no
 * email box, no signature and no confirmation step: they have already
 * decided, and this is a favour they are doing us.
 *
 * A bottom sheet on a phone, a centred dialog from 640px. It behaves as a
 * dialog should: focus moves into it and stays there, Escape or a tap outside
 * closes it, the page behind does not scroll, and focus returns to whatever
 * opened it.
 */

type Props = {
  reason: DeclineReasonKey | null;
  onReason: (key: DeclineReasonKey) => void;
  note: string;
  onNote: (note: string) => void;
  busy: boolean;
  onSubmit: () => void;
  onClose: () => void;
};

const FOCUSABLE = 'button:not([disabled]), textarea, a[href], input, [tabindex]:not([tabindex="-1"])';

export const DeclineSheet = ({ reason, onReason, note, onNote, busy, onSubmit, onClose }: Props) => {
  const panel = useRef<HTMLDivElement>(null);
  useScrollLock(true);

  useEffect(() => {
    // Where focus goes back to on close: whatever opened the sheet, or the
    // Decline button itself when nothing held focus (Safari does not focus a
    // button on tap, so on an iPhone the opener is the page body).
    const active = document.activeElement as HTMLElement | null;
    const opener =
      active && active !== document.body
        ? active
        : document.querySelector<HTMLElement>("[data-decline-trigger]");
    panel.current?.querySelector<HTMLElement>('[role="radio"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(10,22,40,0.45)] sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="decline-title"
        aria-describedby="decline-desc"
        className="max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[16px] bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 font-sans text-[#0a1628] shadow-[0_-8px_32px_rgba(10,22,40,0.18)] antialiased sm:rounded-[12px] sm:px-6 sm:pb-6 sm:pt-6 sm:shadow-[0_16px_48px_rgba(10,22,40,0.22)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="decline-title" className="text-[20px] font-[550] leading-tight tracking-[-0.02em]">
              What made the difference?
            </h2>
            <p id="decline-desc" className="mt-1.5 text-[15px] leading-[1.5] text-[#5b6472]">
              One tap is plenty. Nothing here commits you to anything, and your quote stays live either way.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`-mr-2.5 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-[#5b6472] transition-colors hover:bg-[#f1f4f7] hover:text-[#0a1628] ${QUOTE_FOCUS}`}
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div role="radiogroup" aria-labelledby="decline-title" className="mt-5 flex flex-col gap-2">
          {DECLINE_REASONS.map((r) => {
            const on = reason === r.key;
            return (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onReason(r.key)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-[10px] border px-4 py-3 text-left text-[15px] leading-snug transition-colors ${
                  on
                    ? "border-[#1669AE] bg-[#f4f8fc] font-[550]"
                    : "border-[#e6e9ee] hover:border-[#b9c6d4] hover:bg-[#f8fafc]"
                } ${QUOTE_FOCUS}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                    on ? "border-[#1669AE]" : "border-[#9fb3c8]"
                  }`}
                >
                  {on && <span className="h-2.5 w-2.5 rounded-full bg-[#1669AE]" />}
                </span>
                {r.label}
              </button>
            );
          })}
        </div>

        <label className="mt-5 block">
          <span className="text-[14px] font-[550]">
            Anything else? <span className="font-normal text-[#5b6472]">(optional)</span>
          </span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => onNote(e.target.value)}
            className="mt-1.5 block w-full rounded-[10px] border border-[#cdd5df] px-3.5 py-3 text-[16px] leading-[1.5] text-[#0a1628] transition-colors focus:border-[#1669AE] focus:outline-none focus:ring-2 focus:ring-[#1669AE]/20"
          />
        </label>

        <button
          type="button"
          onClick={onSubmit}
          disabled={!reason || busy}
          className={`mt-5 flex h-12 w-full items-center justify-center rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#1669AE] ${QUOTE_FOCUS}`}
        >
          {busy ? "Sending…" : "Send feedback"}
        </button>
        <p className="mt-3 text-center text-[13px] text-[#6b7280]">
          This doesn&rsquo;t cancel anything. You can still accept later.
        </p>
      </div>
    </div>
  );
};
