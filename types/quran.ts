export type ContemplativeTone =
  | 'mercy'
  | 'warning'
  | 'reflection'
  | 'supplication'
  | 'neutral';

export type MushafViewMode = 'mushaf_page' | 'verse_cards';

export type MushafThemeMode = 'ivory_day' | 'slate_night';

export interface QuranSurahMeta {
  number: number;
  name: string;
  englishName: string;
  revelationType: 'Meccan' | 'Medinan' | string;
  ayahCount: number;
  startPage: number;
}

export interface QuranAyahRecord {
  surah: number;
  ayah: number;
  page: number;
  juz: number;
  hizbQuarter: number;
  sajda: boolean;
  uthmaniText: string;
  cleanText: string;
  tafsirText: string;
  tone: ContemplativeTone;
}

export interface WaqfMarkInfo {
  id: string;
  symbol: string;
  unicodeChars: string[];
  termAr: string;
  rulingAr: string;
  exampleAr: string;
  interactiveTipAr: string;
}

export interface QuranSearchHit {
  surah: number;
  surahName: string;
  ayah: number;
  page: number;
  uthmaniText: string;
  tafsirText: string;
}

export interface QuranStoreState {
  lastPage: number;
  lastSurah: number;
  lastAyah: number;
  bookmarks: number[];
  fontSize: number;
  viewMode: MushafViewMode;
  mushafTheme: MushafThemeMode;
  contemplativeColoringEnabled: boolean;
  hasSeenColoringNotice: boolean;
  keepScreenAwake: boolean;
  setLastPosition: (page: number, surah: number, ayah: number) => void;
  toggleBookmarkPage: (page: number) => void;
  setFontSize: (size: number) => void;
  setViewMode: (mode: MushafViewMode) => void;
  setMushafTheme: (mode: MushafThemeMode) => void;
  toggleContemplativeColoring: () => void;
  acknowledgeColoringNotice: () => void;
  toggleKeepScreenAwake: () => void;
}
