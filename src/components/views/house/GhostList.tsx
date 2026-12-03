import { AnimatePresence } from 'framer-motion';
import { useGhosts } from '../../../state';
import { Ghost } from './Ghost';
import { PoltergeistHouseShake, PoltergeistShake } from './PoltergeistShake';

/**
 * The roster of active ghosts (Requirement 4.1): every active task is
 * rendered as a Ghost, most urgent first. Ghosts read anger/state via
 * the memoized selectors in the state layer (useGhosts), which are
 * computed against the Virtual Clock — so anger updates live as time
 * passes or the time-travel offset changes.
 *
 * Poltergeists (Requirement 5): every ghost is wrapped in
 * <PoltergeistShake>, which is inert for non-poltergeists — wrapping
 * all ghosts keeps the AnimatePresence subtree shape stable, so a
 * ghost crossing its deadline animates into its poltergeist visual
 * instead of remounting. For poltergeists the wrapper adds the tense
 * jitter + red aura (or the static OVERDUE border/badge under reduced
 * motion), and the roster sits in <PoltergeistHouseShake>, which
 * gently shakes the container while any poltergeist is active. Both
 * are keyed off the *current* derived ghost views, so laying a
 * poltergeist to rest stops the house shake immediately and the
 * per-ghost animation unmounts with its ghost (no leaking loops).
 */
export function GhostList() {
  const ghosts = useGhosts();

  const sorted = [...ghosts].sort((a, b) => a.remainingMs - b.remainingMs);
  const hasPoltergeist = sorted.some((ghost) => ghost.poltergeist);

  return (
    <PoltergeistHouseShake active={hasPoltergeist}>
      <div
        // 15rem = ghost article (13.25rem, fits the 1.6x ghost) + the
        // 0.75rem padding of PoltergeistShake on each side, so no cell is
        // ever narrower than its content and ghosts cannot overlap.
        className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] justify-items-center gap-x-4 gap-y-8"
        data-testid="ghost-list"
      >
        <AnimatePresence>
          {sorted.map((ghost) => (
            <PoltergeistShake key={ghost.task.id} ghost={ghost}>
              <Ghost ghost={ghost} />
            </PoltergeistShake>
          ))}
        </AnimatePresence>
      </div>
    </PoltergeistHouseShake>
  );
}
