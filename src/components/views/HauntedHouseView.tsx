import { useGhosts } from '../../state';
import { EmptyState, GhostList } from './house';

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
    <div className="flex flex-col gap-6" data-testid="haunted-house-view">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-dg-text">
          The Haunted House
        </h2>
        <p className="text-sm text-dg-muted">
          {ghosts.length > 0
            ? 'Every ghost below is a deadline. Calm ones drift; furious ones glow. Overdue ones turn poltergeist.'
            : 'No ghosts haunt this house yet.'}
        </p>
      </header>

      {ghosts.length > 0 ? <GhostList /> : <EmptyState onSummon={onSummon} />}
    </div>
  );
}
