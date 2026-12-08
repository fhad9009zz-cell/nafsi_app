import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AyahBookmark,
  MushafThemeMode,
  MushafViewMode,
  QuranReciterId,
  QuranStoreState,
  SelectedTafsirSource,
  TajweedPaletteId,
} from '@/types/quran';

export const useQuranStore = create<QuranStoreState>()(
  persist(
    (set, get) => ({
      lastPage: 1,
      lastSurah: 1,
      lastAyah: 1,
      bookmarks: [],
      ayahBookmarks: [],
      fontSize: 25,
      viewMode: 'mushaf_page',
      mushafTheme: 'ivory_day',
      contemplativeColoringEnabled: false,
      thematicColoringEnabled: false,
      tajweedEnabled: false,
      tajweedPalette: 'calm_nafsi',
      tajweedUnderlines: false,
      hasSeenColoringNotice: false,
      hasSeenTajweedNotice: false,
      keepScreenAwake: true,
      reciterId: 'Alafasy_128kbps',
      tafsirSource: 'muyassar',

      setLastPosition: (page, surah, ayah) => {
        set({
          lastPage: Math.max(1, Math.min(604, page)),
          lastSurah: surah,
          lastAyah: ayah,
        });
      },

      toggleBookmarkPage: (page) => {
        const current = get().bookmarks;
        const exists = current.includes(page);
        set({
          bookmarks: exists
            ? current.filter((p) => p !== page)
            : [...current, page].sort((a, b) => a - b),
        });
      },

      toggleAyahBookmark: (entry: Omit<AyahBookmark, 'createdAt'>) => {
        const current = get().ayahBookmarks ?? [];
        const exists = current.some(
          (b) => b.surah === entry.surah && b.ayah === entry.ayah
        );
        set({
          ayahBookmarks: exists
            ? current.filter(
                (b) => !(b.surah === entry.surah && b.ayah === entry.ayah)
              )
            : [
                {
                  ...entry,
                  createdAt: Date.now(),
                },
                ...current,
              ],
        });
      },

      setFontSize: (size) => {
        set({ fontSize: Math.max(18, Math.min(36, size)) });
      },

      setViewMode: (mode: MushafViewMode) => set({ viewMode: mode }),

      setMushafTheme: (mode: MushafThemeMode) => set({ mushafTheme: mode }),

      toggleContemplativeColoring: () => {
        set({
          contemplativeColoringEnabled: !get().contemplativeColoringEnabled,
        });
      },

      toggleThematicColoring: () => {
        set({
          thematicColoringEnabled: !get().thematicColoringEnabled,
        });
      },

      toggleTajweed: () => {
        set({
          tajweedEnabled: !get().tajweedEnabled,
        });
      },

      setTajweedPalette: (tajweedPalette: TajweedPaletteId) => {
        set({ tajweedPalette });
      },

      toggleTajweedUnderlines: () => {
        set({ tajweedUnderlines: !get().tajweedUnderlines });
      },

      acknowledgeColoringNotice: () => set({ hasSeenColoringNotice: true }),

      acknowledgeTajweedNotice: () => set({ hasSeenTajweedNotice: true }),

      toggleKeepScreenAwake: () => {
        set({ keepScreenAwake: !get().keepScreenAwake });
      },

      setReciterId: (reciterId: QuranReciterId) => set({ reciterId }),

      setTafsirSource: (tafsirSource: SelectedTafsirSource) =>
        set({ tafsirSource }),
    }),
    {
      name: 'nafsi-quran-reader-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
