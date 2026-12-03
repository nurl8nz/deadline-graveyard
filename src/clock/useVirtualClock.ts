import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clampOffset,
  clampTickMs,
  DEFAULT_TICK_MS,
  type Clock,
  type SubscribableClock,
  type VirtualClock,
} from './types';
import { RealClock } from './RealClock';
import { ClockContext } from './ClockContext';

function isSubscribable(clock: Clock): clock is SubscribableClock {
  return typeof (clock as SubscribableClock).subscribe === 'function';
}

const realClockSingleton = new RealClock();

export interface UseVirtualClockOptions {
  /**
   * Re-render tick interval. Default 5000ms; at most 30000ms so anger and
   * state recompute at least once every 30 seconds (Req 2.7).
   */
  tickMs?: number;
  /** Override the base clock (defaults to context / RealClock). */
  clock?: Clock;
}

/**
 * The app's virtual clock.
 *
 * `now()` is the base (real) clock time plus the time-travel offset.
 * The offset is component state only: it is never serialized and therefore
 * resets to 0 on reload (Req 12.6). Calling `setOffset` re-renders
 * immediately so derived anger/state/poltergeist values recompute (Req
 * 12.3); an interval tick keeps time flowing between user interactions.
 */
export function useVirtualClock(options: UseVirtualClockOptions = {}): VirtualClock {
  const contextClock = useContext(ClockContext);
  const base = options.clock ?? contextClock ?? realClockSingleton;

  const [offset, setOffsetState] = useState(0);
  // A counter that forces a re-render on each tick, so `now()` stays fresh.
  const [, setTick] = useState(0);

  const tickMs = clampTickMs(options.tickMs ?? DEFAULT_TICK_MS);

  // Periodic recompute tick (Req 2.7). At most 30s; default 5s.
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => t + 1);
    }, tickMs);
    return () => clearInterval(id);
  }, [tickMs]);

  // If an injected (mock) clock changes time, re-render immediately.
  useEffect(() => {
    if (!isSubscribable(base)) return;
    return base.subscribe(() => {
      setTick((t) => t + 1);
    });
  }, [base]);

  const setOffset = useCallback((ms: number) => {
    setOffsetState(clampOffset(ms));
  }, []);

  const now = useCallback(() => base.now() + offset, [base, offset]);

  return useMemo<VirtualClock>(() => {
    return {
      now,
      offset,
      setOffset,
      tickMs,
    };
  }, [now, offset, setOffset, tickMs]);
}
