import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { OnboardingOverlay } from './OnboardingOverlay';
import { SettingsProvider, SETTINGS_KEY } from '../settings';
import { useState } from 'react';

function Harness() {
  const [n] = useState(0);
  return (
    <SettingsProvider>
      <button>Outside trigger {n}</button>
      <OnboardingOverlay />
    </SettingsProvider>
  );
}

function stored() {
  const raw = localStorage.getItem(SETTINGS_KEY);
  return raw ? JSON.parse(raw) : null;
}

describe('OnboardingOverlay (Requirements 17.1-17.6)', () => {
  beforeEach(() => localStorage.clear());

  test('appears on first run as a labeled modal dialog', () => {
    render(<Harness />);
    const dialog = screen.getByRole('dialog', { name: /meet your ghosts/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
  });

  test('Next goes through three steps in order, then completes and persists', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.getByTestId('onboarding-step-0')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: /watch them simmer/i })).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: /lay them to rest/i })).toBeInTheDocument();
    expect(stored()?.onboardingCompleted).not.toBe(true);
    await user.click(screen.getByRole('button', { name: /start haunting/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(stored().onboardingCompleted).toBe(true);
  });

  test('Skip dismisses and persists completion', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(stored().onboardingCompleted).toBe(true);
  });

  test('Escape dismisses and persists completion', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(stored().onboardingCompleted).toBe(true);
  });

  test('is not shown when already completed', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, alertsEnabled: false, onboardingCompleted: true }),
    );
    render(<Harness />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('traps focus inside and restores it on close', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<div />);
    rerender(<div />);
    const trigger = document.createElement('button');
    trigger.textContent = 'Opener';
    document.body.appendChild(trigger);
    trigger.focus();
    render(<Harness />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
