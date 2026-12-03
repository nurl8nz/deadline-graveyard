import { useId } from 'react';
import type { Tombstone as TombstoneData } from '../../../domain/types';
import { COLORS } from '../../tokens';

export interface TombstoneProps {
  tombstone: TombstoneData;
}

/** Local-time, human-readable completion date and time (for assistive tech). */
function formatCompletedAt(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

/**
 * Greedy word wrap for SVG text (which does not wrap by itself). Words
 * longer than a line are split; overflow past `maxLines` ends in "…".
 * The full, untruncated text is always available in the sr-only copy.
 */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const pushWord = (word: string) => {
    let w = word;
    while (w.length > maxChars) {
      if (current) {
        lines.push(current);
        current = '';
      }
      lines.push(w.slice(0, maxChars));
      w = w.slice(maxChars);
    }
    if (!current) current = w;
    else if (current.length + 1 + w.length <= maxChars) current += ` ${w}`;
    else {
      lines.push(current);
      current = w;
    }
  };
  words.forEach(pushWord);
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1];
  kept[maxLines - 1] =
    (last.length >= maxChars ? last.slice(0, maxChars - 1) : last).trimEnd() + '…';
  return kept;
}

interface EngravedProps {
  x: number;
  y: number;
  size: number;
  fill: string;
  spacing?: number;
  children: string;
}

/**
 * Engraved look: a dark offset copy above-left (the cut edge in shadow),
 * a pale offset copy below-right (the lit lip), and the face text on top.
 * Face text keeps AA contrast against the stone.
 */
function Engraved({ x, y, size, fill, spacing = 0, children }: EngravedProps) {
  const common = {
    x,
    textAnchor: 'middle' as const,
    fontSize: size,
    letterSpacing: spacing,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontWeight: 600,
  };
  return (
    <>
      <text {...common} y={y + 1} fill="#ffffff" fillOpacity="0.18">
        {children}
      </text>
      <text {...common} y={y - 0.9} x={x - 0.6} fill="#000000" fillOpacity="0.7">
        {children}
      </text>
      <text {...common} y={y} fill={fill}>
        {children}
      </text>
    </>
  );
}

/**
 * A single tombstone (Requirement 6.2): inline SVG stone with engraved
 * title, course and date. The SVG is decorative to assistive tech; the
 * full text lives in a visually hidden block so nothing is lost to
 * truncation.
 */
export function Tombstone({ tombstone }: TombstoneProps) {
  const uid = useId();
  const stone = `${uid}-stone`;
  const titleLines = wrapText(tombstone.title, 15, 3);
  const course = wrapText(tombstone.course, 22, 1)[0] ?? '';
  const startY = 112;
  const lineH = 21;
  return (
    <li
      className="flex flex-col items-center"
      data-testid="tombstone"
      data-tombstone-id={tombstone.id}
    >
      <svg
        viewBox="0 0 220 270"
        className="h-auto w-full max-w-[16rem] drop-shadow-[0_8px_10px_rgba(0,0,0,0.55)]"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={stone} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#34304c" />
            <stop offset="1" stopColor="#1d1a2b" />
          </linearGradient>
        </defs>
        {/* Base slab */}
        <rect x="8" y="244" width="204" height="18" rx="4" fill="#100e19" />
        {/* Stone body with arched top */}
        <path
          d="M20 252 V96 C20 44 60 12 110 12 C160 12 200 44 200 96 V252 Z"
          fill={`url(#${stone})`}
          stroke="#4a4666"
          strokeWidth="2"
        />
        {/* Inner highlight edge */}
        <path
          d="M28 248 V98 C28 52 64 22 110 22 C156 22 192 52 192 98 V248"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.1"
          strokeWidth="1.5"
        />
        {/* Gentle cross */}
        <path d="M110 30 V62 M98 42 H122" stroke={COLORS.textMuted} strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
        <Engraved x={110} y={86} size={13} spacing={4} fill={COLORS.textMuted}>
          R.I.P.
        </Engraved>
        {titleLines.map((line, i) => (
          <Engraved key={i} x={110} y={startY + i * lineH} size={18} fill={COLORS.textPrimary}>
            {line}
          </Engraved>
        ))}
        <Engraved x={110} y={196} size={14} fill={COLORS.textMuted}>
          {course}
        </Engraved>
        <Engraved x={110} y={222} size={13} fill={COLORS.textMuted}>
          {formatDate(tombstone.completedAt)}
        </Engraved>
      </svg>
      <div className="sr-only">
        <h3>{tombstone.title}</h3>
        <p>{tombstone.course}</p>
        <time dateTime={new Date(tombstone.completedAt).toISOString()}>
          {formatCompletedAt(tombstone.completedAt)}
        </time>
      </div>
    </li>
  );
}
