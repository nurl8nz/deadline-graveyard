import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useUndo } from '../state';
import type { UndoEntry } from '../state/sessionReducer';

export function undoToastMessage(kind: UndoEntry['kind']): string {
  return kind === 'layToRest' ? 'Ghost laid to rest.' : 'Ghost banished.';
}

interface UndoToastProps {
  entry: UndoEntry;
  onUndo: () => void;
  /** Pause/restart the countdown while the toast is hovered or focused. */
  onHold?: (hold: boolean) => void;
}

/**
 * Transient "undo" toast (Requirements 17.8, 17.10, 17.13). The toast is
 * polite (never steals focus), its Undo button is a normal tab stop, and
 * it appears/disappears instantly under prefers-reduced-motion (9.4).
 */
export function UndoToast({ entry, onUndo, onHold }: UndoToastProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 12 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
      className="pointer-events-auto flex items-center gap-3 rounded-lg border border-dg-border bg-dg-surface px-4 py-2 text-sm text-dg-text shadow-xl"
      data-testid="undo-toast"
      onMouseEnter={() => onHold?.(true)}
      onMouseLeave={() => onHold?.(false)}
      onFocus={() => onHold?.(true)}
      onBlur={() => onHold?.(false)}
    >
      <span>{undoToastMessage(entry.kind)}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 rounded-md border border-dg-border px-3 py-1 font-semibold text-dg-accent transition-colors hover:bg-dg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
        data-testid="undo-button"
      >
        Undo
      </button>
    </motion.div>
  );
}

/**
 * Fixed-position host for toasts. The polite status region stays mounted
 * so assistive tech announces the toast when it appears; the toast is
 * keyed by entry id so a new removal replaces the previous one.
 */
export function ToastHost() {
  const { pendingUndo, undo, holdUndo } = useUndo();

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 left-4 z-50 max-w-[calc(100vw-2rem)] sm:bottom-6 sm:left-6"
      data-testid="toast-host"
    >
      <AnimatePresence mode="popLayout">
        {pendingUndo && <UndoToast key={pendingUndo.id} entry={pendingUndo} onUndo={undo} onHold={holdUndo} />}
      </AnimatePresence>
    </div>
  );
}
