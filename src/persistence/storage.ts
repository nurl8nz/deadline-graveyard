/** localStorage adapter with in-memory fallback. */

import { initialState, type AppState } from '../domain/types';
import { deserialize, serialize } from './serialize';

export const STORAGE_KEY = 'deadline-graveyard.v1';

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** In-memory fallback used when localStorage is unavailable or throws. */
export class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

export class Persistence {
  private memory = new MemoryStorage();

  constructor(private backend: StorageLike | null = null) {}

  load(): AppState {
    if (this.backend === null) {
      return deserialize(this.memory.getItem(STORAGE_KEY));
    }
    try {
      return deserialize(this.backend.getItem(STORAGE_KEY));
    } catch {
      this.backend = null;
      return deserialize(this.memory.getItem(STORAGE_KEY));
    }
  }

  save(state: AppState): void {
    const raw = serialize(state);
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, raw);
        return;
      } catch {
        // Storage failed (quota, privacy mode): permanently fall back to memory.
        this.backend = null;
      }
    }
    this.memory.setItem(STORAGE_KEY, raw);
  }
}

/** Default adapter backed by window.localStorage, with memory fallback. */
export const storage: Persistence = new Persistence(
  typeof localStorage !== 'undefined' ? localStorage : null,
);

/** Convenience helpers. */
export function loadState(): AppState {
  return storage.load();
}

export function saveState(state: AppState): void {
  storage.save(state);
}

export { initialState };
