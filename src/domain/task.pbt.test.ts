import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateTaskInput } from './task';

// Feature: deadline-graveyard, Property 11: Task input validation
// **Validates: Requirements 1.2, 1.3**

const WS_CHARS = [' ', '\t', '\n', '\r', '\u00a0', '\u2003'];
const whitespaceOnly = fc
  .array(fc.constantFrom(...WS_CHARS), { minLength: 0, maxLength: 10 })
  .map((a) => a.join(''));

const nonBlank = fc
  .string({ minLength: 1, maxLength: 30 })
  .filter((s) => s.trim().length > 0);

const arbNow = fc.integer({ min: 0, max: 4_000_000_000_000 });
const arbCourse = nonBlank;

describe('Feature: deadline-graveyard, Property 11: Task input validation', () => {
  it('whitespace-only title fails with EMPTY_TITLE', () => {
    fc.assert(
      fc.property(whitespaceOnly, arbCourse, arbNow, fc.integer({ min: -1000, max: 1_000_000 }), (title, course, now, d) => {
        const r = validateTaskInput({ title, course, deadline: now + d }, now);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.code).toBe('EMPTY_TITLE');
      }),
      { numRuns: 100 },
    );
  });

  it('deadline <= now fails with DEADLINE_IN_PAST', () => {
    fc.assert(
      fc.property(nonBlank, arbCourse, arbNow, fc.integer({ min: 0, max: 1_000_000_000 }), (title, course, now, back) => {
        const r = validateTaskInput({ title, course, deadline: now - back }, now);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.code).toBe('DEADLINE_IN_PAST');
      }),
      { numRuns: 100 },
    );
  });

  it('non-blank title and deadline > now succeeds', () => {
    fc.assert(
      fc.property(nonBlank, arbCourse, arbNow, fc.integer({ min: 1, max: 1_000_000_000 }), (title, course, now, ahead) => {
        const r = validateTaskInput({ title, course, deadline: now + ahead }, now);
        expect(r.ok).toBe(true);
        if (r.ok) {
          expect(r.task.title).toBe(title.trim());
          expect(r.task.deadline).toBe(now + ahead);
          expect(r.task.createdAt).toBe(now);
        }
      }),
      { numRuns: 100 },
    );
  });
});
