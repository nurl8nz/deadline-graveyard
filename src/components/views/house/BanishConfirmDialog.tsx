import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useInertBackground } from '../../useInertBackground';

export interface BanishConfirmDialogProps {
  taskTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Modal confirmation before a task is banished (deleted, no tombstone;
 * Requirements 6.6–6.8). Escape or Cancel keeps the task untouched.
 * Focus moves into the dialog, is trapped while open, and returns to
 * the previously focused element (the Banish trigger) on close.
 * Rendered in a portal so ghost transforms don't break fixed positioning.
 */
export function BanishConfirmDialog({ taskTitle, onConfirm, onCancel }: BanishConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // Declared before the focus effect below so inert is released first on close.
  useInertBackground(dialogRef);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => {
      previous?.focus?.();
    };
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCancelRef.current();
      return;
    }
    if (e.key !== 'Tab') return;
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dg-bg/80 p-4"
      data-testid="banish-backdrop"
      onKeyDown={onKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <motion.div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
        className="w-full max-w-sm rounded-lg border border-dg-border bg-dg-surface p-5 text-dg-text shadow-xl"
        data-testid="banish-dialog"
      >
        <h2 id={titleId} className="text-base font-semibold text-dg-text">
          Banish this ghost?
        </h2>
        <p id={descId} className="mt-2 text-sm text-dg-muted">
          “{taskTitle}” will vanish without a trace. No tombstone, no goodbye.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-md border border-dg-border px-3 py-1.5 text-sm font-semibold text-dg-text transition-colors hover:bg-dg-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
            data-testid="banish-cancel"
          >
            Keep haunting
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 rounded-md bg-dg-danger px-3 py-1.5 text-sm font-semibold text-dg-bg transition-colors hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
            data-testid="banish-confirm"
          >
            Banish
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
