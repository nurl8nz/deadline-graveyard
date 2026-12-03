import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { sessionReducer, type SessionState } from './sessionReducer';
import type { Task } from '../domain/types';

const mk = (id: string): Task => ({
  id,
  title: id,
  course: 'C',
  deadline: 1000,
  createdAt: 0,
} as Task);

const base = (): SessionState => ({
  app: { version: 1, tasks: [mk('a'), mk('b'), mk('c')], tombstones: [] },
  undo: null,
});

describe('sessionReducer undo', () => {
  it('lay to rest then UNDO restores the original state', () => {
    const s0 = base();
    const s1 = sessionReducer(s0, { type: 'LAY_TO_REST', id: 'b', completedAt: 5, undoId: 'u1' });
    expect(s1.app.tombstones).toHaveLength(1);
    expect(s1.undo?.index).toBe(1);
    const s2 = sessionReducer(s1, { type: 'UNDO', entryId: 'u1' });
    expect(s2.app).toEqual(s0.app);
    expect(s2.undo).toBeNull();
  });

  it('banish then UNDO restores the task at its index', () => {
    const s1 = sessionReducer(base(), { type: 'BANISH', id: 'a', undoId: 'u1' });
    const s2 = sessionReducer(s1, { type: 'UNDO', entryId: 'u1' });
    expect(s2.app.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });

  it('clamps the index to the tasks length', () => {
    let s = sessionReducer(base(), { type: 'BANISH', id: 'c', undoId: 'u1' });
    s = { ...s, app: { ...s.app, tasks: [] } };
    s = sessionReducer(s, { type: 'UNDO', entryId: 'u1' });
    expect(s.app.tasks.map((t) => t.id)).toEqual(['c']);
  });

  it('stale UNDO and DISMISS_UNDO are no-ops', () => {
    const s1 = sessionReducer(base(), { type: 'BANISH', id: 'a', undoId: 'u1' });
    expect(sessionReducer(s1, { type: 'UNDO', entryId: 'x' })).toBe(s1);
    expect(sessionReducer(s1, { type: 'DISMISS_UNDO', entryId: 'x' })).toBe(s1);
    const s2 = sessionReducer(s1, { type: 'DISMISS_UNDO', entryId: 'u1' });
    expect(s2.undo).toBeNull();
    expect(sessionReducer(s2, { type: 'UNDO', entryId: 'u1' })).toBe(s2);
  });

  it('a second action replaces the pending entry', () => {
    const s1 = sessionReducer(base(), { type: 'BANISH', id: 'a', undoId: 'u1' });
    const s2 = sessionReducer(s1, { type: 'BANISH', id: 'b', undoId: 'u2' });
    expect(s2.undo?.id).toBe('u2');
    expect(sessionReducer(s2, { type: 'UNDO', entryId: 'u1' })).toBe(s2);
  });

  it('property: action then UNDO round-trips for any target', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), fc.boolean(), (i, lay) => {
        const s0 = base();
        const id = s0.app.tasks[i].id;
        const a = lay
          ? ({ type: 'LAY_TO_REST', id, completedAt: 9, undoId: 'u' } as const)
          : ({ type: 'BANISH', id, undoId: 'u' } as const);
        const s2 = sessionReducer(sessionReducer(s0, a), { type: 'UNDO', entryId: 'u' });
        expect(s2.app).toEqual(s0.app);
      }),
    );
  });
});
