export type HadithGrade = 'SAHIH_THABIT' | 'HASAN_OR_DISPUTED' | 'DAIF_WARNING';

export type LegacyHadithGrade = 'sahih' | 'hasan_disputed' | 'weak_rejected';

export interface QuranVerseRef {
  surah: number;
  ayah: number;
  ayahEnd?: number;
  page?: number;
}

export type DualNamePairing = {
  isPaired: boolean;
  pairedNameId?: string;
  pairedNameLabel?: string;
  theologicalNote: string;
};

export type AsmaLifeNeedKey =
  | 'distress'
  | 'provision'
  | 'marriage_family'
  | 'guidance'
  | 'concealment'
  | 'healing'
  | 'repentance'
  | 'parents_kin'
  | 'knowledge_work'
  | 'victory_justice'
  | 'travel_safety'
  | 'gratitude';

export interface AsmaAllahEntry {
  id: string;
  orderIndex: number;
  nameDiacritized: string;
  namePlain: string;
  sourceType: 'QURAN' | 'SUNNAH' | 'BOTH';
  evidenceText: string;
  evidenceRef: string;
  quranRef?: QuranVerseRef;
  simpleMeaning: string;
  lifeApplicationDuas: Record<AsmaLifeNeedKey, string>;
  spiritualFruit: string;
  pairing?: DualNamePairing;
  isAnnexedName?: boolean;
  disputeNote?: string;
}

export type DuaCategory =
  | 'QURANIC'
  | 'PROPHETS'
  | 'PROPHETIC_JAWAMI'
  | 'SAHABA'
  | 'PRAISE_THANA'
  | 'SALAWAT';

export interface DuaEntry {
  id: string;
  category: DuaCategory;
  subCategory: string;
  prophetOrCompanionName?: string;
  surahNumber?: number;
  ayahRange?: string;
  quranRef?: QuranVerseRef;
  title: string;
  textDiacritized: string;
  textPlain: string;
  grade: HadithGrade;
  gradeDetails: string;
  attributionStatus?: 'MARFU' | 'MAWQUF' | 'QURAN';
  sourceRef: string;
  linkedAsmaIds: string[];
  contextOrSecretOfAcceptance?: string;
}

export type DhikrPeriod =
  | 'MORNING'
  | 'EVENING'
  | 'SLEEP'
  | 'WAKEUP'
  | 'POST_PRAYER'
  | 'ADHAN_MOSQUE'
  | 'WUDU_FOOD_DRESS'
  | 'TRAVEL_MAJLIS'
  | 'SEASONS_DAYS'
  | 'INSIDE_PRAYER'
  | 'HOME_FAMILY'
  | 'RUQYAH_ILLNESS'
  | 'ABSOLUTE';

export type PostPrayerVariant = '10x3' | '25x4' | '33x3_TAHLIL' | '33_33_34';

export interface DhikrEntry {
  id: string;
  period: DhikrPeriod;
  postPrayerVariant?: PostPrayerVariant;
  title: string;
  textDiacritized: string;
  textPlain: string;
  repeatCount: number;
  grade: HadithGrade;
  gradeDetails: string;
  sourceRef: string;
  quranRef?: QuranVerseRef;
  visualSceneId: string;
  useFingerCounting: boolean;
  virtueNote?: string;
  proofTextAr?: string;
}

export type VisualSceneAnimationMode =
  | 'FADE_FOAM'
  | 'GROW_TREES'
  | 'DROP_LEAVES'
  | 'TILT_SCALE'
  | 'GLOW_CHEST'
  | 'BREAK_CHAIN'
  | 'RAIN_BLOOM'
  | 'RADIATE_LANTERNS'
  | 'DAWN_HORIZON'
  | 'DUSK_SANCTUARY'
  | 'STILL_LAKE'
  | 'TRAVEL_HORIZON'
  | 'WEIGHT_CARD';

export interface VisualSceneAsset {
  id: string;
  dhikrId: string;
  titleAr: string;
  hadithBasis: string;
  localAssetPath: string;
  dominantHex: string;
  animationMode: VisualSceneAnimationMode;
  imagen4Prompt?: string;
}

export interface WarningItem {
  id: string;
  misconceptionTitle: string;
  circulatedText: string;
  grade: 'HASAN_OR_DISPUTED' | 'DAIF_WARNING';
  defectReason: string;
  scholarsVerdict: string;
  authenticAlternativeId?: string;
  authenticAlternativeText: string;
  alternativeQuranRef?: QuranVerseRef;
}

export interface AnswerTimeEntry {
  id: string;
  titleAr: string;
  evidenceTextAr: string;
  sourceRef: string;
  grade: HadithGrade;
  fiqhNoteAr: string;
  quranRef?: QuranVerseRef;
}

export interface EncyclopediaSearchHit {
  entityType: 'ASMA' | 'DUA' | 'DHIKR' | 'WARNING';
  entityId: string;
  title: string;
  subtitle: string;
  grade: HadithGrade;
  quranRef?: QuranVerseRef;
}
