import { motion } from 'framer-motion';
import type { AngerState } from '../../../domain/angerState';
import { COLORS } from '../../tokens';

export interface GhostSvgProps {
  /** Unique id prefix (from useId) for gradients/filters. */
  uid: string;
  /** Body color from ghostStyleFor. */
  color: string;
  state: AngerState;
  poltergeist: boolean;
  reducedMotion: boolean | null;
  /**
   * Accessible name. Omit when the surrounding text already says everything
   * (the ghost card shows title, time and state), so the ghost is decorative
   * and screen readers do not hear the same facts twice.
   */
  ariaLabel?: string;
}

/** Smooth wavy hem (normal ghosts). */
const BODY_PATH =
  'M20 60 C20 28 33 10 50 10 C67 10 80 28 80 60 L80 102 C75 96 70 96 65 102 C60 108 55 108 50 102 C45 96 40 96 35 102 C30 108 25 108 20 102 Z';

/** Ragged, tattered hem (poltergeists). */
const TATTERED_PATH =
  'M20 60 C20 28 33 10 50 10 C67 10 80 28 80 60 L80 98 L74 108 L69 99 L63 112 L57 100 L50 109 L44 98 L37 113 L31 100 L25 110 L20 100 Z';

const FACE = COLORS.ghostFace;

/**
 * Custom inline-SVG ghost with a distinct face per anger state.
 * Body fill color comes from ghostStyleFor (via `color`); the face
 * uses fixed dark ink so features stay legible on every body color.
 */
export function GhostSvg({
  uid,
  color,
  state,
  poltergeist,
  reducedMotion,
  ariaLabel,
}: GhostSvgProps) {
  const flicker = poltergeist && !reducedMotion;

  return (
    <svg
      viewBox="0 0 100 124"
      width="132"
      height="164"
      {...(ariaLabel
        ? { role: 'img', 'aria-label': ariaLabel }
        : { 'aria-hidden': true, focusable: false })}
    >
      <defs>
        {/* The face sits inside the first ~55% of the gradient. Keep the body
            nearly opaque there so the dark face ink stays >= 4.5:1 even on the
            red (furious) body; only the hem and edges fade out. */}
        <radialGradient id={`body-${uid}`} cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor={color} stopOpacity="1" />
          <stop offset="55%" stopColor={color} stopOpacity="0.92" />
          <stop offset="100%" stopColor={color} stopOpacity="0.25" />
        </radialGradient>
        <filter id={`glow-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Body (flickers for poltergeists). */}
      <motion.g
        animate={flicker ? { opacity: [1, 0.55, 1, 0.8, 0.4, 1] } : { opacity: 1 }}
        transition={
          flicker
            ? { duration: 1.4, repeat: Infinity, ease: 'linear', times: [0, 0.1, 0.25, 0.5, 0.55, 1] }
            : { duration: 0 }
        }
        data-testid="ghost-body"
      >
        <motion.path
          d={poltergeist ? TATTERED_PATH : BODY_PATH}
          fill={`url(#body-${uid})`}
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          initial={false}
          animate={{ stroke: color }}
          transition={{ duration: 1 }}
        />
        {poltergeist && (
          <g
            stroke={FACE}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity="0.75"
            data-testid="ghost-cracks"
          >
            <path d="M58 12 L54 24 L60 30 L55 40" />
            <path d="M24 70 L32 76 L29 84 L37 90" />
            <path d="M76 66 L69 74 L73 82" />
          </g>
        )}
      </motion.g>

      <Face state={state} uid={uid} />
    </svg>
  );
}

function Face({ state, uid }: { state: AngerState; uid: string }) {
  const ink = { stroke: FACE, strokeLinecap: 'round' as const, fill: 'none' };

  switch (state) {
    case 'calm':
      return (
        <g data-face="calm">
          {/* Soft, round eyes with highlights. */}
          <ellipse cx="38" cy="48" rx="5.5" ry="6.5" fill={FACE} />
          <ellipse cx="62" cy="48" rx="5.5" ry="6.5" fill={FACE} />
          <circle cx="39.8" cy="45.8" r="1.8" fill={COLORS.textPrimary} />
          <circle cx="63.8" cy="45.8" r="1.8" fill={COLORS.textPrimary} />
          {/* Gentle smile + blush. */}
          <path d="M40 64 Q50 73 60 64" {...ink} strokeWidth="3" />
          <ellipse cx="29" cy="60" rx="4" ry="2.4" fill={COLORS.ghostRed} opacity="0.25" />
          <ellipse cx="71" cy="60" rx="4" ry="2.4" fill={COLORS.ghostRed} opacity="0.25" />
        </g>
      );
    case 'restless':
      return (
        <g data-face="restless">
          <ellipse cx="38" cy="49" rx="5.5" ry="7" fill={FACE} />
          <ellipse cx="62" cy="49" rx="5.5" ry="7" fill={FACE} />
          <circle cx="39.5" cy="46.5" r="1.8" fill={COLORS.textPrimary} />
          <circle cx="63.5" cy="46.5" r="1.8" fill={COLORS.textPrimary} />
          {/* Worried brows: inner ends raised. */}
          <path d="M29 38 L45 32" {...ink} strokeWidth="2.6" />
          <path d="M71 38 L55 32" {...ink} strokeWidth="2.6" />
          {/* Small wavy mouth. */}
          <path d="M40 68 Q43.5 64 47 68 T54 68 T60 68" {...ink} strokeWidth="2.6" />
        </g>
      );
    case 'angry':
      return (
        <g data-face="angry">
          {/* Narrowed eyes under angled brows. */}
          <path d="M31 47 Q38 44 45 49 Q38 56 31 47 Z" fill={FACE} />
          <path d="M69 47 Q62 44 55 49 Q62 56 69 47 Z" fill={FACE} />
          <path d="M28 36 L46 44" {...ink} strokeWidth="3.4" />
          <path d="M72 36 L54 44" {...ink} strokeWidth="3.4" />
          {/* Frown. */}
          <path d="M39 71 Q50 61 61 71" {...ink} strokeWidth="3.2" />
        </g>
      );
    case 'furious':
    default:
      return (
        <g data-face="furious">
          <path d="M26 33 L47 44" {...ink} strokeWidth="4" />
          <path d="M74 33 L53 44" {...ink} strokeWidth="4" />
          {/* Dark sockets with glowing red eyes. */}
          <path d="M30 46 Q38 42 46 49 Q38 58 30 46 Z" fill={FACE} />
          <path d="M70 46 Q62 42 54 49 Q62 58 70 46 Z" fill={FACE} />
          <g filter={`url(#glow-${uid})`} data-testid="furious-eyes">
            <path d="M34 47.5 Q39 45.5 43 49 Q39 53 34 47.5 Z" fill={COLORS.glowRed} />
            <path d="M66 47.5 Q61 45.5 57 49 Q61 53 66 47.5 Z" fill={COLORS.glowRed} />
          </g>
          {/* Open snarl with jagged teeth and fangs. */}
          <path d="M34 66 L40 62 L45 66 L50 62 L55 66 L60 62 L66 66 L62 78 Q50 84 38 78 Z" fill={FACE} />
          <path
            d="M37 65 L40 62 L43 65 Z M46 65 L50 62 L54 65 Z M57 65 L60 62 L63 65 Z"
            fill={COLORS.textPrimary}
          />
          <path d="M40 76 L43 69 L46 77 Z M54 77 L57 69 L60 76 Z" fill={COLORS.textPrimary} />
        </g>
      );
  }
}
