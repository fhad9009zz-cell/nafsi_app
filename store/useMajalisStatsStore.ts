import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';

export interface CategoryStat {
  answered: number;
  correct: number;
}

export interface QuestionResultItem {
  category?: string;
  isCorrect: boolean;
  questionId?: string;
}

interface MajalisStatsState {
  totalRounds: number;
  totalQuestions: number;
  totalCorrect: number;
  bestStreak: number;
  seenIds: string[];
  categoryStats: Record<string, CategoryStat>;
  unlockedBadges: string[];
  todayDateKey: string;
  todayQuestionsCount: number;
  todayBestPct: number;
  recordRoundResult: (
    answered: number,
    correct: number,
    streakInRound?: number,
    questionIds?: string[],
    categories?: string[],
    questionResults?: Array<boolean | QuestionResultItem>,
  ) => void;
  resetSeen: () => void;
}

function applyCategoryStats(
  prevStats: Record<string, CategoryStat>,
  answered: number,
  correct: number,
  categories: string[],
  questionResults: Array<boolean | QuestionResultItem>,
): Record<string, CategoryStat> {
  const catStats = { ...prevStats };

  if (categories.length === 0 && questionResults.length > 0) {
    for (const item of questionResults) {
      if (typeof item === 'object' && item !== null && typeof item.category === 'string' && item.category.trim()) {
        const cat = item.category;
        const prev = catStats[cat] ?? { answered: 0, correct: 0 };
        catStats[cat] = {
          answered: prev.answered + 1,
          correct: prev.correct + (item.isCorrect ? 1 : 0),
        };
      }
    }
    return catStats;
  }

  const fallbackCats: string[] = [];
  let exactCorrectCount = 0;

  categories.forEach((rawCat, idx) => {
    const resItem = idx < questionResults.length ? questionResults[idx] : undefined;
    const itemCategory =
      typeof resItem === 'object' && resItem !== null && typeof resItem.category === 'string'
        ? resItem.category
        : '';
    const cat = typeof rawCat === 'string' && rawCat.trim() ? rawCat : itemCategory;
    if (!cat.trim()) return;

    if (idx < questionResults.length) {
      const isOk = typeof resItem === 'boolean' ? resItem : Boolean(resItem?.isCorrect);
      if (isOk) exactCorrectCount += 1;
      const prev = catStats[cat] ?? { answered: 0, correct: 0 };
      catStats[cat] = {
        answered: prev.answered + 1,
        correct: prev.correct + (isOk ? 1 : 0),
      };
    } else {
      fallbackCats.push(cat);
    }
  });

  if (fallbackCats.length > 0) {
    const remainingCorrect = Math.max(0, correct - exactCorrectCount);
    const totalCategorized = fallbackCats.length;
    const exactCoveredCount = categories.length - fallbackCats.length;
    const remainingAnswered = Math.max(answered - exactCoveredCount, totalCategorized);
    const targetCorrect =
      remainingAnswered > 0
        ? Math.min(totalCategorized, Math.max(0, Math.round((remainingCorrect / remainingAnswered) * totalCategorized)))
        : 0;

    const countsByCat = new Map<string, number>();
    for (const cat of fallbackCats) {
      countsByCat.set(cat, (countsByCat.get(cat) ?? 0) + 1);
    }

    const allocations: Array<{ cat: string; floorVal: number; remainder: number }> = [];
    let allocated = 0;
    countsByCat.forEach((count, cat) => {
      const exact = (count * targetCorrect) / totalCategorized;
      const floorVal = Math.floor(exact);
      allocated += floorVal;
      allocations.push({ cat, floorVal, remainder: exact - floorVal });
    });

    allocations.sort((a, b) => b.remainder - a.remainder);
    let remaining = targetCorrect - allocated;
    for (let i = 0; i < allocations.length && remaining > 0; i += 1) {
      const maxForCat = countsByCat.get(allocations[i].cat) ?? 0;
      if (allocations[i].floorVal < maxForCat) {
        allocations[i].floorVal += 1;
        remaining -= 1;
      }
    }

    for (const item of allocations) {
      const count = countsByCat.get(item.cat) ?? 0;
      const prev = catStats[item.cat] ?? { answered: 0, correct: 0 };
      catStats[item.cat] = {
        answered: prev.answered + count,
        correct: prev.correct + item.floorVal,
      };
    }
  }

  return catStats;
}

export const useMajalisStatsStore = create<MajalisStatsState>()(
  persist(
    (set) => ({
      totalRounds: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      bestStreak: 0,
      seenIds: [],
      categoryStats: {},
      unlockedBadges: [],
      todayDateKey: formatGregorianDateKey(new Date()),
      todayQuestionsCount: 0,
      todayBestPct: 0,
      recordRoundResult: (
        answered,
        correct,
        streakInRound = 0,
        questionIds = [],
        categories = [],
        questionResults = [],
      ) =>
        set((s) => {
          const tKey = formatGregorianDateKey(new Date());
          const sameDay = s.todayDateKey === tKey;
          const nextRounds = s.totalRounds + 1;
          const nextTotalQ = s.totalQuestions + answered;
          const nextTotalC = s.totalCorrect + correct;
          const nextStreak = Math.max(s.bestStreak ?? 0, streakInRound);
          const nextTodayQ = (sameDay ? s.todayQuestionsCount : 0) + answered;
          const roundPct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
          const nextBestPct = Math.max(sameDay ? s.todayBestPct : 0, roundPct);

          const catStats = applyCategoryStats(
            s.categoryStats ?? {},
            answered,
            correct,
            categories,
            questionResults,
          );

          const extraIds = questionResults
            .map((item) => (typeof item === 'object' && item !== null ? item.questionId : undefined))
            .filter((id): id is string => typeof id === 'string' && id.length > 0);
          const resolvedQuestionIds = questionIds.length > 0 ? questionIds : extraIds;

          const badges = new Set(s.unlockedBadges ?? []);
          if (nextRounds >= 1) badges.add('first_step');
          if (nextStreak >= 5) badges.add('streak_5');
          if (nextStreak >= 10) badges.add('streak_10');
          if (roundPct >= 80 && answered >= 10) badges.add('master_80');
          if (nextTotalC >= 50) badges.add('scholar_50');
          if ((s.seenIds?.length ?? 0) + resolvedQuestionIds.length >= 40) badges.add('explorer_40');

          return {
            totalRounds: nextRounds,
            totalQuestions: nextTotalQ,
            totalCorrect: nextTotalC,
            bestStreak: nextStreak,
            seenIds: Array.from(new Set([...(s.seenIds ?? []), ...resolvedQuestionIds])).slice(-120),
            categoryStats: catStats,
            unlockedBadges: Array.from(badges),
            todayDateKey: tKey,
            todayQuestionsCount: nextTodayQ,
            todayBestPct: nextBestPct,
          };
        }),
      resetSeen: () => set({ seenIds: [] }),
    }),
    { name: 'nafsi-majalis-stats-v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);