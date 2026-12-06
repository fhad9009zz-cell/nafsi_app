import { create } from 'zustand';
import {
  getLocalPref,
  getTodayLocalProgress,
  saveTodayLocalProgress,
  setLocalPref,
} from '../db/localDb';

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

interface AppStoreState {
  isHydrated: boolean;
  nafsiState: NafsiShariaState;
  isMuted: boolean;
  cityId: string;
  characterGender: CharacterGenderType;
  todayDateKey: string;
  todayDhikrCount: number;
  completedPrayers: string[];

  hydrateFromDb: () => Promise<void>;
  setNafsiState: (state: NafsiShariaState) => void;
  toggleMute: () => void;
  setCityId: (cityId: string) => void;
  setCharacterGender: (gender: CharacterGenderType) => void;
  incrementTodayDhikr: (step?: number) => void;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  isHydrated: false,
  nafsiState: 'lawwamah',
  isMuted: false,
  cityId: 'makkah',
  characterGender: 'boy',
  todayDateKey: getTodayDateKey(),
  todayDhikrCount: 0,
  completedPrayers: [],

  hydrateFromDb: async () => {
    const todayKey = getTodayDateKey();
    const [savedState, savedMuted, savedCity, savedGender, todayLog] =
      await Promise.all([
        getLocalPref('nafsi_state'),
        getLocalPref('is_muted'),
        getLocalPref('city_id'),
        getLocalPref('character_gender'),
        getTodayLocalProgress(todayKey),
      ]);

    const validState: NafsiShariaState =
      savedState === 'ammarah' ||
      savedState === 'lawwamah' ||
      savedState === 'mutmainnah'
        ? savedState
        : 'lawwamah';

    set({
      isHydrated: true,
      nafsiState: validState,
      isMuted: savedMuted === '1',
      cityId: savedCity && savedCity.trim().length > 0 ? savedCity : 'makkah',
      characterGender: savedGender === 'girl' ? 'girl' : 'boy',
      todayDateKey: todayKey,
      todayDhikrCount: todayLog.dhikrCount,
      completedPrayers: todayLog.completedPrayers,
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
}));
