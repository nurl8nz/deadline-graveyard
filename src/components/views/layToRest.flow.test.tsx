import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../../state';
import { STORAGE_KEY } from '../../persistence';
import { AppShell } from '../AppShell';

/**
 * Component tests for lay-to-rest, tombstones, and the banish flow.
 * Validates: Requirements 6.1, 6.2, 6.6, 6.7, 6.8, 7.1
 */

// Mutable prefers-reduced-motion mock. Framer Motion caches the media
// query on first use and listens for "change", so we install it once
// and flip `matches` + dispatch change per test.
const mq = {
  matches: false,
  media: '(prefers-reduced-motion: reduce)',
  listeners: new Set<() => void>(),
  addEventListener(_: string, cb: () => void) {
    this.listeners.add(cb);
  },
  removeEventListener(_: string, cb: () => void) {
    this.listeners.delete(cb);
  },
  addListener(cb: () => void) {
    this.listeners.add(cb);
  },
  removeListener(cb: () => void) {
    this.listeners.delete(cb);
  },
};

function setReducedMotion(value: boolean) {
  mq.matches = value;
  mq.listeners.forEach((cb) => cb());
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => (query.includes('prefers-reduced-motion') ? mq : { ...mq, matches: false }),
  });
});

const DAY = 86_400_000;

function seed() {
  const now = Date.now();
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      tasks: [
        { id: 't-1', title: 'History Essay', course: 'HIST 101', createdAt: now, deadline: now + 2 * DAY },
        { id: 't-2', title: 'Calc Set', course: 'MATH 200', createdAt: now, deadline: now + 3 * DAY },
      ],
      tombstones: [],
    }),
  );
}

function storedState() {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as {
    tasks: { id: string }[];
    tombstones: { title: string; course: string; completedAt: number }[];
  };
}

function renderShell() {
  return render(
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>,
  );
}

function ghostById(id: string) {
  return document.querySelector(`[data-ghost-id="${id}"]`);
}

beforeEach(() => {
  window.localStorage.clear();
  setReducedMotion(false);
  seed();
});

afterEach(() => {
  window.localStorage.clear();
  setReducedMotion(false);
});

describe('lay to rest', () => {
  test('removes the ghost, adds a tombstone with title/course/date, and increments the stats count', async () => {
    setReducedMotion(true); // make removal immediate and deterministic
    const user = userEvent.setup();
    renderShell();

    expect(ghostById('t-1')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Lay to rest: History Essay' }));

    await waitFor(() => expect(ghostById('t-1')).toBeNull());
    expect(ghostById('t-2')).not.toBeNull();
    expect(screen.getByLabelText(/1 active ghost/i)).toBeInTheDocument();

    const saved = storedState();
    expect(saved.tasks.map((t) => t.id)).toEqual(['t-2']);
    expect(saved.tombstones).toHaveLength(1);

    await user.click(screen.getByRole('tab', { name: /graveyard/i }));
    const stone = await screen.findByTestId('tombstone');
    expect(within(stone).getByRole('heading', { name: 'History Essay', hidden: true })).toBeInTheDocument();
    expect(stone.querySelector('p')).toHaveTextContent('HIST 101');
    expect(stone.textContent).toContain('HIST 101');
    const time = stone.querySelector('time');
    expect(time).not.toBeNull();
    expect(new Date(time!.getAttribute('datetime')!).getTime()).toBe(saved.tombstones[0].completedAt);
    // The engraved date is rendered on the stone itself.
    const engravedDate = new Date(saved.tombstones[0].completedAt).toLocaleDateString(undefined, {
      dateStyle: 'medium',
    });
    expect(stone.textContent).toContain(engravedDate);

    await user.click(screen.getByRole('tab', { name: /stats/i }));
    expect(await screen.findByTestId('laid-to-rest-value')).toHaveTextContent('1');
  });
});

describe('banish', () => {
  test('cancel keeps the task and creates no tombstone', async () => {
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole('button', { name: 'Banish: History Essay' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /cancel|keep|spare/i }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(ghostById('t-1')).not.toBeNull();
    const saved = storedState();
    expect(saved.tasks.map((t) => t.id).sort()).toEqual(['t-1', 't-2']);
    expect(saved.tombstones).toHaveLength(0);
  });

  test('confirm deletes the task without creating a tombstone or counting it', async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole('button', { name: 'Banish: History Essay' }));
    await user.click(screen.getByTestId('banish-confirm'));

    await waitFor(() => expect(ghostById('t-1')).toBeNull());
    expect(ghostById('t-2')).not.toBeNull();
    const saved = storedState();
    expect(saved.tasks.map((t) => t.id)).toEqual(['t-2']);
    expect(saved.tombstones).toHaveLength(0);

    await user.click(screen.getByRole('tab', { name: /graveyard/i }));
    expect(await screen.findByTestId('graveyard-view')).toBeInTheDocument();
    expect(screen.queryByTestId('tombstone')).toBeNull();

    await user.click(screen.getByRole('tab', { name: /stats/i }));
    expect(await screen.findByTestId('laid-to-rest-value')).toHaveTextContent('0');
  });
});

describe('fade-out animation', () => {
  test('with motion enabled the ghost lingers while fading out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderShell();
      await user.click(screen.getByRole('button', { name: 'Lay to rest: History Essay' }));
      // State is updated immediately, but the exit animation keeps the node mounted.
      expect(storedState().tombstones).toHaveLength(1);
      expect(ghostById('t-1')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test('with reduced motion the ghost is removed without a fade-out delay', async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole('button', { name: 'Lay to rest: History Essay' }));
    // Well under the 0.9s fade-out used when motion is allowed.
    await waitFor(() => expect(ghostById('t-1')).toBeNull(), { timeout: 400 });
  });
});
