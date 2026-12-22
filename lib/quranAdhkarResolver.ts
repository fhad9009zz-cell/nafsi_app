import {
  getAllSurahsMeta,
  getAyahPageNumber,
  getSurahAyahs,
  getSurahMeta,
} from '@/lib/quranDb';
import type { QuranAyahRecord, QuranSurahMeta } from '@/types/quran';

export interface QuranRefLike {
  surah: number;
  ayah: number;
  endAyah?: number;
}

export interface QuranDhikrInput {
  id?: string;
  title?: string;
  text?: string;
  subtitle?: string;
  sourceRef?: string;
  entityType?: 'ASMA' | 'DUA' | 'DHIKR' | 'WARNING' | 'SUNNAH';
  quranRef?: QuranRefLike | null;
}

export interface QuranPassageSpec {
  surah: number;
  startAyah: number;
  endAyah?: number;
  isFullSurah?: boolean;
  sectionLabel?: string;
}

export interface QuranDhikrMatch {
  key: string;
  surah: number;
  ayah: number;
  endAyah?: number;
  labelAr: string;
  passages: QuranPassageSpec[];
  forceQuranText: boolean;
}

export interface ResolvedQuranDhikr {
  key: string;
  surah: number;
  ayah: number;
  endAyah: number;
  page: number;
  surahName: string;
  labelAr: string;
  ayahCount: number;
  isFullSurah: boolean;
  isQuranText: boolean;
  uthmaniText: string;
  previewUthmaniText: string;
  passageCount: number;
}

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;
const BASMALA_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

interface CachedPassageBundle {
  surah: number;
  ayah: number;
  endAyah: number;
  page: number;
  surahName: string;
  ayahCount: number;
  isFullSurah: boolean;
  uthmaniText: string;
  previewUthmaniText: string;
  cleanTextsCombined: string;
  passageCount: number;
}

const passageBundleCache = new Map<string, CachedPassageBundle>();
const resolvedInputCache = new Map<string, ResolvedQuranDhikr>();
let normalizedSurahsCache: { meta: QuranSurahMeta; normalizedName: string }[] | null = null;

export function toArabicIndicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0) - 48;
      return code >= 0 && code <= 9 ? ARABIC_INDIC_DIGITS[code] : ch;
    })
    .join('');
}

export function normalizeArabicForMatch(raw: string): string {
  return raw
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD﴿﴾]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[،,.؛:()\[\]{}«»"'/\\\-_!?؟]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripTrailingAyahMarker(uthmaniText: string): string {
  return uthmaniText
    .replace(/\s*(?:\u06DD[\u0660-\u06690-9]*|﴿[\u0660-\u06690-9]+﴾)\s*$/u, '')
    .trim();
}

function formatAyahWithMarker(record: QuranAyahRecord): string {
  const clean = stripTrailingAyahMarker(record.uthmaniText || '');
  return `${clean} ﴿${toArabicIndicDigits(record.ayah)}﴾`;
}

function startsWithBasmala(text: string): boolean {
  return normalizeArabicForMatch(text).startsWith('بسم الله الرحمن الرحيم');
}

function getNormalizedSurahsIndex(): { meta: QuranSurahMeta; normalizedName: string }[] {
  if (normalizedSurahsCache) return normalizedSurahsCache;
  const list = getAllSurahsMeta()
    .map((meta) => {
      const norm = normalizeArabicForMatch(meta.name)
        .replace(/^سوره\s+/, '')
        .trim();
      return { meta, normalizedName: norm };
    })
    .filter((entry) => entry.normalizedName.length > 0)
    .sort((a, b) => b.normalizedName.length - a.normalizedName.length);

  normalizedSurahsCache = list;
  return list;
}

function hasIdToken(normId: string, token: string): boolean {
  return new RegExp(`(?:^|\\s)${escapeRegExp(token)}(?:$|\\s)`).test(normId);
}

function buildInputCacheKey(input: QuranDhikrInput, matchKey: string): string {
  const qPart = input.quranRef
    ? `${input.quranRef.surah}:${input.quranRef.ayah}:${input.quranRef.endAyah ?? ''}`
    : '';
  const body = (input.id || input.title || input.text || input.subtitle || '').slice(0, 64);
  return `${input.entityType ?? 'ANY'}|${matchKey}|${qPart}|${body}`;
}

export function identifyQuranicDhikr(input: QuranDhikrInput): QuranDhikrMatch | null {
  const normTitle = normalizeArabicForMatch(input.title ?? '');
  const normText = normalizeArabicForMatch(input.text ?? input.subtitle ?? '');
  const combinedNorm = `${normTitle} ${normText}`.trim();
  const normId = (input.id ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[-_:/]+/g, ' ')
    .trim();

  // عدم تحويل أسماء الله الحسنى أو عناصر مرصد التحذير إلى نصوص قرآنية تلقائية من العنوان العام
  const isProofOnlyEntity =
    input.entityType === 'ASMA' || input.entityType === 'WARNING';

  if (!isProofOnlyEntity) {
    // 0) آيات الرقية الشرعية وإبطال السحر (الفاتحة + الأعراف 117-122 + يونس 81-82 + طه 69 + آية الكرسي + الإخلاص والمعوذتين)
    const isRuqyahSihrId =
      (hasIdToken(normId, 'rq') &&
        (hasIdToken(normId, 'quran') ||
          hasIdToken(normId, 'verses') ||
          hasIdToken(normId, 'sihr'))) ||
      (hasIdToken(normId, 'ruqyah') &&
        (hasIdToken(normId, 'quran') ||
          hasIdToken(normId, 'verses') ||
          hasIdToken(normId, 'sihr'))) ||
      hasIdToken(normId, 'sihr');

    const isRuqyahSihrTitle =
      normTitle.includes('ايات الرقيه') ||
      normTitle.includes('ابطال السحر') ||
      normTitle.includes('ايات السحر') ||
      (normTitle.includes('الرقيه') &&
        (normTitle.includes('السحر') ||
          normTitle.includes('القران') ||
          normTitle.includes('ايات'))) ||
      (normTitle.includes('الرقيه الشرعيه') &&
        (normText.includes('الفاتحه') ||
          normText.includes('السحر') ||
          normText.includes('الاعراف') ||
          normText.includes('الكرسي') ||
          normText.includes('ما جئتم به السحر'))) ||
      (normTitle.includes('الفاتحه') &&
        (normTitle.includes('السحر') ||
          normTitle.includes('الاعراف') ||
          normTitle.includes('يونس') ||
          normTitle.includes('طه')));

    const isRuqyahSihrText =
      (combinedNorm.includes('الاعراف') &&
        combinedNorm.includes('يونس') &&
        combinedNorm.includes('طه')) ||
      (combinedNorm.includes('ابطال السحر') &&
        (combinedNorm.includes('الفاتحه') ||
          combinedNorm.includes('الكرسي') ||
          combinedNorm.includes('الرقيه'))) ||
      (combinedNorm.includes('واوحينا الي موسي ان الق عصاك') &&
        combinedNorm.includes('ما جئتم به السحر'));

    if (isRuqyahSihrId || isRuqyahSihrTitle || isRuqyahSihrText) {
      return {
        key: 'ruqyah:1+7:117-122+10:81-82+20:69+2:255+112+113+114',
        surah: 1,
        ayah: 1,
        labelAr: 'آيات الرقية وإبطال السحر',
        passages: [
          { surah: 1, startAyah: 1, isFullSurah: true },
          { surah: 7, startAyah: 117, endAyah: 122 },
          { surah: 10, startAyah: 81, endAyah: 82 },
          { surah: 20, startAyah: 69, endAyah: 69 },
          {
            surah: 2,
            startAyah: 255,
            endAyah: 255,
            sectionLabel: 'آية الكرسي — سورة البقرة (٢٥٥)',
          },
          { surah: 112, startAyah: 1, isFullSurah: true },
          { surah: 113, startAyah: 1, isFullSurah: true },
          { surah: 114, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    // رصد إشارات آية الكرسي والمعوذات قبل المطابقة المنفردة حتى لا تضيع السور المدمجة
    const mentionsKursi =
      normTitle.includes('ايه الكرسي') ||
      normTitle.includes('الكرسي') ||
      normText.includes('الله لا اله الا هو الحي القيوم') ||
      hasIdToken(normId, 'kursi');

    const mentionsIkhlas =
      normTitle.includes('الاخلاص') ||
      normText.includes('قل هو الله احد') ||
      hasIdToken(normId, 'ikhlas');
    const mentionsFalaq =
      normTitle.includes('الفلق') ||
      normText.includes('قل اعوذ برب الفلق') ||
      hasIdToken(normId, 'falaq');
    const mentionsNas =
      normTitle.includes('سوره الناس') ||
      (normTitle.includes('الناس') &&
        (normTitle.includes('الفلق') || normTitle.includes('الاخلاص'))) ||
      normText.includes('قل اعوذ برب الناس') ||
      hasIdToken(normId, 'nas') ||
      hasIdToken(normId, 'naas');

    const hasMuawwidhatId = /(?:^|\s)mua?ww?i(?:dh|z)at(?:\d|\s|$)/.test(normId);
    const hasMuawwidhataynId = /(?:^|\s)mua?ww?i(?:dh|z)atayn(?:\d|\s|$)/.test(normId);

    const mentionsMuawwidhat =
      combinedNorm.includes('المعوذات') || hasMuawwidhatId;
    const mentionsMuawwidhatayn =
      combinedNorm.includes('المعوذتين') ||
      combinedNorm.includes('المعوذتان') ||
      hasMuawwidhataynId;

    const mentionsKursiWithMuawwidhatInText =
      normText.includes('ايه الكرسي') &&
      (normText.includes('المعوذات') ||
        normText.includes('المعوذتين') ||
        normText.includes('الاخلاص'));

    // 0.5) العنوان أو المعرف المركب من آية الكرسي والمعوذات (2:255 + 112 + 113 + 114)
    if (
      (mentionsKursi || mentionsKursiWithMuawwidhatInText) &&
      (mentionsMuawwidhat ||
        (mentionsIkhlas && mentionsMuawwidhatayn) ||
        (mentionsIkhlas && mentionsFalaq && mentionsNas))
    ) {
      return {
        key: '2:255+112+113+114',
        surah: 2,
        ayah: 255,
        labelAr: 'آية الكرسي والمعوذات',
        passages: [
          {
            surah: 2,
            startAyah: 255,
            endAyah: 255,
            sectionLabel: 'آية الكرسي — سورة البقرة (٢٥٥)',
          },
          { surah: 112, startAyah: 1, isFullSurah: true },
          { surah: 113, startAyah: 1, isFullSurah: true },
          { surah: 114, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    if (
      (mentionsKursi || mentionsKursiWithMuawwidhatInText) &&
      (mentionsMuawwidhatayn || (mentionsFalaq && mentionsNas))
    ) {
      return {
        key: '2:255+113+114',
        surah: 2,
        ayah: 255,
        labelAr: 'آية الكرسي والمعوذتان',
        passages: [
          {
            surah: 2,
            startAyah: 255,
            endAyah: 255,
            sectionLabel: 'آية الكرسي — سورة البقرة (٢٥٥)',
          },
          { surah: 113, startAyah: 1, isFullSurah: true },
          { surah: 114, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    // 1) آية الكرسي (2:255)
    if (mentionsKursi) {
      return {
        key: '2:255',
        surah: 2,
        ayah: 255,
        endAyah: 255,
        labelAr: 'آية الكرسي',
        passages: [{ surah: 2, startAyah: 255, endAyah: 255 }],
        forceQuranText: true,
      };
    }

    // 2) خواتيم سورة البقرة (2:285-286)
    if (
      normTitle.includes('خواتيم البقره') ||
      normTitle.includes('خواتيم سوره البقره') ||
      normTitle.includes('اواخر البقره') ||
      normTitle.includes('اواخر سوره البقره') ||
      normTitle.includes('اخر ايتين من البقره') ||
      normTitle.includes('اخر ايتين من سوره البقره') ||
      normText.includes('امن الرسول بما انزل اليه من ربه') ||
      hasIdToken(normId, 'khawatim') ||
      (hasIdToken(normId, 'baqarah') && hasIdToken(normId, 'end'))
    ) {
      return {
        key: '2:285-286',
        surah: 2,
        ayah: 285,
        endAyah: 286,
        labelAr: 'خواتيم سورة البقرة',
        passages: [{ surah: 2, startAyah: 285, endAyah: 286 }],
        forceQuranText: true,
      };
    }

    // 3) فواتح سورة البقرة (2:1-5)
    if (
      normTitle.includes('فواتح البقره') ||
      normTitle.includes('فواتح سوره البقره') ||
      normTitle.includes('اوائل البقره') ||
      normTitle.includes('اوائل سوره البقره') ||
      normTitle.includes('اول خمس ايات من البقره') ||
      normTitle.includes('اول خمس ايات من سوره البقره') ||
      normText.includes('ذلك الكتاب لا ريب فيه هدى للمتقين') ||
      hasIdToken(normId, 'fawatih') ||
      (hasIdToken(normId, 'baqarah') && hasIdToken(normId, 'start'))
    ) {
      return {
        key: '2:1-5',
        surah: 2,
        ayah: 1,
        endAyah: 5,
        labelAr: 'فواتح سورة البقرة',
        passages: [{ surah: 2, startAyah: 1, endAyah: 5 }],
        forceQuranText: true,
      };
    }

    // 4) أواخر سورة آل عمران (3:190-200)
    if (
      normTitle.includes('اواخر ال عمران') ||
      normTitle.includes('خواتيم ال عمران') ||
      normTitle.includes('اواخر سوره ال عمران') ||
      normText.includes('ان في خلق السماوات والارض واختلاف الليل والنهار لايات لاولي الالباب')
    ) {
      return {
        key: '3:190-200',
        surah: 3,
        ayah: 190,
        endAyah: 200,
        labelAr: 'أواخر سورة آل عمران',
        passages: [{ surah: 3, startAyah: 190, endAyah: 200 }],
        forceQuranText: true,
      };
    }

    // 5) أواخر سورة الحشر (59:22-24)
    if (
      normTitle.includes('اواخر الحشر') ||
      normTitle.includes('خواتيم الحشر') ||
      normTitle.includes('اواخر سوره الحشر') ||
      normText.includes('هو الله الذي لا اله الا هو عالم الغيب والشهاده')
    ) {
      return {
        key: '59:22-24',
        surah: 59,
        ayah: 22,
        endAyah: 24,
        labelAr: 'أواخر سورة الحشر',
        passages: [{ surah: 59, startAyah: 22, endAyah: 24 }],
        forceQuranText: true,
      };
    }

    // 6) سورة الكهف: فواتحها (18:1-10) / خواتيمها (18:101-110) / كاملة (18:1-110)
    if (
      combinedNorm.includes('الكهف') ||
      normText.includes('الحمد لله الذي انزل على عبده الكتاب ولم يجعل له عوجا') ||
      hasIdToken(normId, 'kahf')
    ) {
      const isLastTen =
        combinedNorm.includes('اواخر الكهف') ||
        combinedNorm.includes('خواتيم الكهف') ||
        combinedNorm.includes('اواخر سوره الكهف') ||
        combinedNorm.includes('اخر عشر');
      const isFirstTen =
        !isLastTen &&
        (combinedNorm.includes('فواتح الكهف') ||
          combinedNorm.includes('اوائل الكهف') ||
          combinedNorm.includes('اول عشر') ||
          combinedNorm.includes('عشر ايات من اول') ||
          combinedNorm.includes('عشر ايات من سوره الكهف') ||
          (hasIdToken(normId, 'kahf') && hasIdToken(normId, '10')));

      if (isLastTen) {
        return {
          key: '18:101-110',
          surah: 18,
          ayah: 101,
          endAyah: 110,
          labelAr: 'أواخر سورة الكهف',
          passages: [{ surah: 18, startAyah: 101, endAyah: 110 }],
          forceQuranText: true,
        };
      }
      if (isFirstTen) {
        return {
          key: '18:1-10',
          surah: 18,
          ayah: 1,
          endAyah: 10,
          labelAr: 'فواتح سورة الكهف',
          passages: [{ surah: 18, startAyah: 1, endAyah: 10 }],
          forceQuranText: true,
        };
      }
      if (
        normTitle.includes('سوره الكهف') ||
        normTitle.includes('قراءه الكهف') ||
        normTitle.includes('تلاوه الكهف') ||
        normTitle.includes('الكهف') ||
        normText.includes('سوره الكهف') ||
        normText.includes('الحمد لله الذي انزل على عبده الكتاب ولم يجعل له عوجا') ||
        hasIdToken(normId, 'kahf')
      ) {
        return {
          key: '18:1-110',
          surah: 18,
          ayah: 1,
          labelAr: 'سورة الكهف',
          passages: [{ surah: 18, startAyah: 1, isFullSurah: true }],
          forceQuranText: true,
        };
      }
    }

    // 7) سورة السجدة وسورة الملك معاً (32 + 67) قبل فحص كل واحدة منفردة
    const isSajdahKeyword =
      !combinedNorm.includes('سجده الشكر') &&
      !combinedNorm.includes('سجده السهو') &&
      !combinedNorm.includes('سجده التلاوه') &&
      (normTitle.includes('سوره السجده') ||
        normTitle.includes('السجده والملك') ||
        normTitle.includes('الملك والسجده') ||
        normTitle.includes('قراءه السجده') ||
        normText.includes('الم تنزيل الكتاب لا ريب فيه من رب العالمين') ||
        hasIdToken(normId, 'sajdah') ||
        hasIdToken(normId, 'sajda'));

    const isMulkKeyword =
      normTitle.includes('سوره الملك') ||
      normTitle.includes('سوره تبارك') ||
      normTitle.includes('السجده والملك') ||
      normTitle.includes('الملك والسجده') ||
      normTitle.includes('قراءه الملك') ||
      normText.includes('تبارك الذي بيده الملك') ||
      normText.includes('سوره الملك') ||
      hasIdToken(normId, 'mulk');

    if (isSajdahKeyword && isMulkKeyword) {
      return {
        key: '32+67',
        surah: 32,
        ayah: 1,
        labelAr: 'سورتا السجدة والملك',
        passages: [
          { surah: 32, startAyah: 1, isFullSurah: true },
          { surah: 67, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    if (isSajdahKeyword) {
      return {
        key: '32:1-30',
        surah: 32,
        ayah: 1,
        labelAr: 'سورة السجدة',
        passages: [{ surah: 32, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    if (isMulkKeyword) {
      return {
        key: '67:1-30',
        surah: 67,
        ayah: 1,
        labelAr: 'سورة الملك',
        passages: [{ surah: 67, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    // 8) المعوذات مجتمعة (112 + 113 + 114) أو المعوذتين (113 + 114)
    if (
      mentionsMuawwidhat ||
      (mentionsIkhlas && mentionsMuawwidhatayn) ||
      (mentionsIkhlas && mentionsFalaq && mentionsNas)
    ) {
      return {
        key: '112+113+114',
        surah: 112,
        ayah: 1,
        labelAr: 'المعوذات (الإخلاص والفلق والناس)',
        passages: [
          { surah: 112, startAyah: 1, isFullSurah: true },
          { surah: 113, startAyah: 1, isFullSurah: true },
          { surah: 114, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    if (mentionsMuawwidhatayn || (mentionsFalaq && mentionsNas)) {
      return {
        key: '113+114',
        surah: 113,
        ayah: 1,
        labelAr: 'المعوذتان (الفلق والناس)',
        passages: [
          { surah: 113, startAyah: 1, isFullSurah: true },
          { surah: 114, startAyah: 1, isFullSurah: true },
        ],
        forceQuranText: true,
      };
    }

    // 9) السور القصيرة المأثورة في الأذكار والسنن
    if (mentionsIkhlas) {
      return {
        key: '112:1-4',
        surah: 112,
        ayah: 1,
        labelAr: 'سورة الإخلاص',
        passages: [{ surah: 112, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    if (mentionsFalaq) {
      return {
        key: '113:1-5',
        surah: 113,
        ayah: 1,
        labelAr: 'سورة الفلق',
        passages: [{ surah: 113, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    if (mentionsNas) {
      return {
        key: '114:1-6',
        surah: 114,
        ayah: 1,
        labelAr: 'سورة الناس',
        passages: [{ surah: 114, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    if (
      normTitle.includes('الكافرون') ||
      normText.includes('قل يا ايها الكافرون') ||
      normText.includes('قل يايها الكافرون') ||
      hasIdToken(normId, 'kafirun') ||
      hasIdToken(normId, 'kafiroon')
    ) {
      return {
        key: '109:1-6',
        surah: 109,
        ayah: 1,
        labelAr: 'سورة الكافرون',
        passages: [{ surah: 109, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    if (
      normTitle.includes('الفاتحه') ||
      normTitle.includes('ام الكتاب') ||
      normTitle.includes('السبع المثاني') ||
      hasIdToken(normId, 'fatiha') ||
      hasIdToken(normId, 'fatihah')
    ) {
      return {
        key: '1:1-7',
        surah: 1,
        ayah: 1,
        labelAr: 'سورة الفاتحة',
        passages: [{ surah: 1, startAyah: 1, isFullSurah: true }],
        forceQuranText: true,
      };
    }

    // 10) التعرف التلقائي على أي سورة أخرى مذكورة صراحةً بعبارة "سورة ..." من الـ 114 سورة
    if (combinedNorm.includes('سوره ')) {
      const surahIndex = getNormalizedSurahsIndex();
      const targetSearch = `${normTitle} ${input.entityType === 'SUNNAH' ? normText : ''}`.trim();
      for (const entry of surahIndex) {
        const pattern = new RegExp(
          `(?:^|\\s|[وبف])سوره ${escapeRegExp(entry.normalizedName)}(?=$|\\s)`
        );
        if (pattern.test(targetSearch)) {
          // لو كان المرجع يحدد آيات بعينها من تلك السورة لا نحوّلها لسورة كاملة
          if (
            input.quranRef &&
            input.quranRef.surah === entry.meta.number &&
            (input.quranRef.ayah > 1 || typeof input.quranRef.endAyah === 'number')
          ) {
            const start = input.quranRef.ayah;
            const end = input.quranRef.endAyah ?? start;
            return {
              key: `${entry.meta.number}:${start}-${end}`,
              surah: entry.meta.number,
              ayah: start,
              endAyah: end,
              labelAr: entry.meta.name,
              passages: [{ surah: entry.meta.number, startAyah: start, endAyah: end }],
              forceQuranText: true,
            };
          }

          return {
            key: `${entry.meta.number}:1-${entry.meta.ayahCount}`,
            surah: entry.meta.number,
            ayah: 1,
            labelAr: entry.meta.name,
            passages: [{ surah: entry.meta.number, startAyah: 1, isFullSurah: true }],
            forceQuranText: true,
          };
        }
      }
    }
  }

  // 11) الرجوع إلى quranRef الصريح إن وُجد
  if (
    input.quranRef &&
    input.quranRef.surah >= 1 &&
    input.quranRef.surah <= 114 &&
    input.quranRef.ayah >= 1
  ) {
    const start = input.quranRef.ayah;
    const isFull =
      !isProofOnlyEntity &&
      start === 1 &&
      !input.quranRef.endAyah &&
      (normTitle.includes('سوره') || normTitle.includes('كامله'));
    const end = isFull ? undefined : input.quranRef.endAyah ?? start;
    const meta = getSurahMeta(input.quranRef.surah);

    return {
      key: isFull ? `${input.quranRef.surah}:full` : `${input.quranRef.surah}:${start}-${end}`,
      surah: input.quranRef.surah,
      ayah: start,
      endAyah: end,
      labelAr: meta.name,
      passages: [
        {
          surah: input.quranRef.surah,
          startAyah: start,
          endAyah: end,
          isFullSurah: isFull,
        },
      ],
      forceQuranText: false,
    };
  }

  return null;
}

function hasQuranicOverlap(
  input: QuranDhikrInput,
  cleanTextsCombined: string
): boolean {
  if (input.entityType === 'ASMA' || input.entityType === 'WARNING') {
    return false;
  }

  const normTitle = normalizeArabicForMatch(input.title ?? '');
  if (
    normTitle.includes('ايه') ||
    normTitle.includes('ايات') ||
    normTitle.includes('سوره') ||
    normTitle.includes('فواتح') ||
    normTitle.includes('خواتيم') ||
    normTitle.includes('اواخر')
  ) {
    return true;
  }

  const rawText = normalizeArabicForMatch(input.text ?? input.subtitle ?? '');
  if (!rawText) return false;
  const targetClean = normalizeArabicForMatch(cleanTextsCombined);
  if (!targetClean) return false;

  const words = rawText.split(' ').filter((w) => w.length >= 2);
  if (words.length === 0) return false;

  let matchedCount = 0;
  for (const w of words) {
    if (targetClean.includes(w)) matchedCount += 1;
  }

  const ratio = matchedCount / words.length;
  return matchedCount >= 3 && ratio >= 0.45;
}

async function resolvePassageBundle(match: QuranDhikrMatch): Promise<CachedPassageBundle | null> {
  const existing = passageBundleCache.get(match.key);
  if (existing) return existing;

  const fetched = await Promise.all(
    match.passages.map(async (p) => {
      const allAyahs = await getSurahAyahs(p.surah);
      const meta = getSurahMeta(p.surah);
      const lastSurahAyah =
        allAyahs.length > 0 ? allAyahs[allAyahs.length - 1].ayah : meta.ayahCount;
      const resolvedEnd = p.isFullSurah
        ? lastSurahAyah
        : Math.max(p.startAyah, p.endAyah ?? p.startAyah);

      const slice = allAyahs.filter(
        (a) => a.ayah >= p.startAyah && a.ayah <= resolvedEnd
      );
      return { spec: p, meta, slice, resolvedEnd };
    })
  );

  const valid = fetched.filter((f) => f.slice.length > 0);
  if (valid.length === 0) return null;

  const fullSections: string[] = [];
  const cleanSections: string[] = [];
  let totalAyahs = 0;

  for (const item of valid) {
    totalAyahs += item.slice.length;
    const formattedAyahs = item.slice.map(formatAyahWithMarker).join(' ');
    const needsBasmala =
      Boolean(item.spec.isFullSurah) &&
      item.spec.surah !== 1 &&
      item.spec.surah !== 9 &&
      item.spec.startAyah === 1 &&
      !startsWithBasmala(item.slice[0].cleanText || item.slice[0].uthmaniText);

    const sectionBody = needsBasmala
      ? `${BASMALA_UTHMANI}\n${formattedAyahs}`
      : formattedAyahs;

    if (valid.length > 1) {
      const sectionHeader = item.spec.sectionLabel
        ? item.spec.sectionLabel
        : item.spec.isFullSurah
        ? item.meta.name
        : item.spec.startAyah === item.resolvedEnd
        ? `${item.meta.name} (${toArabicIndicDigits(item.spec.startAyah)})`
        : `${item.meta.name} (${toArabicIndicDigits(item.spec.startAyah)}-${toArabicIndicDigits(item.resolvedEnd)})`;
      fullSections.push(`${sectionHeader}\n${sectionBody}`);
    } else {
      fullSections.push(sectionBody);
    }
    cleanSections.push(item.slice.map((a) => a.cleanText).join(' '));
  }

  const first = valid[0];
  const previewSlice = first.slice.slice(0, 4);
  const previewNeedsBasmala =
    Boolean(first.spec.isFullSurah) &&
    first.spec.surah !== 1 &&
    first.spec.surah !== 9 &&
    first.spec.startAyah === 1 &&
    !startsWithBasmala(first.slice[0].cleanText || first.slice[0].uthmaniText);
  const previewBody = previewSlice.map(formatAyahWithMarker).join(' ');
  const previewWithHeader = previewNeedsBasmala
    ? `${BASMALA_UTHMANI}\n${previewBody}`
    : previewBody;
  const previewUthmaniText =
    totalAyahs > previewSlice.length ? `${previewWithHeader} ...` : fullSections.join('\n\n');

  const bundle: CachedPassageBundle = {
    surah: first.spec.surah,
    ayah: first.spec.startAyah,
    endAyah: valid[valid.length - 1].resolvedEnd,
    page: first.slice[0].page || getAyahPageNumber(first.spec.surah, first.spec.startAyah),
    surahName: first.meta.name,
    ayahCount: totalAyahs,
    isFullSurah: Boolean(first.spec.isFullSurah),
    uthmaniText: fullSections.join('\n\n'),
    previewUthmaniText,
    cleanTextsCombined: cleanSections.join(' '),
    passageCount: valid.length,
  };

  passageBundleCache.set(match.key, bundle);
  return bundle;
}

export function getCachedResolvedQuranDhikr(
  input: QuranDhikrInput
): ResolvedQuranDhikr | null {
  const match = identifyQuranicDhikr(input);
  if (!match) return null;

  const cacheKey = buildInputCacheKey(input, match.key);
  const exact = resolvedInputCache.get(cacheKey);
  if (exact) return exact;

  const bundle = passageBundleCache.get(match.key);
  if (!bundle) return null;

  const isQuranText =
    match.forceQuranText || hasQuranicOverlap(input, bundle.cleanTextsCombined);

  const resolved: ResolvedQuranDhikr = {
    key: match.key,
    surah: bundle.surah,
    ayah: bundle.ayah,
    endAyah: bundle.endAyah,
    page: bundle.page,
    surahName: bundle.surahName,
    labelAr: match.labelAr,
    ayahCount: bundle.ayahCount,
    isFullSurah: bundle.isFullSurah,
    isQuranText,
    uthmaniText: bundle.uthmaniText,
    previewUthmaniText: bundle.previewUthmaniText,
    passageCount: bundle.passageCount,
  };
  resolvedInputCache.set(cacheKey, resolved);
  return resolved;
}

export async function resolveQuranicDhikrAsync(
  input: QuranDhikrInput
): Promise<ResolvedQuranDhikr | null> {
  const match = identifyQuranicDhikr(input);
  if (!match) return null;

  const cacheKey = buildInputCacheKey(input, match.key);
  const cached = resolvedInputCache.get(cacheKey);
  if (cached) return cached;

  const bundle = await resolvePassageBundle(match);
  if (!bundle) return null;

  const isQuranText =
    match.forceQuranText || hasQuranicOverlap(input, bundle.cleanTextsCombined);

  const resolved: ResolvedQuranDhikr = {
    key: match.key,
    surah: bundle.surah,
    ayah: bundle.ayah,
    endAyah: bundle.endAyah,
    page: bundle.page,
    surahName: bundle.surahName,
    labelAr: match.labelAr,
    ayahCount: bundle.ayahCount,
    isFullSurah: bundle.isFullSurah,
    isQuranText,
    uthmaniText: bundle.uthmaniText,
    previewUthmaniText: bundle.previewUthmaniText,
    passageCount: bundle.passageCount,
  };

  resolvedInputCache.set(cacheKey, resolved);
  return resolved;
}

export async function resolveQuranicDhikrBatchAsync(
  entries: readonly { cacheId: string; input: QuranDhikrInput }[]
): Promise<Record<string, ResolvedQuranDhikr>> {
  const results = await Promise.all(
    entries.map(async ({ cacheId, input }) => {
      const resolved = await resolveQuranicDhikrAsync(input);
      return resolved ? ([cacheId, resolved] as const) : null;
    })
  );

  const map: Record<string, ResolvedQuranDhikr> = {};
  for (const pair of results) {
    if (pair) map[pair[0]] = pair[1];
  }
  return map;
}