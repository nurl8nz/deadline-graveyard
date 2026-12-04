import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMotionReduced } from '../../../motion/calm';
import type { GhostView } from '../../../state';

/**
 * Poltergeist presentation (Requirements 5.1–5.4).
 *
 * Two layers:
 *
 * 1. `<PoltergeistShake>` — per-ghost wrapper used by GhostList for
 *    poltergeists. With motion allowed it adds a tense, irregular
 *    jitter on the ghost itself plus a flickering red aura; with
 *    prefers-reduced-motion both are replaced by a static red border
 *    and a fixed "OVERDUE" badge (Req 5.3). Because the wrapper lives
 *    inside the GhostList's AnimatePresence subtree, it unmounts
 *    together with the ghost on lay-to-rest / banish — the infinite
 *    animation loops cannot outlive the ghost (Req 5.4).
 *
 * 2. `<PoltergeistHouseShake>` — the gentle screen shake on the ghost
 *    roster container, active while at least one poltergeist exists
 *    (Req 5.2). GhostList drives `active` from the *current* derived
 *    ghost views, so the shake stops the moment the last poltergeist
 *    is laid to rest.
 *
 * All text uses fixed dg-* high-contrast tokens; the animated red is
 * decorative glow only, never text color (Requirement 9.1).
 */

export interface PoltergeistShakeProps {
  ghost: GhostView;
  children: ReactNode;
}

/**
 * Tense, irregular jitter on the ghost body. Small amplitudes
 * (≤ 3px) with an off-rhythm keyframe spread so it reads as a
 * straining poltergeist rather than a metronome.
 */
const GHOST_JITTER_X = [0, -2.5, 1.5, -3, 2, -1, 0];
const GHOST_JITTER_Y = [0, 1.5, -1, 2, -1.5, 0.5, 0];

/**
 * Gentle house shake: 4–6px horizontal drift with a small vertical
 * counter, on a slow cadence with a rest pause between cycles
 * (repeatDelay) so it never becomes nauseating (Req 5.2).
 */
const HOUSE_SHAKE_X = [0, -6, 5, -3, 4, -2, 0];
const HOUSE_SHAKE_Y = [0, 2, -1, 2, -1, 1, 0];

/** Flicker cadence for the red aura (opacity keyframes). */
const AURA_FLICKER = [0.35, 0.75, 0.45, 0.85, 0.3];

export function PoltergeistShake({ ghost, children }: PoltergeistShakeProps) {
  const reducedMotion = useMotionReduced();

  const poltergeist = ghost.poltergeist;
  const shake = poltergeist && !reducedMotion;

  return (
    <motion.div
      className={`relative flex flex-col items-center ${
        poltergeist
          ? reducedMotion
            ? // Req 5.3: static red border, generous padding so it
              // never clips the ghost, plus a soft danger glow.
              'rounded-2xl border-2 border-dg-danger p-3 shadow-[0_0_28px_rgba(248,113,113,0.28)]'
            : 'p-3'
          : 'p-3'
      }`}
      data-testid="poltergeist-shake"
      data-poltergeist-active={
        poltergeist ? (shake ? 'shake' : 'static') : undefined
      }
      animate={
        shake
          ? { x: GHOST_JITTER_X, y: GHOST_JITTER_Y }
          : { x: 0, y: 0 }
      }
      transition={
        shake
          ? {
              duration: 1.7,
              repeat: Infinity,
              ease: 'easeInOut',
              repeatDelay: 0.45,
            }
          : { duration: reducedMotion ? 0 : 0.4, ease: 'easeOut' }
      }
    >
      {/* Red aura: flickering when motion is allowed, steady when
          reduced — decorative, pointer-events none, behind the body. */}
      {poltergeist && (
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 -z-10 rounded-[2rem] blur-2xl"
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(248,113,113,0.5) 0%, rgba(248,113,113,0.22) 45%, rgba(248,113,113,0) 75%)',
        }}
        initial={false}
        animate={shake ? { opacity: AURA_FLICKER } : { opacity: 0.55 }}
        transition={
          shake
            ? {
                duration: 1.1,
                repeat: Infinity,
                ease: 'easeInOut',
                repeatDelay: 0.25,
              }
            : { duration: 0 }
        }
      />
      )}

      {/* Req 5.3: with reduced motion, a static OVERDUE badge conveys
          overdue status instead of the shake. High-contrast fixed
          tokens: danger fill, bg text (>= 7:1 on the palette). */}
      {poltergeist && reducedMotion && (
        <span
          role="status"
          aria-label="Overdue"
          data-testid="overdue-badge"
          className="absolute -top-3 z-10 rounded-full bg-dg-danger px-2.5 py-0.5 text-xs font-black uppercase tracking-widest text-dg-bg"
        >
          Overdue
        </span>
      )}

      {children}
    </motion.div>
  );
}

export interface PoltergeistHouseShakeProps {
  /** True while at least one poltergeist is currently active. */
  active: boolean;
  children: ReactNode;
}

/**
 * Gentle screen shake for the ghost roster container (Req 5.2).
 * Disabled under prefers-reduced-motion (Req 5.3) and when no
 * poltergeist remains (Req 5.4) — the animate target snaps back to
 * the rest position so the container never drifts.
 */
export function PoltergeistHouseShake({
  active,
  children,
}: PoltergeistHouseShakeProps) {
  const reducedMotion = useMotionReduced();
  const shaking = active && !reducedMotion;

  return (
    <motion.div
      className="w-full"
      data-testid="house-shake"
      data-shaking={shaking || undefined}
      initial={false}
      animate={
        shaking
          ? { x: HOUSE_SHAKE_X, y: HOUSE_SHAKE_Y }
          : { x: 0, y: 0 }
      }
      transition={
        shaking
          ? {
              duration: 2.6,
              repeat: Infinity,
              ease: 'easeInOut',
              // Rest pause between cycles — gentle, not relentless.
              repeatDelay: 1.4,
            }
          : { duration: 0.6, ease: 'easeOut' }
      }
    >
      {children}
    </motion.div>
  );
}
