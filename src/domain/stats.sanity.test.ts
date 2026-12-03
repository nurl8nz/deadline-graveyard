import { describe, it, expect } from 'vitest';
import {
  computeStreak,
  computeLaidToRestCount,
  mostHauntedCourse,
} from './stats';
import type { Task, Tombstone } from './types';

const noon = (d: number) => new Date(2024, 5, d, 12, 0, 0).getTime();
const at = (d: number, h = 10) => new Date(2024, 5, d, h, 0, 0).getTime();
const now = noon(15);

const task = (course: string, id: string): Task => ({
  id, title: 't', course, createdAt: now, deadline: now + 1000,
});
const ts = (id: string): Tombstone => ({
  id, title: 't', course: 'A', completedAt: now,
});

describe('stats sanity', () => {
  it('streak counts consecutive days ending today', () => {
    expect(computeStreak([{ completedAt: at(15) }, { completedAt: at(14) }, { completedAt: at(13) }], now)).toBe(3);
  });
  it('streak falls back to yesterday', () => {
    expect(computeStreak([{ completedAt: at(14) }, { completedAt: at(13) }], now)).toBe(2);
  });
  it('streak is 0 for older-only completions', () => {
    expect(computeStreak([{ completedAt: at(12) }], now)).toBe(0);
    expect(computeStreak([], now)).toBe(0);
  });
  it('streak ignores future completions', () => {
    expect(computeStreak([{ completedAt: at(15) }, { completedAt: Date.now() + 86400000 }], now)).toBe(1);
  });
  it('laid-to-rest count', () => {
    expect(computeLaidToRestCount([])).toBe(0);
    expect(computeLaidToRestCount([ts('1'), ts('2')])).toBe(2);
  });
  it('most haunted course', () => {
    expect(mostHauntedCourse([], now)).toBeNull();
    expect(mostHauntedCourse([task('A', '1'), task('A', '2'), task('B', '3')], now)).toBe('A');
    expect(mostHauntedCourse([task('B', '1'), task('C', '2')], now)).toBeOneOf(['B', 'C']);
  });
});
