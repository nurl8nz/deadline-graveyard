/**
 * Anger computation for a task's ghost.
 *
 * Anger is a value in [0, 1] representing how close a deadline is,
 * relative to the total time between task creation and the deadline:
 *
 *   anger = clamp(1 - (deadline - now) / (deadline - created), 0, 1)
 *
 * Pure function: no React, no DOM, no Date.now(). All timestamps are
 * ms since epoch supplied by the caller (the Virtual Clock).
 *
 * Validations: Requirements 2.1, 2.2, 2.4, 2.5, 2.6.
 */

/**
 * Compute the anger of a task.
 *
 * - Returns 1 when `deadline <= created` (degenerate task; avoids
 *   division by zero — possible when time travel pushes `now` past
 *   a task created "in the future").
 * - Returns 1 when `now >= deadline` (deadline passed; clamps up).
 * - Returns 0 when `now <= created` (full time remaining).
 * - Otherwise returns the linear progress of elapsed time.
 */
export function computeAnger(
  created: number,
  deadline: number,
  now: number,
): number {
  if (deadline <= created) return 1;
  if (now >= deadline) return 1;
  if (now <= created) return 0;

  const total = deadline - created;
  const remaining = deadline - now;
  const raw = 1 - remaining / total;

  // Clamp to [0, 1] to guard against floating-point drift.
  if (raw < 0) return 0;
  if (raw > 1) return 1;
  return raw;
}
