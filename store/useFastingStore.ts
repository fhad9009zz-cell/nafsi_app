import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface FastingState {
  qadaOwedCount: number;
  qadaCompletedCount: number;
  fastedDates: Record<string, 'qada' | 'sunnah'>;
  adjustQadaOwed: (delta: number) => void;
  logQadaDayFasted: (dateKey: string) => void;
  toggleSunnahFastDay: (dateKey: string) => void;
}

export const useFastingStore = create<FastingState>()(
  persist(
    (set, get) => ({
      qadaOwedCount: 0,
      qadaCompletedCount: 0,
      fastedDates: {},
      adjustQadaOwed: (delta) => set((s) => ({ qadaOwedCount: Math.max(0, Math.min(365, s.qadaOwedCount + delta)) })),
      logQadaDayFasted: (dateKey) => {
        const s = get();
        set({
          qadaOwedCount: Math.max(0, s.qadaOwedCount - 1),
          qadaCompletedCount: s.qadaCompletedCount + 1,
          fastedDates: { ...s.fastedDates, [dateKey]: 'qada' },
        });
      },
      toggleSunnahFastDay: (dateKey) => {
        const next = { ...get().fastedDates };
        if (next[dateKey] === 'sunnah') delete next[dateKey];
        else next[dateKey] = 'sunnah';
        set({ fastedDates: next });
      },
    }),
    { name: 'nafsi-fasting-store-v1', storage: createJSONStorage(() => AsyncStorage) }
  )
);
