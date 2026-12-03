import { computeAnger } from '../domain/anger';
import { classifyState, type AngerState } from '../domain/angerState';
import { isPoltergeist } from '../domain/task';
import type { Task, Tombstone } from '../domain/types';

/**
 * Derived (never stored) per-task view of an active ghost, computed
 * against the Virtual Clock's now().
 */
export interface GhostView {
  task: Task;
  /** anger ∈ [0, 1] (Requirements 2.1–2.6) */
  anger: number;
  /** calm | restless | angry | furious (Requirements 3.1–3.5) */
  state: AngerState;
  /** true when deadline < now (Requirement 5.1) */
  poltergeist: boolean;
  /** deadline - now, ms (may be negative) */
  remainingMs: number;
}

/** Build ghost views for all active tasks at a given instant. */
export function buildGhostViews(tasks: Task[], now: number): GhostView[] {
  return tasks.map((task) => {
    const remainingMs = task.deadline - now;
    return {
      task,
      anger: computeAnger(task.createdAt, task.deadline, now),
      state: classifyState(remainingMs),
      poltergeist: isPoltergeist(task, now),
      remainingMs,
    };
  });
}

export interface StatsView {
  /** tombstones.length — tasks laid to rest (Requirement 7.1) */
  laidToRestCount: number;
  /**
   * Completion records feeding the streak (Requirement 7.2).
   * computeStreak / mostHauntedCourse (task 8.1) will consume these.
   */
  completions: Tombstone[];
}

/** Build the stats snapshot at a given instant. */
export function buildStats(tombstones: Tombstone[]): StatsView {
  return { laidToRestCount: tombstones.length, completions: tombstones };
}

