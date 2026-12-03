import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { filterImportable } from './importPreview';
import type { CalendarEvent } from './types';
import type { Task } from '../domain/types';

// Small pools so duplicates and active-task matches occur often.
const titleArb = fc.constantFrom('A', 'B', 'C', 'Essay');
const courseArb = fc.constantFrom('X', 'Y', 'Imported');
const deadlineArb = fc.integer({ min: 0, max: 20 });

const eventArb: fc.Arbitrary<CalendarEvent> = fc.record({
  title: titleArb,
  course: courseArb,
  deadline: deadlineArb,
});
const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: titleArb,
  course: courseArb,
  createdAt: fc.constant(0),
  deadline: deadlineArb,
});

describe('Feature: deadline-graveyard, Property 15: Import filtering is idempotent', () => {
  /** **Validates: Requirements 13.9, 18.1** */
  it('filtering twice equals filtering once, and a second pass after adding previewed tasks is empty', () => {
    fc.assert(
      fc.property(
        fc.array(eventArb, { maxLength: 30 }),
        fc.array(taskArb, { maxLength: 10 }),
        fc.integer({ min: 0, max: 20 }),
        (events, tasks, now) => {
          const once = filterImportable(events, tasks, now);
          expect(filterImportable(once, tasks, now)).toEqual(once);

          const added: Task[] = once.map((e, i) => ({
            id: `new-${i}`,
            title: e.title,
            course: e.course,
            createdAt: now,
            deadline: e.deadline,
          }));
          expect(filterImportable(events, [...tasks, ...added], now)).toEqual([]);
        },
      ),
      { numRuns: 200 },
    );
  });
});
