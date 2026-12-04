import { useMemo, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAppClock, useGhosts, useTombstones } from '../../state';
import {
  computeLaidToRestCount,
  computeStreak,
  mostHauntedCourse,
} from '../../domain/stats';

interface StatCardProps {
  testId: string;
  label: string;
  children: ReactNode;
  note: string;
}

function StatCard({ testId, label, children, note }: StatCardProps) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.section
      aria-label={label}
      data-testid={testId}
      className="flex flex-col gap-2 rounded-lg border border-dg-border bg-dg-surface p-5"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.3 }}
    >
      <h3 className="text-sm font-semibold uppercase tracking-wide text-dg-muted">
        {label}
      </h3>
      <div className="text-dg-text">{children}</div>
      <p className="text-sm text-dg-muted">{note}</p>
    </motion.section>
  );
}

/** Requirement 7.1: number of tasks laid to rest. */
export function LaidToRestCount({ count }: { count: number }) {
  return (
    <StatCard
      testId="laid-to-rest-count"
      label="Laid to rest"
      note={count === 0 ? 'No spirits at peace yet.' : 'Spirits resting in peace.'}
    >
      <p className="text-4xl font-bold" data-testid="laid-to-rest-value">
        {count}
      </p>
    </StatCard>
  );
}

/** Requirement 7.2/7.3: consecutive days with a completion. */
export function StreakCard({ streak }: { streak: number }) {
  return (
    <StatCard
      testId="streak-card"
      label="Streak"
      note={
        streak === 0
          ? 'The streak is dead. Lay one to rest today.'
          : 'Days in a row of laying ghosts to rest.'
      }
    >
      <p className="text-4xl font-bold" data-testid="streak-value">
        {streak} {streak === 1 ? 'day' : 'days'}
      </p>
    </StatCard>
  );
}

/** Requirement 7.4/7.5: course with the most active ghosts, or a message. */
export function MostHauntedCourseCard({ course }: { course: string | null }) {
  return (
    <StatCard
      testId="most-haunted-card"
      label="Most haunted course"
      note={course === null ? 'Not a single ghost lurks.' : 'The most ghosts lurk here.'}
    >
      {course === null ? (
        <p className="text-xl font-semibold" data-testid="most-haunted-empty">
          No haunted course
        </p>
      ) : (
        <p className="break-words text-xl font-semibold" data-testid="most-haunted-value">
          {course}
        </p>
      )}
    </StatCard>
  );
}

/**
 * Stats view (Requirements 7.1–7.5). "Now" comes from the app's clock so
 * time travel affects the streak.
 */
export function StatsView() {
  const tombstones = useTombstones();
  const ghosts = useGhosts();
  const clock = useAppClock();
  const now = clock.now();

  const laidToRest = computeLaidToRestCount(tombstones);
  const streak = computeStreak(tombstones, now);
  const course = useMemo(
    () =>
      mostHauntedCourse(
        ghosts.map((g) => g.task),
        now,
      ),
    [ghosts, now],
  );

  return (
    <div className="flex flex-col gap-6" data-testid="stats-view">
      <header className="flex flex-col gap-1">
        <h2 className="font-display text-3xl tracking-wide text-dg-text">
          Ghost Ledger
        </h2>
        <p className="text-sm text-dg-muted">Your hauntings, by the numbers.</p>
      </header>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <LaidToRestCount count={laidToRest} />
        <StreakCard streak={streak} />
        <MostHauntedCourseCard course={course} />
      </div>
    </div>
  );
}
