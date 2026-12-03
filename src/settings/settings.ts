/** User settings: model, (de)serialization and localStorage helpers. */

export const SETTINGS_KEY = 'deadline-graveyard.settings.v1';

export interface Settings {
  version: 1;
  alertsEnabled: boolean;
  soundEnabled: boolean;
  onboardingCompleted: boolean;
}

export const defaultSettings: Settings = {
  version: 1,
  alertsEnabled: false,
  soundEnabled: false,
  onboardingCompleted: false,
};

export function serializeSettings(s: Settings): string {
  return JSON.stringify(s);
}

/** Never throws; invalid or missing fields fall back to defaults. */
export function deserializeSettings(raw: string | null | undefined): Settings {
  if (typeof raw !== 'string') return { ...defaultSettings };
  try {
    const p: unknown = JSON.parse(raw);
    if (typeof p !== 'object' || p === null || Array.isArray(p)) {
      return { ...defaultSettings };
    }
    const o = p as Record<string, unknown>;
    const b = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
    return {
      version: 1,
      alertsEnabled: b(o.alertsEnabled, defaultSettings.alertsEnabled),
      soundEnabled: b(o.soundEnabled, defaultSettings.soundEnabled),
      onboardingCompleted: b(o.onboardingCompleted, defaultSettings.onboardingCompleted),
    };
  } catch {
    return { ...defaultSettings };
  }
}

export function loadSettings(): Settings {
  try {
    return deserializeSettings(localStorage.getItem(SETTINGS_KEY));
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, serializeSettings(s));
  } catch {
    // Ignore storage failures; settings stay in memory for the session.
  }
}
