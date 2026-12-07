import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  MushafThemeMode,
  MushafViewMode,
  QuranStoreState,
} from '@/types/quran';

export const useQuranStore = create<QuranStoreState>()(
  persist(
    (set, get) => ({
      lastPage: 1,
      lastSurah: 1,
      lastAyah: 1,
      bookmarks: [],
      fontSize: 25,
      viewMode: 'mushaf_page',
      mushafTheme: 'ivory_day',
      contemplativeColoringEnabled: false,
      hasSeenColoringNotice: false,
      keepScreenAwake: true,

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

      acknowledgeColoringNotice: () => set({ hasSeenColoringNotice: true }),

      toggleKeepScreenAwake: () => {
        set({ keepScreenAwake: !get().keepScreenAwake });
      },
    }),
    {
      name: 'nafsi-quran-reader-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
