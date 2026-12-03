import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MockClock } from '../clock/MockClock';
import { AppStateProvider, useGhosts } from '../state';
import { AddTaskForm } from './AddTaskForm';

const NOW = new Date(2030, 0, 15, 12, 0).getTime();

function GhostCount() {
  const ghosts = useGhosts();
  return (
    <ul data-testid="ghosts">
      {ghosts.map((g) => (
        <li key={g.task.id}>{g.task.title}</li>
      ))}
    </ul>
  );
}

function setup() {
  const clock = new MockClock(NOW);
  const onClose = vi.fn();
  render(
    <AppStateProvider clock={clock}>
      <AddTaskForm onClose={onClose} />
      <GhostCount />
    </AppStateProvider>,
  );
  return { onClose, user: userEvent.setup() };
}

function fill(opts: { title?: string; course?: string; date?: string; time?: string }) {
  if (opts.title !== undefined)
    fireEvent.change(screen.getByLabelText('Ghost name'), { target: { value: opts.title } });
  if (opts.course !== undefined)
    fireEvent.change(screen.getByLabelText('Haunted course'), { target: { value: opts.course } });
  if (opts.date !== undefined)
    fireEvent.change(document.querySelector('input[type="date"]') as HTMLInputElement, { target: { value: opts.date } });
  if (opts.time !== undefined)
    fireEvent.change(screen.getByLabelText('Doom time'), { target: { value: opts.time } });
}

describe('AddTaskForm component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('valid submission adds a ghost and closes', async () => {
    const { onClose, user } = setup();
    fill({ title: 'Essay', course: 'ENG-101', date: '2030-01-20', time: '10:00' });
    await user.click(screen.getByRole('button', { name: /summon ghost/i }));

    expect(screen.getByTestId('ghosts').children).toHaveLength(1);
    expect(screen.getByText('Essay', { selector: 'li' })).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('empty title shows an error and does not add a ghost', async () => {
    const { onClose, user } = setup();
    fill({ title: '   ', course: 'ENG-101', date: '2030-01-20', time: '10:00' });
    await user.click(screen.getByRole('button', { name: /summon ghost/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/enter a title/i);
    expect(screen.getByLabelText('Ghost name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('ghosts').children).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
    // Entered values are preserved.
    expect(screen.getByLabelText('Haunted course')).toHaveValue('ENG-101');
  });

  it('past deadline (per MockClock) shows an error and state is unchanged', async () => {
    const { onClose, user } = setup();
    fill({ title: 'Essay', course: 'ENG-101', date: '2030-01-10', time: '10:00' });
    await user.click(screen.getByRole('button', { name: /summon ghost/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/already dead/i);
    expect(screen.getByTestId('ghosts').children).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Ghost name')).toHaveValue('Essay');
  });
});
