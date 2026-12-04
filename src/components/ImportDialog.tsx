import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useAppActions, useAppClock, useTasks } from '../state';
import { buildImportPreview, parseIcs, tasksFromPreview, type PreviewItem } from '../import';
import { useFocusTrap } from './useFocusTrap';
import { useInertBackground } from './useInertBackground';

export const MAX_ICS_BYTES = 2 * 1024 * 1024;

export interface ImportDialogProps {
  onClose(): void;
}

/**
 * Import-from-calendar dialog (Requirements 13.1, 13.2, 13.10–13.13).
 * The file is read locally via File.text(); nothing touches the network.
 * Nothing changes until the user confirms with "Summon N ghosts".
 */
export function ImportDialog({ onClose }: ImportDialogProps) {
  const titleId = useId();
  const reducedMotion = useReducedMotion();
  const clock = useAppClock();
  const tasks = useTasks();
  const { dispatch } = useAppActions();
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<PreviewItem[] | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Inert first: released before the trap restores focus to the opener.
  useInertBackground(dialogRef);
  useFocusTrap(dialogRef, true, chooseRef);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setItems(null);
    if (file.size > MAX_ICS_BYTES) {
      setError('That file is too large (2 MB maximum). Choose a smaller .ics file.');
      return;
    }
    try {
      const text = await file.text();
      const { events } = parseIcs(text);
      setItems(buildImportPreview(events, tasks, clock.now()));
    } catch {
      setError('That file could not be read. Choose a valid .ics file.');
    }
  }

  function toggle(index: number) {
    setItems((prev) =>
      prev ? prev.map((it, i) => (i === index ? { ...it, checked: !it.checked } : it)) : prev,
    );
  }

  const checkedCount = items ? items.filter((i) => i.checked).length : 0;

  function confirm() {
    if (!items || checkedCount === 0) return;
    const imported = tasksFromPreview(items, clock.now(), () => crypto.randomUUID());
    dispatch({ type: 'IMPORT_TASKS', tasks: imported });
    onClose();
  }

  const btn =
    'min-h-11 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dg-bg/80 p-4"
      data-testid="import-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-dg-border bg-dg-surface p-5 text-dg-text shadow-xl"
        data-testid="import-dialog"
      >
        <h2 id={titleId} className="text-base font-semibold">
          Import from calendar (.ics)
        </h2>

        <input
          ref={fileRef}
          type="file"
          accept=".ics,text/calendar"
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="import-file-input"
          onChange={(e) => {
            const input = e.currentTarget;
            void onFile(input.files?.[0]).finally(() => {
              input.value = '';
            });
          }}
        />
        <div className="mt-3">
          <button
            ref={chooseRef}
            type="button"
            onClick={() => fileRef.current?.click()}
            className={`${btn} border border-dg-border text-dg-text hover:bg-dg-bg`}
          >
            Choose .ics file
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-dg-danger-text" data-testid="import-error">
            {error}
          </p>
        )}

        {items && items.length === 0 && (
          <p role="status" className="mt-3 text-sm text-dg-muted" data-testid="import-empty">
            No upcoming events were found in this file.
          </p>
        )}

        {items && items.length > 0 && (
          <ul className="mt-3 flex-1 space-y-1 overflow-y-auto" aria-label="Events to import">
            {items.map((it, i) => {
              const id = `${titleId}-ev-${i}`;
              return (
                <li key={i} className="flex min-h-11 items-start gap-3 rounded-md px-1">
                  <input
                    id={id}
                    type="checkbox"
                    checked={it.checked}
                    onChange={() => toggle(i)}
                    className="mt-2.5 h-6 w-6 shrink-0 accent-dg-accent"
                  />
                  <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer break-words py-2.5 text-sm">
                    <span className="font-medium">{it.event.title}</span>
                    <span className="block text-dg-muted">
                      {it.event.course} · {new Date(it.event.deadline).toLocaleString()}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`${btn} border border-dg-border text-dg-text hover:bg-dg-bg`}
          >
            Cancel
          </button>
          {items && items.length > 0 && (
            <button
              type="button"
              disabled={checkedCount === 0}
              onClick={confirm}
              className={`${btn} bg-dg-accent text-dg-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Summon {checkedCount} {checkedCount === 1 ? 'ghost' : 'ghosts'}
            </button>
          )}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
