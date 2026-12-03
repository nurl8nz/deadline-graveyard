import { describe, expect, test } from 'vitest';
import { COLORS, TEXT_CONTRAST_PAIRS } from './tokens';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Blend `fg` over `bg` at `alpha` (what Tailwind's /NN opacity renders). */
function blend(fg: string, bg: string, alpha: number): string {
  const ch = (i: number) =>
    Math.round(parseInt(fg.slice(i, i + 2), 16) * alpha + parseInt(bg.slice(i, i + 2), 16) * (1 - alpha))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(1)}${ch(3)}${ch(5)}`;
}

describe('text contrast palette (WCAG AA, Requirement 9.1)', () => {
  test.each(TEXT_CONTRAST_PAIRS.map((p) => [p[2], p[0], p[1]] as const))(
    '%s is >= 4.5:1',
    (_label, fg, bg) => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );

  test('translucent accent fills match the tokens used in the pairs', () => {
    expect(blend(COLORS.accent, COLORS.surface, 0.2)).toBe(COLORS.accentFillOnSurface);
    expect(blend(COLORS.accent, COLORS.surface, 0.22)).toBe(COLORS.accentHoverOnSurface);
  });
});
