import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { sessionReducer, type SessionState } from './sessionReducer';
import type { Task } from '../domain/types';

// Feature: deadline-graveyard, Property 18: Lay-to-rest / banish undo round-trip
// **Validates: Requirements 17.10, 17.14, 18.2**

const mk = (id: string): Task =>
  ({ id, title: `t-${id}`, course: 'C', deadline: 1000, createdAt: 0 }) as Task;

const stateArb = fc
  .record({
    n: fc.integer({ min: 1, max: 8 }),
    tombs: fc.integer({ min: 0, max: 4 }),
  })
  .map(({ n, tombs }): SessionState => ({
    app: {
      version: 1,
      tasks: Array.from({ length: n }, (_, i) => mk(`task${i}`)),
      tombstones: Array.from({ length: tombs }, (_, i) => ({
        id: `tomb${i}`,
        title: `x${i}`,
        course: 'C',
        completedAt: i,
      })),
    } as SessionState['app'],
    undo: null,
  }));

describe('Feature: deadline-graveyard, Property 18: Lay-to-rest / banish undo round-trip', () => {
  it('action with undoId then UNDO restores the original app state exactly', () => {
    fc.assert(
      fc.property(
        stateArb,
        fc.nat(),
        fc.boolean(),
        fc.integer({ min: 0, max: 1e9 }),
        fc.string({ minLength: 1 }),
        (s0, pick, lay, completedAt, undoId) => {
          const id = s0.app.tasks[pick % s0.app.tasks.length].id;
          const s1 = sessionReducer(
            s0,
            lay
              ? { type: 'LAY_TO_REST', id, completedAt, undoId }
              : { type: 'BANISH', id, undoId },
          );
          expect(s1.undo?.id).toBe(undoId);
          expect(s1.app.tasks.some((t) => t.id === id)).toBe(false);
          const s2 = sessionReducer(s1, { type: 'UNDO', entryId: undoId });
          expect(s2.app).toEqual(s0.app);
          expect(s2.undo).toBeNull();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('a second action replaces the pending entry; the old id becomes a no-op', () => {
    const s0 = stateArb.map((s) => s);
    fc.assert(
      fc.property(s0.filter((s) => s.app.tasks.length >= 2), (st) => {
        const s1 = sessionReducer(st, { type: 'BANISH', id: 'task0', undoId: 'u1' });
        const s2 = sessionReducer(s1, { type: 'BANISH', id: 'task1', undoId: 'u2' });
        expect(s2.undo?.id).toBe('u2');
        expect(sessionReducer(s2, { type: 'UNDO', entryId: 'u1' })).toBe(s2);
      }),
      { numRuns: 100 },
    );
  });

  it('stale ids are no-ops for UNDO and DISMISS_UNDO', () => {
    const s0: SessionState = {
      app: { version: 1, tasks: [mk('a')], tombstones: [] } as SessionState['app'],
      undo: null,
    };
    const s1 = sessionReducer(s0, { type: 'LAY_TO_REST', id: 'a', completedAt: 1, undoId: 'u1' });
    expect(sessionReducer(s1, { type: 'UNDO', entryId: 'nope' })).toBe(s1);
    expect(sessionReducer(s1, { type: 'DISMISS_UNDO', entryId: 'nope' })).toBe(s1);
    expect(sessionReducer(s0, { type: 'UNDO', entryId: 'u1' })).toBe(s0);
  });
});
