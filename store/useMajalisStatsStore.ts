import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface MajalisStatsState {
  totalRounds: number;
  totalQuestions: number;
  totalCorrect: number;
  recordRoundResult: (answered: number, correct: number) => void;
}

export const useMajalisStatsStore = create<MajalisStatsState>()(
  persist(
    (set) => ({
      totalRounds: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      recordRoundResult: (answered, correct) =>
        set((s) => ({
          totalRounds: s.totalRounds + 1,
          totalQuestions: s.totalQuestions + answered,
          totalCorrect: s.totalCorrect + correct,
        })),
    }),
    { name: 'nafsi-majalis-stats-v1', storage: createJSONStorage(() => AsyncStorage) }
  )
);
