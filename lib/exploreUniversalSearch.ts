import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import {
  DISCOVERY_BIDAH_WARNINGS, DISCOVERY_GENTLE_PATHS, DISCOVERY_MODESTY_FIQH_RULES,
  DISCOVERY_MODESTY_QURAN_ANCHORS, DISCOVERY_MODESTY_SUNNAH, DISCOVERY_RUQYAH_PRESCRIPTION,
  DISCOVERY_SIHR_FOUNDATIONS, DISCOVERY_SIHR_PROTOCOL,
} from '@/data/discoveryShieldData';
import { DREAM_QURAN_MODELS, DREAM_SCHOLAR_GUIDANCE, DREAM_THREE_TYPES, NIGHTMARE_SIX_STEPS } from '@/data/dreamEtiquetteData';
import { DEPICTION_BAN_RULINGS, ISRAILIYYAT_THREE_RULES, MUHAMMAD_PROPHETIC_PRIVILEGES, OFFLINE_HADITH_BOOKS_MAP, PROPHETS_PURIFICATION_TABLE, PROPHETS_QURAN_TIMELINE } from '@/data/prophetsEncyclopediaData';
import { MODESTY_LEFT_FOR_ALLAH_BANK } from '@/data/duasAndAdhkarData';
import { ALL_DUAS_ENCYCLOPEDIA } from '@/data/duasEncyclopedia';
import { AFTER_PRAYER_ROTATION_FORMULAS, TASBIH_VISUAL_SCENES } from '@/data/tasbihScenesData';
import { SADAQAH_ENTRIES } from '@/data/sadaqahData';
import { SAUDI_VERIFY_KB_ITEMS, type VerifyCategory } from '@/data/saudiVerifyKb';
import { WARNING_OBSERVER_ITEMS } from '@/data/warningObserver';
import { normalizeArabicForSearch } from '@/lib/arabicNormalize';
import { scoreArabicFuzzyMatch } from '@/lib/smartFuzzySearch';
import { searchQuranOffline } from '@/lib/quranDb';
import type { QuranVerseRef } from '@/types/adhkar';

export type ExploreScope = 'all' | 'quran' | 'verify' | 'asma_dua' | 'adhkar_tasbih' | 'radar_modesty' | 'dreams' | 'prophets';
export type GazeTargetTab = 'covenant' | 'verses' | 'dialogue';
export type ModestyTargetTab = 'quran' | 'sunnah' | 'fiqh' | 'sources';
export type RuqyahTargetTab = 'ruqyah' | 'bidah';
export type DreamsTargetTab = 'emergency' | 'types' | 'scholars';
export type ProphetsTargetTab = 'timeline' | 'muhammad' | 'purification' | 'books';

export type ExploreResultTarget =
  | { kind: 'quran'; page: number; surah: number; ayah: number }
  | { kind: 'duas'; tab: 'asma' | 'duas' | 'adhkar' | 'radar'; q: string }
  | { kind: 'tasbih' }
  | { kind: 'gaze'; tab?: GazeTargetTab }
  | { kind: 'modesty'; tab?: ModestyTargetTab }
  | { kind: 'ruqyah'; tab?: RuqyahTargetTab }
  | { kind: 'dreams'; tab?: DreamsTargetTab; emergency?: boolean }
  | { kind: 'prophets'; tab?: ProphetsTargetTab }
  | { kind: 'sadaqah' }
  | { kind: 'verify'; cat?: VerifyCategory; q?: string };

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

export async function searchAllExploreSections(rawQuery: string): Promise<ExploreSearchResult[]> {
  const trimmed = rawQuery.trim();
  const q = normalizeArabicForSearch(trimmed);
  if (trimmed.length < 2 && q.length < 2) return [];

  const quranResults: ExploreSearchResult[] = [];
  const quranHits = await searchQuranOffline(trimmed, 12);

  for (const h of quranHits) {
    quranResults.push({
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
  if (!q) return quranResults;

  const scoredOthers: { item: ExploreSearchResult; idx: number; score: number }[] = [];

  const pushIfMatched = (normHaystack: string, buildItem: () => ExploreSearchResult) => {
    const baseScore = scoreArabicFuzzyMatch(trimmed, normHaystack);
    const hasExactSubstring = normHaystack.includes(q);
    if (baseScore < 56 && !hasExactSubstring) return;

    const item = buildItem();
    const titleMatches = normalizeArabicForSearch(item.titleAr).includes(q);
    const finalScore = Math.max(56, baseScore) + (titleMatches ? 15 : 0);
    scoredOthers.push({ item, idx: scoredOthers.length, score: finalScore });
  };

  for (const a of ASMA_ALLAH_99) {
    const haystack = normalizeArabicForSearch(`${a.namePlain} ${a.simpleMeaning} ${a.spiritualFruit} ${a.evidenceRef}`);
    pushIfMatched(haystack, () => ({
      id: `asma:${a.id}`,
      scope: 'asma_dua',
      badgeAr: 'اسم حسنى',
      titleAr: `${a.nameDiacritized} (#${a.orderIndex})`,
      bodyAr: a.simpleMeaning,
      metaAr: a.evidenceRef,
      target: { kind: 'duas', tab: 'asma', q: a.namePlain },
      quranJump: a.quranRef,
    }));
  }

  for (const d of ALL_DUAS_ENCYCLOPEDIA) {
    const haystack = normalizeArabicForSearch(`${d.title} ${d.textPlain} ${d.subCategory} ${d.prophetOrCompanionName ?? ''}`);
    pushIfMatched(haystack, () => {
      const badge =
        d.category === 'PRAISE_THANA'
          ? 'ثناء على الله'
          : d.category === 'PROPHETS'
            ? 'دعاء نبي'
            : d.category === 'SAHABA'
              ? 'مأثور الصحابة'
              : 'دعاء مأثور';
      return {
        id: `dua:${d.id}`,
        scope: 'asma_dua',
        badgeAr: badge,
        titleAr: d.title,
        bodyAr: d.textDiacritized,
        metaAr: d.sourceRef,
        target: { kind: 'duas', tab: 'duas', q: d.title },
        quranJump: d.quranRef,
      };
    });
  }

  for (const z of ADHKAR_DAILY_ENTRIES) {
    const haystack = normalizeArabicForSearch(`${z.title} ${z.textPlain} ${z.virtueNote ?? ''}`);
    pushIfMatched(haystack, () => ({
      id: `dhikr:${z.id}`,
      scope: 'adhkar_tasbih',
      badgeAr: 'ذكر يومي',
      titleAr: z.title,
      bodyAr: z.textDiacritized,
      metaAr: `${z.repeatCount}× • ${z.sourceRef}`,
      target: { kind: 'duas', tab: 'adhkar', q: z.title },
      quranJump: z.quranRef,
    }));
  }

  for (const t of TASBIH_VISUAL_SCENES) {
    const haystack = normalizeArabicForSearch(`${t.titleAr} ${t.subtitleAr} ${t.dhikrTextAr} ${t.promisedRewardAr}`);
    pushIfMatched(haystack, () => ({
      id: `tasbih:${t.id}`,
      scope: 'adhkar_tasbih',
      badgeAr: 'تسبيح بالأنامل',
      titleAr: t.titleAr,
      bodyAr: t.dhikrTextAr,
      metaAr: t.promisedRewardAr,
      target: { kind: 'tasbih' },
    }));
  }

  for (const f of AFTER_PRAYER_ROTATION_FORMULAS) {
    const haystack = normalizeArabicForSearch(`${f.titleAr} ${f.badgeAr} ${f.shariaRuleNoteAr}`);
    pushIfMatched(haystack, () => ({
      id: `formula:${f.id}`,
      scope: 'adhkar_tasbih',
      badgeAr: 'دبر الصلاة',
      titleAr: f.titleAr,
      bodyAr: f.shariaRuleNoteAr,
      metaAr: f.badgeAr,
      target: { kind: 'tasbih' },
    }));
  }

  for (const w of WARNING_OBSERVER_ITEMS) {
    const haystack = normalizeArabicForSearch(`${w.misconceptionTitle} ${w.circulatedText} ${w.authenticAlternativeText}`);
    pushIfMatched(haystack, () => ({
      id: `warn:${w.id}`,
      scope: 'radar_modesty',
      badgeAr: 'مرصد التحذير',
      titleAr: w.misconceptionTitle,
      bodyAr: `البديل الصحيح: ${w.authenticAlternativeText}`,
      metaAr: w.scholarsVerdict,
      target: { kind: 'duas', tab: 'radar', q: w.misconceptionTitle },
      quranJump: w.alternativeQuranRef,
    }));
  }

  for (const m of MODESTY_LEFT_FOR_ALLAH_BANK) {
    const haystack = normalizeArabicForSearch(`${m.titleAr} ${m.temptationContextAr} ${m.promiseVerseOrHadithAr} ${m.actionStepAr}`);
    pushIfMatched(haystack, () => ({
      id: `modesty:${m.id}`,
      scope: 'radar_modesty',
      badgeAr: 'حراسة الجوارح',
      titleAr: m.titleAr,
      bodyAr: m.promiseVerseOrHadithAr,
      metaAr: m.actionStepAr,
      target: { kind: 'gaze', tab: 'covenant' },
    }));
  }

  for (const a of DISCOVERY_MODESTY_QURAN_ANCHORS) {
    const haystack = normalizeArabicForSearch(`${a.labelAr} ${a.tafsirSummaryAr} ${a.scholarlyRefAr}`);
    pushIfMatched(haystack, () => {
      const isGazeQ = a.id === 'mod_q_noor_30' || a.id === 'mod_q_yusuf_23' || a.id === 'mod_q_qasas_25';
      return {
        id: `disc_q:${a.id}`,
        scope: 'radar_modesty',
        badgeAr: isGazeQ ? 'غض البصر والعفة' : 'الحجاب والستر',
        titleAr: a.labelAr,
        bodyAr: a.tafsirSummaryAr,
        metaAr: a.scholarlyRefAr,
        target: isGazeQ ? { kind: 'gaze', tab: 'verses' } : { kind: 'modesty', tab: 'quran' },
        quranJump: { surah: a.surah, ayah: a.ayah, ayahEnd: a.ayahEnd },
      };
    });
  }

  for (const s of DISCOVERY_MODESTY_SUNNAH) {
    const haystack = normalizeArabicForSearch(`${s.titleAr} ${s.contextAr} ${s.textAr} ${s.lessonsAr.join(' ')}`);
    pushIfMatched(haystack, () => {
      const isGazeS = s.id === 'sun_fadl_ibn_abbas' || s.id === 'sun_ali_gaze' || s.id === 'sun_fence_fitnah';
      return {
        id: `disc_s:${s.id}`,
        scope: 'radar_modesty',
        badgeAr: isGazeS ? 'سنة غض البصر' : 'سنة الحجاب والستر',
        titleAr: s.titleAr,
        bodyAr: s.textAr,
        metaAr: s.sourceRefAr,
        target: isGazeS ? { kind: 'gaze', tab: 'verses' } : { kind: 'modesty', tab: 'sunnah' },
      };
    });
  }

  for (const r of DISCOVERY_MODESTY_FIQH_RULES) {
    const haystack = normalizeArabicForSearch(`${r.domainAr} ${r.verdictAr} ${r.detailsAr} ${r.refAr}`);
    pushIfMatched(haystack, () => {
      const isGazeF = r.id === 'fiqh_man_rules';
      return {
        id: `disc_f:${r.id}`,
        scope: 'radar_modesty',
        badgeAr: isGazeF ? 'ضوابط العفة' : 'فقه الحجاب والستر',
        titleAr: r.domainAr,
        bodyAr: r.verdictAr,
        metaAr: r.detailsAr,
        target: isGazeF ? { kind: 'gaze', tab: 'verses' } : { kind: 'modesty', tab: 'fiqh' },
      };
    });
  }

  for (const g of DISCOVERY_GENTLE_PATHS) {
    const haystack = normalizeArabicForSearch(`${g.titleAr} ${g.painPointAr} ${g.gentleTruthAr} ${g.evidenceTextAr}`);
    pushIfMatched(haystack, () => ({
      id: `disc_g:${g.id}`,
      scope: 'radar_modesty',
      badgeAr: 'حوار هادئ',
      titleAr: g.titleAr,
      bodyAr: g.gentleTruthAr,
      metaAr: g.evidenceTextAr,
      target: { kind: 'gaze', tab: 'dialogue' },
    }));
  }

  for (const sf of DISCOVERY_SIHR_FOUNDATIONS) {
    const haystack = normalizeArabicForSearch(`${sf.titleAr} ${sf.summaryAr} ${sf.evidenceAr} ${sf.scholarNoteAr}`);
    pushIfMatched(haystack, () => ({
      id: `disc_sf:${sf.id}`,
      scope: 'radar_modesty',
      badgeAr: 'حصن التوحيد',
      titleAr: sf.titleAr,
      bodyAr: sf.summaryAr,
      metaAr: sf.sourceRefAr,
      target: { kind: 'ruqyah', tab: 'bidah' },
      quranJump: sf.quranRef,
    }));
  }

  for (const sp of DISCOVERY_SIHR_PROTOCOL) {
    const haystack = normalizeArabicForSearch(`${sp.titleAr} ${sp.badgeAr} ${sp.stepsAr.join(' ')}`);
    pushIfMatched(haystack, () => ({
      id: `disc_sp:${sp.id}`,
      scope: 'radar_modesty',
      badgeAr: 'السدر والرقية',
      titleAr: sp.titleAr,
      bodyAr: sp.stepsAr[0] ?? '',
      metaAr: sp.sourceRefAr,
      target: { kind: 'ruqyah', tab: 'ruqyah' },
    }));
  }

  for (const rq of DISCOVERY_RUQYAH_PRESCRIPTION) {
    const haystack = normalizeArabicForSearch(`${rq.titleAr} ${rq.duaTextAr ?? ''} ${rq.usageNoteAr} ${rq.sourceRefAr}`);
    pushIfMatched(haystack, () => ({
      id: `disc_rq:${rq.id}`,
      scope: 'radar_modesty',
      badgeAr: 'الرقية الشرعية',
      titleAr: rq.titleAr,
      bodyAr: rq.duaTextAr ?? rq.usageNoteAr,
      metaAr: `${rq.repeatCount}× • ${rq.sourceRefAr}`,
      target: { kind: 'ruqyah', tab: 'ruqyah' },
      quranJump: rq.quranRef,
    }));
  }

  for (const bd of DISCOVERY_BIDAH_WARNINGS) {
    const haystack = normalizeArabicForSearch(`${bd.titleAr} ${bd.verdictAr} ${bd.scholarRefAr}`);
    pushIfMatched(haystack, () => ({
      id: `disc_bd:${bd.id}`,
      scope: 'radar_modesty',
      badgeAr: 'تحذير البدع',
      titleAr: bd.titleAr,
      bodyAr: bd.verdictAr,
      metaAr: bd.scholarRefAr,
      target: { kind: 'ruqyah', tab: 'bidah' },
    }));
  }

  for (const dr of DREAM_THREE_TYPES) {
    const haystack = normalizeArabicForSearch(`${dr.titleAr} ${dr.sourceAr} ${dr.rulingAr} ${dr.tellOthersRuleAr} رؤيا حلم احلام منام كابوس`);
    pushIfMatched(haystack, () => ({
      id: `dream:${dr.id}`,
      scope: 'dreams',
      badgeAr: 'آداب الرؤيا',
      titleAr: dr.titleAr,
      bodyAr: dr.rulingAr,
      metaAr: dr.tellOthersRuleAr,
      target: { kind: 'dreams', tab: 'types' },
    }));
  }

  for (const ns of NIGHTMARE_SIX_STEPS) {
    const haystack = normalizeArabicForSearch(`${ns.titleAr} ${ns.actionAr} أفزعتني رؤيا حلم مزعج كابوس`);
    pushIfMatched(haystack, () => ({
      id: `nightmare:${ns.stepNumber}`,
      scope: 'dreams',
      badgeAr: 'إسعاف الحلم المكروه',
      titleAr: `${ns.stepNumber}. ${ns.titleAr}`,
      bodyAr: ns.actionAr,
      metaAr: ns.sourceAr,
      target: { kind: 'dreams', tab: 'emergency', emergency: true },
    }));
  }

  for (const dg of DREAM_SCHOLAR_GUIDANCE) {
    const haystack = normalizeArabicForSearch(`${dg.titleAr} ${dg.bodyAr} ابن سيرين تعبير مفسر`);
    pushIfMatched(haystack, () => ({
      id: `dream_g:${dg.id}`,
      scope: 'dreams',
      badgeAr: 'ضوابط الرؤى',
      titleAr: dg.titleAr,
      bodyAr: dg.bodyAr,
      metaAr: dg.sourceAr,
      target: { kind: 'dreams', tab: 'scholars' },
    }));
  }

  for (const dm of DREAM_QURAN_MODELS) {
    const haystack = normalizeArabicForSearch(`${dm.titleAr} ${dm.summaryAr} ${dm.sourceRefAr} رؤيا الانبياء`);
    pushIfMatched(haystack, () => ({
      id: `dream_m:${dm.id}`,
      scope: 'dreams',
      badgeAr: 'شواهد الرؤيا',
      titleAr: dm.titleAr,
      bodyAr: dm.summaryAr,
      metaAr: dm.sourceRefAr,
      target: { kind: 'dreams', tab: 'scholars' },
      quranJump: dm.quranRef ? { surah: dm.quranRef.surah, ayah: dm.quranRef.ayah } : undefined,
    }));
  }

  for (const pt of PROPHETS_QURAN_TIMELINE) {
    const h = normalizeArabicForSearch(`${pt.nameAr} ${pt.eraOrder} ${pt.summaryAr} ${pt.evidenceAr} انبياء رسل`);
    pushIfMatched(h, () => ({
      id: `prophet:${pt.id}`,
      scope: 'prophets',
      badgeAr: 'الأنبياء والرسل',
      titleAr: pt.nameAr,
      bodyAr: pt.summaryAr,
      metaAr: pt.evidenceAr,
      target: { kind: 'prophets', tab: 'timeline' },
      quranJump: pt.quranRef ? { surah: pt.quranRef.surah, ayah: pt.quranRef.ayah } : undefined,
    }));
  }

  for (const mp of MUHAMMAD_PROPHETIC_PRIVILEGES) {
    const h = normalizeArabicForSearch(`${mp.titleAr} ${mp.detailAr} النبي محمد المعراج الشفاعة`);
    pushIfMatched(h, () => ({
      id: `muh:${mp.id}`,
      scope: 'prophets',
      badgeAr: 'خصائص النبي ﷺ',
      titleAr: mp.titleAr,
      bodyAr: mp.detailAr,
      target: { kind: 'prophets', tab: 'muhammad' },
    }));
  }

  for (const db of DEPICTION_BAN_RULINGS) {
    const h = normalizeArabicForSearch(`${db.titleAr} ${db.bodyAr} ${db.sourceAr} تجسيد تمثيل الانبياء الصحابة`);
    pushIfMatched(h, () => ({
      id: `ban:${db.id}`,
      scope: 'prophets',
      badgeAr: 'تحريم التجسيد',
      titleAr: db.titleAr,
      bodyAr: db.bodyAr,
      metaAr: db.sourceAr,
      target: { kind: 'prophets', tab: 'muhammad' },
    }));
  }

  for (const pr of PROPHETS_PURIFICATION_TABLE) {
    const h = normalizeArabicForSearch(`${pr.topicAr} ${pr.narrationAr} ${pr.verdictAr} اسرائيليات غرانيق مدين`);
    pushIfMatched(h, () => ({
      id: `pur:${pr.id}`,
      scope: 'prophets',
      badgeAr: 'تنقية الإسرائيليات',
      titleAr: pr.topicAr,
      bodyAr: pr.verdictAr,
      metaAr: pr.narrationAr,
      target: { kind: 'prophets', tab: 'purification' },
    }));
  }

  for (const ir of ISRAILIYYAT_THREE_RULES) {
    const h = normalizeArabicForSearch(`${ir.titleAr} ${ir.verdictAr} اسرائيليات`);
    pushIfMatched(h, () => ({
      id: `isr:${ir.id}`,
      scope: 'prophets',
      badgeAr: 'ميزان الإسرائيليات',
      titleAr: ir.titleAr,
      bodyAr: ir.verdictAr,
      target: { kind: 'prophets', tab: 'purification' },
    }));
  }

  for (const bk of OFFLINE_HADITH_BOOKS_MAP) {
    const h = normalizeArabicForSearch(`${bk.titleAr} ${bk.roleAr} ${bk.recommendedSharhAr} ${bk.methodNoteAr} بخاري مسلم رياض الصالحين اربعون بلوغ المرام`);
    pushIfMatched(h, () => ({
      id: `bk:${bk.id}`,
      scope: 'prophets',
      badgeAr: 'المتون الموثوقة',
      titleAr: bk.titleAr,
      bodyAr: bk.recommendedSharhAr,
      metaAr: bk.methodNoteAr,
      target: { kind: 'prophets', tab: 'books' },
    }));
  }

  for (const v of SAUDI_VERIFY_KB_ITEMS) {
    const h = normalizeArabicForSearch(`${v.subTopicAr} ${v.questionOrTitleAr} ${v.summaryVerdictAr} ${v.evidenceDetailsAr} ${v.keywordsAr} ${v.scholarRefAr}`);
    pushIfMatched(h, () => ({
      id: `verify:${v.id}`,
      scope: 'verify',
      badgeAr: v.category === 'fiqh_worship' ? 'دليلك الفقهي' : v.category === 'shubuhat' ? 'رد شبهة' : 'فحص حديثي',
      titleAr: v.questionOrTitleAr,
      bodyAr: v.summaryVerdictAr,
      metaAr: v.scholarRefAr,
      target: { kind: 'verify', cat: v.category, q: v.questionOrTitleAr },
      quranJump: v.quranRef,
    }));
  }

  for (const sd of SADAQAH_ENTRIES) {
    const h = normalizeArabicForSearch(`${sd.titleAr} ${sd.summaryAr} ${sd.evidenceTextAr} ${sd.practicalIdeaAr} صدقة عطاء احسان`);
    pushIfMatched(h, () => ({
      id: `sadaqah:${sd.id}`,
      scope: 'adhkar_tasbih',
      badgeAr: 'أبواب الصدقات',
      titleAr: sd.titleAr,
      bodyAr: sd.summaryAr,
      metaAr: sd.sourceRef,
      target: { kind: 'sadaqah' },
      quranJump: sd.quranRef,
    }));
  }

  scoredOthers.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
  return [...quranResults, ...scoredOthers.map((x) => x.item)];
}