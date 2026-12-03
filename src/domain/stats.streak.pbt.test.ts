import { describe, it } from 'vitest';
import fc from 'fast-check';
import { computeStreak } from './stats';

// Feature: deadline-graveyard, Property 8: Streak model equivalence
// **Validates: Requirements 7.2, 7.5**

/** Local calendar day as an integer day number (DST-safe, via UTC of local components). */
function dayNumber(ts: number): number {
  const d = new Date(ts);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** Reference: maximal run of consecutive days ending today, or yesterday if none today. */
function referenceStreak(timestamps: number[], now: number): number {
  const days = new Set(timestamps.filter((t) => t <= now).map(dayNumber));
  const today = dayNumber(now);
  let end = today;
  if (!days.has(end)) end = today - 1;
  let n = 0;
  while (days.has(end - n)) n += 1;
  return n;
}

describe('Feature: deadline-graveyard, Property 8: Streak model equivalence', () => {
  it('computeStreak matches the reference consecutive-day-run implementation', () => {
    const nowArb = fc.integer({
      min: new Date(2020, 0, 1).getTime(),
      max: new Date(2035, 11, 31).getTime(),
    });
    // Offsets in minutes around `now`, clustered so runs of consecutive days are common.
    const offsetArb = fc.integer({ min: -3 * 1440, max: 40 * 1440 });
    fc.assert(
      fc.property(
        nowArb,
        fc.array(offsetArb, { maxLength: 60 }),
        (now, offsets) => {
          const timestamps = offsets.map((m) => now - m * 60_000);
          const actual = computeStreak(
            timestamps.map((completedAt) => ({ completedAt })),
            now,
          );
          return actual === referenceStreak(timestamps, now);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('matches the reference on dense, mostly-consecutive day sets', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: new Date(2020, 0, 1).getTime(), max: new Date(2035, 11, 31).getTime() }),
        fc.array(fc.tuple(fc.integer({ min: 0, max: 15 }), fc.integer({ min: 0, max: 1439 })), {
          maxLength: 40,
        }),
        (now, items) => {
          const timestamps = items.map(([daysAgo, minute]) => {
            const d = new Date(now);
            return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysAgo, 0, minute).getTime();
          });
          const actual = computeStreak(
            timestamps.map((completedAt) => ({ completedAt })),
            now,
          );
          return actual === referenceStreak(timestamps, now);
        },
      ),
      { numRuns: 200 },
    );
  });
});
