export interface CalendarEvent {
  /** Trimmed, non-empty. */
  title: string;
  /** Milliseconds since the epoch (UTC instant). */
  deadline: number;
  /** Trimmed, non-empty; "Imported" when no CATEGORIES/LOCATION. */
  course: string;
}

export interface ParseResult {
  events: CalendarEvent[];
  skipped: number;
}
