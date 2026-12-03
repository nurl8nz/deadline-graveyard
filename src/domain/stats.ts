import type { Task, Tombstone } from './types';

/** Local calendar-day key for a ms-epoch timestamp, e.g. "2024-06-01". */
function localDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Length of the run of consecutive local calendar days, each with at least
 * one completion, ending today (or yesterday if nothing was completed today).
 * Completions in the future of `now` are ignored. Returns 0 when no run exists.
 */
export function computeStreak(
  completions: Array<{ completedAt: number }>,
  now: number,
): number {
  const days = new Set<string>();
  for (const c of completions) {
    if (c.completedAt <= now) {
      days.add(localDayKey(c.completedAt));
    }
  }
  if (days.size === 0) return 0;

  // Walk backwards from `today`, falling back to `yesterday` when today has
  // no completion. Never count future days.
  let cursor = new Date(now);
  if (!days.has(localDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(localDayKey(cursor.getTime()))) {
      return 0;
    }
  }

  let streak = 0;
  while (days.has(localDayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Number of tasks laid to rest. */
export function computeLaidToRestCount(tombstones: Tombstone[]): number {
  return tombstones.length;
}

/**
 * Course with the greatest number of active tasks (ghosts + poltergeists,
 * both being active). Returns null when there are no active tasks.
 * Ties: any maximal course is acceptable.
 */
export function mostHauntedCourse(
  activeTasks: Task[],
  _now: number,
): string | null {
  if (activeTasks.length === 0) return null;

  const counts = new Map<string, number>();
  let best: string | null = null;
  let bestCount = 0;
  for (const t of activeTasks) {
    const c = (counts.get(t.course) ?? 0) + 1;
    counts.set(t.course, c);
    if (c > bestCount) {
      bestCount = c;
      best = t.course;
    }
  }
  return best;
}
