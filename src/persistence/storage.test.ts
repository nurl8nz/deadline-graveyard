import { beforeEach, describe, expect, it } from 'vitest';
import { initialState, type AppState } from '../domain/types';
import { MemoryStorage, Persistence, STORAGE_KEY } from './storage';

const validState: AppState = {
  version: 1,
  tasks: [
    { id: 'a1', title: 'Essay', course: 'History', createdAt: 1000, deadline: 2000 },
  ],
  tombstones: [],
};

describe('Persistence (localStorage adapter)', () => {
  let memory: MemoryStorage;

  beforeEach(() => {
    memory = new MemoryStorage();
  });

  it('returns initial state when nothing is stored', () => {
    const p = new Persistence(memory);
    expect(p.load()).toEqual(initialState);
  });

  it('saves and loads a valid state under the storage key', () => {
    const p = new Persistence(memory);
    p.save(validState);
    expect(memory.getItem(STORAGE_KEY)).toBeTruthy();
    expect(p.load()).toEqual(validState);
  });

  it('falls back to memory when setItem throws and stays usable', () => {
    const failing = new MemoryStorage();
    const original = failing.setItem.bind(failing);
    failing.setItem = () => {
      throw new Error('quota exceeded');
    };
    const p = new Persistence(failing);
    expect(() => p.save(validState)).not.toThrow();
    // still usable: load reads from the in-memory fallback
    expect(p.load()).toEqual(validState);
    // subsequent saves keep working
    const other: AppState = { ...validState, tasks: [] };
    expect(() => p.save(other)).not.toThrow();
    expect(p.load()).toEqual(other);
    void original;
  });

  it('falls back to memory when getItem throws', () => {
    const failing = new MemoryStorage();
    failing.getItem = () => {
      throw new Error('unavailable');
    };
    const p = new Persistence(failing);
    expect(p.load()).toEqual(initialState);
    p.save(validState);
    expect(p.load()).toEqual(validState);
  });

  it('works with a null backend (no localStorage at all)', () => {
    const p = new Persistence(null);
    expect(p.load()).toEqual(initialState);
    p.save(validState);
    expect(p.load()).toEqual(validState);
  });
});
