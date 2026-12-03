import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { mostHauntedCourse } from './stats';
import type { Task } from './types';

const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1 }),
  course: fc.constantFrom('A', 'B', 'C', 'D', 'E'),
  createdAt: fc.integer({ min: 0, max: 1_000_000 }),
  deadline: fc.integer({ min: 0, max: 2_000_000 }),
});

describe('mostHauntedCourse', () => {
  // Feature: deadline-graveyard, Property 9: Most haunted course correctness
  // **Validates: Requirements 7.3, 7.4**
  it('Feature: deadline-graveyard, Property 9: Most haunted course correctness', () => {
    fc.assert(
      fc.property(fc.array(taskArb, { maxLength: 40 }), fc.integer(), (tasks, now) => {
        const result = mostHauntedCourse(tasks, now);
        if (tasks.length === 0) {
          expect(result).toBeNull();
          return;
        }
        const counts = new Map<string, number>();
        for (const t of tasks) counts.set(t.course, (counts.get(t.course) ?? 0) + 1);
        expect(result).not.toBeNull();
        expect(tasks.some((t) => t.course === result)).toBe(true);
        expect(counts.get(result as string)).toBe(Math.max(...counts.values()));
      }),
      { numRuns: 200 },
    );
  });
});
