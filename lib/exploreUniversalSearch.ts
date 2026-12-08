import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import { MODESTY_LEFT_FOR_ALLAH_BANK } from '@/data/duasAndAdhkarData';
import { ALL_DUAS_ENCYCLOPEDIA } from '@/data/duasEncyclopedia';
import {
  AFTER_PRAYER_ROTATION_FORMULAS,
  TASBIH_VISUAL_SCENES,
} from '@/data/tasbihScenesData';
import { WARNING_OBSERVER_ITEMS } from '@/data/warningObserver';
import { normalizeArabicForSearch } from '@/lib/arabicNormalize';
import { searchQuranOffline } from '@/lib/quranDb';
import type { QuranVerseRef } from '@/types/adhkar';

export type ExploreScope =
  | 'all'
  | 'quran'
  | 'asma_dua'
  | 'adhkar_tasbih'
  | 'radar_modesty';

export type ExploreResultTarget =
  | { kind: 'quran'; page: number; surah: number; ayah: number }
  | { kind: 'duas'; tab: 'asma' | 'duas' | 'adhkar' | 'radar'; q: string }
  | { kind: 'tasbih' }
  | { kind: 'modesty' };

export interface ExploreSearchResult {
  id: string;
  scope: Exclude<ExploreScope, 'all'>;
  badgeAr: string;
  titleAr: string;
  bodyAr: string;
  metaAr?: string;
  isUthmani?: boolean;
  target: ExploreResultTarget;
  quranJump?: QuranVerseRef;
}

export async function searchAllExploreSections(
  rawQuery: string
): Promise<ExploreSearchResult[]> {
  const trimmed = rawQuery.trim();
  const q = normalizeArabicForSearch(trimmed);
  if (trimmed.length < 2 && q.length < 2) return [];

  const results: ExploreSearchResult[] = [];
  const quranHits = await searchQuranOffline(trimmed, 12);

  for (const h of quranHits) {
    results.push({
      id: `q:${h.surah}:${h.ayah}`,
      scope: 'quran',
      badgeAr: 'القرآن الكريم',
      titleAr: `${h.surahName} • آية ${h.ayah}`,
      bodyAr: h.uthmaniText,
      metaAr: h.matchHintAr ? `ص ${h.page} • ${h.matchHintAr}` : `ص ${h.page}`,
      isUthmani: true,
      target: { kind: 'quran', page: h.page, surah: h.surah, ayah: h.ayah },
    });
  }

  if (!q) return results;

  for (const a of ASMA_ALLAH_99) {
    const haystack = normalizeArabicForSearch(
      `${a.namePlain} ${a.simpleMeaning} ${a.spiritualFruit} ${a.evidenceRef}`
    );
    if (haystack.includes(q)) {
      results.push({
        id: `asma:${a.id}`,
        scope: 'asma_dua',
        badgeAr: 'اسم حسنى',
        titleAr: `${a.nameDiacritized} (#${a.orderIndex})`,
        bodyAr: a.simpleMeaning,
        metaAr: a.evidenceRef,
        target: { kind: 'duas', tab: 'asma', q: a.namePlain },
        quranJump: a.quranRef,
      });
    }
  }

  for (const d of ALL_DUAS_ENCYCLOPEDIA) {
    const haystack = normalizeArabicForSearch(
      `${d.title} ${d.textPlain} ${d.subCategory} ${d.prophetOrCompanionName ?? ''}`
    );
    if (haystack.includes(q)) {
      const badge =
        d.category === 'PRAISE_THANA'
          ? 'ثناء على الله'
          : d.category === 'PROPHETS'
            ? 'دعاء نبي'
            : d.category === 'SAHABA'
              ? 'مأثور الصحابة'
              : 'دعاء مأثور';
      results.push({
        id: `dua:${d.id}`,
        scope: 'asma_dua',
        badgeAr: badge,
        titleAr: d.title,
        bodyAr: d.textDiacritized,
        metaAr: d.sourceRef,
        target: { kind: 'duas', tab: 'duas', q: d.title },
        quranJump: d.quranRef,
      });
    }
  }

  for (const z of ADHKAR_DAILY_ENTRIES) {
    const haystack = normalizeArabicForSearch(`${z.title} ${z.textPlain} ${z.virtueNote ?? ''}`);
    if (haystack.includes(q)) {
      results.push({
        id: `dhikr:${z.id}`,
        scope: 'adhkar_tasbih',
        badgeAr: 'ذكر يومي',
        titleAr: z.title,
        bodyAr: z.textDiacritized,
        metaAr: `${z.repeatCount}× • ${z.sourceRef}`,
        target: { kind: 'duas', tab: 'adhkar', q: z.title },
        quranJump: z.quranRef,
      });
    }
  }

  for (const t of TASBIH_VISUAL_SCENES) {
    const haystack = normalizeArabicForSearch(
      `${t.titleAr} ${t.subtitleAr} ${t.dhikrTextAr} ${t.promisedRewardAr}`
    );
    if (haystack.includes(q)) {
      results.push({
        id: `tasbih:${t.id}`,
        scope: 'adhkar_tasbih',
        badgeAr: 'تسبيح بالأنامل',
        titleAr: t.titleAr,
        bodyAr: t.dhikrTextAr,
        metaAr: t.promisedRewardAr,
        target: { kind: 'tasbih' },
      });
    }
  }

  for (const f of AFTER_PRAYER_ROTATION_FORMULAS) {
    const haystack = normalizeArabicForSearch(`${f.titleAr} ${f.badgeAr} ${f.shariaRuleNoteAr}`);
    if (haystack.includes(q)) {
      results.push({
        id: `formula:${f.id}`,
        scope: 'adhkar_tasbih',
        badgeAr: 'دبر الصلاة',
        titleAr: f.titleAr,
        bodyAr: f.shariaRuleNoteAr,
        metaAr: f.badgeAr,
        target: { kind: 'tasbih' },
      });
    }
  }

  for (const w of WARNING_OBSERVER_ITEMS) {
    const haystack = normalizeArabicForSearch(
      `${w.misconceptionTitle} ${w.circulatedText} ${w.authenticAlternativeText}`
    );
    if (haystack.includes(q)) {
      results.push({
        id: `warn:${w.id}`,
        scope: 'radar_modesty',
        badgeAr: 'مرصد التحذير',
        titleAr: w.misconceptionTitle,
        bodyAr: `البديل الصحيح: ${w.authenticAlternativeText}`,
        metaAr: w.scholarsVerdict,
        target: { kind: 'duas', tab: 'radar', q: w.misconceptionTitle },
        quranJump: w.alternativeQuranRef,
      });
    }
  }

  for (const m of MODESTY_LEFT_FOR_ALLAH_BANK) {
    const haystack = normalizeArabicForSearch(
      `${m.titleAr} ${m.temptationContextAr} ${m.promiseVerseOrHadithAr} ${m.actionStepAr}`
    );
    if (haystack.includes(q)) {
      results.push({
        id: `modesty:${m.id}`,
        scope: 'radar_modesty',
        badgeAr: 'حراسة الجوارح',
        titleAr: m.titleAr,
        bodyAr: m.promiseVerseOrHadithAr,
        metaAr: m.actionStepAr,
        target: { kind: 'modesty' },
      });
    }
  }

  return results;
}
