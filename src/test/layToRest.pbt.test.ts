import fc from 'fast-check';
import { describe, it } from 'vitest';
import { appStateReducer } from '../state/appStateReducer';
import type { AppState, Task, Tombstone } from '../domain/types';

// Feature: deadline-graveyard, Property 6: Lay-to-rest transition
// **Validates: Requirements 6.1, 6.3, 6.4**

const timestamp = fc.integer({ min: 0, max: 200_000_000_000 });

// Non-empty, trimmed-ish titles/courses.
const label = fc.string({ minLength: 1 }).map((s) => s.trim()).filter((s) => s.length > 0);

const taskArb: fc.Arbitrary<Task> = fc.record({
  id: fc.uuid(),
  title: label,
  course: label,
  createdAt: timestamp,
  deadline: timestamp,
});

const tombstoneArb: fc.Arbitrary<Tombstone> = fc.record({
  id: fc.uuid(),
  title: label,
  course: label,
  completedAt: timestamp,
});

const stateArb: fc.Arbitrary<AppState> = fc.record({
  version: fc.constant(1 as const),
  tasks: fc.uniqueArray(taskArb, { selector: (t) => t.id, minLength: 1 }),
  tombstones: fc.uniqueArray(tombstoneArb, { selector: (t) => t.id }),
});

describe('Lay-to-rest transition property tests', () => {
  it('LAY_TO_REST removes the task, appends a matching tombstone, leaves everything else unchanged', () => {
    // **Validates: Requirements 6.1, 6.3, 6.4**
    fc.assert(
      fc.property(stateArb, fc.nat(), timestamp, (state, targetIndex, completedAt) => {
        const target = state.tasks[targetIndex % state.tasks.length];
        const next = appStateReducer(state, { type: 'LAY_TO_REST', id: target.id, completedAt });

        const otherTasks = state.tasks.filter((t) => t.id !== target.id);

        return (
          // The task is gone from the active list (no ghost/poltergeist afterward).
          next.tasks.every((t) => t.id !== target.id) &&
          // Exactly one task was removed; all others survive untouched.
          next.tasks.length === otherTasks.length &&
          otherTasks.every((t) => next.tasks.some((n) => n === t)) &&
          // A tombstone is appended with matching id/title/course and the payload completedAt.
          next.tombstones.length === state.tombstones.length + 1 &&
          next.tombstones[next.tombstones.length - 1] != null &&
          next.tombstones[next.tombstones.length - 1].id === target.id &&
          next.tombstones[next.tombstones.length - 1].title === target.title &&
          next.tombstones[next.tombstones.length - 1].course === target.course &&
          next.tombstones[next.tombstones.length - 1].completedAt === completedAt &&
          // Pre-existing tombstones are unchanged, in order.
          state.tombstones.every((t, i) => next.tombstones[i] === t) &&
          // Version untouched.
          next.version === 1
        );
      }),
      { numRuns: 200 },
    );
  });

  it('LAY_TO_REST on an already-laid-to-rest (unknown) id is a no-op', () => {
    // **Validates: Requirements 6.1**
    fc.assert(
      fc.property(stateArb, fc.uuid(), timestamp, (state, unknownId, completedAt) => {
        fc.pre(!state.tasks.some((t) => t.id === unknownId));
        const next = appStateReducer(state, { type: 'LAY_TO_REST', id: unknownId, completedAt });
        return next === state;
      }),
      { numRuns: 100 },
    );
  });

  it('a laid-to-rest task contributes no ghost or poltergeist behavior afterward (absent from tasks)', () => {
    // **Validates: Requirements 6.3, 6.4**
    fc.assert(
      fc.property(stateArb, fc.nat(), timestamp, (state, targetIndex, completedAt) => {
        const target = state.tasks[targetIndex % state.tasks.length];
        const next = appStateReducer(state, { type: 'LAY_TO_REST', id: target.id, completedAt });

        // Repeated lay-to-rest of the same id cannot act on it again: the
        // task no longer exists, so a second attempt is a no-op.
        const twice = appStateReducer(next, { type: 'LAY_TO_REST', id: target.id, completedAt });
        return (
          !next.tasks.some((t) => t.id === target.id) &&
          twice === next &&
          twice.tombstones.length === next.tombstones.length
        );
      }),
      { numRuns: 100 },
    );
  });
});
