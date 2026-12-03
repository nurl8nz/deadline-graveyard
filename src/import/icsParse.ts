import type { CalendarEvent, ParseResult } from './types';

interface Prop {
  params: string;
  value: string;
}

const DEFAULT_COURSE = 'Imported';

/** Split `NAME;PARAMS:VALUE` at the first unquoted colon. */
function parseLine(line: string): { name: string; prop: Prop } | null {
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuote = !inQuote;
    else if (ch === ':' && !inQuote) {
      const head = line.slice(0, i);
      const semi = head.indexOf(';');
      const name = (semi === -1 ? head : head.slice(0, semi)).trim().toUpperCase();
      const params = semi === -1 ? '' : head.slice(semi + 1);
      return { name, prop: { params, value: line.slice(i + 1) } };
    }
  }
  return null;
}

function unescapeText(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) {
      const next = s[i + 1];
      if (next === 'n' || next === 'N') out += '\n';
      else if (next === ',' || next === ';' || next === '\\') out += next;
      else out += next;
      i++;
    } else {
      out += ch;
    }
  }
  return out;
}

/** First element of a TEXT list, split on unescaped commas, unescaped. */
function firstListElement(s: string): string {
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) {
      cur += ch + s[i + 1];
      i++;
    } else if (ch === ',') {
      break;
    } else {
      cur += ch;
    }
  }
  return unescapeText(cur);
}

/** Returns epoch ms or null when malformed/out of range. */
function parseDateValue(prop: Prop): number | null {
  const v = prop.value.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/i.exec(v);
  let y: number, mo: number, d: number, h: number, mi: number, s: number;
  let utc = false;
  if (dateTime) {
    [y, mo, d, h, mi, s] = dateTime.slice(1, 7).map(Number) as [number, number, number, number, number, number];
    utc = dateTime[7] !== '';
  } else if (dateOnly) {
    // VALUE=DATE (or a bare date): 23:59 local time that day.
    [y, mo, d] = dateOnly.slice(1, 4).map(Number) as [number, number, number];
    h = 23;
    mi = 59;
    s = 0;
  } else {
    return null;
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 60) return null;
  if (s === 60) s = 59;
  let ms: number;
  if (utc) {
    ms = Date.UTC(y, mo - 1, d, h, mi, s);
    const dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  } else {
    const dt = new Date(y, mo - 1, d, h, mi, s);
    ms = dt.getTime();
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
      // Local-time gaps (DST) shift the hour; only reject invalid calendar dates.
      return null;
    }
  }
  return Number.isFinite(ms) ? ms : null;
}

function nonBlank(s: string | undefined): string | null {
  if (s === undefined) return null;
  const t = s.trim();
  return t === '' ? null : t;
}

function eventFromBlock(lines: string[]): CalendarEvent | null {
  const first: Record<string, Prop> = {};
  for (const line of lines) {
    const parsed = parseLine(line);
    if (!parsed) continue;
    if (!(parsed.name in first)) first[parsed.name] = parsed.prop;
  }
  const title = nonBlank(first.SUMMARY ? unescapeText(first.SUMMARY.value) : undefined);
  if (title === null) return null;

  const dateProp = nonBlank(first.DTSTART?.value) !== null ? first.DTSTART : first.DUE;
  if (!dateProp) return null;
  const deadline = parseDateValue(dateProp);
  if (deadline === null) return null;

  const course =
    nonBlank(first.CATEGORIES ? firstListElement(first.CATEGORIES.value) : undefined) ??
    nonBlank(first.LOCATION ? unescapeText(first.LOCATION.value) : undefined) ??
    DEFAULT_COURSE;

  return { title, deadline, course };
}

/** Total function: never throws for any string input. */
export function parseIcs(text: string): ParseResult {
  const events: CalendarEvent[] = [];
  let skipped = 0;
  try {
    const normalized = String(text).replace(/\r\n?/g, '\n');
    const lines: string[] = [];
    for (const raw of normalized.split('\n')) {
      if ((raw.startsWith(' ') || raw.startsWith('\t')) && lines.length > 0) {
        lines[lines.length - 1] += raw.slice(1);
      } else {
        lines.push(raw);
      }
    }

    let block: string[] | null = null;
    for (const line of lines) {
      const upper = line.trim().toUpperCase();
      if (upper === 'BEGIN:VEVENT') {
        block = [];
      } else if (upper === 'END:VEVENT') {
        if (block) {
          const ev = eventFromBlock(block);
          if (ev) events.push(ev);
          else skipped++;
        }
        block = null;
      } else if (block && !upper.startsWith('BEGIN:') && !upper.startsWith('END:')) {
        block.push(line);
      }
    }
    // An unterminated trailing block is discarded.
  } catch {
    // fall through with what has been collected
  }
  return { events, skipped };
}
