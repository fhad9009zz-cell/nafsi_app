import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import { getAsmaById } from '@/data/asmaAllah';
import { seedEncyclopediaIfNeeded } from '@/lib/encyclopediaDb';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import type { AsmaLifeNeedKey, PostPrayerVariant } from '@/types/adhkar';

export type DuaBuilderStep = 0 | 1 | 2 | 3 | 4 | 5;

export interface DuaBuilderDraft {
  step: DuaBuilderStep;
  prepWudu: boolean;
  prepQiblah: boolean;
  prepHandsRaised: boolean;
  thanaId: string;
  needKey: AsmaLifeNeedKey;
  selectedAsmaIds: string[];
  confessionMode: 'dhul_nun' | 'sayyid_istighfar';
  selectedDuaId: string;
  personalPetition: string;
  repetitionCount: 0 | 1 | 2 | 3;
}

export interface QuranReturnContext {
  titleAr: string;
  sourceRoute: '/duas' | '/tasbih' | '/modesty' | '/gaze' | '/ruqyah' | '/dreams' | '/prophets' | '/verify';
  useRouterBack?: boolean;
  surah: number;
  ayah: number;
}

export interface EncyclopediaStoreState {
  isDbReady: boolean;
  dbError: string | null;
  lastSeedVersion: string | null;
  favoriteAsmaIds: string[];
  favoriteDuaIds: string[];
  favoriteHadithIds: string[];
  dailyDhikrCounts: Record<string, number>;
  dailyDhikrDateKey: string;
  activePortalTab: 'asma' | 'builder' | 'duas' | 'adhkar' | 'radar';
  selectedAdhkarGroupId: string | null;
  activeAfterPrayerVariant: PostPrayerVariant;
  builder: DuaBuilderDraft;
  quranReturnContext: QuranReturnContext | null;
  hydrateEncyclopediaDb: () => Promise<void>;
  toggleFavoriteAsma: (id: string) => void;
  toggleFavoriteDua: (id: string) => void;
  toggleFavoriteHadith: (id: string) => void;
  incrementDhikrProgress: (dhikrId: string, maxCount: number) => void;
  completeDhikrImmediately: (dhikrId: string, maxCount: number) => void;
  markManyDhikrCompleted: (entries: readonly { id: string; repeatCount: number }[]) => void;
  resetDhikrProgress: (dhikrId: string) => void;
  resetManyDhikrProgress: (ids: readonly string[]) => void;
  setActivePortalTab: (tab: 'asma' | 'builder' | 'duas' | 'adhkar' | 'radar') => void;
  setSelectedAdhkarGroupId: (id: string | null) => void;
  setActiveAfterPrayerVariant: (variant: PostPrayerVariant) => void;
  setBuilderStep: (step: DuaBuilderStep) => void;
  toggleBuilderPrep: (field: 'prepWudu' | 'prepQiblah' | 'prepHandsRaised') => void;
  setBuilderThana: (thanaId: string) => void;
  setBuilderNeed: (needKey: AsmaLifeNeedKey) => void;
  toggleBuilderAsmaId: (asmaId: string) => void;
  setBuilderConfession: (mode: 'dhul_nun' | 'sayyid_istighfar') => void;
  setBuilderDuaId: (duaId: string) => void;
  setPersonalPetition: (text: string) => void;
  advanceBuilderRepetition: () => void;
  resetBuilderDraft: () => void;
  setQuranReturnContext: (ctx: QuranReturnContext | null) => void;
}

export function validateAfterPrayerCounts(
  subhan: number,
  hamd: number,
  takbir: number,
  hasClosingTahlil: boolean
): { valid: boolean; reasonAr?: string } {
  if (subhan === 11 && hamd === 11 && takbir === 11) {
    return {
      valid: false,
      reasonAr: 'صيغة (11×3) غير ثابتة؛ الالتزام بالصيغ الأربع الصحيحة فقط.',
    };
  }
  if (takbir === 34 && hasClosingTahlil) {
    return {
      valid: false,
      reasonAr: 'يُمنع الجمع بين 34 تكبيرة وختم التهليل (101) التزاماً بالسنة.',
    };
  }
  return { valid: true };
}

const DEFAULT_BUILDER: DuaBuilderDraft = {
  step: 0,
  prepWudu: false,
  prepQiblah: false,
  prepHandsRaised: false,
  thanaId: 'thana_ism_azam',
  needKey: 'distress',
  selectedAsmaIds: ['al_hayy', 'al_qayyum'],
  confessionMode: 'dhul_nun',
  selectedDuaId: 'pj_karb_azim',
  personalPetition: '',
  repetitionCount: 0,
};

export const useEncyclopediaStore = create<EncyclopediaStoreState>()(
  persist(
    (set, get) => ({
      isDbReady: false,
      dbError: null,
      lastSeedVersion: null,
      favoriteAsmaIds: [],
      favoriteDuaIds: [],
      favoriteHadithIds: [],
      dailyDhikrCounts: {},
      dailyDhikrDateKey: formatGregorianDateKey(new Date()),
      activePortalTab: 'asma',
      selectedAdhkarGroupId: null,
      activeAfterPrayerVariant: '33x3_TAHLIL',
      builder: DEFAULT_BUILDER,
      quranReturnContext: null,

      hydrateEncyclopediaDb: async () => {
        if (get().isDbReady) return;
        try {
          const bundle = buildEncyclopediaSeedBundle();
          await seedEncyclopediaIfNeeded(bundle);
          set({
            isDbReady: true,
            dbError: null,
            lastSeedVersion: bundle.seedVersion,
          });
        } catch (err) {
          set({
            isDbReady: false,
            dbError: err instanceof Error ? err.message : 'تعذر تهيئة قاعدة الموسوعة',
          });
        }
      },

      toggleFavoriteAsma: (id) => {
        const cur = get().favoriteAsmaIds;
        const exists = cur.includes(id);
        set({
          favoriteAsmaIds: exists ? cur.filter((x) => x !== id) : [...cur, id],
        });
      },

      toggleFavoriteDua: (id) => {
        const cur = get().favoriteDuaIds;
        const exists = cur.includes(id);
        set({ favoriteDuaIds: exists ? cur.filter((x) => x !== id) : [...cur, id] });
      },
      toggleFavoriteHadith: (id) => {
        const cur = get().favoriteHadithIds;
        set({ favoriteHadithIds: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
      },

      incrementDhikrProgress: (dhikrId, maxCount) => {
        const today = formatGregorianDateKey(new Date());
        const sameDay = get().dailyDhikrDateKey === today;
        const map = sameDay ? { ...get().dailyDhikrCounts } : {};
        const prev = map[dhikrId] ?? 0;
        map[dhikrId] = Math.min(maxCount, prev + 1);
        set({ dailyDhikrCounts: map, dailyDhikrDateKey: today });
      },

      completeDhikrImmediately: (dhikrId, maxCount) => {
        const today = formatGregorianDateKey(new Date());
        const sameDay = get().dailyDhikrDateKey === today;
        const map = sameDay ? { ...get().dailyDhikrCounts } : {};
        map[dhikrId] = maxCount;
        set({ dailyDhikrCounts: map, dailyDhikrDateKey: today });
      },
      markManyDhikrCompleted: (entries) => {
        const today = formatGregorianDateKey(new Date());
        const sameDay = get().dailyDhikrDateKey === today;
        const map = sameDay ? { ...get().dailyDhikrCounts } : {};
        for (const e of entries) map[e.id] = e.repeatCount;
        set({ dailyDhikrCounts: map, dailyDhikrDateKey: today });
      },
      resetDhikrProgress: (dhikrId) => {
        const today = formatGregorianDateKey(new Date());
        const sameDay = get().dailyDhikrDateKey === today;
        const map = sameDay ? { ...get().dailyDhikrCounts } : {};
        map[dhikrId] = 0;
        set({ dailyDhikrCounts: map, dailyDhikrDateKey: today });
      },
      resetManyDhikrProgress: (ids) => {
        const today = formatGregorianDateKey(new Date());
        const sameDay = get().dailyDhikrDateKey === today;
        const map = sameDay ? { ...get().dailyDhikrCounts } : {};
        for (const id of ids) map[id] = 0;
        set({ dailyDhikrCounts: map, dailyDhikrDateKey: today });
      },

      setActivePortalTab: (activePortalTab) => set({ activePortalTab }),
      setSelectedAdhkarGroupId: (selectedAdhkarGroupId) => set({ selectedAdhkarGroupId }),
      setActiveAfterPrayerVariant: (variant) => {
        set({ activeAfterPrayerVariant: variant });
      },

      setBuilderStep: (step) => {
        set({ builder: { ...get().builder, step } });
      },

      toggleBuilderPrep: (field) => {
        const b = get().builder;
        set({ builder: { ...b, [field]: !b[field] } });
      },

      setBuilderThana: (thanaId) => {
        set({ builder: { ...get().builder, thanaId } });
      },

      setBuilderNeed: (needKey) => {
        const defaultsByNeed: Record<AsmaLifeNeedKey, { asma: string[]; dua: string }> = {
          distress: { asma: ['al_hayy', 'al_qayyum'], dua: 'pj_karb_azim' },
          provision: { asma: ['ar_razzaq', 'al_wahhab'], dua: 'pj_dayn_ali' },
          marriage_family: { asma: ['al_wahhab', 'al_wadud'], dua: 'qd_furqan_74' },
          guidance: { asma: ['al_hadi', 'an_nur'], dua: 'qd_fatiha_6' },
          concealment: { asma: ['as_sittir', 'al_hafiz_h'], dua: 'pj_thabat_qalb' },
          healing: { asma: ['ash_shafi', 'as_salam'], dua: 'p_ayyub' },
          repentance: { asma: ['at_tawwab', 'al_ghaffar'], dua: 'pj_sayyid_istighfar' },
          parents_kin: { asma: ['al_barr', 'ar_rahim'], dua: 'qd_ibrahim_40' },
          knowledge_work: { asma: ['al_alim', 'al_hakim'], dua: 'qd_taha_25' },
          victory_justice: { asma: ['an_nasir', 'al_aziz'], dua: 'qd_baqara_250' },
          travel_safety: { asma: ['al_hafiz_h', 'al_wakil'], dua: 'qd_isra_80' },
          gratitude: { asma: ['ash_shakur', 'al_hamid'], dua: 'qd_naml_19' },
        };
        const preset = defaultsByNeed[needKey];
        set({
          builder: {
            ...get().builder,
            needKey,
            selectedAsmaIds: preset.asma,
            selectedDuaId: preset.dua,
          },
        });
      },

      toggleBuilderAsmaId: (asmaId) => {
        const b = get().builder;
        const entry = getAsmaById(asmaId);
        const pairId = entry?.pairing?.pairedNameId;
        const cur = [...b.selectedAsmaIds];
        const exists = cur.includes(asmaId);
        let next = exists
          ? cur.filter((x) => x !== asmaId && x !== pairId)
          : [...cur, asmaId, ...(pairId ? [pairId] : [])];
        if (next.length > 4 && !exists) {
          next = next.slice(-4);
        }
        set({ builder: { ...b, selectedAsmaIds: Array.from(new Set(next)) } });
      },

      setBuilderConfession: (confessionMode) => {
        set({ builder: { ...get().builder, confessionMode } });
      },

      setBuilderDuaId: (selectedDuaId) => {
        set({ builder: { ...get().builder, selectedDuaId } });
      },

      setPersonalPetition: (personalPetition) => {
        set({ builder: { ...get().builder, personalPetition } });
      },

      advanceBuilderRepetition: () => {
        const cur = get().builder.repetitionCount;
        const next = cur >= 3 ? 3 : ((cur + 1) as 0 | 1 | 2 | 3);
        set({ builder: { ...get().builder, repetitionCount: next } });
      },

      resetBuilderDraft: () => {
        set({ builder: DEFAULT_BUILDER });
      },

      setQuranReturnContext: (quranReturnContext) => {
        set({ quranReturnContext });
      },
    }),
    {
      name: 'nafsi-encyclopedia-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        favoriteAsmaIds: state.favoriteAsmaIds,
        favoriteDuaIds: state.favoriteDuaIds,
        favoriteHadithIds: state.favoriteHadithIds,
        dailyDhikrCounts: state.dailyDhikrCounts,
        dailyDhikrDateKey: state.dailyDhikrDateKey,
        activeAfterPrayerVariant: state.activeAfterPrayerVariant,
        builder: state.builder,
      }),
    }
  )
);
