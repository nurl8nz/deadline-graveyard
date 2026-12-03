import { useTombstones } from '../../state';
import { GraveyardScene, TombstoneList } from './graveyard';

/**
 * Graveyard view (Requirements 6.2, 6.3): one engraved SVG tombstone per
 * laid-to-rest task (title, course, completion date), set in a night
 * scene with grass and drifting fog.
 */
export function GraveyardView() {
  const tombstones = useTombstones();
  return (
    <div
      className="relative flex flex-col gap-6 overflow-hidden pb-28"
      data-testid="graveyard-view"
    >
      <header className="flex flex-col gap-1">
        <h2 className="font-display text-3xl tracking-wide text-dg-text">
          The Graveyard
        </h2>
        <p className="text-sm text-dg-muted">
          {tombstones.length > 0
            ? 'Here lie the deadlines you laid to rest.'
            : 'Not a soul rests here yet. Lay a ghost to rest and it earns a headstone.'}
        </p>
      </header>
      {tombstones.length > 0 && <TombstoneList tombstones={tombstones} />}
      <GraveyardScene />
    </div>
  );
}
