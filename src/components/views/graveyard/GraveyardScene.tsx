/**
 * Decorative base of the graveyard: grass tufts and drifting fog.
 * aria-hidden and non-interactive; the CSS reduced-motion rule stops
 * the fog drift (.dg-fog).
 */
const TUFTS = [4, 13, 22, 31, 40, 49, 58, 67, 76, 85, 94];

export function GraveyardScene() {
  return (
    <div
      aria-hidden="true"
      data-testid="graveyard-scene"
      className="dg-scene pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden"
    >
      <div
        className="dg-fog absolute -inset-x-[10%] bottom-0 h-20 opacity-25"
        style={{
          background:
            'radial-gradient(ellipse at 30% 80%, var(--color-dg-fog) 0%, transparent 60%), radial-gradient(ellipse at 75% 90%, var(--color-dg-fog) 0%, transparent 55%)',
        }}
      />
      <svg
        className="absolute bottom-0 h-10 w-full"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
      >
        <rect x="0" y="7" width="100" height="3" fill="#0f1a14" />
        {TUFTS.map((x, i) => (
          <path
            key={x}
            d={`M${x - 1.6} 10 L${x - 1} ${3 + (i % 3)} L${x - 0.3} 10 L${x + 0.2} ${2 + (i % 2) * 2} L${x + 0.9} 10 L${x + 1.4} ${4 + (i % 3)} L${x + 1.8} 10 Z`}
            fill="#16281d"
          />
        ))}
      </svg>
    </div>
  );
}
