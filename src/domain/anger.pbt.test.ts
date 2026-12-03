import fc from 'fast-check';
import { describe, it } from 'vitest';
import { computeAnger } from './anger';

const DAY = 24 * 3600_000;

// Arbitrary ms-since-epoch timestamps within a sane JS Date range.
const timestamp = fc.integer({ min: 0, max: 200_000_000_000 });

// created < now < deadline, with at least 1ms between each pair.
const ordering = fc
  .record({ created: timestamp, span: fc.integer({ min: 1, max: 90 * DAY }), elapsed: fc.nat() })
  .map(({ created, span, elapsed }) => {
    const deadline = created + span;
    const now = Math.min(created + (elapsed % span), deadline - 1);
    return { created, deadline, now };
  })
  .filter(({ created, now }) => now > created);

describe('computeAnger property tests', () => {
  it('anger is always within [0, 1] for any ordering of timestamps', () => {
    // **Validates: Requirements 2.1, 2.2**
    fc.assert(
      fc.property(fc.record({ created: timestamp, deadline: timestamp, now: timestamp }), ({ created, deadline, now }) => {
        const anger = computeAnger(created, deadline, now);
        return anger >= 0 && anger <= 1;
      }),
    );
  });

  it('deadline == created yields anger 1 (no division by zero)', () => {
    // **Validates: Requirements 2.4, 11.1**
    fc.assert(
      fc.property(fc.record({ t: timestamp, offset: fc.integer({ min: -10 * DAY, max: 10 * DAY }) }), ({ t, offset }) => {
        return computeAnger(t, t, t + offset) === 1;
      }),
    );
  });

  it('now >= deadline yields anger 1', () => {
    // **Validates: Requirements 2.6, 2.1**
    fc.assert(
      fc.property(
        fc.record({
          created: timestamp,
          span: fc.integer({ min: 1, max: 200_000_000 }),
          past: fc.integer({ min: 0, max: 10 * DAY }),
        }),
        ({ created, span, past }) => {
          const deadline = created + span;
          return computeAnger(created, deadline, deadline + past) === 1;
        },
      ),
    );
  });

  it('full time remaining (now <= created, deadline > created) yields anger 0', () => {
    // **Validates: Requirements 2.5**
    fc.assert(
      fc.property(
        fc.record({
          created: timestamp,
          span: fc.integer({ min: 1, max: 90 * DAY }),
          before: fc.integer({ min: 0, max: 10 * DAY }),
        }),
        ({ created, span, before }) => {
          return computeAnger(created, created + span, created - before) === 0;
        },
      ),
    );
  });

  it('for created < now < deadline, anger equals 1 - (deadline - now)/(deadline - created)', () => {
    // **Validates: Requirements 2.1, 2.2**
    fc.assert(
      fc.property(ordering, ({ created, deadline, now }) => {
        const expected = 1 - (deadline - now) / (deadline - created);
        const anger = computeAnger(created, deadline, now);
        return Math.abs(anger - expected) < 1e-9;
      }),
    );
  });
});
