import type { Tombstone as TombstoneData } from '../../../domain/types';
import { Tombstone } from './Tombstone';

export interface TombstoneListProps {
  tombstones: TombstoneData[];
}

/** Tombstones, most recently laid to rest first. */
export function TombstoneList({ tombstones }: TombstoneListProps) {
  const sorted = [...tombstones].sort((a, b) => b.completedAt - a.completedAt);

  return (
    <ul
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      data-testid="tombstone-list"
    >
      {sorted.map((tombstone) => (
        <Tombstone key={tombstone.id} tombstone={tombstone} />
      ))}
    </ul>
  );
}
