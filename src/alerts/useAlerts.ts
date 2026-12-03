/** Wires notifications (real clock) and sounds (virtual clock). Requirements 14.3, 14.4, 14.9, 15.3-15.5. */
import { useEffect, useRef } from 'react';
import { RealClock } from '../clock/RealClock';
import { DEFAULT_TICK_MS } from '../clock/types';
import { useAppClock, useGhosts, useTasks, useUndo } from '../state';
import { useOptionalSettings } from '../settings';
import { play } from '../sound/soundEngine';
import { emptyTracker, observeAlerts, type TrackerState } from './alertTracker';
import { currentPermission, isNotificationSupported, show } from './notifier';
import { planNotifications } from './notificationPlan';

const realClock = new RealClock();

export function useAlerts(): void {
  const tasks = useTasks();
  const clock = useAppClock();
  const { pendingUndo } = useUndo();
  // ghosts is recomputed whenever the virtual now() ticks; use it as the trigger.
  const ghosts = useGhosts();
  const settings = useOptionalSettings()?.settings;

  const alertsEnabled = settings?.alertsEnabled ?? false;
  const soundEnabled = settings?.soundEnabled ?? false;

  const alertsRef = useRef(alertsEnabled);
  alertsRef.current = alertsEnabled;
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  // Notifications: real time only, so Time Travel never notifies.
  const notifyTracker = useRef<TrackerState>(emptyTracker);
  useEffect(() => {
    const tick = () => {
      const r = observeAlerts(notifyTracker.current, tasksRef.current, realClock.now());
      notifyTracker.current = r.next;
      if (r.events.length === 0) return;
      const specs = planNotifications(r.events, {
        supported: isNotificationSupported(),
        permission: currentPermission(),
        alertsEnabled: alertsRef.current,
      });
      specs.forEach(show);
    };
    tick();
    const id = setInterval(tick, DEFAULT_TICK_MS);
    return () => clearInterval(id);
  }, [tasks]);

  // Sounds: virtual clock; observe always so enabling does not replay old transitions.
  const soundTracker = useRef<TrackerState>(emptyTracker);
  useEffect(() => {
    const r = observeAlerts(soundTracker.current, tasks, clock.now());
    soundTracker.current = r.next;
    if (!soundEnabled || r.events.length === 0) return;
    // Poltergeist takes precedence if both occur in one observation.
    play(r.events.some((e) => e.kind === 'poltergeist') ? 'poltergeist' : 'furious');
  }, [tasks, ghosts, clock, soundEnabled]);

  // laidToRest after a successful lay-to-rest.
  const lastUndoId = useRef<string | null>(null);
  useEffect(() => {
    if (!pendingUndo || pendingUndo.id === lastUndoId.current) return;
    lastUndoId.current = pendingUndo.id;
    if (pendingUndo.kind === 'layToRest' && soundEnabled) play('laidToRest');
  }, [pendingUndo, soundEnabled]);
}
