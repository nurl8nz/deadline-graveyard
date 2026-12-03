/** Serialization for Deadline Graveyard's persisted state. */

import { initialState, type AppState, type Task, type Tombstone } from '../domain/types';

const isFiniteNumber = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n);

const isNonEmptyString = (s: unknown): s is string =>
  typeof s === 'string' && s.trim().length > 0;

function isValidTask(value: unknown): value is Task {
  if (value === null || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  return (
    isNonEmptyString(t.id) &&
    isNonEmptyString(t.title) &&
    isNonEmptyString(t.course) &&
    isFiniteNumber(t.createdAt) &&
    isFiniteNumber(t.deadline)
  );
}

function isValidTombstone(value: unknown): value is Tombstone {
  if (value === null || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  return (
    isNonEmptyString(t.id) &&
    isNonEmptyString(t.title) &&
    isNonEmptyString(t.course) &&
    isFiniteNumber(t.completedAt)
  );
}

function isValidAppState(value: unknown): value is AppState {
  if (value === null || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  if (s.version !== 1) return false;
  if (!Array.isArray(s.tasks) || !Array.isArray(s.tombstones)) return false;
  return s.tasks.every(isValidTask) && s.tombstones.every(isValidTombstone);
}

/**
 * Parse and validate a persisted state. Never throws: any malformed,
 * unknown-version, or non-conforming input yields the initial empty state.
 * Validating: Requirements 8.1, 8.4, 8.5.
 */
export function deserialize(raw: string | null): AppState {
  if (raw === null) return initialState;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return initialState;
  }
  return isValidAppState(parsed) ? parsed : initialState;
}

/** Serialize a state tree to a JSON string. Validating: Requirement 8.4. */
export function serialize(state: AppState): string {
  return JSON.stringify(state);
}
