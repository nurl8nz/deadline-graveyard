import type { Clock } from './types';

/**
 * Test double: a clock whose `now()` always returns a fixed instant.
 * Useful for component tests that need a deterministic "now" without timers.
 */
export class FixedClock implements Clock {
  #now: number;

  constructor(now: number = 0) {
    this.#now = now;
  }

  now(): number {
    return this.#now;
  }

  /** Change the fixed instant (mainly for arranging tests). */
  set(now: number): void {
    this.#now = now;
  }
}
