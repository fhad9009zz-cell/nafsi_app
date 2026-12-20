export type CustomInkColorId = 'auto' | 'black' | 'white' | 'navy' | 'royal_blue' | 'emerald' | 'olive' | 'brown' | 'burgundy' | 'charcoal' | 'gold' | 'silver';
export type QuranThemeCategory =
  | 'aqeedah'
  | 'ahkam'
  | 'stories'
  | 'paradise'
  | 'hellfire'
  | 'dua'
  | 'akhlaq'
  | 'cosmic'
  | 'general';

export type MushafViewMode = 'mushaf_page' | 'verse_cards' | 'compact_flow';

export type MushafThemeMode =
  | 'ivory_day' | 'white_black' | 'white_blue' | 'marble_warm' | 'madinah_cream'
  | 'mint_calm' | 'olive_parchment' | 'sky_soft' | 'sand_rose' | 'pink_blossom'
  | 'slate_night' | 'navy_night' | 'emerald_night' | 'obsidian_amber' | 'amoled_gold';

export type TajweedPaletteId = 'calm_nafsi' | 'open_arabic' | 'easy_quran';

export type ThematicColorScheme = 'general_axes' | 'aysar_tafasir' | 'thematic_mushaf';
export type ThematicIntensityMode = 'auto' | 'soft' | 'medium' | 'strong' | 'deep';
export type SelectedTafsirSource = 'muyassar' | 'saadi' | 'ibn_kathir' | 'baghawi' | 'tabari';

export type QuranReciterId =
  | 'Alafasy_128kbps'
  | 'MaherAlMuaiqly128kbps'
  | 'Yasser_Ad-Dussary_128kbps'
  | 'Saood_ash-Shuraym_128kbps'
  | 'Abdurrahmaan_As-Sudais_192kbps'
  | 'Nasser_Alqatami_128kbps'
  | 'Abdullaah_3awwaad_Al-Juhaynee_128kbps'
  | 'Salah_Al_Budair_128kbps'
  | 'Muhsin_Al_Qasim_192kbps'
  | 'Hudhaify_128kbps'
  | 'Muhammad_Ayyoub_128kbps'
  | 'Ghamadi_40kbps'
  | 'Khaalid_Abdullaah_al-Qahtaanee_192kbps'
  | 'Ibrahim_Akhdar_64kbps'
  | 'Ali_Jaber_64kbps'
  | 'Abdul_Basit_Murattal_192kbps'
  | 'Minshawy_Murattal_128kbps'
  | 'Husary_128kbps'
  | 'Husary_Muallim_128kbps'
  | 'mp3q_khalid_jalil'
  | 'mp3q_badr_turki';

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
  thematicColoringEnabled: boolean;
  thematicScheme: ThematicColorScheme;
  thematicIntensity: ThematicIntensityMode;
  tajweedEnabled: boolean;
  tajweedPalette: TajweedPaletteId;
  tajweedUnderlines: boolean;
  hasSeenTajweedNotice: boolean;
  hasSeenThematicNotice: boolean;
  keepScreenAwake: boolean;
  reciterId: QuranReciterId;
  tafsirSource: SelectedTafsirSource;
  setLastPosition: (page: number, surah: number, ayah: number) => void;
  toggleBookmarkPage: (page: number) => void;
  toggleAyahBookmark: (entry: Omit<AyahBookmark, 'createdAt'>) => void;
  setFontSize: (size: number) => void;
  setViewMode: (mode: MushafViewMode) => void;
  setMushafTheme: (mode: MushafThemeMode) => void;
  toggleThematicColoring: () => void;
  setThematicScheme: (scheme: ThematicColorScheme) => void;
  setThematicIntensity: (mode: ThematicIntensityMode) => void;
  toggleTajweed: () => void;
  setTajweedPalette: (palette: TajweedPaletteId) => void;
  toggleTajweedUnderlines: () => void;
  acknowledgeTajweedNotice: () => void;
  acknowledgeThematicNotice: () => void;
  toggleKeepScreenAwake: () => void;
  setReciterId: (reciterId: QuranReciterId) => void;
  setTafsirSource: (source: SelectedTafsirSource) => void;
  hideQuickTools: boolean;
  hidePlayerBar: boolean;
  hideBottomNav: boolean;
  hideWaqfFooter: boolean;
  immersiveShowZoom: boolean;
  immersiveShowAudio: boolean;
  immersiveShowPageNav: boolean;
  toggleHideQuickTools: () => void;
  toggleHidePlayerBar: () => void;
  toggleHideBottomNav: () => void;
  toggleHideWaqfFooter: () => void;
  setAllReaderBarsHidden: (hidden: boolean) => void;
  toggleImmersiveShowZoom: () => void;
  toggleImmersiveShowAudio: () => void;
  toggleImmersiveShowPageNav: () => void;
  customInkColor: CustomInkColorId;
  setCustomInkColor: (c: CustomInkColorId) => void;
}