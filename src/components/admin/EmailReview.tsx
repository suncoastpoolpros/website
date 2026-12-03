/**
 * The last screen before a proposal is emailed: the covering message exactly as
 * the customer will receive it, with a way to fix the two lines that aren't a
 * field anywhere else.
 *
 * WHY A STEP AT ALL, when everything here was already visible in the builder:
 * because the email is the one artefact the builder never showed. The live
 * preview on the right is the PDF. Pressing Send meant posting a message you
 * had not read to someone you were trying to win, and the parts most likely to
 * be wrong — the greeting, the subject — were exactly the parts that no field
 * on the form controlled.
 *
 * THE HTML IS RENDERED BY THE SENDER, not rebuilt here. A preview assembled
 * from the client's own copy of the template is a preview of an email nobody
 * receives; the moment the two drift, this screen starts lying in the most
 * expensive possible way. So it comes back from /api/admin/preview-proposal,
 * which calls the same composer the send does.
 *
 * Edits re-render through that endpoint too, rather than being patched into the
 * returned HTML here — same reason.
 */
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, LoaderCircle, RotateCcw, Send, X } from 'lucide-react';
import type { EmailOverrides, ProposalPreview } from '@/lib/adminApi';
import { useScrollLock } from '@/lib/useScrollLock';
import { ADMIN_BUTTON_OUTLINE, ADMIN_BUTTON_PRIMARY, ADMIN_FOCUS } from './adminTheme';
import { fieldClass, labelClass } from './adminStackedFields';

/** Long enough that ordinary typing doesn't fire a request per keystroke,
 *  short enough that the rendered email keeps up with a correction. */
const RERENDER_DEBOUNCE_MS = 450;

/**
 * The email's own table is 600px wide and does not reflow — it's built for mail
 * clients, not for a phone-sized iframe — so a narrow frame simply cuts the
 * right-hand side off, and the first casualty is the button. The frame is
 * therefore laid out at a fixed width and scaled down to whatever room it has,
 * which shows the whole email at every width instead of a readable fragment of
 * it. Above ~640px the scale is 1 and nothing happens.
 *
 * The frame is as tall as the email (measured on load), so the whole message
 * shows at once: a fixed-height frame scrolled inside the scrolling dialog,
 * and on a phone a stray swipe left the email's top cut off.
 */
const FRAME_W = 640;
/** Until the email has loaded and been measured. */
const FRAME_H_FALLBACK = 560;

export type EmailReviewProps = {
  preview: ProposalPreview;
  /** Live values of the two editable lines. Blank = fall back to the default. */
  overrides: EmailOverrides;
  onOverridesChange: (next: EmailOverrides) => void;
  /** True while a re-render is in flight, so the frame can say it's catching up. */
  refreshing: boolean;
  /** Fired after the debounce, with the values to re-render from. */
  onRequestRerender: (next: EmailOverrides) => void;
  toEmail: string;
  attachmentName: string;
  sending: boolean;
  error: string;
  onSend: () => void;
  onCancel: () => void;
};

export const EmailReview = ({
  preview,
  overrides,
  onOverridesChange,
  refreshing,
  onRequestRerender,
  toEmail,
  attachmentName,
  sending,
  error,
  onSend,
  onCancel,
}: EmailReviewProps) => {
  const [showText, setShowText] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const frameWrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [frameH, setFrameH] = useState(FRAME_H_FALLBACK);
  // The page behind stays put (iOS ignores overflow:hidden for touch scroll).
  useScrollLock(true);

  /** The email's own height at the frame's width; the frame grows to fit it. */
  const measureFrame = (frame: HTMLIFrameElement) => {
    try {
      const h = frame.contentDocument?.documentElement.scrollHeight;
      if (h && h > 0) setFrameH(h);
    } catch {
      // Unreadable frame: keep the fallback height (it still scrolls inside).
    }
  };

  useEffect(() => {
    const el = frameWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / FRAME_W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Escape closes, but never mid-send: the request is already out and the
  // screen behind this one has no way to show what happened to it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel, sending]);

  // Move focus into the dialog so the keyboard isn't left on the page behind it.
  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  const rerenderTimer = useRef<number | undefined>(undefined);
  const edit = (field: keyof EmailOverrides, value: string) => {
    const next = { ...overrides, [field]: value };
    onOverridesChange(next);
    window.clearTimeout(rerenderTimer.current);
    rerenderTimer.current = window.setTimeout(() => onRequestRerender(next), RERENDER_DEBOUNCE_MS);
  };
  useEffect(() => () => window.clearTimeout(rerenderTimer.current), []);

  // "Use the default" is only offered once there's something to undo, and it
  // clears the override rather than typing the default back in — so a later
  // change to the customer's name still flows through to the greeting.
  const reset = (field: keyof EmailOverrides) => {
    const next = { ...overrides, [field]: '' };
    onOverridesChange(next);
    window.clearTimeout(rerenderTimer.current);
    onRequestRerender(next);
  };

  const subjectValue = overrides.subject ?? '';
  const greetingValue = overrides.greeting ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(10,22,40,0.45)] p-0 font-sans text-[#0a1628] antialiased sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Review the email before sending"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !sending) onCancel();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[16px] bg-white shadow-[0_-12px_40px_rgba(10,22,40,0.18)] outline-none sm:rounded-[12px] sm:shadow-[0_24px_64px_rgba(10,22,40,0.24)]"
      >
        {/* ---- header ---- */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e3e8ef] py-4 pl-4 pr-2 sm:pl-6 sm:pr-3">
          <div className="pt-0.5">
            <h2 className="text-[18px] font-semibold leading-tight text-[#0a1628]">Review the email</h2>
            <p className="mt-1 text-[14px] leading-[1.45] text-[#5b6676]">
              This is what lands in their inbox. Nothing has been sent yet.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            aria-label="Back to editing"
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[#5b6676] transition-colors hover:bg-[#f6f8fa] hover:text-[#0a1628] disabled:opacity-40 ${ADMIN_FOCUS}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* ---- scrolling body ---- */}
        <div className="admin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          <dl className="divide-y divide-[#e3e8ef] rounded-[12px] border border-[#e3e8ef] text-[14px] leading-[1.45]">
            <div className="flex gap-3 px-4 py-3">
              <dt className="w-[72px] shrink-0 text-[#5b6676]">To</dt>
              <dd className="min-w-0 truncate font-medium text-[#0a1628]">{toEmail}</dd>
            </div>
            <div className="flex gap-3 px-4 py-3">
              <dt className="w-[72px] shrink-0 text-[#5b6676]">Attached</dt>
              <dd className="min-w-0 text-[#0a1628]">
                {preview.attachesPdf ? (
                  <span className="block truncate font-medium">{attachmentName}</span>
                ) : (
                  <span className="text-[#3d4a5c]">
                    No PDF. They read and download it on the proposal page; your copy has it attached.
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-6 grid grid-cols-1 gap-[18px] sm:grid-cols-2 sm:gap-x-5">
            <Field
              id="er-subject"
              label="Subject"
              value={subjectValue}
              placeholder={preview.subject}
              onChange={(v) => edit('subject', v)}
              onReset={() => reset('subject')}
            />
            <Field
              id="er-greeting"
              label="Heading"
              value={greetingValue}
              placeholder={preview.defaultGreeting}
              onChange={(v) => edit('greeting', v)}
              onReset={() => reset('greeting')}
            />
          </div>
          <p className="mt-2 text-[13px] leading-[1.45] text-[#5b6676]">
            Leave either blank to use the wording shown in grey. To change the note or the
            prices, go back to the form.
          </p>

          <p className={`${labelClass} mb-1.5 mt-6`}>Email preview</p>
          {/* The email itself. sandbox="allow-same-origin" and nothing else: no
              scripts, no forms, no popups, and no navigation out of the
              frame, so the accept button in a preview can't be followed to a
              link that doesn't exist yet. Same-origin only so the page can
              read the email's height and size the frame to it; with no
              allow-scripts, nothing inside can run to use that access. */}
          <div
            ref={frameWrapRef}
            className="relative mx-auto max-w-[642px] overflow-hidden rounded-[12px] border border-[#e3e8ef] bg-[#f2f4f7]"
            style={{ height: frameH * scale }}
          >
            <iframe
              title="Proposal email preview"
              srcDoc={preview.html}
              sandbox="allow-same-origin"
              onLoad={(e) => measureFrame(e.currentTarget)}
              className="block border-0"
              style={{
                width: FRAME_W,
                height: frameH,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />
            {refreshing && (
              <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-[#0a1628]/85 px-3 py-1.5 text-[12px] font-semibold text-white">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Updating
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowText((v) => !v)}
            aria-expanded={showText}
            className={`mt-2 inline-flex min-h-11 items-center rounded-[6px] text-[13px] font-medium text-[#1669AE] underline-offset-4 hover:text-[#135d9b] hover:underline ${ADMIN_FOCUS}`}
          >
            {showText ? 'Hide' : 'Show'} the plain-text version
          </button>
          {showText && (
            <pre className="admin-scroll mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded-[10px] border border-[#e3e8ef] bg-[#f6f8fa] p-3.5 font-sans text-[13px] leading-relaxed text-[#3d4a5c]">
              {preview.text}
            </pre>
          )}
        </div>

        {/* ---- footer ---- */}
        <div className="shrink-0 border-t border-[#e3e8ef] bg-white px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-4">
          {error && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2.5 rounded-[10px] border border-[#f0c8c8] bg-[#fdf1f0] px-3.5 py-2.5 text-[14px] text-[#d64545]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d64545]" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {/* Deliberately NOT disabled while sending: the PDF upload is the
                slow part and on a phone it can be megabytes, so there has to be
                a way out. It's the only way out during a send, though — the
                backdrop, Escape and the X are all locked, because losing an
                in-flight send to a stray tap is the worse mistake. */}
            <button
              type="button"
              onClick={onCancel}
              className={`${ADMIN_BUTTON_OUTLINE} h-12 px-5 text-[15px] sm:h-11 sm:text-[14px]`}
            >
              {sending ? 'Cancel sending' : 'Back to editing'}
            </button>
            <button
              type="button"
              onClick={onSend}
              disabled={sending}
              className={`${ADMIN_BUTTON_PRIMARY} h-12 px-6 text-[15px] sm:h-11 sm:text-[14px]`}
            >
              {sending ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Building the PDF &amp; sending…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" /> Send it
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/** One editable line, with the computed wording as its placeholder. The default
 *  is shown rather than pre-filled so an untouched field keeps tracking the
 *  form: type a name into Customer and the greeting follows it. */
const Field = ({
  id,
  label,
  value,
  placeholder,
  onChange,
  onReset,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  onReset: () => void;
}) => (
  <div>
    <div className="mb-1.5 flex min-h-[20px] items-center justify-between gap-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {value.trim() ? (
        <button
          type="button"
          onClick={onReset}
          className={`-my-2 inline-flex items-center gap-1 rounded-[6px] py-2 text-[13px] font-medium text-[#1669AE] hover:text-[#135d9b] ${ADMIN_FOCUS}`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Use the default
        </button>
      ) : (
        <span className="inline-flex items-center gap-1 text-[13px] text-[#5b6676]">
          <Check className="h-3.5 w-3.5" aria-hidden="true" /> Default
        </span>
      )}
    </div>
    <input
      id={id}
      className={fieldClass}
      value={value}
      placeholder={placeholder}
      autoComplete="off"
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);
