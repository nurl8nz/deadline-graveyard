import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../state';
import { AppShell } from './AppShell';
import { MAX_ICS_BYTES } from './ImportDialog';

function ics(events: Array<[string, number]>): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    ...events.flatMap(([s, y]) => [
      'BEGIN:VEVENT',
      `SUMMARY:${s}`,
      `DTSTART:${y}0101T120000Z`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ].join('\r\n');
}

function upload(file: File) {
  fireEvent.change(screen.getByTestId('import-file-input'), { target: { files: [file] } });
}

const file = (events: Array<[string, number]>) =>
  new File([ics(events)], 'a.ics', { type: 'text/calendar' });

async function openDialog() {
  render(<AppStateProvider><AppShell /></AppStateProvider>);
  await userEvent.click(screen.getByTestId('open-import-dialog'));
}

const THREE: Array<[string, number]> = [['Alpha', 2999], ['Beta', 2998], ['Gamma', 2997]];

describe('Import flow (Requirements 13.10-13.13)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('preview shows every event checked', async () => {
    await openDialog();
    upload(file(THREE));
    await screen.findByRole('checkbox', { name: /Alpha/ });
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes).toHaveLength(3);
    expect(boxes.every((b) => b.checked)).toBe(true);
    expect(screen.getByRole('button', { name: /Summon 3 ghosts/ })).toBeTruthy();
  });

  it('confirming after unchecking one creates only the checked tasks', async () => {
    await openDialog();
    upload(file(THREE));
    await userEvent.click(await screen.findByRole('checkbox', { name: /Beta/ }));
    await userEvent.click(screen.getByRole('button', { name: /Summon 2 ghosts/ }));
    expect(screen.queryByTestId('import-dialog')).toBeNull();
    expect(screen.getByRole('status', { name: /2 active ghosts/ })).toBeTruthy();
    expect(screen.queryByText('Beta')).toBeNull();
  });

  it('Cancel creates no tasks', async () => {
    await openDialog();
    upload(file(THREE));
    await screen.findByRole('checkbox', { name: /Alpha/ });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('import-dialog')).toBeNull();
    expect(screen.getByRole('status', { name: /0 active ghosts/ })).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
  });

  it('all-duplicate file shows the empty message', async () => {
    await openDialog();
    upload(file([['Alpha', 2999]]));
    await userEvent.click(await screen.findByRole('button', { name: /Summon 1 ghost/ }));
    await userEvent.click(screen.getByTestId('open-import-dialog'));
    upload(file([['Alpha', 2999]]));
    expect(await screen.findByTestId('import-empty')).toBeTruthy();
  });

  it('all-past file shows the empty message', async () => {
    await openDialog();
    upload(file([['Old', 2001], ['Older', 2000]]));
    expect(await screen.findByTestId('import-empty')).toBeTruthy();
  });

  it('oversized file shows an inline error', async () => {
    await openDialog();
    const big = new File([new Uint8Array(MAX_ICS_BYTES + 1)], 'big.ics');
    upload(big);
    expect((await screen.findByTestId('import-error')).textContent).toMatch(/too large/i);
  });

  it('unreadable file shows an inline error', async () => {
    await openDialog();
    const bad = new File(['x'], 'bad.ics');
    bad.text = () => Promise.reject(new Error('read failed'));
    upload(bad);
    expect((await screen.findByTestId('import-error')).textContent).toMatch(/could not be read/i);
  });
});
