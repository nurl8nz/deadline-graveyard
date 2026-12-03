import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { classifyState } from './angerState';
import { isPoltergeist } from './task';
import type { Task } from './types';

const MS_PER_HOUR = 3_600_000;
const H3 = 3 * MS_PER_HOUR;
const H24 = 24 * MS_PER_HOUR;
const H72 = 72 * MS_PER_HOUR;

const angerStates = ['calm', 'restless', 'angry', 'furious'] as const;

/** Arbitrary remaining-ms values spanning the whole real line, including boundaries. */
const anyRemainingMs = fc
  .double({ noDefaultInfinity: true, noNaN: true, min: -10 * H72, max: 10 * H72 })
  .map((x) => Math.round(x));

/** Reference classification per the spec's boundary table. */
function expected(r: number): string {
  if (r <= H3) return 'furious'; // covers r < 0, 0 <= r <= 3h, and 3h itself
  if (r <= H24) return 'angry'; // 3h < r <= 24h
  if (r <= H72) return 'restless'; // 24h < r <= 72h
  return 'calm'; // r > 72h
}

const arbTask = (now: number, deadline: number): Task => ({
  id: 'test-id',
  title: 'T',
  course: 'C',
  createdAt: now,
  deadline,
});

describe('classifyState property tests', () => {
  // Validated: Requirements 3.1–3.5, 5.1
  it('totality: any remaining-ms (including negatives) yields exactly one state', () => {
    fc.assert(
      fc.property(anyRemainingMs, (r) => {
        const state = classifyState(r);
        expect(angerStates).toContain(state);
      }),
    );
  });

  // Validated: Requirements 3.1–3.5
  it('boundaries: classification matches the spec table for every input', () => {
    fc.assert(
      fc.property(anyRemainingMs, (r) => {
        expect(classifyState(r)).toBe(expected(r));
      }),
    );
  });

  // Validated: Requirements 3.1–3.5
  it('exact boundary values map per the table', () => {
    expect(classifyState(H72)).toBe('restless');
    expect(classifyState(H72 + 1)).toBe('calm');
    expect(classifyState(H24)).toBe('angry');
    expect(classifyState(H24 + 1)).toBe('restless');
    expect(classifyState(H3)).toBe('furious');
    expect(classifyState(H3 + 1)).toBe('angry');
    expect(classifyState(0)).toBe('furious');
    expect(classifyState(-1)).toBe('furious');
  });

  // Validated: Requirements 5.1
  it('isPoltergeist is true iff deadline - now < 0', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 * 365 * 24 * 3600 * 1000 }),
        fc.integer({ min: -100 * MS_PER_HOUR, max: 100 * MS_PER_HOUR }),
        (base, offset) => {
          const now = base;
          const deadline = now + offset;
          expect(isPoltergeist(arbTask(now, deadline), now)).toBe(deadline - now < 0);
        },
      ),
    );
  });

  // Validated: Requirements 5.1
  it('isPoltergeist boundary: deadline === now is not a poltergeist', () => {
    const now = 1_700_000_000_000;
    expect(isPoltergeist(arbTask(now, now), now)).toBe(false);
    expect(isPoltergeist(arbTask(now, now - 1), now)).toBe(true);
  });
});
