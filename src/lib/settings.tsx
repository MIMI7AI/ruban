import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSettings, saveSetting } from './db';
import { configureFeedback } from './sound';
import { DEFAULT_SETTINGS, type Settings } from './types';

type Ctx = {
  settings: Settings;
  ready: boolean;
  set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
};
const SettingsContext = createContext<Ctx>({ settings: DEFAULT_SETTINGS, ready: false, set: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings).catch(() => {}).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    configureFeedback({ sound: settings.sound, haptics: settings.haptics, bell: settings.bell });
  }, [settings.sound, settings.haptics, settings.bell]);

  const set = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => {
    setSettings((s) => ({ ...s, [k]: v }));
    saveSetting(k, v).catch(() => {});
  }, []);

  return <SettingsContext.Provider value={{ settings, ready, set }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
