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
      className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] justify-items-center gap-x-4 gap-y-8"
      data-testid="tombstone-list"
    >
      {sorted.map((tombstone) => (
        <Tombstone key={tombstone.id} tombstone={tombstone} />
      ))}
    </ul>
  );
}
