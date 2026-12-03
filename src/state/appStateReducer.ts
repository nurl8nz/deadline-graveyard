import type { AppState, Task } from '../domain/types';

/**
 * Reducer actions for the persisted state tree.
 *
 * The reducer is pure: all time reads (createdAt, completedAt) arrive in
 * the action payload, taken from the Virtual Clock by the dispatcher
 * (see AppStateProvider). Derived data (anger, state, poltergeist,
 * stats) is never stored here — it is recomputed from the clock on
 * every render.
 *
 * Validations: Requirements 1.4, 6.1, 6.3, 6.4, 6.7.
 */
export type AppAction =
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'ADD_DEMO_TASKS'; tasks: Task[] }
  | { type: 'IMPORT_TASKS'; tasks: Task[] }
  | { type: 'LAY_TO_REST'; id: string; completedAt: number; undoId?: string }
  | { type: 'BANISH'; id: string; undoId?: string }
  | { type: 'HYDRATE'; state: AppState };

export function appStateReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state;

    case 'ADD_TASK':
      return { ...state, tasks: [...state.tasks, action.task] };

    case 'ADD_DEMO_TASKS':
      // Inserts pre-built tasks as-is (may include an overdue deadline).
      return { ...state, tasks: [...state.tasks, ...action.tasks] };

    case 'IMPORT_TASKS':
      // Appends calendar-imported tasks (Requirement 13.11).
      return { ...state, tasks: [...state.tasks, ...action.tasks] };

    case 'LAY_TO_REST': {
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        tombstones: [
          ...state.tombstones,
          {
            id: task.id,
            title: task.title,
            course: task.course,
            completedAt: action.completedAt,
          },
        ],
      };
    }

    case 'BANISH': {
      if (!state.tasks.some((t) => t.id === action.id)) return state;
      // Banished tasks leave no tombstone (Requirement 6.7).
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    }
  }
}

/** Type guard-free narrowing helper for exhaustive action handling in tests. */
export const isAppAction = (a: unknown): a is AppAction =>
  typeof a === 'object' &&
  a !== null &&
  'type' in a &&
  ['ADD_TASK', 'ADD_DEMO_TASKS', 'IMPORT_TASKS', 'LAY_TO_REST', 'BANISH', 'HYDRATE'].includes((a as AppAction).type);

