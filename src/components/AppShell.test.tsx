import { afterEach, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../state';
import { STORAGE_KEY } from '../persistence';
import { AppShell } from './AppShell';

function renderShell() {
  return render(
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

test('renders the app heading, view tabs, and ghost count', () => {
  renderShell();
  expect(
    screen.getByRole('heading', { name: /deadline graveyard/i }),
  ).toBeInTheDocument();
  expect(screen.getByRole('tablist', { name: /app views/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /haunted house/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /graveyard/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /stats/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/0 active ghosts/i)).toBeInTheDocument();
});

test('house view is visible first and other views are not rendered', () => {
  renderShell();
  expect(screen.getByTestId('haunted-house-view')).toBeInTheDocument();
  expect(screen.queryByTestId('graveyard-view')).toBeNull();
  expect(screen.queryByTestId('stats-view')).toBeNull();
});

test('switching tabs via pointer shows the selected view', async () => {
  const user = userEvent.setup();
  renderShell();
  await user.click(screen.getByRole('tab', { name: /graveyard/i }));
  expect(screen.getByTestId('graveyard-view')).toBeInTheDocument();
  expect(screen.queryByTestId('haunted-house-view')).toBeNull();
});

test('arrow keys move between tabs and switch views', async () => {
  const user = userEvent.setup();
  renderShell();
  screen.getByRole('tab', { name: /haunted house/i }).focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByTestId('graveyard-view')).toBeInTheDocument();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByTestId('stats-view')).toBeInTheDocument();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByTestId('haunted-house-view')).toBeInTheDocument();
});

test('ghost count reflects active tasks from the state provider', () => {
  // Seed localStorage so the provider hydrates one active task on mount.
  const now = Date.now();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      tasks: [
        {
          id: 't-1',
          title: 'Essay',
          course: 'History',
          createdAt: now,
          deadline: now + 86_400_000,
        },
      ],
      tombstones: [],
    }),
  );
  renderShell();
  expect(screen.getByLabelText(/1 active ghost/i)).toBeInTheDocument();
});
