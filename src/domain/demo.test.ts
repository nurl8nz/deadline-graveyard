import { describe, expect, it } from 'vitest';
import { buildDemoTasks } from './demo';
import { classifyState } from './angerState';
import { isPoltergeist } from './task';
import { appStateReducer } from '../state/appStateReducer';
import { initialState } from './types';

describe('ADD_DEMO_TASKS', () => {
  const now = 1_700_000_000_000;
  const tasks = buildDemoTasks(now);
  const next = appStateReducer(initialState, { type: 'ADD_DEMO_TASKS', tasks });

  it('adds 5 tasks with unique ids', () => {
    expect(next.tasks).toHaveLength(5);
    expect(new Set(next.tasks.map((t) => t.id)).size).toBe(5);
  });

  it('covers every anger state plus a poltergeist', () => {
    const states = tasks.map((t) => classifyState(t.deadline - now));
    expect(states.slice(0, 4)).toEqual(['furious', 'angry', 'restless', 'calm']);
    expect(isPoltergeist(tasks[4], now)).toBe(true);
    expect(tasks.every((t) => t.createdAt < t.deadline)).toBe(true);
  });
});
