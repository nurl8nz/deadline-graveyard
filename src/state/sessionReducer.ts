import type { AppState, Task } from '../domain/types';
import { appStateReducer, type AppAction } from './appStateReducer';

/**
 * Undo-aware wrapper around appStateReducer (Requirements 17.8-17.12).
 * Only `app` is persisted; `undo` lives in memory so a reload makes
 * pending actions final.
 */
export interface UndoEntry {
  /** undoId supplied by the dispatcher. */
  id: string;
  kind: 'layToRest' | 'banish';
  /** The removed task, verbatim. */
  task: Task;
  /** Position in state.tasks before removal. */
  index: number;
}

export interface SessionState {
  app: AppState;
  undo: UndoEntry | null;
}

export type SessionAction =
  | AppAction
  | { type: 'UNDO'; entryId: string }
  | { type: 'DISMISS_UNDO'; entryId: string };

export function sessionReducer(s: SessionState, a: SessionAction): SessionState {
  switch (a.type) {
    case 'UNDO': {
      const entry = s.undo;
      if (!entry || entry.id !== a.entryId) return s;
      const tasks = s.app.tasks.slice();
      tasks.splice(Math.min(entry.index, tasks.length), 0, entry.task);
      return {
        app: {
          ...s.app,
          tasks,
          tombstones: s.app.tombstones.filter((t) => t.id !== entry.task.id),
        },
        undo: null,
      };
    }

    case 'DISMISS_UNDO':
      if (!s.undo || s.undo.id !== a.entryId) return s;
      return { ...s, undo: null };

    case 'LAY_TO_REST':
    case 'BANISH': {
      const app = appStateReducer(s.app, a);
      if (app === s.app) return s;
      if (a.undoId === undefined) return { ...s, app };
      const index = s.app.tasks.findIndex((t) => t.id === a.id);
      return {
        app,
        undo: {
          id: a.undoId,
          kind: a.type === 'LAY_TO_REST' ? 'layToRest' : 'banish',
          task: s.app.tasks[index],
          index,
        },
      };
    }

    default: {
      const app = appStateReducer(s.app, a);
      return app === s.app ? s : { ...s, app };
    }
  }
}
