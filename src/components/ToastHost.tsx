import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useUndo } from '../state';
import type { UndoEntry } from '../state/sessionReducer';

export function undoToastMessage(kind: UndoEntry['kind']): string {
  return kind === 'layToRest' ? 'Ghost laid to rest.' : 'Ghost banished.';
}

/**
 * Where keyboard focus should go once the toast is gone. The action that
 * opened the toast (Lay to rest / Banish) removes the element that had
 * focus, so it registers the next sensible target before dispatching.
 */
let returnFocusTarget: HTMLElement | null = null;

export function rememberUndoReturnFocus(target: HTMLElement | null): void {
  returnFocusTarget = target;
}

/** True when the event target is a text-entry element (native undo must win). */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable ||
    target.closest('[contenteditable]:not([contenteditable="false"]), [role="textbox"]') !== null
  );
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
  const toastRef = useRef<HTMLDivElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  // True while we move focus ourselves; that focus must not pause the timer,
  // otherwise the 6 s window (Requirement 17.11) would never elapse.
  const autoFocusing = useRef(false);

  // Move focus to Undo when the toast appears and give it back when the
  // toast goes away (Requirements 9.5, 17.13).
  useEffect(() => {
    const el = toastRef.current;
    const active = document.activeElement as HTMLElement | null;
    const returnTo =
      returnFocusTarget ?? (active && active !== document.body ? active : null);
    returnFocusTarget = null;

    autoFocusing.current = true;
    undoRef.current?.focus();
    autoFocusing.current = false;

    return () => {
      // Only restore when the user has not already moved focus elsewhere
      // (a replacement toast or another control keeps it).
      const current = document.activeElement;
      const lost = current === null || current === document.body || (el?.contains(current) ?? false);
      if (!lost) return;
      const target =
        returnTo && returnTo.isConnected && !returnTo.closest('[inert]')
          ? returnTo
          : document.querySelector<HTMLElement>('main');
      target?.focus?.();
    };
  }, []);

  return (
    <motion.div
      ref={toastRef}
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 12 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
      className="pointer-events-auto flex items-center gap-3 rounded-lg border border-dg-border bg-dg-surface px-4 py-2 text-sm text-dg-text shadow-xl"
      data-testid="undo-toast"
      onMouseEnter={() => onHold?.(true)}
      onMouseLeave={() => onHold?.(false)}
      onFocus={() => {
        if (!autoFocusing.current) onHold?.(true);
      }}
      onBlur={() => onHold?.(false)}
    >
      <span>{undoToastMessage(entry.kind)}</span>
      <button
        ref={undoRef}
        type="button"
        onClick={onUndo}
        aria-keyshortcuts="Control+Z Meta+Z"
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

  // Ctrl/Cmd+Z undoes the pending action from anywhere, except inside text
  // fields where it keeps its native meaning.
  const hasPending = pendingUndo !== null;
  useEffect(() => {
    if (!hasPending) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'z' || e.shiftKey || e.altKey) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      undo();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasPending, undo]);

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
