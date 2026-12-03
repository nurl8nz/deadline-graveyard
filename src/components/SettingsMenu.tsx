import { useRef, useState } from 'react';
import { useOptionalSettings } from '../settings';
import { currentPermission, isNotificationSupported, requestPermission } from '../alerts/notifier';
import { isSoundSupported, unlock } from '../sound/soundEngine';

const BUTTON_CLASS =
  'inline-flex min-h-11 items-center rounded-md border border-dg-border px-3 py-1.5 text-sm font-medium text-dg-text transition-colors hover:bg-dg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent';

export const ALERTS_BLOCKED_MESSAGE =
  'Alerts are blocked. Allow notifications for this site in your browser settings.';

/**
 * Settings controls shown in the header: "Enable ghost alerts" and the
 * "Spooky sounds" switch. Renders nothing outside a SettingsProvider.
 * Permission is only ever requested from the click handler.
 */
export function SettingsMenu() {
  const settingsCtx = useOptionalSettings();
  const [denied, setDenied] = useState<boolean>(
    () => isNotificationSupported() && currentPermission() === 'denied',
  );

  const groupRef = useRef<HTMLDivElement>(null);
  const soundRef = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState('');

  if (!settingsCtx) return null;
  const { settings, updateSettings } = settingsCtx;

  const showAlerts = isNotificationSupported() && !settings.alertsEnabled;
  const showSound = isSoundSupported();
  if (!showAlerts && !showSound) return null;

  const onEnableAlerts = async () => {
    const result = await requestPermission();
    if (result === 'granted') {
      setDenied(false);
      updateSettings({ alertsEnabled: true });
      setAnnouncement('Ghost alerts enabled.');
      // The button unmounts once alerts are on; keep keyboard focus in the group.
      setTimeout(() => (soundRef.current ?? groupRef.current)?.focus(), 0);
    } else if (result === 'denied') {
      setDenied(true);
    }
  };

  const onToggleSound = () => {
    unlock();
    updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  return (
    <div
      ref={groupRef}
      tabIndex={-1}
      role="group"
      aria-label="Settings"
      data-testid="settings-menu"
      className="flex basis-full flex-wrap items-center gap-2 focus:outline-none md:basis-auto"
    >
      <span role="status" className="sr-only">
        {announcement}
      </span>
      {showAlerts && (
        <>
          <button type="button" onClick={onEnableAlerts} className={BUTTON_CLASS} data-testid="enable-alerts">
            Enable ghost alerts
          </button>
          {denied && (
            <p role="status" className="text-sm text-dg-muted" data-testid="alerts-blocked">
              {ALERTS_BLOCKED_MESSAGE}
            </p>
          )}
        </>
      )}
      {showSound && (
        <button
          ref={soundRef}
          type="button"
          role="switch"
          aria-checked={settings.soundEnabled}
          onClick={onToggleSound}
          className={BUTTON_CLASS}
          data-testid="sound-toggle"
        >
          Spooky sounds
          <span aria-hidden="true" className="ml-2 text-dg-muted">
            {settings.soundEnabled ? 'On' : 'Off'}
          </span>
        </button>
      )}
    </div>
  );
}
