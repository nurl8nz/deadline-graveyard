import { describe, expect, it } from 'vitest';
import { recipeFor, MAX_GAIN, MAX_TOTAL_MS, type SoundKind } from './recipes';
import { isSoundSupported, play, unlock } from './soundEngine';

const kinds: SoundKind[] = ['furious', 'poltergeist', 'laidToRest'];
const oscTypes = ['sine', 'square', 'sawtooth', 'triangle'];

describe('recipeFor', () => {
  it.each(kinds)('%s stays within duration, gain and oscillator limits', (kind) => {
    const r = recipeFor(kind);
    expect(r.tones.length).toBeGreaterThan(0);
    expect(r.totalMs).toBeGreaterThan(0);
    expect(r.totalMs).toBeLessThanOrEqual(MAX_TOTAL_MS);
    for (const t of r.tones) {
      expect(oscTypes).toContain(t.type);
      expect(t.gain).toBeGreaterThan(0);
      expect(t.gain).toBeLessThanOrEqual(MAX_GAIN);
      expect(t.freqStart).toBeGreaterThan(0);
      expect(t.freqEnd).toBeGreaterThan(0);
      expect(t.startMs).toBeGreaterThanOrEqual(0);
      expect(t.startMs + t.durationMs).toBeLessThanOrEqual(r.totalMs);
    }
  });
});

describe('soundEngine without Web Audio', () => {
  it('reports unsupported and treats unlock/play as no-ops', () => {
    expect(isSoundSupported()).toBe(false);
    expect(() => unlock()).not.toThrow();
    expect(() => play('furious')).not.toThrow();
  });
});
