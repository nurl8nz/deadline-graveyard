import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseIcs } from './icsParse';

// Feature: deadline-graveyard, Property 12: ICS parser never throws
// **Validates: Requirements 13.14, 13.15, 18.2**

const fragment = fc.constantFrom(
  'BEGIN:VCALENDAR', 'END:VCALENDAR', 'BEGIN:VEVENT', 'END:VEVENT',
  'SUMMARY:Essay\\, one', 'SUMMARY:', 'DTSTART:20300102T030405Z', 'DTSTART;VALUE=DATE:20300102',
  'DTSTART;TZID=Europe/Paris:20300102T030405', 'DTSTART:99999999T999999Z', 'DTSTART:', 'CATEGORIES:A\\,B,C',
  'LOCATION:Hall', ' folded', '\tfolded', 'X:', ':', ';;;', 'SUMMARY\\', '\\', 'DTSTART;TZID=Nope/Zone:20300102T030405',
);
const sep = fc.constantFrom('\r\n', '\n', '\r', '');
const nearValid = fc
  .array(fc.tuple(fragment, sep), { maxLength: 20 })
  .map((xs) => xs.map(([f, s]) => f + s).join(''));
const truncated = nearValid.chain((s) => fc.nat(s.length).map((n) => s.slice(0, n)));

describe('Property 12: ICS parser never throws', () => {
  const check = (arb: fc.Arbitrary<string>) =>
    fc.assert(
      fc.property(arb, (text) => {
        const r = parseIcs(text);
        expect(r).toBeTypeOf('object');
        expect(Array.isArray(r.events)).toBe(true);
      }),
      { numRuns: 200 },
    );
  it('arbitrary strings', () => check(fc.oneof(fc.string(), fc.string({ unit: 'binary' }), fc.string({ maxLength: 5 }))));
  it('truncated VEVENT blocks', () => check(truncated));
  it('near-valid ICS text', () => check(nearValid));
});
