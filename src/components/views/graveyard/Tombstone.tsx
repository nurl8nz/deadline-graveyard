import type { Tombstone as TombstoneData } from '../../../domain/types';

export interface TombstoneProps {
  tombstone: TombstoneData;
}

/** Local-time, human-readable completion date. */
function formatCompletedAt(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/** A single tombstone: title, course, completion date (Requirement 6.2). */
export function Tombstone({ tombstone }: TombstoneProps) {
  return (
    <li
      className="flex flex-col gap-1 rounded-t-[2rem] rounded-b-md border border-dg-border bg-dg-surface px-4 pb-4 pt-6 text-center"
      data-testid="tombstone"
      data-tombstone-id={tombstone.id}
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-dg-muted">
        R.I.P.
      </span>
      <h3 className="break-words text-base font-semibold text-dg-text">
        {tombstone.title}
      </h3>
      <p className="text-sm text-dg-muted">{tombstone.course}</p>
      <time
        className="text-xs text-dg-muted"
        dateTime={new Date(tombstone.completedAt).toISOString()}
      >
        {formatCompletedAt(tombstone.completedAt)}
      </time>
    </li>
  );
}
