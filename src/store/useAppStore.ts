import { create } from 'zustand';
import {
  getLocalPref,
  getTodayLocalProgress,
  saveTodayLocalProgress,
  setLocalPref,
} from '../db/localDb';
import type { PrayerKey } from '../utils/nafsiTimeEngine';

// الأحوال الشرعية الثلاث المنصوص عليها للنفس البشرية الواحدة فقط
export type NafsiShariaState = 'ammarah' | 'lawwamah' | 'mutmainnah';

export type CharacterGenderType = 'boy' | 'girl';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface DailyMetaPayload {
  completedJourneySteps: number[];
  emergencyCompletedCount: number;
  muhasabahDoneCount: number;
  checkedLimbs: string[];
}

const DEFAULT_META: DailyMetaPayload = {
  completedJourneySteps: [],
  emergencyCompletedCount: 0,
  muhasabahDoneCount: 0,
  checkedLimbs: [],
};

interface AppStoreState {
  isHydrated: boolean;
  nafsiState: NafsiShariaState;
  isMuted: boolean;
  cityId: string;
  characterGender: CharacterGenderType;
  todayDateKey: string;
  todayDhikrCount: number;
  completedPrayers: PrayerKey[];
  completedJourneySteps: number[];
  emergencyCompletedCount: number;
  muhasabahDoneCount: number;
  checkedLimbs: string[];

  hydrateFromDb: () => Promise<void>;
  setNafsiState: (state: NafsiShariaState) => void;
  toggleMute: () => void;
  setCityId: (cityId: string) => void;
  setCharacterGender: (gender: CharacterGenderType) => void;
  incrementTodayDhikr: (step?: number) => void;
  togglePrayer: (prayer: PrayerKey) => void;
  completeJourneyStep: (stepNumber: 1 | 2 | 3) => void;
  resetJourneyStepsToday: () => void;
  recordEmergencyCompleted: () => void;
  recordMuhasabahDone: () => void;
  toggleLimbCheck: (limbId: string) => void;
}

function parseDailyMeta(raw: string | null): DailyMetaPayload {
  if (!raw) return DEFAULT_META;
  try {
    const p = JSON.parse(raw) as Partial<DailyMetaPayload>;
    return {
      completedJourneySteps: Array.isArray(p.completedJourneySteps)
        ? p.completedJourneySteps.filter((x): x is number => typeof x === 'number')
        : [],
      emergencyCompletedCount: Number(p.emergencyCompletedCount ?? 0),
      muhasabahDoneCount: Number(p.muhasabahDoneCount ?? 0),
      checkedLimbs: Array.isArray(p.checkedLimbs)
        ? p.checkedLimbs.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return DEFAULT_META;
  }
}

export const useAppStore = create<AppStoreState>((set, get) => {
  const persistMeta = (dateKey: string, next: DailyMetaPayload): void => {
    void setLocalPref(`daily_meta_${dateKey}`, JSON.stringify(next));
  };

  return {
    isHydrated: false,
    nafsiState: 'lawwamah',
    isMuted: false,
    cityId: 'makkah',
    characterGender: 'boy',
    todayDateKey: getTodayDateKey(),
    todayDhikrCount: 0,
    completedPrayers: [],
    completedJourneySteps: [],
    emergencyCompletedCount: 0,
    muhasabahDoneCount: 0,
    checkedLimbs: [],

    hydrateFromDb: async () => {
      const todayKey = getTodayDateKey();
      const [savedState, savedMuted, savedCity, savedGender, todayLog, rawMeta] =
        await Promise.all([
          getLocalPref('nafsi_state'),
          getLocalPref('is_muted'),
          getLocalPref('city_id'),
          getLocalPref('character_gender'),
          getTodayLocalProgress(todayKey),
          getLocalPref(`daily_meta_${todayKey}`),
        ]);

      const validState: NafsiShariaState =
        savedState === 'ammarah' ||
        savedState === 'lawwamah' ||
        savedState === 'mutmainnah'
          ? savedState
          : 'lawwamah';

      const validPrayers = todayLog.completedPrayers.filter(
        (p): p is PrayerKey =>
          p === 'fajr' || p === 'dhuhr' || p === 'asr' || p === 'maghrib' || p === 'isha'
      );
      const meta = parseDailyMeta(rawMeta);

      set({
        isHydrated: true,
        nafsiState: validState,
        isMuted: savedMuted === '1',
        cityId: savedCity && savedCity.trim().length > 0 ? savedCity : 'makkah',
        characterGender: savedGender === 'girl' ? 'girl' : 'boy',
        todayDateKey: todayKey,
        todayDhikrCount: todayLog.dhikrCount,
        completedPrayers: validPrayers,
        completedJourneySteps: meta.completedJourneySteps,
        emergencyCompletedCount: meta.emergencyCompletedCount,
        muhasabahDoneCount: meta.muhasabahDoneCount,
        checkedLimbs: meta.checkedLimbs,
      });
    },

    setNafsiState: (nafsiState) => {
      set({ nafsiState });
      void setLocalPref('nafsi_state', nafsiState);
    },

    toggleMute: () => {
      const next = !get().isMuted;
      set({ isMuted: next });
      void setLocalPref('is_muted', next ? '1' : '0');
    },

    setCityId: (cityId) => {
      set({ cityId });
      void setLocalPref('city_id', cityId);
    },

    setCharacterGender: (characterGender) => {
      set({ characterGender });
      void setLocalPref('character_gender', characterGender);
    },

    incrementTodayDhikr: (step = 1) => {
      const todayKey = getTodayDateKey();
      const prevKey = get().todayDateKey;
      const baseCount = prevKey === todayKey ? get().todayDhikrCount : 0;
      const prayers = prevKey === todayKey ? get().completedPrayers : [];
      const nextCount = Math.max(0, baseCount + step);

      set({
        todayDateKey: todayKey,
        todayDhikrCount: nextCount,
        completedPrayers: prayers,
      });
      void saveTodayLocalProgress(todayKey, nextCount, prayers);
    },

    togglePrayer: (prayer) => {
      const todayKey = getTodayDateKey();
      const current = get().todayDateKey === todayKey ? get().completedPrayers : [];
      const exists = current.includes(prayer);
      const nextPrayers = exists
        ? current.filter((p) => p !== prayer)
        : [...current, prayer];
      const count = get().todayDateKey === todayKey ? get().todayDhikrCount : 0;

      set({ todayDateKey: todayKey, completedPrayers: nextPrayers });
      void saveTodayLocalProgress(todayKey, count, nextPrayers);
    },

    completeJourneyStep: (stepNumber) => {
      const todayKey = getTodayDateKey();
      const current =
        get().todayDateKey === todayKey ? get().completedJourneySteps : [];
      const nextSteps = current.includes(stepNumber)
        ? current
        : [...current, stepNumber];

      set({ todayDateKey: todayKey, completedJourneySteps: nextSteps });
      persistMeta(todayKey, {
        completedJourneySteps: nextSteps,
        emergencyCompletedCount: get().emergencyCompletedCount,
        muhasabahDoneCount: get().muhasabahDoneCount,
        checkedLimbs: get().checkedLimbs,
      });
    },

    resetJourneyStepsToday: () => {
      const todayKey = getTodayDateKey();
      set({ todayDateKey: todayKey, completedJourneySteps: [] });
      persistMeta(todayKey, {
        completedJourneySteps: [],
        emergencyCompletedCount: get().emergencyCompletedCount,
        muhasabahDoneCount: get().muhasabahDoneCount,
        checkedLimbs: get().checkedLimbs,
      });
    },

    recordEmergencyCompleted: () => {
      const todayKey = getTodayDateKey();
      const nextEmergency =
        (get().todayDateKey === todayKey ? get().emergencyCompletedCount : 0) + 1;
      const nextDhikr =
        (get().todayDateKey === todayKey ? get().todayDhikrCount : 0) + 5;

      set({
        todayDateKey: todayKey,
        emergencyCompletedCount: nextEmergency,
        todayDhikrCount: nextDhikr,
        nafsiState: 'mutmainnah',
      });
      void setLocalPref('nafsi_state', 'mutmainnah');
      void saveTodayLocalProgress(todayKey, nextDhikr, get().completedPrayers);
      persistMeta(todayKey, {
        completedJourneySteps: get().completedJourneySteps,
        emergencyCompletedCount: nextEmergency,
        muhasabahDoneCount: get().muhasabahDoneCount,
        checkedLimbs: get().checkedLimbs,
      });
    },

    recordMuhasabahDone: () => {
      const todayKey = getTodayDateKey();
      const nextMuhasabah =
        (get().todayDateKey === todayKey ? get().muhasabahDoneCount : 0) + 1;
      set({ todayDateKey: todayKey, muhasabahDoneCount: nextMuhasabah });
      persistMeta(todayKey, {
        completedJourneySteps: get().completedJourneySteps,
        emergencyCompletedCount: get().emergencyCompletedCount,
        muhasabahDoneCount: nextMuhasabah,
        checkedLimbs: get().checkedLimbs,
      });
    },

    toggleLimbCheck: (limbId) => {
      const todayKey = getTodayDateKey();
      const current = get().todayDateKey === todayKey ? get().checkedLimbs : [];
      const nextLimbs = current.includes(limbId)
        ? current.filter((x) => x !== limbId)
        : [...current, limbId];
      set({ todayDateKey: todayKey, checkedLimbs: nextLimbs });
      persistMeta(todayKey, {
        completedJourneySteps: get().completedJourneySteps,
        emergencyCompletedCount: get().emergencyCompletedCount,
        muhasabahDoneCount: get().muhasabahDoneCount,
        checkedLimbs: nextLimbs,
      });
    },
  };
});
