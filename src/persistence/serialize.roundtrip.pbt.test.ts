import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { AppState } from '../domain/types';
import { deserialize, serialize } from './serialize';

// Feature: deadline-graveyard, Property 4: Serialization round-trip
// **Validates: Requirements 8.2, 8.3, 11.3**

const nonEmpty = fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0);
const epoch = fc.integer({ min: 0, max: 8_640_000_000_000_000 });

const taskArb = fc.record({
  id: fc.uuid(),
  title: nonEmpty,
  course: nonEmpty,
  createdAt: epoch,
  deadline: epoch,
});

const tombstoneArb = fc.record({
  id: fc.uuid(),
  title: nonEmpty,
  course: nonEmpty,
  completedAt: epoch,
});

const appStateArb: fc.Arbitrary<AppState> = fc.record({
  version: fc.constant(1 as const),
  tasks: fc.array(taskArb, { maxLength: 20 }),
  tombstones: fc.array(tombstoneArb, { maxLength: 20 }),
});

describe('Feature: deadline-graveyard, Property 4: Serialization round-trip', () => {
  it('deserialize(serialize(state)) deep-equals state', () => {
    fc.assert(
      fc.property(appStateArb, (state) => {
        expect(deserialize(serialize(state))).toEqual(state);
      }),
      { numRuns: 200 },
    );
  });
});
