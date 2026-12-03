/**
 * Ghost visual mapping (pure, no React/DOM).
 *
 * Maps an anger value (clamped to [0, 1]) and an AngerState to the
 * visual parameters of a ghost:
 *
 *   scale          1.0 .. 1.6  (lerp on anger)
 *   color          pale #e8e8f0 -> green #7bd88f -> red #e05252
 *                 (RGB lerp: anger 0-0.5 pale->green, 0.5-1 green->red)
 *   animationSpeed 1.0 .. 3.0  (multiplier on anger)
 *
 * Text and labels never use the interpolated ghost color; they use
 * the fixed high-contrast tokens exported below, chosen to meet
 * WCAG AA (>= 4.5:1) on the app's dark background.
 *
 * scale and animationSpeed are non-decreasing in anger and stay
 * within their documented ranges (Property 10 groundwork).
 *
 * Validations: Requirements 4.2, 4.3, 4.4, 9.1.
 */

import type { AngerState } from '../domain/angerState';

export interface GhostStyle {
  /** 1.0 .. 1.6, non-decreasing in anger */
  scale: number;
  /** interpolated ghost body color (pale -> green -> red) */
  color: string;
  /** 1.0 .. 3.0, non-decreasing in anger */
  animationSpeed: number;
}

// Ghost anchor colors
const COLOR_PALE: readonly [number, number, number] = [0xe8, 0xe8, 0xf0];
const COLOR_GREEN: readonly [number, number, number] = [0x7b, 0xd8, 0x8f];
const COLOR_RED: readonly [number, number, number] = [0xe0, 0x52, 0x52];

export const GHOST_COLOR_PALE = '#e8e8f0';
export const GHOST_COLOR_GREEN = '#7bd88f';
export const GHOST_COLOR_RED = '#e05252';

// Scale / speed ranges
const SCALE_MIN = 1.0;
const SCALE_MAX = 1.6;
const SPEED_MIN = 1.0;
const SPEED_MAX = 3.0;

/**
 * Fixed high-contrast text tokens (dark-background-safe, WCAG AA >= 4.5:1).
 * Text is NEVER rendered in the interpolated ghost color (Req 9.1).
 */
export const TEXT_TOKENS = {
  /** primary text on dark background (#f4f4f9 on #0d0d14 ≈ 16:1) */
  primary: '#f4f4f9',
  /** secondary/muted text on dark background (#b8b8c8 on #0d0d14 ≈ 8:1) */
  secondary: '#b8b8c8',
  /** overdue / danger badge text (#ffd9d9 on #b3261e ≈ 5.6:1) */
  overdue: '#ffd9d9',
  /** dark background the tokens are rated against */
  background: '#0d0d14',
} as const;

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbToHex(rgb: readonly [number, number, number]): string {
  const [r, g, b] = rgb;
  const to2 = (n: number): string =>
    Math.round(n).toString(16).padStart(2, '0');
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

function mixColors(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number,
): readonly [number, number, number] {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
}

/**
 * Interpolated ghost body color for a (clamped) anger value.
 * anger 0-0.5: pale -> green; 0.5-1: green -> red. RGB space.
 */
export function ghostColorFor(anger: number): string {
  const a = clamp01(anger);
  if (a <= 0.5) {
    return rgbToHex(mixColors(COLOR_PALE, COLOR_GREEN, a / 0.5));
  }
  return rgbToHex(mixColors(COLOR_GREEN, COLOR_RED, (a - 0.5) / 0.5));
}

/**
 * Derive the ghost visual style from anger and state.
 *
 * - `anger` is clamped to [0, 1] (callers may hand in raw floats).
 * - scale and animationSpeed are linear in anger, hence non-decreasing
 *   in anger and bounded within their ranges (Property 10). The `state`
 *   parameter is accepted so callers can pass the full derived pair
 *   (anger, state); the mapping is intentionally anger-driven so the
 *   monotonicity property holds regardless of which band the ghost is
 *   in. Overdue ghosts have anger 1 (computeAnger clamps up), which
 *   yields maximum intensity: scale 1.6, red, speed 3.0.
 */
export function ghostStyleFor(anger: number, _state: AngerState): GhostStyle {
  const clamped = clamp01(anger);

  return {
    scale: lerp(SCALE_MIN, SCALE_MAX, clamped),
    color: ghostColorFor(clamped),
    animationSpeed: lerp(SPEED_MIN, SPEED_MAX, clamped),
  };
}
