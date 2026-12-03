import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseIcs } from './icsParse';
import { serializeIcs } from './icsSerialize';
import type { CalendarEvent } from './types';

const MIN_MS = 0;
const MAX_MS = Date.UTC(9999, 11, 31, 23, 59, 59);

const textChar = fc.oneof(
  { arbitrary: fc.integer({ min: 0x20, max: 0x7e }).map((c) => String.fromCharCode(c)), weight: 6 },
  { arbitrary: fc.constantFrom(',', ';', '\\', ':', '"', ' ', 'n', 'N', 'é', '日', '😀', '\u00a0', '\u2028'), weight: 4 },
);

const cleanText = fc
  .array(textChar, { minLength: 1, maxLength: 150 })
  .map((cs) => cs.join('').trim())
  .filter((s) => s.length > 0);

const eventArb: fc.Arbitrary<CalendarEvent> = fc.record({
  title: cleanText,
  course: cleanText,
  deadline: fc.integer({ min: MIN_MS / 1000, max: MAX_MS / 1000 }).map((s) => s * 1000),
});

describe('ICS round-trip', () => {
  it('Feature: deadline-graveyard, Property 13: ICS round-trip', () => {
    // **Validates: Requirements 13.16, 13.17, 18.2**
    fc.assert(
      fc.property(fc.array(eventArb, { maxLength: 8 }), (events) => {
        const result = parseIcs(serializeIcs(events));
        expect(result.events).toEqual(events);
        expect(result.skipped).toBe(0);
      }),
      { numRuns: 200 },
    );
  });
});
