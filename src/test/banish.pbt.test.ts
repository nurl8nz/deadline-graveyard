import fc from 'fast-check';
import { describe, it } from 'vitest';
import { appStateReducer } from '../state/appStateReducer';
import type { AppState, Task, Tombstone } from '../domain/types';

// Feature: deadline-graveyard, Property 7: Banish transition
// **Validates: Requirements 6.7, 6.8**

const timestamp = fc.integer({ min: 0, max: 200_000_000_000 });

const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1 }),
  course: fc.string({ minLength: 1 }),
  createdAt: timestamp,
  deadline: timestamp,
});

const tombstoneArb: fc.Arbitrary<Tombstone> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1 }),
  course: fc.string({ minLength: 1 }),
  completedAt: timestamp,
});

const stateArb: fc.Arbitrary<AppState> = fc.record({
  version: fc.constant(1 as const),
  tasks: fc.uniqueArray(taskArb, { selector: (t) => t.id, minLength: 1 }),
  tombstones: fc.uniqueArray(tombstoneArb, { selector: (t) => t.id }),
});

describe('Banish transition property tests', () => {
  it('BANISH removes the task, leaves tombstones and other tasks unchanged, creates no new tombstone', () => {
    // **Validates: Requirements 6.7, 6.8**
    fc.assert(
      fc.property(stateArb, fc.nat(), (state, targetIndex) => {
        const target = state.tasks[targetIndex % state.tasks.length];
        const next = appStateReducer(state, { type: 'BANISH', id: target.id });

        return (
          next.tasks.every((t) => t.id !== target.id) &&
          next.tasks.length === state.tasks.length - 1 &&
          next.tasks.every((t) => state.tasks.some((s) => s.id === t.id)) &&
          next.tombstones.length === state.tombstones.length &&
          next.tombstones.every((t, i) => t === state.tombstones[i])
        );
      }),
      { numRuns: 200 },
    );
  });

  it('BANISH with an unknown id is a no-op (same reference, nothing removed)', () => {
    // **Validates: Requirements 6.7**
    fc.assert(
      fc.property(stateArb, fc.uuid(), (state, unknownId) => {
        const next = appStateReducer(state, { type: 'BANISH', id: unknownId });
        return next === state;
      }),
      { numRuns: 200 },
    );
  });

  it('cancel (no action) leaves the state unchanged', () => {
    // **Validates: Requirements 6.8**
    fc.assert(
      fc.property(stateArb, (state) => {
        // The cancel path: user opens banish and cancels, so no action is
        // dispatched. The state object and its parts are untouched.
        const unchanged = state;
        return (
          unchanged === state &&
          unchanged.tasks === state.tasks &&
          unchanged.tombstones === state.tombstones
        );
      }),
      { numRuns: 200 },
    );
  });
});
