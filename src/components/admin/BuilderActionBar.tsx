/**
 * The builder's actions, pinned to the bottom of the screen: Preview, Create
 * link and Review & send, with the one line that says why sending isn't
 * possible yet. Its content sits on the standard admin column.
 *
 * Tablet and up (768px): one 76px row, the note on the left and the three
 * buttons on the right. A phone: the note centred on top, then all three in
 * one row, Preview shrunk to its eye icon so Create link and Review & send
 * share the rest. Create link has to be reachable on a phone without
 * scrolling the whole form: a texted lead with no email address is exactly
 * the quote that's built on a phone.
 *
 * On a phone the bar steps aside while a field has focus. With the keyboard
 * up, a fixed bar either covers the field being typed in or rides up on top of
 * the keyboard, and hiding it is the one behaviour iOS Safari and Android
 * Chrome agree on.
 */
import React, { useEffect, useState } from 'react';
import { Eye, Link2, LoaderCircle, Send } from 'lucide-react';
import { ADMIN_COLUMN, ADMIN_FOCUS } from './adminTheme';

/** Outlined: white, the control border, dark text. */
export const OUTLINE_ACTION = `inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#dfe4ea] bg-white font-semibold text-[#0a1628] transition-colors hover:border-[#c3ccd6] hover:bg-[#f6f8fa] disabled:cursor-not-allowed disabled:border-[#e6eaef] disabled:bg-white disabled:text-[#8a95a3] ${ADMIN_FOCUS}`;

// The site's primary button (.btn-primary); disabled, it fades to 60%.
const PRIMARY_ACTION = 'btn-primary gap-2 disabled:cursor-not-allowed';

const isTextField = (el: Element | null): boolean => {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName !== 'INPUT') return false;
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color'].includes(
    (el as HTMLInputElement).type,
  );
};

/** True while a text field, textarea or select has focus anywhere on the page. */
const useFieldFocused = (): boolean => {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const update = () => setFocused(isTextField(document.activeElement));
    // focusout fires before the next element takes focus: read the result a
    // frame later, so moving between two fields doesn't flash the bar.
    const onOut = () => requestAnimationFrame(update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', onOut);
    };
  }, []);
  return focused;
};

export type BarAction = {
  onClick: () => void;
  disabled: boolean;
  busy: boolean;
};

/** The Create link button. */
export const LinkButton = ({
  action,
  hint,
  hintId,
  className,
  buttonClassName = 'h-12 text-[15px]',
}: {
  action: BarAction;
  /** Why it can't be pressed yet; '' when it can. */
  hint: string;
  hintId: string;
  /** The wrapper's layout; the button fills it. */
  className: string;
  /** The button's height and text size. */
  buttonClassName?: string;
}) => (
  // The tooltip sits on a wrapper as well: a disabled button gets no pointer
  // events, so some browsers never show its own title.
  <span title={hint || undefined} className={className}>
    <button
      type="button"
      onClick={action.onClick}
      disabled={action.disabled}
      title={hint || undefined}
      aria-describedby={hint ? hintId : undefined}
      className={`${OUTLINE_ACTION} w-full ${buttonClassName}`}
    >
      {action.busy ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Creating…
        </>
      ) : (
        <>
          <Link2 className="h-4 w-4" aria-hidden="true" /> Create link
        </>
      )}
    </button>
  </span>
);

export const BuilderActionBar = ({
  note,
  error,
  onPreview,
  previewButtonRef,
  send,
  link,
  linkHint,
}: {
  /** Why sending isn't possible yet; '' when it is. */
  note: string;
  /** A failed action, shown in the note's place. */
  error?: string;
  onPreview: () => void;
  previewButtonRef: React.Ref<HTMLButtonElement>;
  send: BarAction;
  link: BarAction;
  linkHint: string;
}) => {
  const typing = useFieldFocused();
  const message = error || note;
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-[#e3e8ef] bg-white/94 backdrop-blur-[10px] transition-[translate,visibility] duration-200 motion-reduce:transition-none ${
        typing ? 'max-md:invisible max-md:translate-y-full' : ''
      }`}
    >
      {/* 97px and 75px inside the 1px hairline: the bar is 98px on a phone
          and 76px from 768px, plus the home-indicator inset. */}
      <div
        className={`${ADMIN_COLUMN} flex min-h-[calc(97px+env(safe-area-inset-bottom))] flex-col justify-center pb-[calc(12px+env(safe-area-inset-bottom))] pt-[9px] md:h-[calc(75px+env(safe-area-inset-bottom))] md:min-h-0 md:flex-row md:items-center md:justify-between md:gap-5 md:pb-[env(safe-area-inset-bottom)] md:pt-0`}
      >
        {/* Always in the DOM from 768px so the buttons stay right; on a phone
            only when there is something to say. */}
        <p
          role={error ? 'alert' : undefined}
          aria-live={error ? undefined : 'polite'}
          className={`min-w-0 text-center text-[12.5px] leading-[1.4] md:flex-1 md:text-left md:text-[14px] ${
            error ? 'text-[#b42323]' : 'text-[#8a5a00]'
          } ${message ? 'mb-2 md:mb-0' : 'max-md:hidden'}`}
        >
          {message}
        </p>
        <div className="flex shrink-0 gap-2.5">
          <button
            ref={previewButtonRef}
            type="button"
            onClick={onPreview}
            aria-haspopup="dialog"
            aria-label="Preview"
            title="Preview"
            className={`${OUTLINE_ACTION} h-[50px] w-[50px] shrink-0 text-[16px] md:h-12 md:w-[130px] md:text-[15px]`}
          >
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="max-md:hidden">Preview</span>
          </button>
          <LinkButton
            action={link}
            hint={linkHint}
            hintId="link-hint-bar"
            className="block min-w-0 flex-1 md:w-[150px] md:flex-none md:shrink-0"
            buttonClassName="h-[50px] text-[15px] md:h-12"
          />
          {linkHint && (
            <span id="link-hint-bar" className="sr-only">
              {linkHint}
            </span>
          )}
          <button
            type="button"
            onClick={send.onClick}
            disabled={send.disabled}
            className={`${PRIMARY_ACTION} h-[50px] min-w-0 flex-1 text-[15px] md:h-12 md:w-[190px] md:flex-none`}
          >
            {send.busy ? (
              <>
                <LoaderCircle className="h-[18px] w-[18px] animate-spin" aria-hidden="true" /> Preparing…
              </>
            ) : (
              <>
                Review &amp; send <Send className="h-[18px] w-[18px] max-md:hidden" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
