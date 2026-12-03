import { useTombstones } from '../../state';
import { TombstoneList } from './graveyard';

/**
 * Graveyard view (Requirements 6.2, 6.3): one tombstone per laid-to-rest
 * task, showing title, course, and completion date. Heavy visual polish
 * lands in task 18.2.
 */
export function GraveyardView() {
  const tombstones = useTombstones();

  return (
    <div className="flex flex-col gap-6" data-testid="graveyard-view">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-dg-text">
          The Graveyard
        </h2>
        <p className="text-sm text-dg-muted">
          {tombstones.length > 0
            ? 'Here lie the deadlines you laid to rest.'
            : 'The graveyard is quiet. Lay a ghost to rest and it will rest here.'}
        </p>
      </header>

      {tombstones.length > 0 && <TombstoneList tombstones={tombstones} />}
    </div>
  );
}
