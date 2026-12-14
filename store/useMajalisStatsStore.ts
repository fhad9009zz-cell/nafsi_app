import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';

export interface CategoryStat { answered: number; correct: number; }
interface MajalisStatsState {
  totalRounds: number; totalQuestions: number; totalCorrect: number; bestStreak: number; seenIds: string[];
  categoryStats: Record<string, CategoryStat>; unlockedBadges: string[];
  todayDateKey: string; todayQuestionsCount: number; todayBestPct: number;
  recordRoundResult: (answered: number, correct: number, streakInRound?: number, questionIds?: string[], categories?: string[]) => void;
  resetSeen: () => void;
}

export const useMajalisStatsStore = create<MajalisStatsState>()(persist((set) => ({
  totalRounds: 0, totalQuestions: 0, totalCorrect: 0, bestStreak: 0, seenIds: [],
  categoryStats: {}, unlockedBadges: [], todayDateKey: formatGregorianDateKey(new Date()), todayQuestionsCount: 0, todayBestPct: 0,
  recordRoundResult: (answered, correct, streakInRound = 0, questionIds = [], categories = []) => set((s) => {
    const tKey = formatGregorianDateKey(new Date());
    const sameDay = s.todayDateKey === tKey;
    const nextRounds = s.totalRounds + 1;
    const nextTotalQ = s.totalQuestions + answered;
    const nextTotalC = s.totalCorrect + correct;
    const nextStreak = Math.max(s.bestStreak ?? 0, streakInRound);
    const nextTodayQ = (sameDay ? s.todayQuestionsCount : 0) + answered;
    const roundPct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const nextBestPct = Math.max(sameDay ? s.todayBestPct : 0, roundPct);
    const catStats = { ...(s.categoryStats ?? {}) };
    categories.forEach((cat, idx) => {
      const prev = catStats[cat] ?? { answered: 0, correct: 0 };
      const isApproxOk = idx < correct;
      catStats[cat] = { answered: prev.answered + 1, correct: prev.correct + (isApproxOk ? 1 : 0) };
    });
    const badges = new Set(s.unlockedBadges ?? []);
    if (nextRounds >= 1) badges.add('first_step');
    if (nextStreak >= 5) badges.add('streak_5');
    if (nextStreak >= 10) badges.add('streak_10');
    if (roundPct >= 80 && answered >= 10) badges.add('master_80');
    if (nextTotalC >= 50) badges.add('scholar_50');
    if ((s.seenIds?.length ?? 0) + questionIds.length >= 40) badges.add('explorer_40');
    return {
      totalRounds: nextRounds, totalQuestions: nextTotalQ, totalCorrect: nextTotalC, bestStreak: nextStreak,
      seenIds: Array.from(new Set([...(s.seenIds ?? []), ...questionIds])).slice(-120),
      categoryStats: catStats, unlockedBadges: Array.from(badges),
      todayDateKey: tKey, todayQuestionsCount: nextTodayQ, todayBestPct: nextBestPct,
    };
  }),
  resetSeen: () => set({ seenIds: [] }),
}), { name: 'nafsi-majalis-stats-v1', storage: createJSONStorage(() => AsyncStorage) }));
