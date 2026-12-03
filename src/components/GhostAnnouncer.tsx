import { useEffect, useRef, useState } from 'react';
import { useGhosts } from '../state';
import { announceEscalations, type AnnounceInput } from './ghostAnnouncements';

/**
 * Visually hidden polite live region that announces when a ghost becomes
 * more urgent (restless, angry, furious, poltergeist). Mounted once at the
 * app shell so it works from every view. Always rendered so assistive tech
 * registers the region before the first message.
 */
export function GhostAnnouncer() {
  const ghosts = useGhosts();
  const previous = useRef<Map<string, AnnounceInput> | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const snapshot: AnnounceInput[] = ghosts.map((g) => ({
      id: g.task.id,
      title: g.task.title,
      state: g.state,
      poltergeist: g.poltergeist,
    }));
    const before = previous.current;
    previous.current = new Map(snapshot.map((s) => [s.id, s]));
    if (before === null) return; // first snapshot: nothing changed yet
    const next = announceEscalations(before, snapshot);
    if (next !== '') setMessage(next);
  }, [ghosts]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
      data-testid="ghost-announcer"
    >
      {message}
    </div>
  );
}
