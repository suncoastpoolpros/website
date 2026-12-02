/**
 * The builder's live preview, opened from the action bar's Preview button.
 *
 * A modal dialog: from 768px it slides in from the right, 600px wide, over a
 * dimmed page; on a phone it fills the screen. Focus moves to Close on open,
 * stays inside while open (Tab wraps), and goes back to the Preview button on
 * close. Escape, Close and a click on the dimmed page all close it. The page
 * behind is scroll-locked with the site's iOS-safe lock.
 *
 * The slide is a CSS transition (useOverlayTransition), not a JS tween, and
 * reduced motion drops it.
 */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useOverlayTransition } from '@/lib/useOverlayTransition';
import { useScrollLock } from '@/lib/useScrollLock';
import { ADMIN_FOCUS } from './adminTheme';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const PreviewPanel = ({
  open,
  onClose,
  returnFocusRef,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The button that opened it: focus goes back there on close. */
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  /** The dialog's accessible name. */
  label: string;
  children: React.ReactNode;
}) => {
  const { mounted, visible } = useOverlayTransition(open, 250);
  useScrollLock(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Focus in on open, back to the trigger on close.
  useEffect(() => {
    if (open && mounted) {
      closeRef.current?.focus({ preventScroll: true });
      wasOpen.current = true;
    } else if (!open && wasOpen.current) {
      wasOpen.current = false;
      returnFocusRef.current?.focus({ preventScroll: true });
    }
  }, [open, mounted, returnFocusRef]);

  // Escape closes; Tab and Shift+Tab wrap inside the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = panelRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-[rgba(10,22,40,0.35)] transition-opacity duration-[250ms] motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-[#f4f6f9] px-3 pb-[calc(16px+env(safe-area-inset-bottom))] pt-[60px] shadow-[-16px_0_40px_rgba(10,22,40,0.16)] transition-transform duration-[250ms] ease-out motion-reduce:transition-none md:w-[600px] md:px-6 md:pb-6 md:pt-16 ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className={`absolute right-3 top-2 inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-[#dfe4ea] bg-white px-3.5 text-[14px] font-semibold text-[#0a1628] transition-colors hover:border-[#c3ccd6] hover:bg-[#f6f8fa] md:right-6 md:top-2.5 ${ADMIN_FOCUS}`}
        >
          <X className="h-4 w-4" aria-hidden="true" /> Close preview
        </button>
        <div className="admin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body,
  );
};
