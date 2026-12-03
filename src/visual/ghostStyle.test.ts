/**
 * Example-based unit tests for ghostStyleFor: endpoints, midpoints,
 * bounds, and text-token contrast requirements.
 *
 * Validations: Requirements 4.2, 4.3, 4.4, 9.1.
 */
import { describe, expect, it } from 'vitest';
import {
  GHOST_COLOR_GREEN,
  GHOST_COLOR_PALE,
  GHOST_COLOR_RED,
  TEXT_TOKENS,
  ghostColorFor,
  ghostStyleFor,
} from './ghostStyle';

describe('ghostStyleFor', () => {
  it('maps anger 0 (calm) to the pale anchor at minimum scale and speed', () => {
    const style = ghostStyleFor(0, 'calm');
    expect(style.scale).toBe(1.0);
    expect(style.animationSpeed).toBe(1.0);
    expect(style.color).toBe(GHOST_COLOR_PALE); // #e8e8f0
  });

  it('maps anger 1 (overdue/furious) to red at maximum scale and speed', () => {
    const style = ghostStyleFor(1, 'furious');
    expect(style.scale).toBe(1.6);
    expect(style.animationSpeed).toBe(3.0);
    expect(style.color).toBe(GHOST_COLOR_RED); // #e05252
  });

  it('maps anger 0.5 to the green midpoint', () => {
    const style = ghostStyleFor(0.5, 'angry');
    expect(style.color).toBe(GHOST_COLOR_GREEN); // #7bd88f
    expect(style.scale).toBeCloseTo(1.3, 10);
    expect(style.animationSpeed).toBeCloseTo(2.0, 10);
  });

  it('clamps anger outside [0, 1] to the endpoints', () => {
    const below = ghostStyleFor(-2, 'calm');
    const above = ghostStyleFor(7, 'furious');
    expect(below.scale).toBe(1.0);
    expect(below.color).toBe(GHOST_COLOR_PALE);
    expect(above.scale).toBe(1.6);
    expect(above.animationSpeed).toBe(3.0);
    expect(above.color).toBe(GHOST_COLOR_RED);
  });

  it('treats NaN anger as 0 (pale, minimum intensity)', () => {
    const style = ghostStyleFor(Number.NaN, 'restless');
    expect(style.scale).toBe(1.0);
    expect(style.animationSpeed).toBe(1.0);
  });

  it('keeps scale and speed within documented ranges for a sweep of anger', () => {
    for (let a = 0; a <= 1.0001; a += 0.001) {
      const { scale, animationSpeed } = ghostStyleFor(a, 'restless');
      expect(scale).toBeGreaterThanOrEqual(1.0);
      expect(scale).toBeLessThanOrEqual(1.6);
      expect(animationSpeed).toBeGreaterThanOrEqual(1.0);
      expect(animationSpeed).toBeLessThanOrEqual(3.0);
    }
  });

  it('returns non-decreasing scale and speed as anger rises (independent of state)', () => {
    const states = ['calm', 'restless', 'angry', 'furious'] as const;
    let prev = ghostStyleFor(0, 'calm');
    for (let a = 0.01; a <= 1.0001; a += 0.01) {
      const state = states[Math.floor(a * 4) % 4];
      const cur = ghostStyleFor(a, state);
      expect(cur.scale).toBeGreaterThanOrEqual(prev.scale);
      expect(cur.animationSpeed).toBeGreaterThanOrEqual(prev.animationSpeed);
      prev = cur;
    }
  });
});

describe('ghostColorFor', () => {
  it('interpolates within each half without leaving RGB hex format', () => {
    for (let a = 0; a <= 1; a += 0.05) {
      expect(ghostColorFor(a)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('at anger 0.25 is between pale and green in each channel', () => {
    const c = ghostColorFor(0.25);
    const r = parseInt(c.slice(1, 3), 16);
    const g = parseInt(c.slice(3, 5), 16);
    const b = parseInt(c.slice(5, 7), 16);
    expect(r).toBeLessThan(0xe8); // moving away from pale red
    expect(g).toBeGreaterThan(0xe8 - (0xe8 - 0xd8)); // toward green
    expect(b).toBeLessThanOrEqual(0xf0);
  });
});

describe('TEXT_TOKENS (Requirement 9.1)', () => {
  // WCAG relative luminance contrast ratio
  function luminance(hex: string): number {
    const n = (h: string) => parseInt(h, 16) / 255;
    const chan = (x: number) =>
      x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    const r = n(hex.slice(1, 3));
    const g = n(hex.slice(3, 5));
    const b = n(hex.slice(5, 7));
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
  }

  function contrast(a: string, b: string): number {
    const la = luminance(a);
    const lb = luminance(b);
    const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
    return (hi + 0.05) / (lo + 0.05);
  }

  it('primary and secondary tokens meet WCAG AA (>= 4.5:1) on the dark background', () => {
    expect(contrast(TEXT_TOKENS.primary, TEXT_TOKENS.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(TEXT_TOKENS.secondary, TEXT_TOKENS.background)).toBeGreaterThanOrEqual(4.5);
  });

  it('text tokens are fixed values, never derived from the interpolated ghost color', () => {
    // The interpolated ghost color at any anger must never be one of the
    // text tokens (they are a separate, fixed palette).
    const colors = new Set(
      Array.from({ length: 21 }, (_, i) => ghostColorFor(i / 20)),
    );
    for (const c of colors) {
      expect(c).not.toBe(TEXT_TOKENS.primary);
      expect(c).not.toBe(TEXT_TOKENS.secondary);
    }
  });
});
