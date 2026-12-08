export type ContemplativeTone =
  | 'mercy'
  | 'warning'
  | 'reflection'
  | 'supplication'
  | 'neutral';

export type QuranThemeCategory =
  | 'aqeedah'
  | 'ahkam'
  | 'stories'
  | 'akhlaq'
  | 'cosmic'
  | 'dua'
  | 'general';

export type MushafViewMode = 'mushaf_page' | 'verse_cards' | 'compact_flow';

export type MushafThemeMode = 'ivory_day' | 'slate_night';

export type TajweedPaletteId = 'calm_nafsi' | 'open_arabic' | 'easy_quran';

export type SelectedTafsirSource = 'muyassar' | 'saadi' | 'ibn_kathir';

export type QuranReciterId =
  | 'Alafasy_128kbps'
  | 'MaherAlMuaiqly128kbps'
  | 'Yasser_Ad-Dussary_128kbps'
  | 'Abdul_Basit_Murattal_192kbps'
  | 'Minshawy_Murattal_128kbps'
  | 'Husary_128kbps'
  | 'Hudhaify_128kbps';

export type TajweedRuleKey =
  | 'ghunnah'
  | 'idghaam_ghunnah'
  | 'idghaam_no_ghunnah'
  | 'idghaam_shafawi'
  | 'idghaam_mutajaanisain'
  | 'idghaam_mutaqaaribain'
  | 'ikhfa'
  | 'ikhfa_shafawi'
  | 'iqlab'
  | 'qalqalah'
  | 'madd_2'
  | 'madd_246'
  | 'madd_muttasil'
  | 'madd_munfasil'
  | 'madd_6'
  | 'hamzat_wasl'
  | 'lam_shamsiyyah'
  | 'silent';

export interface TajweedSpan {
  start: number;
  end: number;
  rule: TajweedRuleKey;
  wordText: string;
}

export interface TajweedRuleMeta {
  key: TajweedRuleKey;
  category:
    | 'ghunnah'
    | 'idghaam'
    | 'ikhfa'
    | 'iqlab'
    | 'qalqalah'
    | 'madd'
    | 'silent';
  titleAr: string;
  countsAr: string;
  reasonAr: string;
  exampleAr: string;
  underlineStyle: 'none' | 'wavy' | 'dotted' | 'double' | 'solid';
}

export interface AyahBookmark {
  surah: number;
  ayah: number;
  page: number;
  label?: string;
  createdAt: number;
}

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
  themeCategory?: QuranThemeCategory;
}

export interface WaqfMarkInfo {
  id: string;
  symbol: string;
  unicodeChars: string[];
  termAr: string;
  rulingAr: string;
  exampleAr: string;
  interactiveTipAr: string;
  category?: 'waqf' | 'sakt' | 'sad_seen' | 'sajdah' | 'hizb';
}

export interface SaktPositionInfo {
  id: string;
  surah: number;
  ayah: number;
  locationLabelAr: string;
  wordAr: string;
  status: 'obligatory' | 'permissible';
  hasSymbolInMushaf: boolean;
  explanationAr: string;
}

export interface WaqfCategoryInfo {
  id: string;
  titleAr: string;
  definitionAr: string;
  exampleAr: string;
}

export interface QuranSearchHit {
  surah: number;
  surahName: string;
  ayah: number;
  page: number;
  uthmaniText: string;
  tafsirText: string;
  matchScore?: number;
  matchHintAr?: string;
}

export interface QuranStoreState {
  lastPage: number;
  lastSurah: number;
  lastAyah: number;
  bookmarks: number[];
  ayahBookmarks: AyahBookmark[];
  fontSize: number;
  viewMode: MushafViewMode;
  mushafTheme: MushafThemeMode;
  contemplativeColoringEnabled: boolean;
  thematicColoringEnabled: boolean;
  tajweedEnabled: boolean;
  tajweedPalette: TajweedPaletteId;
  tajweedUnderlines: boolean;
  hasSeenColoringNotice: boolean;
  hasSeenTajweedNotice: boolean;
  keepScreenAwake: boolean;
  reciterId: QuranReciterId;
  tafsirSource: SelectedTafsirSource;
  setLastPosition: (page: number, surah: number, ayah: number) => void;
  toggleBookmarkPage: (page: number) => void;
  toggleAyahBookmark: (entry: Omit<AyahBookmark, 'createdAt'>) => void;
  setFontSize: (size: number) => void;
  setViewMode: (mode: MushafViewMode) => void;
  setMushafTheme: (mode: MushafThemeMode) => void;
  toggleContemplativeColoring: () => void;
  toggleThematicColoring: () => void;
  toggleTajweed: () => void;
  setTajweedPalette: (palette: TajweedPaletteId) => void;
  toggleTajweedUnderlines: () => void;
  acknowledgeColoringNotice: () => void;
  acknowledgeTajweedNotice: () => void;
  toggleKeepScreenAwake: () => void;
  setReciterId: (reciterId: QuranReciterId) => void;
  setTafsirSource: (source: SelectedTafsirSource) => void;
}
