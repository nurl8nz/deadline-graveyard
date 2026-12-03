import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { loadSettings, saveSettings, type Settings } from './settings';

export interface SettingsContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Omit<Settings, 'version'>>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({
  children,
  initial,
}: {
  children: ReactNode;
  initial?: Settings;
}) {
  const [settings, setSettings] = useState<Settings>(() => initial ?? loadSettings());

  const updateSettings = useCallback((patch: Partial<Omit<Settings, 'version'>>) => {
    setSettings((prev) => {
      const next: Settings = { ...prev, ...patch, version: 1 };
      saveSettings(next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}

/** Like useSettings but returns null outside a SettingsProvider. */
export function useOptionalSettings(): SettingsContextValue | null {
  return useContext(SettingsContext);
}
