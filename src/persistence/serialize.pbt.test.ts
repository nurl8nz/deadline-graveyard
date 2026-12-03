import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { initialState } from '../domain/types';
import { deserialize } from './serialize';

// Feature: deadline-graveyard, Property 5: Corrupt input discarded safely
// **Validates: Requirements 8.4**

/** True when the string parses to something claiming version 1 (could be valid). */
function claimsVersionOne(s: string): boolean {
  try {
    const v = JSON.parse(s) as { version?: unknown } | null;
    return v !== null && typeof v === 'object' && v.version === 1;
  } catch {
    return false;
  }
}

const invalidString = fc.oneof(
  // arbitrary text (mostly malformed JSON)
  fc.string(),
  fc.string({ unit: 'binary' }),
  // well-formed JSON of arbitrary shape (wrong schema / version)
  fc.jsonValue().map((v) => JSON.stringify(v)),
  // objects with the wrong version
  fc
    .record({
      version: fc.oneof(fc.integer(), fc.string(), fc.constant(null)),
      tasks: fc.jsonValue(),
      tombstones: fc.jsonValue(),
    })
    .map((v) => JSON.stringify(v)),
).filter((s) => !claimsVersionOne(s));

describe('Property 5: Corrupt input discarded safely', () => {
  it('Feature: deadline-graveyard, Property 5: Corrupt input discarded safely', () => {
    fc.assert(
      fc.property(invalidString, (raw) => {
        let result;
        expect(() => {
          result = deserialize(raw);
        }).not.toThrow();
        expect(result).toEqual(initialState);
      }),
      { numRuns: 200 },
    );
  });

  it('returns initial state for null input without throwing', () => {
    expect(deserialize(null)).toEqual(initialState);
  });
});
