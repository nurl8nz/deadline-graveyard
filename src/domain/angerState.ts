/**
 * Anger state classification (pure, no React/DOM/Date.now).
 *
 * Boundary table (remaining time r, in ms), evaluated most-urgent-down:
 *   r < 0            -> furious (poltergeist; handled separately via isPoltergeist)
 *   0 <= r <= 3h     -> furious
 *   3h < r <= 24h    -> angry
 *   24h < r <= 72h   -> restless
 *   r > 72h          -> calm
 */

export type AngerState = 'calm' | 'restless' | 'angry' | 'furious';

const MS_PER_HOUR = 3_600_000;
const THREE_HOURS = 3 * MS_PER_HOUR;
const TWENTY_FOUR_HOURS = 24 * MS_PER_HOUR;
const SEVENTY_TWO_HOURS = 72 * MS_PER_HOUR;

/**
 * Classify a task's anger state from its remaining time until the deadline.
 * Negative remaining time (overdue) also returns 'furious'; poltergeist
 * rendering is derived separately via isPoltergeist.
 */
export function classifyState(remainingMs: number): AngerState {
  if (remainingMs <= THREE_HOURS) {
    return 'furious';
  }
  if (remainingMs <= TWENTY_FOUR_HOURS) {
    return 'angry';
  }
  if (remainingMs <= SEVENTY_TWO_HOURS) {
    return 'restless';
  }
  return 'calm';
}
