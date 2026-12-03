/** Pure notification planning (Requirements 14.1-14.4, 14.6, 14.7). */
import type { AlertEvent } from './alertTracker';

export interface AlertContext {
  supported: boolean;
  permission: 'default' | 'granted' | 'denied';
  alertsEnabled: boolean;
}

export interface NotificationSpec {
  title: string;
  body: string;
  tag: string;
}

export function shouldNotify(ctx: AlertContext): boolean {
  return ctx.supported && ctx.permission === 'granted' && ctx.alertsEnabled;
}

export function planNotifications(events: AlertEvent[], ctx: AlertContext): NotificationSpec[] {
  if (!shouldNotify(ctx)) return [];
  return events.map((e) => ({
    title: e.kind === 'furious' ? `${e.title} is furious` : `${e.title} is haunting you`,
    body: e.course,
    tag: `${e.taskId}:${e.kind}`,
  }));
}
