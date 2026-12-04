import { useOptionalCalm } from '../motion/calm';

/**
 * Header switch that stops decorative looping animation (WCAG 2.2.2).
 * Renders nothing outside a CalmProvider.
 */
export function CalmToggle() {
  const ctx = useOptionalCalm();
  if (!ctx) return null;
  const { calm, setCalm } = ctx;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={calm}
      onClick={() => setCalm(!calm)}
      data-testid="calm-toggle"
      className="inline-flex min-h-11 items-center rounded-md border border-dg-border-strong px-3 py-1.5 text-sm font-medium text-dg-text transition-colors hover:bg-dg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
    >
      Calm the haunting
      <span aria-hidden="true" className="ml-2 text-dg-muted">
        {calm ? 'On' : 'Off'}
      </span>
    </button>
  );
}
