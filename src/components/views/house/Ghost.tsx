import { useId, useMemo, useRef, useState } from 'react';
import { GhostSvg } from './GhostSvg';
import { BanishConfirmDialog } from './BanishConfirmDialog';
import { rememberUndoReturnFocus } from '../../ToastHost';
import { motion } from 'framer-motion';
import { useMotionReduced } from '../../../motion/calm';
import { ghostStyleFor } from '../../../visual/ghostStyle';
import type { AngerState } from '../../../domain/angerState';
import { useAppActions, type GhostView } from '../../../state';

/**
 * A single ghost, visualized from its derived GhostView (anger, state,
 * poltergeist — all computed against the Virtual Clock, so the visual
 * updates live as time passes or the time-travel offset changes).
 *
 * Visual mapping (Requirements 4.2–4.4, via ghostStyleFor):
 *   scale 1.0–1.6, color pale → green → red, speed 1.0–3.0.
 *
 * Decorative motion (y-bob, breathing, glow pulse) is disabled under
 * prefers-reduced-motion; a static ghost is rendered instead. The
 * poltergeist screen-shake lives in PoltergeistShake (task 11.2) —
 * GhostList wraps each poltergeist there, so Ghost itself stays
 * shake-free and layerable.
 */

export interface GhostProps {
  ghost: GhostView;
}

/** Fixed, high-contrast state badge styling (never the interpolated color). */
const STATE_BADGE: Record<AngerState, string> = {
  calm: 'bg-dg-surface text-dg-muted border-dg-border',
  restless: 'bg-dg-surface text-dg-text border-dg-border',
  angry: 'bg-dg-danger/15 text-dg-danger-text border-dg-danger/50',
  furious: 'bg-dg-danger text-dg-bg border-dg-danger',
};

function formatRemaining(ms: number): string {
  if (ms < 0) {
    const overdue = -ms;
    const h = Math.floor(overdue / 3_600_000);
    const m = Math.floor((overdue % 3_600_000) / 60_000);
    return h >= 1 ? `overdue by ${h}h ${m}m` : `overdue by ${m}m`;
  }
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h left`;
  }
  return h >= 1 ? `${h}h ${m}m left` : `${m}m left`;
}

/**
 * Deterministic pseudo-random phase in [0, 1) from the task id, so
 * each ghost bobs with its own rhythm but never jitters between
 * renders (stable across re-renders and reloads).
 */
function phaseFromId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (hash % 1000) / 1000;
}

/**
 * Keyboard focus would be lost when this ghost unmounts, so pick the next
 * (or previous) ghost's "Lay to rest" button, falling back to <main>.
 * Computed before the removal; applied by `focusTarget`.
 */
function findFocusTarget(from: HTMLElement): HTMLElement | null {
  const own = from.closest('[data-testid="ghost"]');
  const others = Array.from(
    document.querySelectorAll<HTMLElement>('[data-testid="lay-to-rest"]'),
  ).filter((b) => b.closest('[data-testid="ghost"]') !== own);
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="lay-to-rest"]'));
  const idx = all.findIndex((b) => b.closest('[data-testid="ghost"]') === own);
  return others.find((b) => all.indexOf(b) > idx) ?? others[others.length - 1] ?? null;
}

function focusTarget(target: HTMLElement | null): void {
  (target ?? document.querySelector<HTMLElement>('main'))?.focus();
}

/** Unscaled size of the ghost drawing (matches GhostSvg width/height). */
const GHOST_BASE_WIDTH = 132;
const GHOST_BASE_HEIGHT = 164;

export function Ghost({ ghost }: GhostProps) {
  const gradientId = useId();
  const reducedMotion = useMotionReduced();
  const { layToRest, banish } = useAppActions();
  const [confirmingBanish, setConfirmingBanish] = useState(false);
  const banishTargetRef = useRef<HTMLElement | null>(null);

  const { style, bobDuration, breatheDuration, phase } = useMemo(() => {
    const s = ghostStyleFor(ghost.anger, ghost.state);
    return {
      style: s,
      // Angrier ghosts bob and breathe faster (Requirement 4.4).
      bobDuration: 3.6 / s.animationSpeed,
      breatheDuration: 2.8 / s.animationSpeed,
      phase: phaseFromId(ghost.task.id),
    };
  }, [ghost.anger, ghost.state, ghost.task.id]);

  // Spring/layout motion is instant under prefers-reduced-motion (Req 9.4);
  // MotionConfig reducedMotion="user" also enforces this app-wide.
  const spring = reducedMotion
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 90, damping: 16 } as const);

  const anger = Math.min(1, Math.max(0, ghost.anger));
  const isPoltergeist = ghost.poltergeist;

  // Layered glow: grows and brightens with anger. Static CSS transition
  // keeps it cheap; Framer drives the structural motion only.
  const glowStrength = 6 + anger * 26;
  const glow = `drop-shadow(0 0 ${glowStrength}px ${style.color}) drop-shadow(0 0 ${glowStrength * 2.2}px ${style.color}66)`;


  return (
    <motion.article
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      // Lay-to-rest fade-out (Requirement 6.2); under reduced motion the
      // ghost leaves directly with no transition (Requirement 6.5).
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              // Ascend: float upward while fading out.
              opacity: 0,
              y: -120,
              transition: { duration: 0.9, ease: 'easeOut' },
            }
      }
      transition={spring}
      // Fixed width = widest scaled ghost (132px * 1.6), so the grid cell
      // (GHOST_CELL_MIN in GhostList) can always hold it.
      className="group relative flex w-[13.25rem] max-w-full flex-col items-center gap-2"
      data-testid="ghost"
      data-ghost-id={ghost.task.id}
      data-anger-state={ghost.state}
      data-poltergeist={isPoltergeist || undefined}
    >
      {/* Poltergeists are wrapped in <PoltergeistShake> by GhostList
          (task 11.2): the wrapper layers the tense jitter, red aura,
          and the reduced-motion OVERDUE border/badge around this
          whole ghost, so this markup stays motion-free. */}
      {/* Layout box sized to the SCALED ghost (Requirement 4.2: scale grows
          with anger, 1.0–1.6). Scaling with a transform alone would not
          reserve space, so neighbours and controls could be covered. The
          inner motion.div scales the drawing around the box center. */}
      <div
        className="relative flex shrink-0 items-center justify-center"
        style={{
          width: GHOST_BASE_WIDTH * style.scale,
          height: GHOST_BASE_HEIGHT * style.scale,
          transition: 'width 0.6s ease, height 0.6s ease',
        }}
        data-testid="ghost-box"
      >
      <motion.div
        initial={reducedMotion ? false : { scale: style.scale * 0.7 }}
        animate={{ scale: style.scale }}
        transition={spring}
        whileHover={reducedMotion ? undefined : { scale: style.scale * 1.06, y: -6 }}
      >
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : // Decorative y-bob, per-ghost randomized phase.
              { y: [0, -12, 0] }
        }
        transition={
          reducedMotion
            ? undefined
            : {
                duration: bobDuration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: phase * bobDuration,
              }
        }
        className="relative"
        style={{ filter: glow, transition: 'filter 1.2s ease' }}
      >
        {/* Subtle scale breathing (also disabled for reduced motion). */}
        <motion.div
          animate={reducedMotion ? undefined : { scale: [1, 1.045, 1] }}
          transition={
            reducedMotion
              ? undefined
              : {
                  duration: breatheDuration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: phase * breatheDuration,
                }
          }
        >
          <GhostSvg
            uid={gradientId}
            color={style.color}
            state={ghost.state}
            poltergeist={isPoltergeist}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </motion.div>
      </motion.div>
      </div>

      {/* All text below uses the fixed high-contrast dg-* tokens
          (Requirement 9.1) — never the interpolated ghost color. */}
      <div className="flex flex-col items-center gap-1 rounded-lg border border-dg-border bg-dg-surface/95 px-3 py-2 text-center">
        <h3
          className="line-clamp-2 max-w-[12rem] break-words text-sm font-semibold text-dg-text"
          title={ghost.task.title}
        >
          {ghost.task.title}
        </h3>
        <p className="max-w-[12rem] break-words text-xs text-dg-muted">{ghost.task.course}</p>
        <p
          className={`text-xs font-medium ${
            isPoltergeist || ghost.remainingMs < 0 ? 'text-dg-danger-text' : 'text-dg-muted'
          }`}
        >
          {formatRemaining(ghost.remainingMs)}
        </p>
        <span
          className={`rounded-full border px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${
            STATE_BADGE[ghost.state]
          }`}
        >
          {isPoltergeist ? 'Poltergeist' : ghost.state}
        </span>
      </div>

      {/* Controls row. Task 12.2 adds the Banish control beside
          "Lay to rest" in this same flex container. */}
      <div
        className="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-dg-surface/95 p-1"
        data-testid="ghost-controls"
      >
        <button
          type="button"
          onClick={(e) => {
            const target = findFocusTarget(e.currentTarget);
            // The Undo toast takes focus; it hands focus back to `target`.
            rememberUndoReturnFocus(target ?? document.querySelector<HTMLElement>('main'));
            layToRest(ghost.task.id);
            focusTarget(target);
          }}
          aria-label={`Lay to rest: ${ghost.task.title}`}
          className="min-h-11 rounded-md bg-dg-accent/20 px-3 py-1.5 text-xs font-semibold text-dg-accent transition-colors hover:bg-dg-accent/[0.22] focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
          data-testid="lay-to-rest"
        >
          Lay to rest
        </button>
        <button
          type="button"
          onClick={(e) => {
            banishTargetRef.current = findFocusTarget(e.currentTarget);
            setConfirmingBanish(true);
          }}
          aria-label={`Banish: ${ghost.task.title}`}
          aria-haspopup="dialog"
          className="min-h-11 rounded-md border border-dg-border px-3 py-1.5 text-xs font-semibold text-dg-text transition-colors hover:bg-dg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
          data-testid="banish"
        >
          Banish
        </button>
      </div>
      {confirmingBanish && (
        <BanishConfirmDialog
          taskTitle={ghost.task.title}
          onCancel={() => setConfirmingBanish(false)}
          onConfirm={() => {
            setConfirmingBanish(false);
            const target = banishTargetRef.current;
            rememberUndoReturnFocus(target ?? document.querySelector<HTMLElement>('main'));
            banish(ghost.task.id);
            // After the dialog's own focus-return has run, unless the Undo
            // toast has taken focus (it returns focus to `target` itself).
            setTimeout(() => {
              if (!document.activeElement?.closest('[data-testid="undo-toast"]')) {
                focusTarget(target);
              }
            }, 0);
          }}
        />
      )}
    </motion.article>
  );
}
