import { describe, expect, it } from 'vitest';
import { parseIcs } from './icsParse';
import { serializeIcs } from './icsSerialize';
import type { CalendarEvent } from './types';

describe('serializeIcs', () => {
  it('emits calendar header, VEVENT fields and CRLF endings', () => {
    const out = serializeIcs([{ title: 'Essay', course: 'ENG', deadline: Date.UTC(2030, 0, 2, 3, 4, 5) }]);
    expect(out).toContain('VERSION:2.0\r\n');
    expect(out).toContain('PRODID:-//Deadline Graveyard//EN\r\n');
    expect(out).toContain(`UID:0-${Date.UTC(2030, 0, 2, 3, 4, 5)}@deadline-graveyard\r\n`);
    expect(out).toContain('DTSTAMP:20300102T030405Z\r\n');
    expect(out).toContain('DTSTART:20300102T030405Z\r\n');
    expect(out).toContain('SUMMARY:Essay\r\n');
    expect(out).toContain('CATEGORIES:ENG\r\n');
    expect(out.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(out.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('folds long lines at 75 octets', () => {
    const out = serializeIcs([{ title: 'é'.repeat(100), course: 'C', deadline: 0 }]);
    for (const line of out.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('round-trips escaped and long text', () => {
    const events: CalendarEvent[] = [
      { title: 'a, b; c \\ d\ne ' + 'ü😀'.repeat(60), course: 'X,Y;Z', deadline: 1_900_000_000_000 },
      { title: 'plain', course: 'Imported', deadline: 86_400_000 },
    ];
    expect(parseIcs(serializeIcs(events)).events).toEqual(events);
  });

  it('round-trips an empty list', () => {
    expect(parseIcs(serializeIcs([])).events).toEqual([]);
  });
});
