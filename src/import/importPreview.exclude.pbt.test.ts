import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { filterImportable, eventKey } from './importPreview';
import type { Task } from '../domain/types';
import type { CalendarEvent } from './types';

const small = fc.constantFrom('a', 'b', 'c');
const eventArb: fc.Arbitrary<CalendarEvent> = fc.record({
  title: small,
  course: small,
  deadline: fc.integer({ min: 0, max: 10 }),
}) as fc.Arbitrary<CalendarEvent>;
const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: small,
  course: small,
  createdAt: fc.constant(0),
  deadline: fc.integer({ min: 0, max: 10 }),
});

describe('importPreview filtering', () => {
  it('Feature: deadline-graveyard, Property 14: Import filtering excludes past and duplicate events', () => {
    // **Validates: Requirements 13.8, 13.9, 18.1**
    fc.assert(
      fc.property(
        fc.array(eventArb, { maxLength: 20 }),
        fc.array(taskArb, { maxLength: 6 }),
        fc.integer({ min: 0, max: 10 }),
        (events, tasks, now) => {
          const out = filterImportable(events, tasks, now);
          const active = new Set(tasks.map(eventKey));
          const seen = new Set<string>();
          const expected: CalendarEvent[] = [];
          for (const e of events) {
            const k = eventKey(e);
            if (e.deadline >= now && !active.has(k) && !seen.has(k)) expected.push(e);
            seen.add(k);
          }
          const keys = out.map(eventKey);
          expect(out.every((e) => e.deadline >= now)).toBe(true);
          expect(keys.some((k) => active.has(k))).toBe(false);
          expect(new Set(keys).size).toBe(keys.length);
          expect(out).toEqual(expected);
        },
      ),
      { numRuns: 200 },
    );
  });
});
