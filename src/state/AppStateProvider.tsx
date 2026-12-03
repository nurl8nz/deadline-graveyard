import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import { useClock } from '../clock/ClockContext';
import { useVirtualClock } from '../clock/useVirtualClock';
import type { Clock, VirtualClock as VirtualClockInterface } from '../clock/types';
import { validateTaskInput } from '../domain/task';
import { buildDemoTasks } from '../domain/demo';
import type {
  AppState,
  TaskInput,
  Tombstone,
  ValidationResult,
} from '../domain/types';
import { loadState, saveState } from '../persistence';
import { appStateReducer, type AppAction } from './appStateReducer';
import { buildGhostViews, buildStats, type GhostView, type StatsView } from './selectors';

/**
 * Context value exposed by AppStateProvider.
 *
 * - `state` is the only persisted tree (tasks + tombstones).
 * - `ghosts` / `stats` are memoized derived data computed against the
 *   clock's now() — never stored (Requirements 6.4, 8.1).
 * - `clock` is the VirtualClock, so the Time Travel panel can drive
 *   setOffset and all derived values recompute (Requirement 12.3).
 */
export interface AppStateContextValue {
  state: AppState;
  dispatch: Dispatch<AppAction>;
  /** The app's virtual clock (injectable via `clock` prop / ClockContext). */
  clock: VirtualClockInterface;
  /** Reactive current virtual time; drives the memoized selectors. */
  now: number;
  /** Add a task; createdAt is clock.now(). Returns validation result. */
  addTask(input: TaskInput): ValidationResult;
  /** Add 5 demo tasks (all anger states + a poltergeist), relative to now(). */
  summonDemoGhosts(): void;
  /** Lay a task to rest at the clock's now(); appends a tombstone. */
  layToRest(id: string): void;
  /** Banish a task: removed, no tombstone (Requirement 6.7). */
  banish(id: string): void;
  /** Memoized derived ghost views (anger, state, poltergeist). */
  ghosts: GhostView[];
  /** Memoized stats snapshot. */
  stats: StatsView;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export interface AppStateProviderProps {
  children: ReactNode;
  /**
   * Inject a clock for tests (MockClock / FixedClock). Defaults to the
   * ClockContext clock (RealClock in production), wrapped by
   * useVirtualClock so time travel and the tick apply.
   */
  clock?: Clock;
}

export function AppStateProvider({ children, clock }: AppStateProviderProps) {
  const contextClock = useClock();
  const virtualClock = useVirtualClock(
    clock ? { clock } : { clock: contextClock },
  );

  const [state, dispatch] = useReducer(appStateReducer, {
    version: 1,
    tasks: [],
    tombstones: [],
  });

  // false until the HYDRATE commit lands; the save effect must not
  // persist the pre-hydration initial state.
  const [hydrated, setHydrated] = useState(false);
  // Set while HYDRATE is in flight so the save effect does not rewrite
  // the state we just loaded (Requirements 8.1, 8.2).
  const skipSaveRef = useRef(false);

  // Hydrate from localStorage once on mount (Requirements 8.1, 8.4:
  // loadState never throws and falls back to the empty initial state).
  useEffect(() => {
    dispatch({ type: 'HYDRATE', state: loadState() });
    skipSaveRef.current = true;
    setHydrated(true);
  }, []);

  // Persist every persisted-data mutation (Requirement 8.1, 8.2).
  useEffect(() => {
    if (!hydrated) return;
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    saveState(state);
  }, [state, hydrated]);

  const now = virtualClock.now();

  // Memoized derived selectors: recompute only when the persisted
  // tasks/tombstones or the clock's now() change. Derived data is
  // never stored (Requirements 6.4, 2.x, 3.x, 5.1).
  const ghosts = useMemo(() => buildGhostViews(state.tasks, now), [state.tasks, now]);
  const stats = useMemo(() => buildStats(state.tombstones), [state.tombstones]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      dispatch,
      clock: virtualClock,
      now,
      addTask(input) {
        // createdAt comes from the clock, not Date.now() (Requirement 1.4);
        // validation checks the deadline against the same clock time.
        const result = validateTaskInput(input, now);
        if (result.ok) {
          dispatch({ type: 'ADD_TASK', task: result.task });
        }
        return result;
      },
      summonDemoGhosts() {
        dispatch({ type: 'ADD_DEMO_TASKS', tasks: buildDemoTasks(now) });
      },
      layToRest(id) {
        // completedAt is the clock's now(), carried in the payload so
        // the reducer stays pure (Requirement 6.3).
        dispatch({ type: 'LAY_TO_REST', id, completedAt: now });
      },
      banish(id) {
        dispatch({ type: 'BANISH', id });
      },
      ghosts,
      stats,
    }),
    [state, virtualClock, now, ghosts, stats],
  );

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

function useAppStateContext(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (ctx === null) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return ctx;
}

/** The full persisted state tree. */
export function useAppState(): AppState {
  return useAppStateContext().state;
}

/** Active tasks (ghosts-in-waiting). */
export function useTasks() {
  return useAppStateContext().state.tasks;
}

/** Tombstones of laid-to-rest tasks. */
export function useTombstones(): Tombstone[] {
  return useAppStateContext().state.tombstones;
}

/** The app's VirtualClock (now / offset / setOffset). */
export function useAppClock(): VirtualClockInterface {
  return useAppStateContext().clock;
}

/** Memoized derived ghost views (anger, state, poltergeist). */
export function useGhosts(): GhostView[] {
  return useAppStateContext().ghosts;
}

/** Memoized stats (laid-to-rest count; streak wiring lands with task 8.1). */
export function useStats(): StatsView {
  return useAppStateContext().stats;
}

/** Action dispatchers and raw dispatch for lower-level use. */
export function useAppActions() {
  const { addTask, layToRest, banish, summonDemoGhosts, dispatch } =
    useAppStateContext();
  return useMemo(
    () => ({ addTask, layToRest, banish, summonDemoGhosts, dispatch }),
    [addTask, layToRest, banish, summonDemoGhosts, dispatch],
  );
}

