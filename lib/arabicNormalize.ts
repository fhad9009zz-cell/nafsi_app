import type {
  HadithGrade,
  LegacyHadithGrade,
  QuranVerseRef,
} from '@/types/adhkar';

export function normalizeArabicForSearch(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildFtsPrefixQuery(rawInput: string): string {
  const normalized = normalizeArabicForSearch(rawInput);
  if (!normalized) return '';
  const tokens = normalized.split(' ').filter((t) => t.length >= 1);
  if (tokens.length === 0) return '';
  return tokens.map((t) => `${t}*`).join(' ');
}

export function toLegacyHadithGrade(grade: HadithGrade): LegacyHadithGrade {
  if (grade === 'SAHIH_THABIT') return 'sahih';
  if (grade === 'HASAN_OR_DISPUTED') return 'hasan_disputed';
  return 'weak_rejected';
}

export function getEncyclopediaGradeMeta(grade: HadithGrade): {
  labelAr: string;
  shortLabelAr: string;
  color: string;
  bg: string;
} {
  if (grade === 'SAHIH_THABIT') {
    return {
      labelAr: 'الدرجة 1: صحيح ثابت',
      shortLabelAr: 'صحيح ثابت',
      color: '#4E926E',
      bg: 'rgba(78, 146, 110, 0.16)',
    };
  }
  if (grade === 'HASAN_OR_DISPUTED') {
    return {
      labelAr: 'الدرجة 2: حسن أو مختلف فيه',
      shortLabelAr: 'مختلف فيه / حسن',
      color: '#C5A059',
      bg: 'rgba(197, 160, 89, 0.16)',
    };
  }
  return {
    labelAr: 'الدرجة 3: ضعيف / موضوع (تحذير)',
    shortLabelAr: 'ضعيف / تحذير',
    color: '#C26D5B',
    bg: 'rgba(194, 109, 91, 0.16)',
  };
}

export function buildQuranJumpParams(ref: QuranVerseRef): {
  surah: string;
  ayah: string;
  page?: string;
} {
  const params: { surah: string; ayah: string; page?: string } = {
    surah: String(ref.surah),
    ayah: String(ref.ayah),
  };
  if (typeof ref.page === 'number' && ref.page >= 1 && ref.page <= 604) {
    params.page = String(ref.page);
  }
  return params;
}
