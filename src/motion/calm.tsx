import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MotionConfig, useReducedMotion } from 'framer-motion';

/**
 * "Calm the haunting": an in-app switch that stops decorative, looping
 * motion (floating, fog, stars, flicker, shake) for users who do not set
 * prefers-reduced-motion at the OS level (WCAG 2.2.2). Persisted in
 * localStorage, separately from the settings blob.
 */
export const CALM_KEY = 'deadline-graveyard.calm.v1';

export function loadCalm(): boolean {
  try {
    return localStorage.getItem(CALM_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveCalm(calm: boolean): void {
  try {
    localStorage.setItem(CALM_KEY, String(calm));
  } catch {
    // Storage failures keep the choice in memory for the session.
  }
}

export interface CalmContextValue {
  calm: boolean;
  setCalm(calm: boolean): void;
}

const CalmContext = createContext<CalmContextValue | null>(null);

/** Provides the calm preference and mirrors it to <html data-calm> for CSS. */
export function CalmProvider({ children, initial }: { children: ReactNode; initial?: boolean }) {
  const [calm, setCalmState] = useState<boolean>(() => initial ?? loadCalm());

  const setCalm = useCallback((next: boolean) => {
    setCalmState(next);
    saveCalm(next);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (calm) root.setAttribute('data-calm', 'on');
    else root.removeAttribute('data-calm');
    return () => root.removeAttribute('data-calm');
  }, [calm]);

  const value = useMemo(() => ({ calm, setCalm }), [calm, setCalm]);
  return (
    <CalmContext.Provider value={value}>
      {/* "always" disables Framer Motion transform and layout animation. */}
      <MotionConfig reducedMotion={calm ? 'always' : 'user'}>{children}</MotionConfig>
    </CalmContext.Provider>
  );
}

/** Returns null outside a CalmProvider (the toggle then renders nothing). */
export function useOptionalCalm(): CalmContextValue | null {
  return useContext(CalmContext);
}

/**
 * True when decorative motion should be off: the OS asks for reduced
 * motion, or the user switched on "Calm the haunting".
 */
export function useMotionReduced(): boolean {
  const os = useReducedMotion();
  const calm = useContext(CalmContext)?.calm ?? false;
  return Boolean(os) || calm;
}
