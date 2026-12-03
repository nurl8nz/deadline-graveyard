import type { CalendarEvent } from './types';

const CRLF = '\r\n';
const MAX_OCTETS = 75;
const encoder = new TextEncoder();

/** Escape TEXT values per RFC 5545 (backslash, comma, semicolon, newline). */
function escapeText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** UTC basic format YYYYMMDDTHHMMSSZ, or null when the instant is not representable. */
function formatUtc(ms: number): string | null {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return null;
  const y = d.getUTCFullYear();
  if (y < 0 || y > 9999) return null;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return (
    p(y, 4) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + 'T' +
    p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z'
  );
}

/** Fold a content line at 75 octets without splitting UTF-8 characters. */
function fold(line: string): string {
  if (encoder.encode(line).length <= MAX_OCTETS) return line;
  const parts: string[] = [];
  let cur = '';
  let curBytes = 0;
  let limit = MAX_OCTETS;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (curBytes + n > limit) {
      parts.push(cur);
      cur = '';
      curBytes = 0;
      limit = MAX_OCTETS - 1; // leading space on continuation lines
    }
    cur += ch;
    curBytes += n;
  }
  parts.push(cur);
  return parts.join(CRLF + ' ');
}

export function serializeIcs(events: CalendarEvent[]): string {
  const lines: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deadline Graveyard//EN'];
  events.forEach((e, index) => {
    const stamp = formatUtc(e.deadline);
    if (stamp === null) return;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${index}-${e.deadline}@deadline-graveyard`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${stamp}`,
      `SUMMARY:${escapeText(e.title)}`,
      `CATEGORIES:${escapeText(e.course)}`,
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.map(fold).join(CRLF) + CRLF;
}
