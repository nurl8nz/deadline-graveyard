import { describe, expect, it } from 'vitest';
import { appStateReducer } from './appStateReducer';
import type { AppState, Task } from '../domain/types';

const mk = (id: string): Task => ({ id, title: id, course: 'C', createdAt: 1, deadline: 2 });

describe('appStateReducer IMPORT_TASKS', () => {
  it('appends imported tasks after existing ones and leaves tombstones alone', () => {
    const state: AppState = {
      version: 1,
      tasks: [mk('a')],
      tombstones: [{ id: 't', title: 't', course: 'C', completedAt: 5 }],
    };
    const next = appStateReducer(state, { type: 'IMPORT_TASKS', tasks: [mk('b'), mk('c')] });
    expect(next.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    expect(next.tombstones).toBe(state.tombstones);
    expect(state.tasks).toHaveLength(1);
  });
});
