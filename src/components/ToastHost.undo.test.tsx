import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockClock } from '../clock/MockClock';
import { AppStateProvider, UNDO_WINDOW_MS, useAppActions, useAppState } from '../state';
import { ToastHost } from './ToastHost';

const BASE = 1_700_000_000_000;
const DAY = 86_400_000;

let actions: ReturnType<typeof useAppActions>;

function Harness() {
  const state = useAppState();
  actions = useAppActions();
  return (
    <div>
      <div data-testid="tasks">{state.tasks.map((t) => t.title).join(',')}</div>
      <div data-testid="tombstones">{state.tombstones.map((t) => t.title).join(',')}</div>
      <ToastHost />
    </div>
  );
}

function setup() {
  render(
    <AppStateProvider clock={new MockClock(BASE)}>
      <Harness />
    </AppStateProvider>,
  );
  const ids: string[] = [];
  for (const title of ['Essay', 'Lab']) {
    act(() => {
      const r = actions.addTask({ title, course: 'C', deadline: BASE + DAY });
      if (!r.ok) throw new Error('add failed');
      ids.push(r.task.id);
    });
  }
  return ids;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe('undo toast', () => {
  it('is a polite live region and shows no toast until an action happens (17.13)', () => {
    const [id] = setup();
    const host = screen.getByTestId('toast-host');
    expect(host).toHaveAttribute('role', 'status');
    expect(host).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByTestId('undo-toast')).toBeNull();

    act(() => actions.layToRest(id));
    expect(screen.getByTestId('toast-host')).toContainElement(screen.getByTestId('undo-toast'));
    expect(screen.getByTestId('undo-toast')).toHaveTextContent('Ghost laid to rest.');
  });

  it('Undo restores the ghost and removes the tombstone (17.10)', () => {
    const [id] = setup();
    act(() => actions.layToRest(id));
    expect(screen.getByTestId('tasks')).toHaveTextContent('Lab');
    expect(screen.getByTestId('tasks')).not.toHaveTextContent('Essay');
    expect(screen.getByTestId('tombstones')).toHaveTextContent('Essay');

    fireEvent.click(screen.getByTestId('undo-button'));

    expect(screen.getByTestId('tasks')).toHaveTextContent('Essay');
    expect(screen.getByTestId('tombstones')).toBeEmptyDOMElement();
  });

  it('the 6 s timer finalizes the action and dismisses the toast (17.11)', () => {
    const [id] = setup();
    act(() => actions.layToRest(id));
    act(() => {
      vi.advanceTimersByTime(UNDO_WINDOW_MS - 1);
    });
    expect(screen.getByTestId('undo-toast')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('tombstones')).toHaveTextContent('Essay');
    expect(screen.getByTestId('tasks')).not.toHaveTextContent('Essay');
    expect(screen.getByTestId('tasks')).toHaveTextContent('Lab');
  });

  it('a second action replaces the toast and finalizes the first (17.12)', () => {
    const [first, second] = setup();
    act(() => actions.layToRest(first));
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    act(() => actions.banish(second));
    // The old toast may still be mid exit-animation; the new one is present.
    expect(screen.getByText('Ghost banished.')).toBeInTheDocument();

    // Undo now only reverts the banish; the first stays laid to rest.
    fireEvent.click(screen.getByText('Ghost banished.').parentElement!.querySelector('button')!);
    expect(screen.getByTestId('tasks')).toHaveTextContent('Lab');
    expect(screen.getByTestId('tasks')).not.toHaveTextContent('Essay');
    expect(screen.getByTestId('tombstones')).toHaveTextContent('Essay');
  });

  it('the first timer does not dismiss the replacement toast early (17.12)', () => {
    const [first, second] = setup();
    act(() => actions.layToRest(first));
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    act(() => actions.banish(second));
    act(() => {
      vi.advanceTimersByTime(3000); // 7 s after first, 3 s after second
    });
    expect(screen.getByText('Ghost banished.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('tasks')).toBeEmptyDOMElement();
  });
});
