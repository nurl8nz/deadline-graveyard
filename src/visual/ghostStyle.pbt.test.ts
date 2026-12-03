import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { ghostStyleFor } from './ghostStyle';
import type { AngerState } from '../domain/angerState';

const stateArb = fc.constantFrom<AngerState>('calm', 'restless', 'angry', 'furious');

describe('Feature: deadline-graveyard, Property 10: Ghost visual parameters monotone and bounded', () => {
  /** **Validates: Requirements 4.2, 4.4** */
  it('scale and speed are non-decreasing in anger and within ranges', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        stateArb,
        (x, y, state) => {
          const a1 = Math.min(x, y);
          const a2 = Math.max(x, y);
          const s1 = ghostStyleFor(a1, state);
          const s2 = ghostStyleFor(a2, state);
          expect(s2.scale).toBeGreaterThanOrEqual(s1.scale);
          expect(s2.animationSpeed).toBeGreaterThanOrEqual(s1.animationSpeed);
          for (const s of [s1, s2]) {
            expect(s.scale).toBeGreaterThanOrEqual(1.0);
            expect(s.scale).toBeLessThanOrEqual(1.6);
            expect(s.animationSpeed).toBeGreaterThanOrEqual(1.0);
            expect(s.animationSpeed).toBeLessThanOrEqual(3.0);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
