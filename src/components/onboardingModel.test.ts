import { describe, expect, it } from 'vitest';
import { advance } from './onboardingModel';

describe('advance', () => {
  it('moves through the three steps in order, finishing after the last', () => {
    expect(advance(0, 'next')).toEqual({ step: 1, done: false });
    expect(advance(1, 'next')).toEqual({ step: 2, done: false });
    expect(advance(2, 'next')).toEqual({ step: 2, done: true });
  });

  it('skip finishes from any step', () => {
    for (const s of [0, 1, 2] as const) expect(advance(s, 'skip').done).toBe(true);
  });
});
