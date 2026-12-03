import { useGhosts } from '../../state';
import { EmptyState, GhostList } from './house';
import { HauntedScene } from './house/HauntedScene';

export interface HauntedHouseViewProps {
  /**
   * Open the shared AddTaskForm (AppShell's addFormOpen mechanism).
   * Used by the EmptyState CTA (Requirement 4.6).
   */
  onSummon(): void;
}

/**
 * Haunted House view (Requirement 4.1): lists every active ghost
 * (including poltergeists) as animated ghosts whose scale, color, and
 * animation speed map from anger via ghostStyleFor (4.2–4.4), derived
 * live against the Virtual Clock. When no active ghosts or
 * poltergeists remain, shows the EmptyState with a spooky message and
 * a CTA that opens the add-task form (4.5, 4.6).
 */
export function HauntedHouseView({ onSummon }: HauntedHouseViewProps) {
  const ghosts = useGhosts();

  return (
    <div
      className="relative isolate flex flex-col gap-6 overflow-hidden rounded-2xl p-3 sm:p-6"
      data-testid="haunted-house-view"
    >
      <HauntedScene />
      <header className="flex flex-col gap-1 rounded-lg border border-dg-border bg-dg-surface/95 p-3 sm:p-4">
        <h2 className="font-display text-3xl tracking-wide text-dg-text">
          The Haunted House
        </h2>
        <p className="text-sm text-dg-muted">
          {ghosts.length > 0
            ? 'Every ghost is a deadline. The angrier it glows, the closer it is. Overdue ones turn poltergeist.'
            : 'No ghosts haunt this house. Yet.'}
        </p>
      </header>

      {ghosts.length > 0 ? <GhostList /> : <EmptyState onSummon={onSummon} />}
    </div>
  );
}
