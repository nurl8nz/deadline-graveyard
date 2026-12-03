/** Browser Notification adapter. Never throws. */
import type { NotificationSpec } from './notificationPlan';

export function isNotificationSupported(): boolean {
  return typeof globalThis !== 'undefined' && 'Notification' in globalThis;
}

export function currentPermission(): 'default' | 'granted' | 'denied' {
  try {
    if (!isNotificationSupported()) return 'denied';
    return Notification.permission;
  } catch {
    return 'denied';
  }
}

/** Must only be called from a user click handler. */
export async function requestPermission(): Promise<'default' | 'granted' | 'denied'> {
  try {
    if (!isNotificationSupported()) return 'denied';
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return currentPermission();
  }
}

export function show(spec: NotificationSpec): void {
  try {
    if (!isNotificationSupported()) return;
    new Notification(spec.title, { body: spec.body, tag: spec.tag });
  } catch {
    // Swallow: alerts are best effort.
  }
}
