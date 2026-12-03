import type { Task } from './types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * Build five sample tasks spanning every anger state plus one
 * poltergeist (overdue), relative to `now`. Ids are unique per call.
 * Bypasses validateTaskInput on purpose: the overdue task has a past
 * deadline.
 */
export function buildDemoTasks(now: number): Task[] {
  const make = (
    title: string,
    course: string,
    deadlineOffset: number,
    createdOffset: number,
  ): Task => ({
    id: crypto.randomUUID(),
    title,
    course,
    createdAt: now + createdOffset,
    deadline: now + deadlineOffset,
  });

  return [
    make('Cursed Calculus Problem Set', 'MATH 201', 2 * HOUR, -DAY), // furious
    make('Haunted Chemistry Lab Report', 'CHEM 110', 10 * HOUR, -DAY), // angry
    make('Restless Essay on Ghostwriters', 'ENG 220', 2 * DAY, -DAY), // restless
    make('Calm Crypt Reading Notes', 'HIST 150', 5 * DAY, -DAY), // calm
    make('Phantom Physics Homework', 'PHYS 101', -HOUR, -3 * DAY), // poltergeist
  ];
}
