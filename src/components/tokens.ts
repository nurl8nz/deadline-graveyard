/**
 * High-contrast text token palette for the dark background
 * (Requirement 9.1: WCAG 2.1 AA — at least 4.5:1 for normal text).
 *
 * These values mirror the CSS custom properties defined in `src/index.css`
 * (`@theme`), so the rendered styles and the testable palette stay in sync.
 * Task 15.2 verifies these pairs' contrast ratios programmatically.
 */
export const COLORS = {
  /** App background (deep midnight). */
  bg: '#0b0e1a',
  /** Raised surface (cards, header bar). */
  surface: '#151b2e',
  /** Primary body text on bg/surface. */
  textPrimary: '#eef1fb',
  /** Secondary/muted text on bg/surface (still >= 4.5:1). */
  textMuted: '#b6c2e2',
  /** Accent (active tab underline/fill). */
  accent: '#a5b4fc',
  /** Accent text on dark surfaces. */
  accentText: '#a5b4fc',
  /** Danger/overdue tint (used sparingly, always with a text label). */
  danger: '#f87171',
} as const;

/**
 * Foreground/background pairs asserted to meet WCAG AA (>= 4.5:1).
 * Each entry is `[foreground, background]`.
 */
export const TEXT_CONTRAST_PAIRS: ReadonlyArray<
  readonly [fg: string, bg: string, label: string]
> = [
  [COLORS.textPrimary, COLORS.bg, 'text-primary on app background'],
  [COLORS.textPrimary, COLORS.surface, 'text-primary on surface'],
  [COLORS.textMuted, COLORS.bg, 'text-muted on app background'],
  [COLORS.textMuted, COLORS.surface, 'text-muted on surface'],
  [COLORS.accentText, COLORS.bg, 'accent text on app background'],
  [COLORS.accentText, COLORS.surface, 'accent text on surface'],
];
