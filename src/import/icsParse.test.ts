import { describe, expect, it } from 'vitest';
import { parseIcs } from './icsParse';

const wrap = (body: string) => `BEGIN:VCALENDAR\r\n${body}\r\nEND:VCALENDAR\r\n`;

describe('parseIcs', () => {
  it('parses UTC, unfolds lines, unescapes text and maps CATEGORIES', () => {
    const r = parseIcs(
      wrap('BEGIN:VEVENT\r\nSUMMARY:Essay\\, part\r\n  one\r\nDTSTART:20300102T030405Z\r\nCATEGORIES:CS101\\,x,Other\r\nLOCATION:Hall\r\nEND:VEVENT'),
    );
    expect(r).toEqual({
      events: [{ title: 'Essay, part one', deadline: Date.UTC(2030, 0, 2, 3, 4, 5), course: 'CS101,x' }],
      skipped: 0,
    });
  });

  it('handles floating, TZID, VALUE=DATE, DUE and LOCATION/Imported fallbacks', () => {
    const r = parseIcs(
      wrap(
        [
          'BEGIN:VEVENT\nSUMMARY:A\nDTSTART:20300102T101500\nLOCATION:Room 1\nEND:VEVENT',
          'BEGIN:VEVENT\nSUMMARY:B\nDTSTART;TZID=Europe/Paris:20300102T101500\nEND:VEVENT',
          'BEGIN:VEVENT\nSUMMARY:C\nDTSTART;VALUE=DATE:20300102\nEND:VEVENT',
          'BEGIN:VEVENT\nSUMMARY:D\nDUE:20300102T000000Z\nEND:VEVENT',
        ].join('\n'),
      ),
    );
    expect(r.events.map((e) => e.course)).toEqual(['Room 1', 'Imported', 'Imported', 'Imported']);
    expect(r.events[0].deadline).toBe(new Date(2030, 0, 2, 10, 15, 0).getTime());
    expect(r.events[1].deadline).toBe(new Date(2030, 0, 2, 10, 15, 0).getTime());
    expect(r.events[2].deadline).toBe(new Date(2030, 0, 2, 23, 59, 0).getTime());
    expect(r.events[3].deadline).toBe(Date.UTC(2030, 0, 2));
  });

  it('skips invalid events, discards unterminated blocks, never throws', () => {
    const r = parseIcs(
      'BEGIN:VEVENT\nSUMMARY:\nDTSTART:20300102T000000Z\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:X\nDTSTART:20301332T000000Z\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Y\nDTSTART:20300102T000000Z',
    );
    expect(r).toEqual({ events: [], skipped: 2 });
    expect(parseIcs('')).toEqual({ events: [], skipped: 0 });
  });
});
