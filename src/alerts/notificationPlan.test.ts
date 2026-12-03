import { describe, expect, it } from 'vitest';
import { planNotifications, shouldNotify, type AlertContext } from './notificationPlan';
import type { AlertEvent } from './alertTracker';

const events: AlertEvent[] = [
  { taskId: 'a', title: 'Essay', course: 'ENG101', kind: 'furious' },
  { taskId: 'b', title: 'Lab', course: 'CHEM2', kind: 'poltergeist' },
];
const ok: AlertContext = { supported: true, permission: 'granted', alertsEnabled: true };

describe('planNotifications', () => {
  it('builds one spec per event', () => {
    expect(planNotifications(events, ok)).toEqual([
      { title: 'Essay is furious', body: 'ENG101', tag: 'a:furious' },
      { title: 'Lab is haunting you', body: 'CHEM2', tag: 'b:poltergeist' },
    ]);
  });

  it('returns empty when gated', () => {
    expect(planNotifications(events, { ...ok, supported: false })).toEqual([]);
    expect(planNotifications(events, { ...ok, permission: 'denied' })).toEqual([]);
    expect(planNotifications(events, { ...ok, permission: 'default' })).toEqual([]);
    expect(planNotifications(events, { ...ok, alertsEnabled: false })).toEqual([]);
    expect(shouldNotify(ok)).toBe(true);
  });
});
