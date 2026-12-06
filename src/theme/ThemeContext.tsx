import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ColorPalette, ThemePresetId, buildColorPalette } from './colors';
import { typography } from './typography';

interface StoredThemePrefs {
  isDark: boolean;
  presetId: ThemePresetId;
  autoTimeSync: boolean;
  softEffects: boolean;
}

interface ThemeContextType {
  isDark: boolean;
  presetId: ThemePresetId;
  autoTimeSync: boolean;
  softEffects: boolean;
  colors: ColorPalette;
  typography: typeof typography;
  toggleTheme: () => void;
  setPresetId: (id: ThemePresetId) => void;
  setAutoTimeSync: (enabled: boolean) => void;
  setSoftEffects: (enabled: boolean) => void;
  resetThemeDefaults: () => void;
}

const THEME_STORAGE_KEY = '@nafsi/theme_prefs_v1';

const DEFAULT_PREFS: StoredThemePrefs = {
  isDark: true,
  presetId: 'royal-gold',
  autoTimeSync: true,
  softEffects: true,
};

function getTimeSyncedIsDark(now: Date = new Date()): boolean {
  const hr = now.getHours();
  return hr < 6 || hr >= 18;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<StoredThemePrefs>(DEFAULT_PREFS);

  useEffect(() => {
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as Partial<StoredThemePrefs>;
        const autoSync =
          typeof parsed.autoTimeSync === 'boolean' ? parsed.autoTimeSync : DEFAULT_PREFS.autoTimeSync;
        setPrefs({
          isDark: autoSync
            ? getTimeSyncedIsDark()
            : typeof parsed.isDark === 'boolean'
              ? parsed.isDark
              : DEFAULT_PREFS.isDark,
          presetId: parsed.presetId ?? DEFAULT_PREFS.presetId,
          autoTimeSync: autoSync,
          softEffects:
            typeof parsed.softEffects === 'boolean'
              ? parsed.softEffects
              : DEFAULT_PREFS.softEffects,
        });
      } catch {
        // استمرار سلس بالثيم الافتراضي
      }
    })();
  }, []);

  const persistPrefs = (next: StoredThemePrefs): void => {
    setPrefs(next);
    void AsyncStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
  };

  const toggleTheme = (): void => {
    persistPrefs({ ...prefs, isDark: !prefs.isDark, autoTimeSync: false });
  };

  const setPresetId = (presetId: ThemePresetId): void => {
    persistPrefs({ ...prefs, presetId });
  };

  const setAutoTimeSync = (enabled: boolean): void => {
    persistPrefs({
      ...prefs,
      autoTimeSync: enabled,
      isDark: enabled ? getTimeSyncedIsDark() : prefs.isDark,
    });
  };

  const setSoftEffects = (enabled: boolean): void => {
    persistPrefs({ ...prefs, softEffects: enabled });
  };

  const resetThemeDefaults = (): void => {
    persistPrefs(DEFAULT_PREFS);
  };

  const value: ThemeContextType = {
    isDark: prefs.isDark,
    presetId: prefs.presetId,
    autoTimeSync: prefs.autoTimeSync,
    softEffects: prefs.softEffects,
    colors: buildColorPalette(prefs.presetId, prefs.isDark),
    typography,
    toggleTheme,
    setPresetId,
    setAutoTimeSync,
    setSoftEffects,
    resetThemeDefaults,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
