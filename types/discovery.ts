import type { HadithGrade, QuranVerseRef } from '@/types/adhkar';

export type SalafiTafsirFive =
  | 'muyassar'
  | 'saadi'
  | 'ibn_kathir'
  | 'baghawi'
  | 'tabari';

export type DiscoverySourceTier =
  | 'saudi_official'
  | 'salafi_fiqh_hadith'
  | 'reference_library'
  | 'excluded_non_salafi';

export interface DiscoverySourceMatrixItem {
  id: string;
  tier: DiscoverySourceTier;
  tierTitleAr: string;
  sourcesAr: string;
  policyAr: string;
}

export interface DiscoveryQuranAnchor {
  id: string;
  surah: number;
  ayah: number;
  ayahEnd?: number;
  labelAr: string;
  tafsirSummaryAr: string;
  scholarlyRefAr: string;
}

export interface DiscoverySunnahEvidence {
  id: string;
  topic: 'modesty' | 'sihr';
  titleAr: string;
  contextAr: string;
  textAr: string;
  lessonsAr: string[];
  sourceRefAr: string;
  grade: HadithGrade;
}

export interface DiscoveryFiqhRule {
  id: string;
  domainAr: string;
  verdictAr: string;
  detailsAr: string;
  refAr: string;
}

export interface DiscoveryGentlePath {
  id: string;
  stepNumber: number;
  titleAr: string;
  badgeAr: string;
  painPointAr: string;
  gentleTruthAr: string;
  practicalStepAr: string;
  evidenceTextAr: string;
  sourceRefAr: string;
}

export interface DiscoverySihrFoundation {
  id: string;
  titleAr: string;
  summaryAr: string;
  evidenceAr: string;
  scholarNoteAr: string;
  sourceRefAr: string;
  quranRef?: QuranVerseRef;
}

export interface DiscoveryProtocolStep {
  id: string;
  orderIndex: number;
  titleAr: string;
  badgeAr: string;
  stepsAr: string[];
  sourceRefAr: string;
  medicalNoteAr?: string;
}

export interface DiscoveryRuqyahItem {
  id: string;
  titleAr: string;
  section: 'quran' | 'dua';
  quranRef?: QuranVerseRef;
  duaTextAr?: string;
  repeatCount: number;
  sourceRefAr: string;
  usageNoteAr: string;
}

export interface DiscoveryBidahWarning {
  id: string;
  titleAr: string;
  verdictAr: string;
  scholarRefAr: string;
}
