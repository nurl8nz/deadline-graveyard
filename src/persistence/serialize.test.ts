import { describe, expect, it } from 'vitest';
import { initialState, type AppState } from '../domain/types';
import { deserialize, serialize } from './serialize';

const validState: AppState = {
  version: 1,
  tasks: [
    {
      id: 'a1',
      title: 'Essay',
      course: 'History',
      createdAt: 1000,
      deadline: 2000,
    },
  ],
  tombstones: [
    { id: 'b2', title: 'Quiz', course: 'Math', completedAt: 1500 },
  ],
};

describe('serialize / deserialize', () => {
  it('returns initial empty state on null', () => {
    expect(deserialize(null)).toEqual(initialState);
  });

  it('returns initial empty state on malformed JSON', () => {
    expect(deserialize('{not json')).toEqual(initialState);
    expect(deserialize('')).toEqual(initialState);
  });

  it('returns initial empty state on wrong version', () => {
    expect(deserialize(JSON.stringify({ ...validState, version: 2 }))).toEqual(
      initialState,
    );
    expect(
      deserialize(JSON.stringify({ ...validState, version: '1' })),
    ).toEqual(initialState);
  });

  it('returns initial empty state on wrong schema', () => {
    expect(deserialize(JSON.stringify({ version: 1 }))).toEqual(initialState);
    expect(
      deserialize(JSON.stringify({ version: 1, tasks: {}, tombstones: [] })),
    ).toEqual(initialState);
    // task with missing/invalid fields
    expect(
      deserialize(
        JSON.stringify({
          version: 1,
          tasks: [{ id: 'x', title: '', course: 'C', createdAt: 1, deadline: 2 }],
          tombstones: [],
        }),
      ),
    ).toEqual(initialState);
    // non-finite number is not valid JSON anyway; use string number
    expect(
      deserialize(
        JSON.stringify({
          version: 1,
          tasks: [
            { id: 'x', title: 'T', course: 'C', createdAt: '1', deadline: 2 },
          ],
          tombstones: [],
        }),
      ),
    ).toEqual(initialState);
    // invalid tombstone
    expect(
      deserialize(
        JSON.stringify({
          version: 1,
          tasks: [],
          tombstones: [{ id: 'y', title: 'T', course: 1, completedAt: 5 }],
        }),
      ),
    ).toEqual(initialState);
  });

  it('round-trips a valid state', () => {
    expect(deserialize(serialize(validState))).toEqual(validState);
    expect(deserialize(serialize(initialState))).toEqual(initialState);
  });

  it('round-trips state with NaN-free finite numbers only', () => {
    // Infinity serializes to null in JSON; must not deserialize as valid
    const bad = JSON.stringify({
      version: 1,
      tasks: [
        { id: 'x', title: 'T', course: 'C', createdAt: null, deadline: 2 },
      ],
      tombstones: [],
    });
    expect(deserialize(bad)).toEqual(initialState);
  });
});
