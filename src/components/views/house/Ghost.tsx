import { useId, useMemo, useState } from 'react';
import { BanishConfirmDialog } from './BanishConfirmDialog';
import { motion, useReducedMotion } from 'framer-motion';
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
  angry: 'bg-dg-danger/15 text-dg-danger border-dg-danger/50',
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

export function Ghost({ ghost }: GhostProps) {
  const gradientId = useId();
  const reducedMotion = useReducedMotion();
  const { layToRest, banish } = useAppActions();
  const [confirmingBanish, setConfirmingBanish] = useState(false);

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

  const anger = Math.min(1, Math.max(0, ghost.anger));
  const isPoltergeist = ghost.poltergeist;

  // Layered glow: grows and brightens with anger. Static CSS transition
  // keeps it cheap; Framer drives the structural motion only.
  const glowStrength = 6 + anger * 26;
  const glow = `drop-shadow(0 0 ${glowStrength}px ${style.color}) drop-shadow(0 0 ${glowStrength * 2.2}px ${style.color}66)`;

  const eyeGlow = 0.25 + anger * 0.6;
  const angryBrows = anger > 0.75 || isPoltergeist;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{
        opacity: 1,
        // Requirement 4.2: scale grows with anger (1.0–1.6).
        scale: style.scale,
      }}
      // Lay-to-rest fade-out (Requirement 6.2); under reduced motion the
      // ghost leaves directly with no transition (Requirement 6.5).
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0 } }
          : { opacity: 0, scale: 0.5, y: -30, transition: { duration: 0.5 } }
      }
      transition={{ type: 'spring', stiffness: 90, damping: 16 }}
      whileHover={reducedMotion ? undefined : { scale: style.scale * 1.06, y: -6 }}
      className="group relative flex w-44 flex-col items-center gap-2 sm:w-52"
      data-testid="ghost"
      data-ghost-id={ghost.task.id}
      data-anger-state={ghost.state}
      data-poltergeist={isPoltergeist || undefined}
    >
      {/* Poltergeists are wrapped in <PoltergeistShake> by GhostList
          (task 11.2): the wrapper layers the tense jitter, red aura,
          and the reduced-motion OVERDUE border/badge around this
          whole ghost, so this markup stays motion-free. */}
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
          <svg
            viewBox="0 0 100 124"
            width="132"
            height="164"
            role="img"
            aria-label={`${ghost.task.title}: ${ghost.state}${isPoltergeist ? ' poltergeist' : ''}, ${formatRemaining(ghost.remainingMs)}`}
          >
            <defs>
              {/* Wispy semi-transparent body: radial gradient of the
                  interpolated color (text never uses this color —
                  Requirement 9.1). */}
              <radialGradient id={`body-${gradientId}`} cx="50%" cy="30%" r="80%">
                <stop offset="0%" stopColor={style.color} stopOpacity="0.95" />
                <stop offset="55%" stopColor={style.color} stopOpacity="0.55" />
                <stop offset="100%" stopColor={style.color} stopOpacity="0.12" />
              </radialGradient>
            </defs>

            {/* Ghost body with wavy hem. Fill interpolates with anger
                (Requirement 4.3) — color eases over ~1s. */}
            <motion.path
              d="M20 60 C20 28 33 10 50 10 C67 10 80 28 80 60 L80 102 C75 96 70 96 65 102 C60 108 55 108 50 102 C45 96 40 96 35 102 C30 108 25 108 20 102 Z"
              fill={`url(#body-${gradientId})`}
              stroke={style.color}
              strokeWidth="2"
              strokeLinejoin="round"
              initial={false}
              animate={{ stroke: style.color }}
              transition={{ duration: 1 }}
              style={{ transition: 'fill 1s ease' }}
            />

            {/* Eyes: dark sockets with a glow that intensifies with
                anger (0.25 → 0.85 opacity). Poltergeists get a
                flaring, unstable eye glow (motion-gated). */}
            <ellipse cx="38" cy="48" rx="6.5" ry="9" fill="#0b0e1a" />
            <ellipse cx="62" cy="48" rx="6.5" ry="9" fill="#0b0e1a" />
            <motion.g
              initial={false}
              animate={
                isPoltergeist && !reducedMotion
                  ? { opacity: [eyeGlow, 1, eyeGlow * 0.7, 1, eyeGlow] }
                  : { opacity: eyeGlow }
              }
              transition={
                isPoltergeist && !reducedMotion
                  ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.8, ease: 'easeOut' }
              }
            >
              <ellipse
                cx="38"
                cy="48"
                rx="3.4"
                ry="5"
                fill={style.color}
                style={{ transition: 'opacity 0.8s ease' }}
              />
              <ellipse
                cx="62"
                cy="48"
                rx="3.4"
                ry="5"
                fill={style.color}
                style={{ transition: 'opacity 0.8s ease' }}
              />
            </motion.g>

            {/* Angry brows appear as fury approaches (or poltergeist). */}
            {angryBrows && (
              <g stroke="#0b0e1a" strokeWidth="3" strokeLinecap="round">
                <line x1="30" y1="36" x2="44" y2="42" />
                <line x1="70" y1="36" x2="56" y2="42" />
              </g>
            )}

            {/* Mouth: widens with anger. */}
            <ellipse
              cx="50"
              cy="66"
              rx={5 + anger * 5}
              ry={4 + anger * 6}
              fill="#0b0e1a"
              opacity="0.85"
              style={{ transition: 'all 0.8s ease' }}
            />
          </svg>
        </motion.div>
      </motion.div>

      {/* All text below uses the fixed high-contrast dg-* tokens
          (Requirement 9.1) — never the interpolated ghost color. */}
      <div className="flex flex-col items-center gap-1 text-center">
        <h3 className="max-w-[12rem] truncate text-sm font-semibold text-dg-text">
          {ghost.task.title}
        </h3>
        <p className="text-xs text-dg-muted">{ghost.task.course}</p>
        <p
          className={`text-xs font-medium ${
            isPoltergeist || ghost.remainingMs < 0 ? 'text-dg-danger' : 'text-dg-muted'
          }`}
        >
          {formatRemaining(ghost.remainingMs)}
        </p>
        <span
          className={`rounded-full border px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider ${
            STATE_BADGE[ghost.state]
          }`}
        >
          {isPoltergeist ? 'Poltergeist' : ghost.state}
        </span>
      </div>

      {/* Controls row. Task 12.2 adds the Banish control beside
          "Lay to rest" in this same flex container. */}
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        data-testid="ghost-controls"
      >
        <button
          type="button"
          onClick={() => layToRest(ghost.task.id)}
          aria-label={`Lay to rest: ${ghost.task.title}`}
          className="rounded-md bg-dg-accent/20 px-3 py-1.5 text-xs font-semibold text-dg-accent transition-colors hover:bg-dg-accent/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
          data-testid="lay-to-rest"
        >
          Lay to rest
        </button>
        <button
          type="button"
          onClick={() => setConfirmingBanish(true)}
          aria-label={`Banish: ${ghost.task.title}`}
          aria-haspopup="dialog"
          className="rounded-md border border-dg-border px-3 py-1.5 text-xs font-semibold text-dg-text transition-colors hover:bg-dg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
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
            banish(ghost.task.id);
          }}
        />
      )}
    </motion.article>
  );
}
