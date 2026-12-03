import type { Task } from '../domain/types';
import type { CalendarEvent } from './types';

export interface PreviewItem {
  event: CalendarEvent;
  checked: boolean;
}

export function eventKey(e: { title: string; course: string; deadline: number }): string {
  return JSON.stringify([e.title, e.course, e.deadline]);
}

/** Drops past events, events matching an active task, and later repeats. Order-preserving. */
export function filterImportable(
  events: CalendarEvent[],
  activeTasks: Task[],
  now: number,
): CalendarEvent[] {
  const seen = new Set<string>(activeTasks.map(eventKey));
  const out: CalendarEvent[] = [];
  for (const e of events) {
    if (e.deadline < now) continue;
    const k = eventKey(e);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

export function buildImportPreview(
  events: CalendarEvent[],
  activeTasks: Task[],
  now: number,
): PreviewItem[] {
  return filterImportable(events, activeTasks, now).map((event) => ({ event, checked: true }));
}

export function tasksFromPreview(
  items: PreviewItem[],
  now: number,
  newId: () => string,
): Task[] {
  return items
    .filter((i) => i.checked)
    .map((i) => ({
      id: newId(),
      title: i.event.title,
      course: i.event.course,
      createdAt: now,
      deadline: i.event.deadline,
    }));
}
