import { createContext, useContext } from 'react';
import { RealClock } from './RealClock';
import type { Clock } from './types';

/**
 * React context providing the clock to the tree. Tests inject a
 * FixedClock or MockClock; production uses the RealClock default.
 */
export const ClockContext = createContext<Clock>(new RealClock());

export const ClockProvider = ClockContext.Provider;

/** Read the injected clock (RealClock unless a provider supplies another). */
export function useClock(): Clock {
  return useContext(ClockContext);
}
