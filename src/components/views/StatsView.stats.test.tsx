import { afterEach, beforeEach, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppStateProvider } from '../../state';
import { STORAGE_KEY } from '../../persistence';
import { computeStreak } from '../../domain/stats';
import { StatsView } from './StatsView';

const DAY = 86_400_000;

function seed(
  tasks: Array<{ id: string; course: string }>,
  tombstones: Array<{ id: string; completedAt: number }>,
) {
  const now = Date.now();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      tasks: tasks.map((t) => ({
        id: t.id,
        title: `Task ${t.id}`,
        course: t.course,
        createdAt: now,
        deadline: now + DAY,
      })),
      tombstones: tombstones.map((t) => ({
        id: t.id,
        title: `Done ${t.id}`,
        course: 'Any',
        completedAt: t.completedAt,
      })),
    }),
  );
}

function renderStats() {
  return render(
    <AppStateProvider>
      <StatsView />
    </AppStateProvider>,
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

test('laid-to-rest count equals the number of tombstones (Req 7.1)', () => {
  const now = Date.now();
  seed([], [
    { id: 'a', completedAt: now - 3 * DAY },
    { id: 'b', completedAt: now - 2 * DAY },
    { id: 'c', completedAt: now - 2 * DAY },
  ]);
  renderStats();
  expect(screen.getByTestId('laid-to-rest-value')).toHaveTextContent('3');
});

test('streak card reflects computeStreak (Req 7.2, 7.3)', () => {
  const now = Date.now();
  const tombstones = [
    { id: 'a', completedAt: now },
    { id: 'b', completedAt: now - DAY },
    { id: 'c', completedAt: now - 2 * DAY },
    { id: 'd', completedAt: now - 5 * DAY },
  ];
  seed([], tombstones);
  renderStats();
  const expected = computeStreak(tombstones, Date.now());
  expect(expected).toBeGreaterThanOrEqual(3);
  expect(screen.getByTestId('streak-value')).toHaveTextContent(`${expected} days`);
});

test('streak is 0 days with no completions', () => {
  seed([], []);
  renderStats();
  expect(screen.getByTestId('streak-value')).toHaveTextContent('0 days');
});

test('most haunted course shows the course with most active tasks (Req 7.4)', () => {
  seed(
    [
      { id: '1', course: 'Math' },
      { id: '2', course: 'History' },
      { id: '3', course: 'History' },
    ],
    [],
  );
  renderStats();
  expect(screen.getByTestId('most-haunted-value')).toHaveTextContent('History');
});

test('empty active set shows the no-haunted-course message (Req 7.4)', () => {
  seed([], [{ id: 'a', completedAt: Date.now() }]);
  renderStats();
  expect(screen.getByTestId('most-haunted-empty')).toHaveTextContent(
    /no haunted course/i,
  );
  expect(screen.queryByTestId('most-haunted-value')).toBeNull();
});
