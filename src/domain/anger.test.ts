import { describe, expect, it } from 'vitest';
import { computeAnger } from './anger';

const H = 3600_000;
const DAY = 24 * H;

describe('computeAnger (Requirement 2 anchor cases)', () => {
  it('returns 0 when now equals created (full time remaining)', () => {
    const created = 1_000_000;
    const deadline = created + 10 * DAY;
    expect(computeAnger(created, deadline, created)).toBe(0);
  });

  it('returns 0 when now is before created', () => {
    const created = 1_000_000;
    const deadline = created + 10 * DAY;
    expect(computeAnger(created, deadline, created - 5 * DAY)).toBe(0);
  });

  it('returns 1 when now equals the deadline', () => {
    const created = 1_000_000;
    const deadline = created + 10 * DAY;
    expect(computeAnger(created, deadline, deadline)).toBe(1);
  });

  it('returns 1 when the deadline has passed', () => {
    const created = 1_000_000;
    const deadline = created + DAY;
    expect(computeAnger(created, deadline, deadline + 3 * DAY)).toBe(1);
  });

  it('returns 1 when deadline equals created (no division by zero)', () => {
    const t = 1_000_000;
    expect(computeAnger(t, t, t)).toBe(1);
    expect(computeAnger(t, t, t - 5 * H)).toBe(1);
  });

  it('returns 1 when deadline is before created', () => {
    const created = 5_000_000;
    const deadline = created - DAY;
    expect(computeAnger(created, deadline, created)).toBe(1);
  });

  it('returns 0.5 at the midpoint of the lifetime', () => {
    const created = 1_000_000;
    const deadline = created + 10 * DAY;
    const now = created + 5 * DAY;
    expect(computeAnger(created, deadline, now)).toBeCloseTo(0.5, 10);
  });

  it('matches the linear formula between created and deadline', () => {
    const created = 200_000;
    const deadline = created + 8 * DAY;
    const now = created + 2 * DAY;
    const expected = 1 - (deadline - now) / (deadline - created);
    expect(computeAnger(created, deadline, now)).toBeCloseTo(expected, 10);
  });

  it('never decreases as time advances', () => {
    const created = 0;
    const deadline = 20 * DAY;
    let prev = -Infinity;
    for (let now = 0; now <= 22 * DAY; now += DAY / 2) {
      const a = computeAnger(created, deadline, now);
      expect(a).toBeGreaterThanOrEqual(prev);
      expect(a).toBeLessThanOrEqual(1);
      prev = a;
    }
  });
});
