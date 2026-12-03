import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../state';
import { AppShell } from './AppShell';

function ics(summary: string, year: number): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `SUMMARY:${summary}`,
    `DTSTART:${year}0101T120000Z`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function upload(file: File) {
  const input = screen.getByTestId('import-file-input') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe('ImportDialog', () => {
  it('opens as a modal dialog and closes on Escape', async () => {
    render(<AppStateProvider><AppShell /></AppStateProvider>);
    await userEvent.click(screen.getByRole('button', { name: /import from calendar/i }));
    const dialog = screen.getByRole('dialog', { name: /import from calendar/i });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByTestId('import-dialog')).toBeNull();
  });

  it('shows empty message for only-past events', async () => {
    render(<AppStateProvider><AppShell /></AppStateProvider>);
    await userEvent.click(screen.getByTestId('open-import-dialog'));
    upload(new File([ics('Old', 2001)], 'a.ics', { type: 'text/calendar' }));
    expect(await screen.findByText('No upcoming events were found in this file.')).toBeTruthy();
  });

  it('previews, allows unchecking all, and imports checked events', async () => {
    render(<AppStateProvider><AppShell /></AppStateProvider>);
    await userEvent.click(screen.getByTestId('open-import-dialog'));
    upload(new File([ics('Future exam', 2999)], 'a.ics', { type: 'text/calendar' }));
    const box = await screen.findByRole('checkbox', { name: /Future exam/ });
    const summon = screen.getByRole('button', { name: /Summon 1 ghost/ }) as HTMLButtonElement;
    await userEvent.click(box);
    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Summon 0 ghosts/ }) as HTMLButtonElement).disabled).toBe(true),
    );
    await userEvent.click(box);
    await userEvent.click(summon);
    expect(screen.queryByTestId('import-dialog')).toBeNull();
    expect(screen.getByRole('status', { name: /1 active ghost/ })).toBeTruthy();
  });
});
