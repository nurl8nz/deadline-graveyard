import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { deserializeSettings, serializeSettings, type Settings } from './settings';

// Feature: deadline-graveyard, Property 19: Settings round-trip and corruption safety
// **Validates: Requirements 14.10, 15.9, 18.1**

const validSettings: fc.Arbitrary<Settings> = fc.record({
  version: fc.constant(1 as const),
  alertsEnabled: fc.boolean(),
  soundEnabled: fc.boolean(),
  onboardingCompleted: fc.boolean(),
});

const isValid = (s: Settings): boolean =>
  s.version === 1 &&
  typeof s.alertsEnabled === 'boolean' &&
  typeof s.soundEnabled === 'boolean' &&
  typeof s.onboardingCompleted === 'boolean';

describe('Feature: deadline-graveyard, Property 19: Settings round-trip and corruption safety', () => {
  it('round-trips any valid settings', () => {
    fc.assert(
      fc.property(validSettings, (s) => {
        expect(deserializeSettings(serializeSettings(s))).toEqual(s);
      }),
      { numRuns: 100 },
    );
  });

  it('never throws and returns valid Settings for arbitrary strings or null', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.constant(null),
          fc.constant(undefined),
          fc.json(),
          fc.jsonValue().map((v) => JSON.stringify(v)),
        ),
        (raw) => {
          const result = deserializeSettings(raw as string | null);
          expect(isValid(result)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
