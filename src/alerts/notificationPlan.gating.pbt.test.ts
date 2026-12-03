import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { planNotifications, shouldNotify, type AlertContext } from './notificationPlan';
import type { AlertEvent } from './alertTracker';

const arbEvent = fc.record({
  taskId: fc.string({ minLength: 1, maxLength: 8 }),
  kind: fc.constantFrom('furious', 'poltergeist'),
  title: fc.string({ minLength: 1, maxLength: 20 }),
  course: fc.string({ maxLength: 20 }),
}) as unknown as fc.Arbitrary<AlertEvent>;

const arbCtx: fc.Arbitrary<AlertContext> = fc.record({
  supported: fc.boolean(),
  permission: fc.constantFrom('default', 'granted', 'denied') as fc.Arbitrary<AlertContext['permission']>,
  alertsEnabled: fc.boolean(),
});

describe('Feature: deadline-graveyard, Property 17: Notifications respect gating', () => {
  // Validates: Requirements 14.2, 14.3, 14.4, 14.6, 14.7, 18.1
  it('plans nothing unless gated open; otherwise one spec per event', () => {
    fc.assert(
      fc.property(fc.array(arbEvent, { maxLength: 8 }), arbCtx, (events, ctx) => {
        const out = planNotifications(events, ctx);
        const open = ctx.supported && ctx.permission === 'granted' && ctx.alertsEnabled;
        expect(shouldNotify(ctx)).toBe(open);
        if (!open) {
          expect(out).toEqual([]);
          return;
        }
        expect(out).toHaveLength(events.length);
        events.forEach((e, i) => {
          expect(out[i].tag).toBe(`${e.taskId}:${e.kind}`);
          expect(out[i].title).toContain(e.title);
          expect(out[i].body).toBe(e.course);
        });
      }),
      { numRuns: 100 },
    );
  });
});
