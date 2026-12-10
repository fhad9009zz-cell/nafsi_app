import type { HadithGrade } from '@/types/nafsi';

export type TasbihVisualSceneId =
  | 'sea_foam' | 'paradise_plants' | 'autumn_tree'
  | 'heaven_treasure' | 'broken_chain' | 'heavy_scale'
  | 'rain_bloom' | 'salawat_lanterns' | 'dawn_horizon'
  | 'dusk_sanctuary' | 'still_lake' | 'card_scale';

export interface TasbihPhraseStep {
  phraseAr: string;
  targetCount: number;
}

export interface TasbihScenePreset {
  id: string;
  sceneId: TasbihVisualSceneId;
  titleAr: string;
  subtitleAr: string;
  dhikrTextAr: string;
  targetCount: number;
  steps?: TasbihPhraseStep[];
  promisedRewardAr: string;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
  sceneStartDescAr: string;
  sceneEndDescAr: string;
}

export interface AfterPrayerFormula {
  id: string;
  index: number;
  titleAr: string;
  badgeAr: string;
  totalCount: number;
  steps: TasbihPhraseStep[];
  sceneId: TasbihVisualSceneId;
  sourceCitation: string;
  shariaRuleNoteAr: string;
}

export type DuaNeedCategory =
  | 'opening'
  | 'rizq'
  | 'forgiveness'
  | 'distress_healing'
  | 'guidance_knowledge'
  | 'protection_victory'
  | 'family_offspring';

export interface AsmaAlHusnaEntry {
  id: string;
  nameAr: string;
  category: DuaNeedCategory;
  verificationStatus: 'authentic_agreed' | 'disputed_caution' | 'attribute_not_name';
  verificationNoteAr: string;
  suggestedDuaAr: string;
}

export interface ProphetDuaEntry {
  id: string;
  prophetNameAr: string;
  emotionalContextAr: string;
  quranTextAr: string;
  surahRefAr: string;
  sceneIdeaAr: string;
}

export interface CompanionOrAdhkarEntry {
  id: string;
  group: 'morning' | 'evening' | 'sleep' | 'nature' | 'companions' | 'raqaiq';
  titleAr: string;
  textAr: string;
  repeatCount: number;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
  benefitAr: string;
}

export interface HadithAlertEntry {
  id: string;
  widespreadTextAr: string;
  rulingLabelAr: string;
  scholarlyReasonAr: string;
  authenticAlternativeAr: string;
  alternativeSourceAr: string;
}

export interface ModestyCovenantEntry {
  id: string;
  titleAr: string;
  temptationContextAr: string;
  promiseVerseOrHadithAr: string;
  sourceCitation: string;
  actionStepAr: string;
}

export interface DhikrStoreState {
  totalTasbeehCount: number;
  afterPrayerRotationIndex: number;
  leftForAllahCount: number;
  lastLeftForAllahDate: string | null;
  completedPresetIdsToday: string[];
  lastCompletedDateKey: string;
  incrementTotalTasbeeh: (amount?: number) => void;
  advanceAfterPrayerRotation: () => void;
  markPresetCompletedToday: (presetId: string, dateKey: string) => void;
  recordLeftForAllahVictory: (dateKey: string) => void;
}
