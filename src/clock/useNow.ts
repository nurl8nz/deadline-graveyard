import { useEffect, useState } from 'react';
import { clampTickMs, DEFAULT_TICK_MS } from './types';
import { useClock } from './ClockContext';

/**
 * Thin reactive-current-time hook for consumers that just need "now" and
 * want it to update periodically. Reads the injected clock (RealClock by
 * default) and re-renders at least every `intervalMs` (default 5000ms,
 * capped at 30000ms). For anger/state/poltergeist work, prefer
 * `useVirtualClock` so the time-travel offset applies.
 */
export function useNow(intervalMs: number = DEFAULT_TICK_MS): number {
  const clock = useClock();
  const [now, setNow] = useState(() => clock.now());

  useEffect(() => {
    setNow(clock.now());
    const id = setInterval(() => {
      setNow(clock.now());
    }, clampTickMs(intervalMs));
    return () => clearInterval(id);
  }, [clock, intervalMs]);

  return now;
}
