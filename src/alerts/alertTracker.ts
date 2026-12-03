/** Pure alert transition detection (Requirement 14). */
import { classifyState, type AngerState } from '../domain/angerState';
import type { Task } from '../domain/types';

export type AlertKind = 'furious' | 'poltergeist';

export interface AlertEvent {
  taskId: string;
  title: string;
  course: string;
  kind: AlertKind;
}

/** Last observed phase per task. Not persisted. */
export type TrackerState = Readonly<Record<string, AngerState | 'poltergeist'>>;

export const emptyTracker: TrackerState = Object.freeze({});

/**
 * Compare each active task's current phase with the last observed one.
 * First observation records a baseline and emits nothing. Events are emitted
 * only on transitions into 'furious' or 'poltergeist'. Tasks no longer active
 * are dropped from the next state.
 */
export function observeAlerts(
  prev: TrackerState,
  tasks: Task[],
  now: number,
): { next: TrackerState; events: AlertEvent[] } {
  const next: Record<string, AngerState | 'poltergeist'> = {};
  const events: AlertEvent[] = [];

  for (const task of tasks) {
    const phase: AngerState | 'poltergeist' =
      task.deadline < now ? 'poltergeist' : classifyState(task.deadline - now);
    next[task.id] = phase;

    if (!Object.prototype.hasOwnProperty.call(prev, task.id)) continue;
    if (prev[task.id] === phase) continue;
    if (phase === 'furious' || phase === 'poltergeist') {
      events.push({ taskId: task.id, title: task.title, course: task.course, kind: phase });
    }
  }

  return { next, events };
}
