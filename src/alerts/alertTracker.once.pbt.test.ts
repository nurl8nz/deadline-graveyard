import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { observeAlerts, emptyTracker, type AlertEvent, type TrackerState } from './alertTracker';
import type { Task } from '../domain/types';

const H = 3_600_000;

const arbTasks = fc
  .array(fc.integer({ min: -10 * H, max: 100 * H }), { minLength: 1, maxLength: 5 })
  .map((ds): Task[] =>
    ds.map((d, i) => ({ id: `t${i}`, title: `T${i}`, course: 'C', createdAt: 0, deadline: d })),
  );
const arbTimes = fc
  .array(fc.integer({ min: 0, max: 30 * H }), { minLength: 2, maxLength: 12 })
  .map((xs) => {
    const out: number[] = [];
    let t = 0;
    for (const x of xs) out.push((t += x));
    return out;
  });

describe('Feature: deadline-graveyard, Property 16: Alert fires exactly once per transition', () => {
  // Validates: Requirements 14.3, 14.4, 14.5, 14.8, 18.1
  it('emits at most one furious and one poltergeist event per task, none on first or repeated observation', () => {
    fc.assert(
      fc.property(arbTasks, arbTimes, (tasks, times) => {
        let state: TrackerState = emptyTracker;
        const all: AlertEvent[] = [];
        times.forEach((now, i) => {
          const r = observeAlerts(state, tasks, now);
          if (i === 0) expect(r.events).toEqual([]);
          const again = observeAlerts(r.next, tasks, now);
          expect(again.events).toEqual([]);
          expect(again.next).toEqual(r.next);
          all.push(...r.events);
          state = r.next;
        });
        for (const t of tasks) {
          const mine = all.filter((e) => e.taskId === t.id);
          expect(mine.filter((e) => e.kind === 'furious').length).toBeLessThanOrEqual(1);
          expect(mine.filter((e) => e.kind === 'poltergeist').length).toBeLessThanOrEqual(1);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('removed tasks emit nothing and are dropped from state', () => {
    fc.assert(
      fc.property(arbTasks, fc.integer({ min: 0, max: 100 * H }), fc.integer({ min: 0, max: 100 * H }), (tasks, a, b) => {
        const first = observeAlerts(emptyTracker, tasks, a);
        const r = observeAlerts(first.next, [], a + b);
        expect(r.events).toEqual([]);
        expect(Object.keys(r.next)).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
