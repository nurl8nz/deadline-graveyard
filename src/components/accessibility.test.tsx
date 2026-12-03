import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../state';
import { STORAGE_KEY } from '../persistence';
import { AppShell } from './AppShell';
import { COLORS, TEXT_CONTRAST_PAIRS } from './tokens';

/** WCAG 2.1 relative luminance of a #rrggbb color. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function renderShell() {
  return render(
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>,
  );
}

function seedTask() {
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
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

describe('contrast of the token palette (Requirement 9.1)', () => {
  test('every declared text pair is at least 4.5:1', () => {
    expect(TEXT_CONTRAST_PAIRS.length).toBeGreaterThan(0);
    for (const [fg, bg, label] of TEXT_CONTRAST_PAIRS) {
      expect(contrast(fg, bg), label).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('primary and muted text meet 4.5:1 on the background and surface', () => {
    for (const fg of [COLORS.textPrimary, COLORS.textMuted]) {
      for (const bg of [COLORS.bg, COLORS.surface]) {
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test('the contrast helper reports known extremes', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#808080')).toBeLessThan(4.5);
  });
});

describe('accessible labels (Requirement 9.3)', () => {
  test('every button in the empty shell has a non-empty accessible name', () => {
    renderShell();
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button).toHaveAccessibleName(/\S/);
    }
  });

  test('the icon-only time travel toggle is labelled', () => {
    renderShell();
    expect(
      screen.getByRole('button', { name: /toggle time travel panel/i }),
    ).toBeInTheDocument();
  });

  test('ghost controls name the task they act on', () => {
    seedTask();
    renderShell();
    expect(screen.getByRole('button', { name: 'Lay to rest: Essay' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Banish: Essay' })).toBeInTheDocument();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName(/\S/);
    }
  });

  test('add-task form inputs are labelled', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByTestId('open-add-task-form'));
    const dialog = screen.getByRole('dialog', { name: /summon a ghost/i });
    expect(within(dialog).getByLabelText('Ghost name')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Haunted course')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Doom time')).toBeInTheDocument();
    expect(within(dialog).getByRole('group', { name: 'Doom date' })).toBeInTheDocument();
  });

  test('the time travel slider is labelled when the panel is open', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByTestId('time-travel-toggle'));
    expect(screen.getByRole('slider', { name: /warp time forward/i })).toBeInTheDocument();
  });
});

describe('keyboard operation (Requirement 9.5)', () => {
  test('Tab reaches the skip link, tabs, ghost controls, and floating buttons', async () => {
    const user = userEvent.setup();
    seedTask();
    renderShell();

    const expected = [
      /skip to content/i,
      /haunted house/i, // only the selected tab is in the tab order
      /lay to rest: essay/i,
      /banish: essay/i,
      /summon a ghost/i,
      /toggle time travel panel/i,
    ];
    const seen: Element[] = [];
    // Tab order is DOM order; the floating buttons come after main.
    for (let i = 0; i < expected.length + 2; i++) {
      await user.tab();
      seen.push(document.activeElement as Element);
    }
    const names = seen.map((el) => el.getAttribute('aria-label') ?? el.textContent ?? '');
    for (const pattern of expected) {
      expect(names.some((n) => pattern.test(n)), String(pattern)).toBe(true);
    }
  });

  test('Enter and Space activate the summon button, and Escape closes the form', async () => {
    const user = userEvent.setup();
    renderShell();
    const open = screen.getByTestId('open-add-task-form');
    open.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog', { name: /summon a ghost/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(open).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('dialog', { name: /summon a ghost/i })).toBeInTheDocument();
  });

  test('add-task form can be completed and submitted with the keyboard alone', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByTestId('open-add-task-form'));

    // Title input is auto-focused.
    await user.keyboard('Lab report');
    await user.tab();
    await user.keyboard('Chemistry');
    await user.tab();
    const dialog = screen.getByRole('dialog');
    const date = dialog.querySelector<HTMLInputElement>('input[type="date"]')!;
    const time = dialog.querySelector<HTMLInputElement>('input[type="time"]')!;
    expect(date).toHaveFocus();
    const future = new Date(Date.now() + 3 * 86_400_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    await user.type(
      date,
      `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}`,
    );
    await user.tab();
    expect(time).toHaveFocus();
    await user.type(time, '12:00');
    await user.tab(); // Never mind
    await user.tab(); // Summon ghost
    expect(screen.getByRole('button', { name: 'Summon ghost' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText(/1 active ghost/i)).toBeInTheDocument();
  });

  test('Lay to rest and Banish are operable by keyboard', async () => {
    const user = userEvent.setup();
    seedTask();
    renderShell();

    screen.getByRole('button', { name: 'Banish: Essay' }).focus();
    await user.keyboard('{Enter}');
    const alert = screen.getByRole('alertdialog');
    expect(alert).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByLabelText(/1 active ghost/i)).toBeInTheDocument();

    screen.getByRole('button', { name: 'Lay to rest: Essay' }).focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByLabelText(/0 active ghosts/i)).toBeInTheDocument();
  });

  test('Shift+T and the toggle button open the time travel panel and its controls are focusable', async () => {
    const user = userEvent.setup();
    renderShell();
    await user.keyboard('{Shift>}T{/Shift}');
    const panel = screen.getByTestId('time-travel-panel');
    const slider = within(panel).getByRole('slider');
    slider.focus();
    expect(slider).toHaveFocus();
    // jsdom has no native range key handling, so simulate the resulting change.
    fireEvent.change(slider, { target: { value: '1' } });
    expect(screen.getByTestId('time-travel-label')).not.toHaveTextContent('Real time');
    within(panel).getByRole('button', { name: /back to the present/i }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('time-travel-label')).toHaveTextContent('Real time');
    expect(within(panel).getByRole('button', { name: /summon demo ghosts/i })).toBeInTheDocument();
  });
});
