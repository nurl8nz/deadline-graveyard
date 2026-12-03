import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BanishConfirmDialog } from './BanishConfirmDialog';

function Harness({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Banish trigger</button>
      {open && (
        <BanishConfirmDialog
          taskTitle="Essay"
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            onConfirm();
          }}
        />
      )}
    </>
  );
}

test('dialog is labeled, focuses inside, traps Tab, and Escape cancels returning focus', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  render(<Harness onConfirm={onConfirm} />);
  const trigger = screen.getByText('Banish trigger');
  await user.click(trigger);

  const dialog = screen.getByRole('alertdialog', { name: /banish this ghost/i });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(dialog).toHaveAccessibleDescription(/essay/i);
  expect(dialog.contains(document.activeElement)).toBe(true);

  for (let i = 0; i < 5; i++) {
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
  }

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(onConfirm).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
});

test('confirm calls onConfirm', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  render(<Harness onConfirm={onConfirm} />);
  await user.click(screen.getByText('Banish trigger'));
  await user.click(screen.getByTestId('banish-confirm'));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('alertdialog')).toBeNull();
});
