/**
 * Component tests for ghost alerts (Notification) and spooky sounds (Web Audio).
 * Requirements 14.3, 14.4, 14.6, 14.7, 15.3, 15.4, 15.7.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sound = vi.hoisted(() => ({
  play: vi.fn(),
  unlock: vi.fn(),
  isSoundSupported: vi.fn(() => true),
}));
vi.mock('../sound/soundEngine', () => sound);

import { MockClock } from '../clock/MockClock';
import { SettingsMenu } from '../components/SettingsMenu';
import type { Settings } from '../settings/settings';
import { SettingsProvider } from '../settings';
import { AppStateProvider, useAppActions } from '../state/AppStateProvider';
import { useAlerts } from './useAlerts';

const HOUR = 3_600_000;
const BASE = 1_700_000_000_000;

let clock: MockClock;
let actions: ReturnType<typeof useAppActions>;
const notifications: Array<{ title: string; options?: NotificationOptions }> = [];

function installNotification(permission: NotificationPermission, requestResult = permission) {
  class FakeNotification {
    static permission: NotificationPermission = permission;
    static requestPermission = vi.fn(async () => {
      FakeNotification.permission = requestResult;
      return requestResult;
    });
    constructor(title: string, options?: NotificationOptions) {
      notifications.push({ title, options });
    }
  }
  vi.stubGlobal('Notification', FakeNotification);
  return FakeNotification;
}

function Harness() {
  useAlerts();
  actions = useAppActions();
  return <SettingsMenu />;
}

function settings(patch: Partial<Settings> = {}): Settings {
  return {
    version: 1,
    alertsEnabled: false,
    soundEnabled: false,
    onboardingCompleted: true,
    ...patch,
  };
}

function renderApp(patch: Partial<Settings> = {}) {
  return render(
    <SettingsProvider initial={settings(patch)}>
      <AppStateProvider clock={clock}>
        <Harness />
      </AppStateProvider>
    </SettingsProvider>,
  );
}

/** Adds a task due in 4h (angry) so a later move into furious is a transition. */
function addTask() {
  act(() => {
    actions.addTask({ title: 'Essay', course: 'History', deadline: BASE + 4 * HOUR });
  });
}

function advance(ms: number) {
  act(() => {
    clock.advance(ms);
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(BASE);
  clock = new MockClock(BASE);
  notifications.length = 0;
  sound.play.mockClear();
  sound.unlock.mockClear();
  sound.isSoundSupported.mockReturnValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('notifications', () => {
  it('sends one notification per transition with title and course', () => {
    installNotification('granted');
    renderApp({ alertsEnabled: true });
    addTask();
    expect(notifications).toHaveLength(0);

    advance(HOUR + 1000); // 4h -> just under 3h: furious
    expect(notifications).toHaveLength(1);
    expect(notifications[0].title).toContain('Essay');
    expect(notifications[0].options?.body).toBe('History');

    advance(30 * 60_000); // still furious: no repeat
    expect(notifications).toHaveLength(1);

    advance(3 * HOUR); // past deadline: poltergeist
    expect(notifications).toHaveLength(2);
    expect(notifications[1].title).toContain('Essay');
    expect(notifications[1].options?.body).toBe('History');
  });

  it('shows the blocked message and sends nothing when permission is denied', () => {
    const N = installNotification('denied');
    renderApp({ alertsEnabled: false });
    addTask();
    advance(HOUR + 1000);
    expect(notifications).toHaveLength(0);
    expect(N.requestPermission).not.toHaveBeenCalled();
    expect(screen.queryByTestId('alerts-blocked')).not.toBeNull();
  });

  it('shows the blocked message after the user denies the prompt, enabling nothing', async () => {
    vi.useRealTimers();
    const N = installNotification('default', 'denied');
    renderApp();
    expect(screen.queryByTestId('alerts-blocked')).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByTestId('enable-alerts'));
    });
    expect(N.requestPermission).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('alerts-blocked')).toBeTruthy();
    expect(screen.queryByTestId('enable-alerts')).not.toBeNull();
  });

  it('sends nothing while alerts are not enabled', () => {
    installNotification('granted');
    renderApp({ alertsEnabled: false });
    addTask();
    advance(HOUR + 1000);
    expect(notifications).toHaveLength(0);
  });

  it('hides the alerts control when Notification is unsupported', () => {
    vi.stubGlobal('Notification', undefined);
    // `in` check must be false, so remove the property entirely.
    delete (globalThis as { Notification?: unknown }).Notification;
    renderApp();
    expect(screen.queryByTestId('enable-alerts')).toBeNull();
  });
});

describe('sound', () => {
  beforeEach(() => {
    delete (globalThis as { Notification?: unknown }).Notification;
  });

  it('calls unlock() in the toggle click and flips the switch', () => {
    renderApp();
    const toggle = screen.getByRole('switch', { name: /spooky sounds/i });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(sound.unlock).not.toHaveBeenCalled();
    fireEvent.click(toggle);
    expect(sound.unlock).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('plays once per transition when on', () => {
    renderApp({ soundEnabled: true });
    addTask();
    expect(sound.play).not.toHaveBeenCalled();

    advance(HOUR + 1000);
    expect(sound.play).toHaveBeenCalledTimes(1);
    expect(sound.play).toHaveBeenLastCalledWith('furious');

    advance(30 * 60_000);
    expect(sound.play).toHaveBeenCalledTimes(1);

    advance(3 * HOUR);
    expect(sound.play).toHaveBeenCalledTimes(2);
    expect(sound.play).toHaveBeenLastCalledWith('poltergeist');
  });

  it('plays nothing when off', () => {
    renderApp({ soundEnabled: false });
    addTask();
    advance(HOUR + 1000);
    advance(3 * HOUR);
    expect(sound.play).not.toHaveBeenCalled();
  });

  it('hides the toggle when Web Audio is unsupported', () => {
    sound.isSoundSupported.mockReturnValue(false);
    renderApp();
    expect(screen.queryByTestId('sound-toggle')).toBeNull();
  });
});
