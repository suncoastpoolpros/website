import { useEffect, useRef, type MouseEvent } from "react";
import { Check, X } from "lucide-react";
import { DECLINE_REASONS, type DeclineReasonKey } from "@/components/admin/declineReasons";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/contact";
import { useScrollLock } from "@/lib/useScrollLock";
import { QUOTE_FOCUS } from "@/components/quote/QuoteHeader";

/*
 * "Decline this proposal": the popup behind the quote's Decline button.
 *
 * SUBMITTING DECLINES THE PROPOSAL. It is recorded as declined (with the date),
 * shows as Declined in Sent Quotes, and the customer is told we will stop
 * following up. A reason is optional: "Decline proposal" works the moment the
 * popup opens, because declining must never depend on explaining.
 *
 * A bottom sheet on a phone, a centred dialog from 640px. It behaves as a
 * dialog should: focus moves into it and stays there, Escape or a tap outside
 * closes it, the page behind does not scroll, and focus returns to Decline.
 *
 * NO GHOST TAPS. Nothing inside responds to a click until a fresh press has
 * started inside it, so the tap that opened the popup can never land on the
 * reason row that appears under the finger. Keyboard presses (a click with
 * detail 0) are always allowed.
 */

type Props = {
  reason: DeclineReasonKey | null;
  onReason: (key: DeclineReasonKey) => void;
  note: string;
  onNote: (note: string) => void;
  busy: boolean;
  /** Set when the decline could not be recorded; the customer can retry. */
  error: string;
  /** Declined: the popup shows the confirmation. */
  done: boolean;
  /** For "Thanks for letting us know, Doug." Blank leaves the name out. */
  firstName: string;
  onSubmit: () => void;
  onClose: () => void;
};

const FOCUSABLE = 'button:not([disabled]), textarea, a[href], input, [tabindex]:not([tabindex="-1"])';
const FOCUS_RING = "focus:border-[#1669AE] focus:outline-none focus:shadow-[0_0_0_3px_rgba(22,105,174,0.16)]";

export const DeclineSheet = ({ reason, onReason, note, onNote, busy, error, done, firstName, onSubmit, onClose }: Props) => {
  const panel = useRef<HTMLDivElement>(null);
  const doneTitle = useRef<HTMLHeadingElement>(null);
  const armed = useRef(false);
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
    // The dialog itself takes focus, not the first reason, so nothing looks
    // chosen before the customer chooses it.
    panel.current?.focus();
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
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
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

  // The confirmation is announced: focus moves to its title.
  useEffect(() => {
    if (done) doneTitle.current?.focus();
  }, [done]);

  const guard = (e: MouseEvent) => {
    if (!armed.current && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(10,22,40,0.45)] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={done ? "decline-done-title" : "decline-title"}
        onPointerDown={() => {
          armed.current = true;
        }}
        onClickCapture={guard}
        className="max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[16px] bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 font-sans text-[#0a1628] shadow-[0_-8px_32px_rgba(10,22,40,0.18)] antialiased focus:outline-none sm:max-h-[calc(100dvh-32px)] sm:rounded-[12px] sm:px-6 sm:pb-5 sm:pt-5 sm:shadow-[0_16px_48px_rgba(10,22,40,0.22)]"
      >
        {done ? (
          <div className="pb-1 pt-3 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#eef5fb]">
              <Check aria-hidden="true" className="h-6 w-6 text-[#1669AE]" strokeWidth={2.5} />
            </div>
            <h2
              id="decline-done-title"
              ref={doneTitle}
              tabIndex={-1}
              className="mt-4 text-[20px] font-semibold leading-tight tracking-[-0.01em] focus:outline-none"
            >
              Proposal declined
            </h2>
            <p className="mx-auto mt-3 max-w-[38ch] text-[15px] leading-[1.6] text-[#374151]">
              {firstName ? `Thanks for letting us know, ${firstName}.` : "Thanks for letting us know."} We&rsquo;ve
              closed this proposal and you won&rsquo;t hear from us about it again. We don&rsquo;t pester.
            </p>
            <p className="mx-auto mt-3 max-w-[38ch] text-[15px] leading-[1.6] text-[#374151]">
              If you ever need a hand with your pool, just reach out. Call or text{" "}
              <a
                href={PHONE_HREF}
                className={`whitespace-nowrap rounded-sm font-semibold text-[#0a1628] underline-offset-[3px] hover:underline ${QUOTE_FOCUS}`}
              >
                {PHONE_DISPLAY}
              </a>
              .
            </p>
            <button
              type="button"
              onClick={onClose}
              className={`mt-6 h-12 w-full rounded-[10px] border border-[#dfe4ea] bg-white text-[16px] font-medium text-[#0a1628] transition-colors hover:border-[#c3ccd6] hover:bg-[#f6f8fa] ${QUOTE_FOCUS}`}
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 id="decline-title" className="text-[20px] font-[550] leading-tight tracking-[-0.02em]">
                  Decline this proposal
                </h2>
                <p className="mt-1 text-[15px] leading-[1.5] text-[#5b6472]">
                  No hard feelings. If you have a moment, tell us why. Your feedback helps our small business
                  improve.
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

            <div role="radiogroup" aria-label="Why are you declining? (optional)" className="mt-3.5 flex flex-col gap-1.5">
              {DECLINE_REASONS.map((r) => {
                const on = reason === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onReason(r.key)}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-[10px] border px-4 py-[9px] text-left text-[15px] leading-snug transition-colors ${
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

            <label className="mt-3.5 block">
              <span className="text-[14px] font-[550]">
                Anything you&rsquo;d like us to know? <span className="font-normal text-[#5b6472]">(optional)</span>
              </span>
              <textarea
                value={note}
                onChange={(e) => onNote(e.target.value)}
                maxLength={2000}
                className={`mt-1.5 block h-16 w-full resize-none rounded-[10px] border border-[#cdd5df] px-3.5 py-2.5 text-[16px] leading-[1.45] text-[#0a1628] transition-colors ${FOCUS_RING}`}
              />
            </label>

            {error && (
              <p role="alert" className="mt-3 text-[14px] text-[#b42318]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={onSubmit}
              disabled={busy}
              className={`mt-3.5 flex h-12 w-full items-center justify-center rounded-[10px] bg-[#1669AE] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#135d9b] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#1669AE] ${QUOTE_FOCUS}`}
            >
              {busy ? "Declining…" : "Decline proposal"}
            </button>
            <p className="mt-2 text-center text-[13px] text-[#6b7280]">
              We&rsquo;ll close this proposal and stop following up about it.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
