export interface EmptyStateProps {
  /** Open the AddTaskForm (wired to AppShell's addFormOpen mechanism). */
  onSummon(): void;
}

/**
 * Empty haunted house (Requirement 4.5/4.6): friendly spooky message
 * plus a call-to-action that opens the add-task form. No active
 * ghosts or poltergeists exist when this renders.
 */
export function EmptyState({ onSummon }: EmptyStateProps) {
  return (
    <div
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-lg border border-dg-border bg-dg-surface/95 px-4 py-12 text-center"
      data-testid="empty-state"
    >
      {/* Wispy static silhouette — decorative, no motion. */}
      <svg
        viewBox="0 0 100 124"
        width="96"
        height="119"
        aria-hidden="true"
        className="opacity-40"
      >
        <path
          d="M20 60 C20 28 33 10 50 10 C67 10 80 28 80 60 L80 102 C75 96 70 96 65 102 C60 108 55 108 50 102 C45 96 40 96 35 102 C30 108 25 108 20 102 Z"
          fill="#e8e8f0"
          fillOpacity="0.15"
          stroke="#b6c2e2"
          strokeWidth="2"
        />
        <ellipse cx="38" cy="48" rx="6" ry="8" fill="#0b0a12" />
        <ellipse cx="62" cy="48" rx="6" ry="8" fill="#0b0a12" />
      </svg>

      <h2 className="font-display text-3xl tracking-wide text-dg-text">Eerily quiet in here…</h2>
      <p className="max-w-sm text-sm text-dg-muted">
        No ghosts, no deadlines, no screams. Summon your first ghost and give it a date to haunt.
      </p>

      <button
        type="button"
        onClick={onSummon}
        aria-haspopup="dialog"
        className="min-h-11 rounded-md bg-dg-accent/20 px-5 py-2.5 text-sm font-semibold text-dg-accent underline decoration-dg-accent decoration-2 underline-offset-4 transition-colors hover:bg-dg-accent/[0.22] focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
        data-testid="empty-state-cta"
      >
        Summon your first ghost
      </button>
    </div>
  );
}
