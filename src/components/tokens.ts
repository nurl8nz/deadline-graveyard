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
  bg: '#0b0a12',
  /** Raised surface (cards, header bar). */
  surface: '#16141f',
  /** Primary body text on bg/surface. */
  textPrimary: '#f2eefc',
  /** Secondary/muted text on bg/surface (still >= 4.5:1). */
  textMuted: '#b9b3cc',
  /** Accent (active tab underline/fill). */
  accent: '#a78bfa',
  /** Accent text on dark surfaces. */
  accentText: '#a78bfa',
  /** Danger/overdue tint (used sparingly, always with a text label). */
  danger: '#e05252',
  /** Lighter red for danger text. */
  dangerText: '#f27878',
  /** Engraved tombstone body gradient (top/bottom). Text sits on these. */
  stoneTop: '#34304c',
  stoneBottom: '#1d1a2b',
  /** Primary-action fill: accent at 20% (hover 22%) over surface/bg. */
  accentFillOnSurface: '#332c4b',
  accentHoverOnSurface: '#362e4f',
  /** Decorative scene colors (never used for text). */
  skyTop: '#05060f',
  skyMid: '#12163a',
  skyHorizon: '#2a2150',
  moon: '#f4f1d8',
  moonGlow: '#c7d2fe',
  star: '#dfe6ff',
  houseSilhouette: '#07080f',
  houseWindow: '#fbbf24',
  fog: '#b6c2e2',
  /** Ghost face ink (dark, on ghost bodies only). */
  ghostFace: '#0b0a12',
  ghostRed: '#e05252',
  /** Glowing furious eyes. */
  glowRed: '#ff4d4d',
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
  [COLORS.dangerText, COLORS.bg, 'danger text on app background'],
  [COLORS.dangerText, COLORS.surface, 'danger text on surface'],
  // Creepster headings (view titles, logo) render in the primary text token.
  [COLORS.textPrimary, COLORS.surface, 'Creepster heading on card/header surface'],
  [COLORS.textPrimary, COLORS.bg, 'Creepster heading on page background'],
  // Ghost/scene cards are opaque-ish surface panels over the night scene.
  [COLORS.textMuted, COLORS.surface, 'card caption on scene card surface'],
  // Tombstone engraving.
  [COLORS.textPrimary, COLORS.stoneTop, 'tombstone title on stone (top)'],
  [COLORS.textMuted, COLORS.stoneTop, 'tombstone detail on stone (top)'],
  [COLORS.textPrimary, COLORS.stoneBottom, 'tombstone title on stone (bottom)'],
  [COLORS.textMuted, COLORS.stoneBottom, 'tombstone detail on stone (bottom)'],
  // Accent buttons (accent text over translucent accent fill).
  [COLORS.accentText, COLORS.accentFillOnSurface, 'accent button text on accent fill'],
  [COLORS.accentText, COLORS.accentHoverOnSurface, 'accent button text on hover fill'],
  // Furious badge / danger button: page-bg text on danger fill.
  [COLORS.bg, COLORS.danger, 'dark text on danger fill'],
];
