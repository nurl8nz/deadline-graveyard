import { describe, expect, it } from 'vitest';
import {
  buildImportPreview,
  eventKey,
  filterImportable,
  tasksFromPreview,
} from './importPreview';

const ev = (title: string, deadline: number, course = 'C') => ({ title, course, deadline });

describe('importPreview', () => {
  const now = 1000;
  const active = [{ id: 'a', title: 'A', course: 'C', createdAt: 0, deadline: 2000 }];

  it('filters past, active matches, and repeats; keeps order; idempotent', () => {
    const events = [ev('P', 999), ev('A', 2000), ev('X', 1000), ev('Y', 3000), ev('X', 1000)];
    const out = filterImportable(events, active, now);
    expect(out.map((e) => e.title)).toEqual(['X', 'Y']);
    expect(filterImportable(out, active, now)).toEqual(out);
  });

  it('builds checked previews and creates tasks only for checked items', () => {
    const items = buildImportPreview([ev('X', 1500), ev('Y', 1600)], [], now);
    expect(items.every((i) => i.checked)).toBe(true);
    items[1].checked = false;
    let n = 0;
    const tasks = tasksFromPreview(items, now, () => `id${n++}`);
    expect(tasks).toEqual([
      { id: 'id0', title: 'X', course: 'C', createdAt: now, deadline: 1500 },
    ]);
  });

  it('eventKey is JSON of the triple', () => {
    expect(eventKey(ev('t', 5, 'c'))).toBe('["t","c",5]');
  });
});
