import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MockClock } from '../clock/MockClock';
import type { AppState, TaskInput, ValidationResult } from '../domain/types';
import { STORAGE_KEY } from '../persistence';
import { serialize } from '../persistence/serialize';
import {
  AppStateProvider,
  useAppActions,
  useAppState,
  useGhosts,
  useStats,
} from './AppStateProvider';

const HOUR = 3_600_000;
const BASE = 1_700_000_000_000; // arbitrary fixed epoch

let clock: MockClock;
let actions: {
  addTask: (input: TaskInput) => ValidationResult;
  layToRest: (id: string) => void;
  banish: (id: string) => void;
};

function Consumer() {
  const state = useAppState();
  const ghosts = useGhosts();
  const stats = useStats();
  const acts = useAppActions();
  actions = acts;
  return (
    <div>
      <div data-testid="task-count">{state.tasks.length}</div>
      <div data-testid="tombstone-count">{state.tombstones.length}</div>
      <div data-testid="ghost-count">{ghosts.length}</div>
      <div data-testid="laid-to-rest">{stats.laidToRestCount}</div>
      <div data-testid="first-state">{ghosts[0]?.state ?? 'none'}</div>
      <div data-testid="first-poltergeist">
        {ghosts[0] ? String(ghosts[0].poltergeist) : 'none'}
      </div>
      <div data-testid="first-anger">{ghosts[0]?.anger ?? 'none'}</div>
      <div data-testid="tombstone-title">{state.tombstones[0]?.title ?? 'none'}</div>
    </div>
  );
}

function renderApp() {
  return render(
    <AppStateProvider clock={clock}>
      <Consumer />
    </AppStateProvider>,
  );
}

function stored(): AppState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as AppState) : null;
}

function addTask(input: TaskInput): ValidationResult {
  let result: ValidationResult = { ok: false, error: { code: 'EMPTY_TITLE' } };
  act(() => {
    result = actions.addTask(input);
  });
  return result;
}

function layToRest(id: string): void {
  act(() => actions.layToRest(id));
}

function banish(id: string): void {
  act(() => actions.banish(id));
}

beforeEach(() => {
  localStorage.clear();
  clock = new MockClock(BASE);
});

describe('AppStateProvider', () => {
  it('starts with an empty state and does not write storage before mutations', () => {
    renderApp();
    expect(stored()).toBeNull();
  });

  it('ADD_TASK adds a ghost with createdAt from the clock and persists it', () => {
    renderApp();
    const result = addTask({
      title: '  Essay  ',
      course: 'History',
      deadline: BASE + 80 * HOUR,
    });
    expect(result.ok).toBe(true);

    const saved = stored()!;
    expect(saved.tasks).toHaveLength(1);
    expect(saved.tasks[0]).toMatchObject({
      title: 'Essay',
      course: 'History',
      createdAt: BASE,
      deadline: BASE + 80 * HOUR,
    });
  });

  it('rejects invalid input without dispatching or persisting', () => {
    renderApp();
    const badTitle = addTask({ title: '   ', course: 'History', deadline: BASE + 80 * HOUR });
    const pastDeadline = addTask({ title: 'Essay', course: 'History', deadline: BASE - 1 });
    expect(badTitle.ok).toBe(false);
    if (!badTitle.ok) expect(badTitle.error.code).toBe('EMPTY_TITLE');
    expect(pastDeadline.ok).toBe(false);
    if (!pastDeadline.ok) expect(pastDeadline.error.code).toBe('DEADLINE_IN_PAST');
    expect(stored()).toBeNull();
  });

  it('LAY_TO_REST removes the task, appends a matching tombstone, persists', () => {
    renderApp();
    addTask({ title: 'Essay', course: 'History', deadline: BASE + 80 * HOUR });
    const id = stored()!.tasks[0].id;
    act(() => {
      clock.advance(10 * HOUR);
    });
    layToRest(id);

    const state = stored()!;
    expect(state.tasks).toHaveLength(0);
    expect(state.tombstones).toHaveLength(1);
    expect(state.tombstones[0]).toEqual({
      id,
      title: 'Essay',
      course: 'History',
      completedAt: BASE + 10 * HOUR,
    });
  });

  it('BANISH removes the task with no tombstone and persists', () => {
    renderApp();
    addTask({ title: 'Quiz', course: 'Math', deadline: BASE + 40 * HOUR });
    const quizId = stored()!.tasks[0].id;
    layToRest(quizId);
    addTask({ title: 'Lab', course: 'Physics', deadline: BASE + 40 * HOUR });
    const labId = stored()!.tasks[0].id;
    banish(labId);

    const state = stored()!;
    expect(state.tasks).toHaveLength(0);
    expect(state.tombstones).toHaveLength(1); // only the laid-to-rest one
    expect(state.tombstones[0].title).toBe('Quiz');
  });

  it('derived anger/state/poltergeist follow the clock, never stored', () => {
    const screen = renderApp();
    const remaining = 73 * HOUR; // just above 72h → calm
    addTask({ title: 'Essay', course: 'History', deadline: BASE + remaining });
    expect(screen.getByTestId('first-state').textContent).toBe('calm');
    expect(screen.getByTestId('first-poltergeist').textContent).toBe('false');
    expect(Number(screen.getByTestId('first-anger').textContent)).toBeCloseTo(0, 5);

    act(() => {
      clock.advance(70 * HOUR);
    }); // remaining ≈ 3h → furious, anger near 1
    expect(screen.getByTestId('first-state').textContent).toBe('furious');

    act(() => {
      clock.advance(4 * HOUR);
    }); // remaining negative → poltergeist
    expect(screen.getByTestId('first-poltergeist').textContent).toBe('true');
    expect(Number(screen.getByTestId('first-anger').textContent)).toBe(1);

    // Derived data is never persisted: storage holds only the raw task.
    const saved = stored()!;
    expect(saved.tasks[0]).not.toHaveProperty('anger');
    expect(saved.tasks[0]).not.toHaveProperty('poltergeist');
  });

  it('stats.laidToRestCount mirrors the tombstone count', () => {
    const screen = renderApp();
    addTask({ title: 'A', course: 'C', deadline: BASE + 10 * HOUR });
    expect(screen.getByTestId('laid-to-rest').textContent).toBe('0');
    layToRest(stored()!.tasks[0].id);
    expect(screen.getByTestId('laid-to-rest').textContent).toBe('1');
  });

  it('HYDRATE restores tasks/tombstones from localStorage on mount', () => {
    const seeded: AppState = {
      version: 1,
      tasks: [
        { id: 't1', title: 'Essay', course: 'History', createdAt: 1, deadline: 2 },
      ],
      tombstones: [{ id: 't0', title: 'Quiz', course: 'Math', completedAt: 1 }],
    };
    localStorage.setItem(STORAGE_KEY, serialize(seeded));
    const screen = renderApp();
    expect(screen.getByTestId('task-count').textContent).toBe('1');
    expect(screen.getByTestId('tombstone-count').textContent).toBe('1');
    expect(screen.getByTestId('ghost-count').textContent).toBe('1');
    // deadline long past relative to MockClock → furious + poltergeist
    expect(screen.getByTestId('first-state').textContent).toBe('furious');
    expect(screen.getByTestId('first-poltergeist').textContent).toBe('true');
  });

  it('boots with empty state on corrupt localStorage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json at all');
    const screen = renderApp();
    expect(screen.getByTestId('task-count').textContent).toBe('0');
    expect(screen.getByTestId('tombstone-count').textContent).toBe('0');
  });

  it('surviving tasks and tombstones are unaffected by a mutation on another task', () => {
    renderApp();
    addTask({ title: 'A', course: 'CA', deadline: BASE + 10 * HOUR });
    addTask({ title: 'B', course: 'CB', deadline: BASE + 20 * HOUR });
    const aId = stored()!.tasks.find((t) => t.title === 'A')!.id;
    layToRest(aId);
    const state = stored()!;
    expect(state.tasks.map((t) => t.title)).toEqual(['B']);
    expect(state.tombstones[0]).toMatchObject({ title: 'A', course: 'CA' });
  });
});

