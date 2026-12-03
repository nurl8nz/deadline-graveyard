/** Core domain types for Deadline Graveyard. */

/** An active (not laid-to-rest, not banished) task. */
export interface Task {
  /** uuid */
  id: string;
  /** trimmed, non-empty */
  title: string;
  /** required, non-empty */
  course: string;
  /** ms epoch, Virtual Clock time at creation */
  createdAt: number;
  /** ms epoch */
  deadline: number;
}

/** The record left behind when a task is laid to rest. */
export interface Tombstone {
  /** same as source task id */
  id: string;
  title: string;
  course: string;
  /** ms epoch */
  completedAt: number;
}

/** Raw, unvalidated input to the add-task form. */
export interface TaskInput {
  title: string;
  course: string;
  /** ms epoch */
  deadline: number;
}

/** Discriminated validation errors from `validateTaskInput`. */
export type ValidationError =
  | { code: 'EMPTY_TITLE' }
  | { code: 'EMPTY_COURSE' }
  | { code: 'DEADLINE_IN_PAST' };

/** Serializable single state tree. */
export interface AppState {
  version: 1;
  tasks: Task[];
  tombstones: Tombstone[];
}

/** Result-style return for validation. */
export type ValidationResult =
  | { ok: true; task: Task }
  | { ok: false; error: ValidationError };

export const initialState: AppState = { version: 1, tasks: [], tombstones: [] };
