import type { SubscribableClock } from './types';

/**
 * Scriptable, advanceable clock for tests. Implements the same `now()`
 * interface as the real virtual clock, so components under test can be
 * driven through time without waiting on real timers.
 */
export class MockClock implements SubscribableClock {
  #now: number;
  #listeners: Set<() => void>;

  constructor(now: number = 0) {
    this.#now = now;
    this.#listeners = new Set();
  }

  now(): number {
    return this.#now;
  }

  /** Advance the mock time by `ms` and notify subscribers. */
  advance(ms: number): void {
    this.#now += ms;
    for (const listener of this.#listeners) listener();
  }

  /** Jump to an absolute instant and notify subscribers. */
  set(now: number): void {
    const delta = now - this.#now;
    this.#now = now;
    if (delta !== 0) {
      for (const listener of this.#listeners) listener();
    }
  }

  /** Subscribe to time changes; returns an unsubscribe function. */
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
}
