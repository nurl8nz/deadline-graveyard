/** Web Audio adapter. Unsupported or blocked audio is always a silent no-op. */
import { recipeFor, type SoundKind } from './recipes';

type Ctor = new () => AudioContext;

let ctx: AudioContext | null = null;

function getCtor(): Ctor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext;
}

export function isSoundSupported(): boolean {
  return getCtor() !== undefined;
}

/** Create or resume the shared AudioContext; call inside a user gesture. Never throws. */
export function unlock(): void {
  try {
    const C = getCtor();
    if (!C) return;
    if (!ctx) ctx = new C();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  } catch {
    ctx = null;
  }
}

export function play(kind: SoundKind): void {
  try {
    if (!ctx || ctx.state !== 'running') return;
    const c = ctx;
    const now = c.currentTime;
    for (const t of recipeFor(kind).tones) {
      const start = now + t.startMs / 1000;
      const end = start + t.durationMs / 1000;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = t.type;
      osc.frequency.setValueAtTime(t.freqStart, start);
      if (t.freqEnd !== t.freqStart) {
        osc.frequency.linearRampToValueAtTime(t.freqEnd, end);
      }
      const attack = Math.min(0.02, (end - start) / 4);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(t.gain, start + attack);
      g.gain.linearRampToValueAtTime(0.0001, end);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  } catch {
    // blocked or failed audio: stay silent
  }
}
