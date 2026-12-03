import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MockClock } from '../clock/MockClock';
import { AppStateProvider, useAppActions, useAppClock, useGhosts } from '../state';
import { TimeTravelPanel } from './TimeTravelPanel';

const DAY = 24 * 3_600_000;
const BASE = 1_700_000_000_000;

let clock: MockClock;
let add: ReturnType<typeof useAppActions>['addTask'];

function Probe() {
  const ghosts = useGhosts();
  const vclock = useAppClock();
  add = useAppActions().addTask;
  return (
    <div>
      <div data-testid="state">{ghosts[0]?.state ?? 'none'}</div>
      <div data-testid="polter">{ghosts[0] ? String(ghosts[0].poltergeist) : 'none'}</div>
      <div data-testid="now">{vclock.now()}</div>
    </div>
  );
}

function renderApp() {
  return render(
    <AppStateProvider clock={clock}>
      <Probe />
      <TimeTravelPanel />
    </AppStateProvider>,
  );
}

function addTask() {
  act(() => {
    add({ title: 'Essay', course: 'ENG', deadline: BASE + 6.95 * DAY });
  });
}

function slide(days: number) {
  fireEvent.change(screen.getByTestId('time-travel-slider'), {
    target: { value: String(days) },
  });
}

beforeEach(() => {
  localStorage.clear();
  clock = new MockClock(BASE);
});

describe('Time Travel panel', () => {
  it('is hidden by default (12.1)', () => {
    renderApp();
    expect(screen.queryByTestId('time-travel-panel')).toBeNull();
  });

  it('is revealed by the toggle button and hidden again (12.1)', () => {
    renderApp();
    fireEvent.click(screen.getByTestId('time-travel-toggle'));
    expect(screen.getByTestId('time-travel-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('time-travel-toggle'));
    expect(screen.queryByTestId('time-travel-panel')).toBeNull();
  });

  it('is revealed by Shift+T but not while typing (12.1)', () => {
    renderApp();
    const input = document.createElement('input');
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: 'T', shiftKey: true });
    expect(screen.queryByTestId('time-travel-panel')).toBeNull();
    input.remove();

    fireEvent.keyDown(window, { key: 'T', shiftKey: true });
    expect(screen.getByTestId('time-travel-panel')).toBeInTheDocument();
  });

  it.each([
    ['textarea', () => document.createElement('textarea')],
    ['select', () => document.createElement('select')],
    [
      'contenteditable host',
      () => {
        const el = document.createElement('div');
        el.setAttribute('contenteditable', 'true');
        return el;
      },
    ],
    [
      'element inside a contenteditable host',
      () => {
        const host = document.createElement('div');
        host.setAttribute('contenteditable', 'true');
        host.appendChild(document.createElement('span'));
        return host.firstElementChild as HTMLElement;
      },
    ],
  ])('ignores Shift+T typed in a %s (12.1)', (_name, make) => {
    renderApp();
    const el = make();
    document.body.appendChild(el.closest('[contenteditable]') ?? el);
    fireEvent.keyDown(el, { key: 'T', shiftKey: true });
    expect(screen.queryByTestId('time-travel-panel')).toBeNull();
    (el.closest('[contenteditable]') ?? el).remove();
  });

  it('moving the slider drives a task calm → restless → angry → furious → poltergeist (12.2, 12.3)', () => {
    renderApp();
    addTask();
    fireEvent.click(screen.getByTestId('time-travel-toggle'));

    expect(screen.getByTestId('state')).toHaveTextContent('calm');
    slide(4);
    expect(screen.getByTestId('state')).toHaveTextContent('restless');
    slide(6);
    expect(screen.getByTestId('state')).toHaveTextContent('angry');
    slide(6.9);
    expect(screen.getByTestId('state')).toHaveTextContent('furious');
    expect(screen.getByTestId('polter')).toHaveTextContent('false');
    slide(7);
    expect(screen.getByTestId('polter')).toHaveTextContent('true');
  });

  it('offset 0 uses real time and back-to-present resets (12.4)', () => {
    renderApp();
    fireEvent.click(screen.getByTestId('time-travel-toggle'));
    expect(screen.getByTestId('now')).toHaveTextContent(String(BASE));
    expect(screen.getByTestId('time-travel-label')).toHaveTextContent('Real time');

    slide(3);
    expect(screen.getByTestId('now')).toHaveTextContent(String(BASE + 3 * DAY));

    fireEvent.click(screen.getByRole('button', { name: /back to the present/i }));
    expect(screen.getByTestId('now')).toHaveTextContent(String(BASE));
    expect(screen.getByTestId('time-travel-label')).toHaveTextContent('Real time');
  });

  it('offset is not persisted: a reload starts at offset 0 (12.6)', () => {
    const first = renderApp();
    addTask();
    fireEvent.click(screen.getByTestId('time-travel-toggle'));
    slide(5);
    expect(screen.getByTestId('now')).toHaveTextContent(String(BASE + 5 * DAY));
    first.unmount();

    renderApp();
    expect(screen.getByTestId('now')).toHaveTextContent(String(BASE));
    expect(screen.getByTestId('state')).toHaveTextContent('calm');
    expect(screen.queryByTestId('time-travel-panel')).toBeNull();
  });
});
