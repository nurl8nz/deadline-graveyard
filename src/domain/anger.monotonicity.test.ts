import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { computeAnger } from './anger';

/**
 * **Validates: Requirements 2.3, 11.2**
 *
 * Property 2: Anger monotonicity.
 * For any task (arbitrary created/deadline) and any pair of
 * observation times now1 <= now2:
 *   computeAnger(created, deadline, now2) >= computeAnger(created, deadline, now1)
 *
 * Anger never decreases as time advances.
 */

// Reasonable timestamp range (ms since epoch) keeps floats well-behaved.
const timestampArb = fc.integer({ min: 0, max: 10_000_000_000 });

// A task: arbitrary created and deadline (deadline may be before, equal,
// or after created — degenerate tasks are in scope per Requirement 2.4/2.5).
const taskArb = fc.record({
  created: timestampArb,
  deadline: timestampArb,
});

// Two observation times with now1 <= now2, anchored anywhere relative
// to the task's lifetime (before created, within, after deadline).
const nowsArb = fc
  .record({ now1: timestampArb, offset: fc.nat(10_000_000) })
  .map(({ now1, offset }) => {
    const now2 = Math.min(now1 + offset, 10_000_000_000);
    return { now1, now2 };
  });

describe('computeAnger monotonicity (Property 2)', () => {
  it('anger is non-decreasing in `now` for all tasks and now1 <= now2', () => {
    fc.assert(
      fc.property(taskArb, nowsArb, ({ created, deadline }, { now1, now2 }) => {
        const earlier = computeAnger(created, deadline, now1);
        const later = computeAnger(created, deadline, now2);
        expect(later).toBeGreaterThanOrEqual(earlier);
      }),
      { numRuns: 1000 },
    );
  });

  it('anger is monotone along an arbitrary increasing time sequence', () => {
    const seqArb = fc
      .array(fc.integer({ min: 0, max: 10_000_000_000 }), {
        minLength: 2,
        maxLength: 20,
      })
      .map((xs) => [...xs].sort((a, b) => a - b));
    fc.assert(
      fc.property(taskArb, seqArb, ({ created, deadline }, times) => {
        let prev = -Infinity;
        for (const now of times) {
          const a = computeAnger(created, deadline, now);
          expect(a).toBeGreaterThanOrEqual(prev);
          prev = a;
        }
      }),
      { numRuns: 500 },
    );
  });
});
