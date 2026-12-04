import { motion } from 'framer-motion';
import { useMotionReduced } from '../../../motion/calm';

/** [x%, y%, r] — a few faint stars. */
const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [8, 10, 1.2], [18, 24, 1], [29, 8, 1.4], [41, 19, 1], [55, 6, 1.2],
  [63, 27, 1], [74, 12, 1.4], [86, 30, 1], [93, 8, 1.2], [12, 38, 1],
];

const FOG_LAYERS = [
  { bottom: '0%', height: '38%', opacity: 0.16, duration: 38, dx: 120 },
  { bottom: '-4%', height: '30%', opacity: 0.12, duration: 26, dx: -90 },
] as const;

/**
 * Decorative night scene behind the Haunted House view: sky gradient,
 * glowing moon, faint stars, house silhouette and drifting fog.
 * aria-hidden, non-interactive, clipped (no horizontal scroll).
 */
export function HauntedScene() {
  const reduced = useMotionReduced();

  return (
    <div
      aria-hidden="true"
      data-testid="haunted-scene"
      className="dg-scene pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-2xl"
      style={{
        background:
          'linear-gradient(to bottom, var(--color-dg-sky-top) 0%, var(--color-dg-sky-mid) 55%, var(--color-dg-sky-horizon) 100%)',
      }}
    >
      {/* Stars */}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        {STARS.map(([x, y, r], i) => (
          <circle
            key={i}
            className="dg-star"
            cx={`${x}%`}
            cy={`${y}%`}
            r={r}
            fill="var(--color-dg-star)"
            style={{ animationDelay: `${(i % 5) * 0.7}s` }}
          />
        ))}
      </svg>

      {/* Moon with glow */}
      <div
        className="absolute right-[8%] top-[6%] h-14 w-14 rounded-full sm:h-20 sm:w-20"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #fffdf0, var(--color-dg-moon) 60%, #d9d4b0)',
          boxShadow:
            '0 0 30px 10px rgba(199,210,254,0.35), 0 0 90px 40px rgba(199,210,254,0.15)',
        }}
      />

      {/* Haunted house silhouette */}
      <svg
        className="absolute bottom-0 left-[4%] h-[48%] w-auto max-w-[70%] opacity-90 sm:left-[8%]"
        viewBox="0 0 200 160"
        preserveAspectRatio="xMidYMax meet"
      >
        <g fill="var(--color-dg-house)">
          <path d="M20 160 V92 L20 84 L100 70 L100 160 Z" />
          <path d="M100 160 V60 L130 20 L160 60 V160 Z" />
          <path d="M130 20 V4 M127 4 H133" stroke="var(--color-dg-house)" strokeWidth="2" />
          <rect x="165" y="70" width="14" height="90" />
          <path d="M162 70 H182 L172 56 Z" />
          <path d="M20 84 L60 50 L100 70 Z" />
          <rect x="6" y="150" width="190" height="10" />
        </g>
        <g fill="var(--color-dg-window)" opacity="0.75">
          <rect x="36" y="100" width="12" height="18" rx="1" />
          <rect x="72" y="100" width="12" height="18" rx="1" />
          <rect x="122" y="48" width="14" height="20" rx="7" />
          <rect x="120" y="100" width="12" height="18" rx="1" />
        </g>
        {/* Dead tree */}
        <path
          d="M190 160 V120 M190 135 L180 122 M190 128 L198 116"
          stroke="var(--color-dg-house)"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Drifting fog layers (oversized so the drift never reveals edges) */}
      {FOG_LAYERS.map((f, i) => (
        <motion.div
          key={i}
          className="absolute -left-[30%] w-[160%]"
          style={{
            bottom: f.bottom,
            height: f.height,
            opacity: f.opacity,
            background:
              'radial-gradient(ellipse at 50% 100%, var(--color-dg-fog) 0%, transparent 70%)',
          }}
          animate={reduced ? undefined : { x: [0, f.dx, 0] }}
          transition={
            reduced ? undefined : { duration: f.duration, repeat: Infinity, ease: 'easeInOut' }
          }
        />
      ))}
    </div>
  );
}
