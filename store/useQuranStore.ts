import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AyahBookmark,
  CustomInkColorId,
  MushafThemeMode,
  MushafViewMode,
  QuranReciterId,
  QuranStoreState,
  SelectedTafsirSource,
  TajweedPaletteId,
  ThematicColorScheme,
  ThematicIntensityMode,
} from '@/types/quran';

export const MIN_QURAN_FONT_SIZE = 14;
export const MAX_QURAN_FONT_SIZE = 44;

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
      thematicColoringEnabled: false,
      thematicScheme: 'general_axes',
      thematicIntensity: 'auto',
      tajweedEnabled: false,
      tajweedPalette: 'calm_nafsi',
      tajweedUnderlines: false,
      customInkColor: 'auto',
      hasSeenTajweedNotice: false,
      hasSeenThematicNotice: false,
      keepScreenAwake: true,
      reciterId: 'Alafasy_128kbps',
      tafsirSource: 'muyassar',
      hideQuickTools: false,
      hidePlayerBar: false,
      hideBottomNav: false,
      hideWaqfFooter: false,
      immersiveShowZoom: false,
      immersiveShowAudio: false,
      immersiveShowPageNav: false,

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
        const safe = Number.isFinite(size) ? Math.round(size) : 25;
        set({ fontSize: Math.max(MIN_QURAN_FONT_SIZE, Math.min(MAX_QURAN_FONT_SIZE, safe)) });
      },

      setViewMode: (mode: MushafViewMode) => set({ viewMode: mode }),

      setMushafTheme: (mode: MushafThemeMode) => set({ mushafTheme: mode }),

      setThematicScheme: (thematicScheme: ThematicColorScheme) => set({ thematicScheme }),
      setThematicIntensity: (thematicIntensity: ThematicIntensityMode) => set({ thematicIntensity }),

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

      setCustomInkColor: (customInkColor: CustomInkColorId) => set({ customInkColor }),
      setTajweedPalette: (tajweedPalette: TajweedPaletteId) => {
        set({ tajweedPalette });
      },

      toggleTajweedUnderlines: () => {
        set({ tajweedUnderlines: !get().tajweedUnderlines });
      },

      acknowledgeTajweedNotice: () => set({ hasSeenTajweedNotice: true }),
      acknowledgeThematicNotice: () => set({ hasSeenThematicNotice: true }),

      toggleKeepScreenAwake: () => {
        set({ keepScreenAwake: !get().keepScreenAwake });
      },

      setReciterId: (reciterId: QuranReciterId) => set({ reciterId }),

      setTafsirSource: (tafsirSource: SelectedTafsirSource) =>
        set({ tafsirSource }),
      toggleHideQuickTools: () => set({ hideQuickTools: !get().hideQuickTools }),
      toggleHidePlayerBar: () => set({ hidePlayerBar: !get().hidePlayerBar }),
      toggleHideBottomNav: () => set({ hideBottomNav: !get().hideBottomNav }),
      toggleHideWaqfFooter: () => set({ hideWaqfFooter: !get().hideWaqfFooter }),
      setAllReaderBarsHidden: (hidden: boolean) =>
        set({
          hideQuickTools: hidden,
          hidePlayerBar: hidden,
          hideBottomNav: hidden,
          hideWaqfFooter: hidden,
        }),
      toggleImmersiveShowZoom: () => set({ immersiveShowZoom: !get().immersiveShowZoom }),
      toggleImmersiveShowAudio: () => set({ immersiveShowAudio: !get().immersiveShowAudio }),
      toggleImmersiveShowPageNav: () => set({ immersiveShowPageNav: !get().immersiveShowPageNav }),
    }),
    {
      name: 'nafsi-quran-reader-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);