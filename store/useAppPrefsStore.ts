import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { NAFSI_DARK_PALETTE, NAFSI_LIGHT_PALETTE, NAFSI_THEME_PRESETS, type AppThemeId } from '@/constants/themePalettes';
import { getRecommendedDefaultGraphicsQuality } from '@/lib/deviceCapability';
import { useQuranStore } from '@/store/useQuranStore';
import type { HighLatitudeRulePreset } from '@/types/phase2';
import type { AppPrefsState, ManualPrayerOffsets, MuezzinChoice, NafilahRemindersMap } from '@/types/settings';

export type { MuezzinChoice, AppPrefsState };

const DEFAULT_OFFSETS: ManualPrayerOffsets = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
const DEFAULT_NAFILAH: NafilahRemindersMap = {
  duha: false, lastThirdNight: false, witr: false, fridayLastHour: true,
  morningAdhkar: true, eveningAdhkar: true, sleepAdhkar: true,
};

const DEFAULT_VALUES = {
  preferredSoundEnabled: true, voiceRemindersEnabled: true, adhanEnabled: true, adhanVolume: 1.0,
  preReminderEnabled: true, muezzin: 'makkah' as MuezzinChoice,
  locationMode: 'auto_once' as const, customCoords: null, calculationMethod: 'auto_city' as const,
  asrJuristic: 'shafi' as const, highLatitudeRule: 'auto' as HighLatitudeRulePreset, manualMinuteOffsets: DEFAULT_OFFSETS,
  hijriDayOffset: 0,
  preReminderMinutes: 5 as const, iqamahReminderMinutes: 0 as const,
  nafilahReminders: DEFAULT_NAFILAH, quietDuringPrayer: false,
  quranLineHeightMultiplier: 1.85, dailyWirdTargetPages: 4, dailyTasbeehGoal: 100, dailyQaGoal: 5,
  hapticOnEachTasbih: true, hapticOnMilestone: true, rotateAfterPrayerFormulas: true,
  showPhalangesGuide: true, biometricLockEnabled: false, discreetHideCounters: false, contributeUmmahPulse: true,
  appThemeId: 'ivory_sage' as AppThemeId, cardShapePreset: 'modern_soft' as const, syncMushafWithAppTheme: false,
  graphicsQuality: getRecommendedDefaultGraphicsQuality(), reduceMotion: false, startupScreen: 'nafsi_scene' as const, startupPermissionsDone: false,
};

export const useAppPrefsStore = create<AppPrefsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_VALUES,
      togglePreferredSound: () => set((s) => ({ preferredSoundEnabled: !s.preferredSoundEnabled })),
      setVoiceRemindersEnabled: (val) => set({ voiceRemindersEnabled: val }),
      setAdhanEnabled: (val) => set({ adhanEnabled: val }),
      setAdhanVolume: (val) => set({ adhanVolume: Math.max(0, Math.min(1, Number.isFinite(val) ? val : 1)) }),
      setPreReminderEnabled: (val) => set({ preReminderEnabled: val, preReminderMinutes: val ? (get().preReminderMinutes || 5) : 0 }),
      setMuezzin: (val) => set({ muezzin: val }),
      updatePrefs: (partial) => {
        set((s) => ({ ...s, ...partial }));
        if (typeof partial.dailyWirdTargetPages === 'number') { const pages = partial.dailyWirdTargetPages; void import('@/lib/quranPlannerDb').then((m) => m.syncDailyWirdTargetPagesAsync(pages)).catch(() => {}); }
      },
      setManualPrayerOffset: (prayer, minutes) =>
        set((s) => ({ manualMinuteOffsets: { ...s.manualMinuteOffsets, [prayer]: Math.max(-15, Math.min(15, Math.round(minutes))) } })),
      toggleNafilahReminder: (key) =>
        set((s) => ({ nafilahReminders: { ...s.nafilahReminders, [key]: !s.nafilahReminders[key] } })),
      setAppThemeId: (id) => {
        set({ appThemeId: id });
        if (get().syncMushafWithAppTheme) {
          const palette = id === 'auto_system'
            ? (Appearance.getColorScheme() === 'dark' ? NAFSI_DARK_PALETTE : NAFSI_LIGHT_PALETTE)
            : NAFSI_THEME_PRESETS[id];
          if (palette) useQuranStore.getState().setMushafTheme(palette.recommendedMushafTheme);
        }
      },
      resetPrefsToDefaults: () => set({ ...DEFAULT_VALUES, graphicsQuality: getRecommendedDefaultGraphicsQuality() }),
    }),
    {
      name: 'nafsi-app-prefs-v3',
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => {
        const p = (persisted as Partial<AppPrefsState>) || {};
        return {
          ...current, ...p,
          manualMinuteOffsets: { ...DEFAULT_OFFSETS, ...(p.manualMinuteOffsets || {}) },
          nafilahReminders: { ...DEFAULT_NAFILAH, ...(p.nafilahReminders || {}) },
        };
      },
    }
  )
);