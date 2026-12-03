import type { Clock } from './types';

/**
 * The real clock. The only place in the app where `Date.now()` is called
 * (aside from test setup). Swappable via the Clock context.
 */
export class RealClock implements Clock {
  now(): number {
    return Date.now();
  }
}
