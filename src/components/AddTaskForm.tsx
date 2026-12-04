import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from './useFocusTrap';
import { useInertBackground } from './useInertBackground';
import { useAppActions, useAppClock } from '../state';
import { validateTaskInput } from '../domain/task';
import type { TaskInput, ValidationError } from '../domain/types';

export interface AddTaskFormProps {
  /** Close the overlay (cancel / after a successful summon). */
  onClose(): void;
}

/** Which field an inline error belongs to. */
type FieldName = 'title' | 'course' | 'deadline';

const ERROR_MESSAGES: Record<ValidationError['code'], { field: FieldName; message: string }> = {
  EMPTY_TITLE: {
    field: 'title',
    message: 'Every ghost needs a name. Enter a title.',
  },
  EMPTY_COURSE: {
    field: 'course',
    message: 'Every ghost haunts a course. Enter one.',
  },
  DEADLINE_IN_PAST: {
    field: 'deadline',
    message: 'That deadline is already dead. Pick a future date and time.',
  },
};

/**
 * Parse the date + time input pair into a ms epoch, or NaN when either
 * part is empty or the combination is not a valid instant.
 */
export function parseDeadline(date: string, time: string): number {
  // Build from numeric parts: combined-string parsing is unreliable in Safari.
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(time);
  if (d === null || t === null) return Number.NaN;
  const [y, m, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hh, mm] = [Number(t[1]), Number(t[2])];
  if (m < 1 || m > 12 || day < 1 || day > 31 || hh > 23 || mm > 59) return Number.NaN;
  const result = new Date(y, m - 1, day, hh, mm);
  // Reject overflow (e.g. Feb 31 rolling into March).
  if (
    result.getFullYear() !== y ||
    result.getMonth() !== m - 1 ||
    result.getDate() !== day ||
    result.getHours() !== hh ||
    result.getMinutes() !== mm
  ) {
    return Number.NaN;
  }
  return result.getTime();
}

/**
 * Add-task overlay (Requirements 1.1–1.3).
 *
 * Fields: title, course, deadline (date + time). Submission runs
 * `validateTaskInput` against the Virtual Clock's `now()` (Requirement
 * 12.5 — deadline-in-the-past checks honor any time-travel offset).
 *
 * On failure the offending field gets an inline error message and the
 * entered values are preserved (they live in local state, untouched).
 * On success the input is dispatched through `addTask`, which commits
 * `ADD_TASK` with `createdAt: clock.now()` (Requirement 1.4), the form
 * resets and closes.
 */
export function AddTaskForm({ onClose }: AddTaskFormProps) {
  const formId = useId();
  const clock = useAppClock();
  const { addTask } = useAppActions();

  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('');
  const dialogRef = useRef<HTMLElement>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const titleRef = useRef<HTMLInputElement>(null);
  const courseRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  // Object identity changes on every failed submit so the effect re-runs.
  const [focusRequest, setFocusRequest] = useState<{ field: FieldName } | null>(null);

  // Move focus to the invalid field after the error message has rendered, so
  // its aria-describedby target exists when the field is announced.
  useEffect(() => {
    if (!focusRequest) return;
    const target =
      focusRequest.field === 'title'
        ? titleRef.current
        : focusRequest.field === 'course'
          ? courseRef.current
          : deadlineDate !== '' && deadlineTime === ''
            ? timeRef.current
            : dateRef.current;
    target?.focus();
    // Only a new request should move focus, not later typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  // Order matters: inert must be released before the trap restores focus
  // to the opener. The trap focuses the first field (Ghost name) on open.
  useInertBackground(dialogRef);
  useFocusTrap(dialogRef, true);

  // Escape closes (Tab wrapping is handled by useFocusTrap).
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };

  const invalid = (field: FieldName): string | undefined => errors[field];

  const handleError = (error: ValidationError) => {
    const { field, message } = ERROR_MESSAGES[error.code];
    setErrors({ [field]: message });
    setFocusRequest({ field });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const deadline = parseDeadline(deadlineDate, deadlineTime);
    if (Number.isNaN(deadline)) {
      // Missing/invalid date-time parts: same field, friendlier message.
      setErrors({
        deadline: 'Enter a valid date and time for the doom date.',
      });
      setFocusRequest({ field: 'deadline' });
      return;
    }

    const input: TaskInput = { title, course, deadline };

    // Validate against the Virtual Clock (Requirement 12.5): during time
    // travel, "past" is judged by the offset clock, not the real one.
    const result = validateTaskInput(input, clock.now());
    if (!result.ok) {
      handleError(result.error);
      return;
    }

    // Dispatch through the provider, which re-validates against the
    // clock and commits ADD_TASK with createdAt: clock.now().
    const committed = addTask(input);
    if (!committed.ok) {
      // Only possible if the clock advanced between the two checks;
      // surface it inline the same way.
      handleError(committed.error);
      return;
    }

    setTitle('');
    setCourse('');
    setDeadlineDate('');
    setDeadlineTime('');
    setErrors({});
    onClose();
  };

  const fieldClass = (field: FieldName): string =>
    'min-h-11 w-full rounded-md border bg-dg-bg px-3 py-2 text-dg-text placeholder:text-dg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent ' +
    (errors[field] ? 'border-dg-danger' : 'border-dg-border-strong');

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-dg-bg/80 overflow-y-auto p-4 backdrop-blur-sm sm:items-center"
      onKeyDown={handleKeyDown}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${formId}-title`}
        className="m-auto w-full max-w-md rounded-xl border border-dg-border bg-dg-surface p-6 shadow-2xl"
        data-testid="add-task-form"
      >
        <h2 id={`${formId}-title`} className="font-display text-3xl tracking-wide text-dg-text">
          Summon a ghost
        </h2>
        <p className="mt-1 text-sm text-dg-muted">
          Give it a deadline and it will haunt you until it is done.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-title-input`} className="text-sm font-medium text-dg-text">
              Ghost name
            </label>
            <input
              id={`${formId}-title-input`}
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Essay of Doom"
              aria-required="true"
              aria-invalid={invalid('title') !== undefined}
              aria-describedby={invalid('title') !== undefined ? `${formId}-title-error` : undefined}
              className={fieldClass('title')}
            />
            {invalid('title') !== undefined && (
              <p id={`${formId}-title-error`} role="alert" className="text-sm text-dg-danger-text">
                {invalid('title')}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-course-input`} className="text-sm font-medium text-dg-text">
              Haunted course
            </label>
            <input
              id={`${formId}-course-input`}
              ref={courseRef}
              type="text"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="e.g. CS-351 (Haunted Algorithms)"
              aria-required="true"
              aria-invalid={invalid('course') !== undefined}
              aria-describedby={invalid('course') !== undefined ? `${formId}-course-error` : undefined}
              className={fieldClass('course')}
            />
            {invalid('course') !== undefined && (
              <p id={`${formId}-course-error`} role="alert" className="text-sm text-dg-danger-text">
                {invalid('course')}
              </p>
            )}
          </div>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="text-sm font-medium text-dg-text">Doom date</legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={`${formId}-deadline-date`}
                ref={dateRef}
                type="date"
                aria-label="Doom date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                aria-invalid={invalid('deadline') !== undefined}
                aria-describedby={invalid('deadline') !== undefined ? `${formId}-deadline-error` : undefined}
                className={fieldClass('deadline')}
              />
              <input
                id={`${formId}-deadline-time`}
                ref={timeRef}
                type="time"
                value={deadlineTime}
                onChange={(e) => setDeadlineTime(e.target.value)}
                aria-label="Doom time"
                aria-invalid={invalid('deadline') !== undefined}
                aria-describedby={invalid('deadline') !== undefined ? `${formId}-deadline-error` : undefined}
                className={fieldClass('deadline')}
              />
            </div>
            {invalid('deadline') !== undefined && (
              <p id={`${formId}-deadline-error`} role="alert" className="text-sm text-dg-danger-text">
                {invalid('deadline')}
              </p>
            )}
          </fieldset>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-md px-4 py-2 text-sm font-medium text-dg-muted transition-colors hover:text-dg-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
            >
              Never mind
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-md bg-dg-accent/20 px-4 py-2 text-sm font-semibold text-dg-accent underline decoration-dg-accent decoration-2 underline-offset-4 transition-colors hover:bg-dg-accent/[0.22] focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
            >
              Summon ghost
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
}
