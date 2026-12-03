/** Pure, static sound recipes. Synthesized from oscillators only (Req 15.2). */
export type SoundKind = 'furious' | 'poltergeist' | 'laidToRest';

export interface Tone {
  type: OscillatorType;
  freqStart: number;
  freqEnd: number;
  startMs: number;
  durationMs: number;
  gain: number;
}

export interface SoundRecipe {
  tones: Tone[];
  totalMs: number;
}

export const MAX_TOTAL_MS = 2000;
export const MAX_GAIN = 0.3;

const RECIPES: Record<SoundKind, SoundRecipe> = {
  furious: {
    tones: [
      { type: 'sawtooth', freqStart: 440, freqEnd: 220, startMs: 0, durationMs: 150, gain: 0.2 },
      { type: 'sawtooth', freqStart: 400, freqEnd: 180, startMs: 160, durationMs: 150, gain: 0.2 },
      { type: 'sawtooth', freqStart: 360, freqEnd: 140, startMs: 320, durationMs: 250, gain: 0.2 },
    ],
    totalMs: 570,
  },
  poltergeist: {
    tones: [
      { type: 'sawtooth', freqStart: 70, freqEnd: 160, startMs: 0, durationMs: 1200, gain: 0.25 },
      { type: 'sine', freqStart: 8, freqEnd: 8, startMs: 0, durationMs: 1200, gain: 0.1 },
      { type: 'triangle', freqStart: 140, freqEnd: 320, startMs: 400, durationMs: 800, gain: 0.15 },
    ],
    totalMs: 1200,
  },
  laidToRest: {
    tones: [
      { type: 'sine', freqStart: 660, freqEnd: 650, startMs: 0, durationMs: 500, gain: 0.15 },
      { type: 'sine', freqStart: 440, freqEnd: 430, startMs: 350, durationMs: 800, gain: 0.15 },
    ],
    totalMs: 1150,
  },
};

export function recipeFor(kind: SoundKind): SoundRecipe {
  const r = RECIPES[kind];
  return { totalMs: r.totalMs, tones: r.tones.map((t) => ({ ...t })) };
}
