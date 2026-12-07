import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import type { NafsState } from '@/types/nafsi';
import type { NafsiStoreState, PropheticWindowId } from '@/types/phase2';

const HIDDEN_SHARE_AURA_CAP = 12;

export const useNafsiStore = create<NafsiStoreState>()(
  persist(
    (set, get) => ({
      selectedCityId: 'makkah',
      characterGender: 'male',
      completedWindowsByDate: {},
      completedSunanByDate: {},
      shareGoodCount: 0,
      muhasabahCount: 0,
      customGlbUrl: '',
      lastActivityFeedback: null,
      lastActiveDateKey: formatGregorianDateKey(new Date()),

      setSelectedCityId: (cityId) => {
        set({
          selectedCityId: cityId,
          lastActivityFeedback: 'تم تحديث مدينة المواقيت وحساب اليوم النبوي.',
        });
      },

      setCharacterGender: (gender) => {
        set({
          characterGender: gender,
          lastActivityFeedback:
            gender === 'female'
              ? 'تم اختيار الشخصية: فتاة (بعباءة محتشمة بدون ملامح).'
              : 'تم اختيار الشخصية: شاب (بثوب وبشت بدون ملامح).',
        });
      },

      setCustomGlbUrl: (url) => {
        const cleaned = url.trim();
        set({
          customGlbUrl: cleaned,
          lastActivityFeedback: cleaned
            ? 'تم حفظ رابط مجسمك ثلاثي الأبعاد وتطبيقه على المشهد.'
            : 'تمت العودة إلى المجسم ثلاثي الأبعاد الافتراضي.',
        });
      },

      toggleWindowCompletion: (dateKey, windowId, labelAr) => {
        const current = get().completedWindowsByDate[dateKey] ?? [];
        const alreadyDone = current.includes(windowId);
        const updated = alreadyDone
          ? current.filter((id) => id !== windowId)
          : [...current, windowId];

        set({
          completedWindowsByDate: {
            ...get().completedWindowsByDate,
            [dateKey]: updated,
          },
          lastActiveDateKey: dateKey,
          lastActivityFeedback: alreadyDone
            ? `تم إلغاء توثيق «${labelAr}» لليوم.`
            : `أحسنت! تم توثيق «${labelAr}»؛ فازدادت بيئة نفسك خضرةً ونوراً.`,
        });

        return !alreadyDone;
      },

      toggleSunnahCompletion: (dateKey, sunnahId, titleAr) => {
        const current = get().completedSunanByDate[dateKey] ?? [];
        const alreadyDone = current.includes(sunnahId);
        const updated = alreadyDone
          ? current.filter((id) => id !== sunnahId)
          : [...current, sunnahId];

        set({
          completedSunanByDate: {
            ...get().completedSunanByDate,
            [dateKey]: updated,
          },
          lastActiveDateKey: dateKey,
          lastActivityFeedback: alreadyDone
            ? `أُزيلت علامة إتمام «${titleAr}».`
            : `بارك الله فيك! أحييتَ سنة «${titleAr}» اليوم.`,
        });

        return !alreadyDone;
      },

      recordShareGood: () => {
        const nextShares = get().shareGoodCount + 1;
        set({
          shareGoodCount: nextShares,
          lastActivityFeedback:
            'الدال على الخير كفاعله — تضاعف وهج أفقك وأشرقت نجمة أجرٍ متعدٍّ في سمائك.',
        });
      },

      recordMuhasabahReset: () => {
        const nextCount = get().muhasabahCount + 1;
        set({
          muhasabahCount: nextCount,
          lastActivityFeedback:
            'تجدد وعي قلبك وبوصلة نفسك اللوامة؛ استمر بقليلٍ دائم.',
        });
      },

      clearFeedback: () => set({ lastActivityFeedback: null }),
    }),
    {
      name: 'nafsi-serenity-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedCityId: state.selectedCityId,
        characterGender: state.characterGender,
        completedWindowsByDate: state.completedWindowsByDate,
        completedSunanByDate: state.completedSunanByDate,
        shareGoodCount: state.shareGoodCount,
        muhasabahCount: state.muhasabahCount,
        customGlbUrl: state.customGlbUrl,
        lastActiveDateKey: state.lastActiveDateKey,
      }),
    }
  )
);

export function computeEnvironmentEvolution(params: {
  completedWindowsCount: number;
  completedSunanCount: number;
  shareGoodCount: number;
  muhasabahCount: number;
}): {
  level: 0 | 1 | 2 | 3 | 4;
  nafsState: NafsState;
  auraBoost: number;
  transitiveStarsCount: number;
} {
  const effectiveShares = Math.min(params.shareGoodCount, HIDDEN_SHARE_AURA_CAP);
  const auraBoost = effectiveShares / HIDDEN_SHARE_AURA_CAP;
  const transitiveStarsCount = Math.min(effectiveShares * 2, 24);

  const score =
    params.completedWindowsCount * 2 +
    params.completedSunanCount * 2 +
    Math.min(effectiveShares, 4) +
    (params.muhasabahCount > 0 ? 1 : 0);

  let level: 0 | 1 | 2 | 3 | 4 = 0;
  if (score >= 8) level = 4;
  else if (score >= 5) level = 3;
  else if (score >= 3) level = 2;
  else if (score >= 1) level = 1;

  let nafsState: NafsState = 'ammara';
  if (level >= 3) nafsState = 'mutmainna';
  else if (level >= 1) nafsState = 'lawwama';

  return {
    level,
    nafsState,
    auraBoost,
    transitiveStarsCount,
  };
}

export function getWindowCompletionCount(
  completedWindowsByDate: Record<string, PropheticWindowId[]>,
  dateKey: string
): number {
  return (completedWindowsByDate[dateKey] ?? []).length;
}
