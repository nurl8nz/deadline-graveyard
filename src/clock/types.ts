/**
 * Clock abstraction for the Deadline Graveyard.
 *
 * Every time-dependent computation (anger, classification, poltergeist
 * detection, form validation, stats) goes through a Clock's `now()`.
 * Real `Date.now()` is called only inside the real clock implementation;
 * tests inject FixedClock or MockClock instead.
 */
export interface Clock {
  /** Current virtual time in ms since epoch (real time + offset for the real clock). */
  now(): number;
}

/**
 * The full virtual clock interface exposed by `useVirtualClock`.
 * `offset` is component state only and is never serialized, so it
 * resets to 0 on reload (Requirement 12.6).
 */
export interface VirtualClock extends Clock {
  /** Time-travel offset in ms, clamped to [0, MAX_TIME_OFFSET]. */
  offset: number;
  /** Set the offset (clamped); triggers an immediate recompute. */
  setOffset(ms: number): void;
  /** Interval between re-render ticks. Default 5000ms, at most 30000ms (Req 2.7). */
  tickMs: number;
}

/** Maximum time-travel offset: 7 days in ms (Req 12.2). */
export const MAX_TIME_OFFSET_MS = 7 * 24 * 3600 * 1000;

/** Default tick interval (Req 2.7: recompute at least once every 30s). */
export const DEFAULT_TICK_MS = 5000;

/** Maximum allowed tick interval (Req 2.7). */
export const MAX_TICK_MS = 30000;

/**
 * A clock whose changes can be observed. MockClock implements this so
 * injected mock clocks can drive re-renders immediately.
 */
export interface SubscribableClock extends Clock {
  subscribe(listener: () => void): () => void;
}

/** Clamp the time-travel offset to [0, MAX_TIME_OFFSET_MS]. */
export function clampOffset(ms: number): number {
  if (!Number.isFinite(ms) || ms < 0) return 0;
  return Math.min(ms, MAX_TIME_OFFSET_MS);
}

/** Clamp a tick interval to a positive value of at most MAX_TICK_MS. */
export function clampTickMs(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return DEFAULT_TICK_MS;
  return Math.min(ms, MAX_TICK_MS);
}
