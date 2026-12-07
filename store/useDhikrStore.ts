import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AFTER_PRAYER_ROTATION_FORMULAS } from '@/data/tasbihScenesData';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import type { DhikrStoreState } from '@/types/phase4';

export const useDhikrStore = create<DhikrStoreState>()(
  persist(
    (set, get) => ({
      totalTasbeehCount: 0,
      afterPrayerRotationIndex: 0,
      leftForAllahCount: 0,
      lastLeftForAllahDate: null,
      completedPresetIdsToday: [],
      lastCompletedDateKey: formatGregorianDateKey(new Date()),

      incrementTotalTasbeeh: (amount = 1) => {
        set({
          totalTasbeehCount: get().totalTasbeehCount + amount,
        });
      },

      advanceAfterPrayerRotation: () => {
        const next =
          (get().afterPrayerRotationIndex + 1) %
          AFTER_PRAYER_ROTATION_FORMULAS.length;
        set({ afterPrayerRotationIndex: next });
      },

      markPresetCompletedToday: (presetId, dateKey) => {
        const sameDay = get().lastCompletedDateKey === dateKey;
        const current = sameDay ? get().completedPresetIdsToday : [];
        if (current.includes(presetId)) return;
        set({
          completedPresetIdsToday: [...current, presetId],
          lastCompletedDateKey: dateKey,
        });
      },

      recordLeftForAllahVictory: (dateKey) => {
        set({
          leftForAllahCount: get().leftForAllahCount + 1,
          lastLeftForAllahDate: dateKey,
        });
      },
    }),
    {
      name: 'nafsi-dhikr-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
