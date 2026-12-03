import type { Task, TaskInput, ValidationResult } from './types';

/** True iff the task's deadline has passed relative to the Virtual Clock. */
export function isPoltergeist(task: Task, now: number): boolean {
  return task.deadline < now;
}

/**
 * Validate add-task input against the current Virtual Clock time.
 * - EMPTY_TITLE: title empty or whitespace-only after trim
 * - EMPTY_COURSE: course empty or whitespace-only after trim
 * - DEADLINE_IN_PAST: deadline not after `now`
 * On success, returns a fully-formed Task (trimmed title/course, uuid id).
 */
export function validateTaskInput(
  input: TaskInput,
  now: number,
): ValidationResult {
  const title = input.title.trim();
  const course = input.course.trim();

  if (title.length === 0) {
    return { ok: false, error: { code: 'EMPTY_TITLE' } };
  }
  if (course.length === 0) {
    return { ok: false, error: { code: 'EMPTY_COURSE' } };
  }
  if (input.deadline <= now) {
    return { ok: false, error: { code: 'DEADLINE_IN_PAST' } };
  }

  const task: Task = {
    id: crypto.randomUUID(),
    title,
    course,
    createdAt: now,
    deadline: input.deadline,
  };
  return { ok: true, task };
}
