import { useEffect, useId, useState } from 'react';
import { MAX_TIME_OFFSET_MS } from '../clock/types';
import { useAppActions, useAppClock } from '../state';

const MS_PER_DAY = 24 * 3600 * 1000;

/** True when the event target is a text-entry element (shortcut must not fire). */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    // jsdom lacks isContentEditable; also covers descendants of an editable host.
    target.closest('[contenteditable]:not([contenteditable="false"]), [role="textbox"]') !== null
  );
}

/**
 * Hidden-by-default Time Travel panel (Requirements 12.1-12.6).
 * Toggle: small button or Shift+T (ignored while typing). The slider
 * drives the virtual clock's offset (0-7 days); the offset lives in
 * clock state only and is never persisted.
 */
export function TimeTravelPanel() {
  const clock = useAppClock();
  const { summonDemoGhosts } = useAppActions();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const sliderId = useId();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'T' && e.key !== 't') return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      setOpen((o) => !o);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const days = clock.offset / MS_PER_DAY;
  const label =
    clock.offset === 0 ? 'Real time' : `+${days.toFixed(1)} days ahead`;

  return (
    <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 flex flex-col items-start gap-2">
      {open && (
        <section
          id={panelId}
          aria-label="Time travel"
          className="w-72 max-w-[calc(100vw-3rem)] rounded-lg border border-dg-border bg-dg-surface p-4 text-dg-text shadow-xl"
          data-testid="time-travel-panel"
        >
          <label htmlFor={sliderId} className="block text-sm font-semibold">
            Warp time forward (days)
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={7}
            step={0.1}
            value={days}
            onChange={(e) =>
              clock.setOffset(
                Math.min(Number(e.target.value) * MS_PER_DAY, MAX_TIME_OFFSET_MS),
              )
            }
            aria-valuetext={label}
            className="mt-2 w-full accent-dg-accent"
            data-testid="time-travel-slider"
          />
          <p className="mt-1 text-sm text-dg-muted" data-testid="time-travel-label">
            {label}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => clock.setOffset(0)}
              className="rounded border border-dg-border px-3 py-2 text-sm text-dg-text hover:bg-dg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
            >
              Back to the present
            </button>
            <button
              type="button"
              onClick={summonDemoGhosts}
              className="rounded border border-dg-border px-3 py-2 text-sm text-dg-accent hover:bg-dg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
              data-testid="summon-demo-ghosts"
            >
              Summon demo ghosts
            </button>
          </div>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label="Toggle time travel panel"
        title="Time travel (Shift+T)"
        className="min-h-11 min-w-11 rounded-full border border-dg-border bg-dg-surface px-3 py-2 text-sm text-dg-muted hover:bg-dg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
        data-testid="time-travel-toggle"
      >
        <span aria-hidden="true">⏳</span>
      </button>
    </div>
  );
}
