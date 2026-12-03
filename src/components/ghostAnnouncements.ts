import type { AngerState } from '../domain/angerState';

/** The slice of a ghost view needed to detect urgency changes. */
export interface AnnounceInput {
  id: string;
  title: string;
  state: AngerState;
  poltergeist: boolean;
}

const RANK: Record<AngerState, number> = { calm: 0, restless: 1, angry: 2, furious: 3 };

/** Ghost level: poltergeist outranks every anger state. */
function level(g: { state: AngerState; poltergeist: boolean }): number {
  return g.poltergeist ? 4 : RANK[g.state];
}

function describe(g: AnnounceInput): string {
  return g.poltergeist ? 'a poltergeist' : g.state;
}

/** Past this many changes in one tick, a single summary is read instead. */
export const MAX_NAMED_CHANGES = 3;

/**
 * Builds the screen-reader message for ghosts that became MORE urgent
 * between two snapshots. Ghosts missing from `prev` (new or just loaded) and
 * de-escalations (time travel back, undo) are not announced. Returns ''
 * when nothing escalated.
 */
export function announceEscalations(
  prev: ReadonlyMap<string, AnnounceInput>,
  next: readonly AnnounceInput[],
): string {
  const changes = next.filter((g) => {
    const before = prev.get(g.id);
    return before !== undefined && level(g) > level(before);
  });
  if (changes.length === 0) return '';
  if (changes.length > MAX_NAMED_CHANGES) {
    return `${changes.length} ghosts grew angrier.`;
  }
  return changes.map((g) => `${g.title} is now ${describe(g)}.`).join(' ');
}
