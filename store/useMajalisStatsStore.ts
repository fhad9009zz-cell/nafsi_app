import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface MajalisStatsState {
  totalRounds: number; totalQuestions: number; totalCorrect: number; bestStreak: number; seenIds: string[];
  recordRoundResult: (answered: number, correct: number, streakInRound?: number, questionIds?: string[]) => void;
  resetSeen: () => void;
}

export const useMajalisStatsStore = create<MajalisStatsState>()(persist((set) => ({
  totalRounds: 0, totalQuestions: 0, totalCorrect: 0, bestStreak: 0, seenIds: [],
  recordRoundResult: (answered, correct, streakInRound = 0, questionIds = []) => set((s) => ({
    totalRounds: s.totalRounds + 1,
    totalQuestions: s.totalQuestions + answered,
    totalCorrect: s.totalCorrect + correct,
    bestStreak: Math.max(s.bestStreak ?? 0, streakInRound),
    seenIds: Array.from(new Set([...(s.seenIds ?? []), ...questionIds])).slice(-120),
  })),
  resetSeen: () => set({ seenIds: [] }),
}), { name: 'nafsi-majalis-stats-v1', storage: createJSONStorage(() => AsyncStorage) }));
