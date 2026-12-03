import { useState } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const motion = vi.hoisted(() => ({ reduced: false }));

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>();
  return { ...actual, useReducedMotion: () => motion.reduced };
});

import { AppStateProvider } from '../../state';
import { buildGhostViews } from '../../state/selectors';
import { STORAGE_KEY } from '../../persistence';
import { FixedClock } from '../../clock/FixedClock';
import { ghostStyleFor } from '../../visual/ghostStyle';
import type { Task } from '../../domain/types';
import { HauntedHouseView } from './HauntedHouseView';

const HOUR = 3_600_000;
const NOW = Date.UTC(2030, 0, 10, 12, 0, 0);

function task(id: string, createdAgoH: number, remainingH: number): Task {
  return {
    id,
    title: `Task ${id}`,
    course: 'Course',
    createdAt: NOW - createdAgoH * HOUR,
    deadline: NOW + remainingH * HOUR,
  };
}

function seed(tasks: Task[]) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, tasks, tombstones: [] }),
  );
}

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <AppStateProvider clock={new FixedClock(NOW)}>
      <HauntedHouseView onSummon={() => setOpen(true)} />
      {open && <div data-testid="form-open">form</div>}
    </AppStateProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  motion.reduced = false;
});

afterEach(() => {
  window.localStorage.clear();
});

test('empty state renders with CTA and the CTA opens the add-task form (4.5, 4.6)', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  expect(await screen.findByTestId('empty-state')).toBeInTheDocument();
  expect(screen.queryByTestId('ghost-list')).toBeNull();
  expect(screen.queryByTestId('form-open')).toBeNull();

  await user.click(screen.getByTestId('empty-state-cta'));
  expect(screen.getByTestId('form-open')).toBeInTheDocument();
});

test('overdue task at a past-now clock renders poltergeist visual (4.1, 5.1)', async () => {
  seed([task('p1', 48, -2)]);
  render(<Harness />);
  const ghost = await screen.findByTestId('ghost');
  expect(ghost).toHaveAttribute('data-poltergeist', 'true');
  expect(screen.queryByTestId('empty-state')).toBeNull();
  expect(within(ghost).getByTestId('ghost-cracks')).toBeInTheDocument();
  expect(within(ghost).getByText('Poltergeist')).toBeInTheDocument();
  expect(screen.getByTestId('poltergeist-shake')).toHaveAttribute(
    'data-poltergeist-active',
    'shake',
  );
  // Roster shakes while a poltergeist exists (5.2).
  expect(screen.getByTestId('house-shake')).toHaveAttribute('data-shaking', 'true');
  expect(screen.queryByTestId('overdue-badge')).toBeNull();
});

test('non-overdue ghost has no poltergeist visual and no house shake', async () => {
  seed([task('n1', 48, 24)]);
  render(<Harness />);
  const ghost = await screen.findByTestId('ghost');
  expect(ghost).not.toHaveAttribute('data-poltergeist');
  expect(screen.queryByTestId('ghost-cracks')).toBeNull();
  expect(screen.getByTestId('house-shake')).not.toHaveAttribute('data-shaking');
});

test('reduced motion: no shake animation, OVERDUE badge shown (5.3)', async () => {
  motion.reduced = true;
  seed([task('p1', 48, -2)]);
  render(<Harness />);
  await screen.findByTestId('ghost');
  expect(screen.getByTestId('poltergeist-shake')).toHaveAttribute(
    'data-poltergeist-active',
    'static',
  );
  expect(screen.getByTestId('house-shake')).not.toHaveAttribute('data-shaking');
  const badge = screen.getByTestId('overdue-badge');
  expect(badge).toHaveTextContent(/overdue/i);
});

test('ghost visual attributes vary with anger/state via ghostStyleFor (4.2-4.4)', async () => {
  seed([task('calm', 100, 95), task('mad', 100, 1)]);
  const views = buildGhostViews(
    [task('calm', 100, 95), task('mad', 100, 1)],
    NOW,
  );
  const calmView = views.find((v) => v.task.id === 'calm')!;
  const madView = views.find((v) => v.task.id === 'mad')!;
  expect(madView.anger).toBeGreaterThan(calmView.anger);

  const { container } = render(<Harness />);
  await screen.findAllByTestId('ghost');

  const colorOf = (id: string) => {
    const el = container.querySelector(`[data-ghost-id="${id}"]`)!;
    return el.querySelector('stop')!.getAttribute('stop-color');
  };
  const calmEl = container.querySelector('[data-ghost-id="calm"]')!;
  const madEl = container.querySelector('[data-ghost-id="mad"]')!;

  expect(calmEl).toHaveAttribute('data-anger-state', calmView.state);
  expect(madEl).toHaveAttribute('data-anger-state', madView.state);
  expect(calmView.state).not.toBe(madView.state);
  expect(calmEl.querySelector(`[data-face="${calmView.state}"]`)).not.toBeNull();
  expect(madEl.querySelector(`[data-face="${madView.state}"]`)).not.toBeNull();

  const calmStyle = ghostStyleFor(calmView.anger, calmView.state);
  const madStyle = ghostStyleFor(madView.anger, madView.state);
  expect(colorOf('calm')).toBe(calmStyle.color);
  expect(colorOf('mad')).toBe(madStyle.color);
  expect(calmStyle.color).not.toBe(madStyle.color);
  expect(madStyle.scale).toBeGreaterThan(calmStyle.scale);
  expect(madStyle.animationSpeed).toBeGreaterThan(calmStyle.animationSpeed);
});
