import type { QuranSearchHit, QuranSurahMeta } from '@/types/quran';

export interface QuranSearchCorpusItem {
  surah: number;
  ayah: number;
  page: number;
  uthmaniText: string;
  cleanText: string;
  tafsirText: string;
  norm: string;
  ortho: string;
  phonetic: string;
  words: string[];
  orthoWords: string[];
  phoneticWords: string[];
}

const ARABIC_TO_WESTERN: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function toWesternDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (d) => ARABIC_TO_WESTERN[d] ?? d);
}

export function normalizeArabicSmart(input: string): string {
  return toWesternDigits(input)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A0-9a-zA-Z:\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function collapseQuranOrthography(norm: string): string {
  return norm
    .replace(/\bال/g, '')
    .replace(/الرحمان/g, 'الرحمن')
    .replace(/سماوات|سموات/g, 'سموت')
    .replace(/ابراهيم/g, 'ابرهم')
    .replace(/اسماعيل/g, 'اسمعيل')
    .replace(/اسحاق/g, 'اسحق')
    .replace(/سليمان/g, 'سليمن')
    .replace(/داوود/g, 'دود')
    .replace(/هارون/g, 'هرون')
    .replace(/عالمين/g, 'علمين')
    .replace(/ياسين/g, 'يس')
    .replace(/طاها/g, 'طه')
    .replace(/(.)\1+/g, '$1');
}

export function toPhoneticSkeleton(norm: string): string {
  return collapseQuranOrthography(norm)
    .replace(/[صث]/g, 'س')
    .replace(/[ضظذ]/g, 'ز')
    .replace(/ط/g, 'ت')
    .replace(/ق/g, 'ك')
    .replace(/ء/g, '');
}

export function boundedEditDistance(
  a: string,
  b: string,
  maxDist: number
): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j += 1) prev[j] = j;

  for (let i = 1; i <= la; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a[i - 1];
    for (let j = 1; j <= lb; j += 1) {
      const cost = ca === b[j - 1] ? 0 : 1;
      const v = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

export function buildCorpusItem(
  surah: number,
  ayah: number,
  page: number,
  uthmaniText: string,
  cleanText: string,
  tafsirText: string
): QuranSearchCorpusItem {
  const norm = normalizeArabicSmart(cleanText);
  const ortho = collapseQuranOrthography(norm);
  const phonetic = toPhoneticSkeleton(norm);
  const words = norm ? norm.split(' ') : [];
  const orthoWords = words.map(collapseQuranOrthography);
  const phoneticWords = words.map(toPhoneticSkeleton);
  return {
    surah,
    ayah,
    page,
    uthmaniText,
    cleanText,
    tafsirText,
    norm,
    ortho,
    phonetic,
    words,
    orthoWords,
    phoneticWords,
  };
}

const FAMOUS_ALIASES: {
  patterns: string[];
  refs: [number, number][];
  hint: string;
}[] = [
  {
    patterns: ['ايه الكرسي', 'الكرسي', 'الله لا اله الا هو الحي القيوم'],
    refs: [[2, 255]],
    hint: 'آية مشهورة • آية الكرسي',
  },
  {
    patterns: ['اواخر البقره', 'خواتيم البقره', 'امن الرسول'],
    refs: [
      [2, 285],
      [2, 286],
    ],
    hint: 'خواتيم سورة البقرة',
  },
  {
    patterns: ['ايه النور', 'نور السماوات'],
    refs: [[24, 35]],
    hint: 'آية النور',
  },
  {
    patterns: ['ايه الدين'],
    refs: [[2, 282]],
    hint: 'آية الدَّين',
  },
  {
    patterns: ['دعاء يونس', 'لا اله الا انت سبحانك'],
    refs: [[21, 87]],
    hint: 'دعاء نبي الله يونس',
  },
  {
    patterns: ['المعوذات', 'المعوذتين'],
    refs: [
      [112, 1],
      [113, 1],
      [114, 1],
    ],
    hint: 'السور الثلاث الحافظات',
  },
];

function stripSurahPrefix(norm: string): string {
  return norm.replace(/^سوره\s+/, '').trim();
}

export function filterSurahsSmart(
  surahs: QuranSurahMeta[],
  rawQuery: string
): QuranSurahMeta[] {
  const trimmed = toWesternDigits(rawQuery).trim();
  if (!trimmed) return surahs;

  const numOnly = /^\d+$/.test(trimmed) ? parseInt(trimmed, 10) : null;
  const qNorm = stripSurahPrefix(normalizeArabicSmart(trimmed));
  const qPhon = toPhoneticSkeleton(qNorm);
  const qLower = trimmed.toLowerCase();

  const scored: { surah: QuranSurahMeta; score: number }[] = [];

  for (const s of surahs) {
    if (numOnly !== null && s.number === numOnly) {
      scored.push({ surah: s, score: 120 });
      continue;
    }
    const sNorm = stripSurahPrefix(normalizeArabicSmart(s.name));
    const sPhon = toPhoneticSkeleton(sNorm);

    if (sNorm === qNorm) {
      scored.push({ surah: s, score: 110 });
    } else if (sNorm.includes(qNorm) || s.englishName.toLowerCase().includes(qLower)) {
      scored.push({ surah: s, score: 95 });
    } else if (qPhon.length >= 2 && sPhon.includes(qPhon)) {
      scored.push({ surah: s, score: 80 });
    } else if (qNorm.length >= 3) {
      const maxD = qNorm.length >= 6 ? 2 : 1;
      if (boundedEditDistance(qNorm, sNorm, maxD) <= maxD) {
        scored.push({ surah: s, score: 65 });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || a.surah.number - b.surah.number);
  return scored.map((x) => x.surah);
}

export function runSmartQuranSearch(
  rawQuery: string,
  corpus: QuranSearchCorpusItem[],
  surahs: QuranSurahMeta[],
  limit = 35
): QuranSearchHit[] {
  const qNorm = normalizeArabicSmart(rawQuery);
  if (qNorm.length < 2) return [];

  const surahNameMap = new Map<number, string>();
  for (const s of surahs) surahNameMap.set(s.number, s.name);

  const byKey = new Map<string, QuranSearchHit>();
  const addOrImproveHit = (
    item: QuranSearchCorpusItem,
    score: number,
    hint: string
  ) => {
    const key = `${item.surah}:${item.ayah}`;
    const existing = byKey.get(key);
    if (!existing || (existing.matchScore ?? 0) < score) {
      byKey.set(key, {
        surah: item.surah,
        surahName: surahNameMap.get(item.surah) ?? `سورة ${item.surah}`,
        ayah: item.ayah,
        page: item.page,
        uthmaniText: item.uthmaniText,
        tafsirText: item.tafsirText,
        matchScore: score,
        matchHintAr: hint,
      });
    }
  };

  const colonMatch = qNorm.match(/^(\d{1,3})\s*:\s*(\d{1,3})$/);
  if (colonMatch) {
    const sNum = parseInt(colonMatch[1], 10);
    const aNum = parseInt(colonMatch[2], 10);
    const hit = corpus.find((c) => c.surah === sNum && c.ayah === aNum);
    if (hit) addOrImproveHit(hit, 150, 'انتقال مباشر برقم الآية');
  }

  const surahAyahMatch = qNorm.match(/^(?:سوره\s+)?(.+?)\s+(\d{1,3})$/);
  if (surahAyahMatch) {
    const sQuery = surahAyahMatch[1].trim();
    const aNum = parseInt(surahAyahMatch[2], 10);
    const matchedSurahs = filterSurahsSmart(surahs, sQuery);
    for (const ms of matchedSurahs.slice(0, 2)) {
      const hit = corpus.find((c) => c.surah === ms.number && c.ayah === aNum);
      if (hit) addOrImproveHit(hit, 145, 'مطابقة اسم السورة ورقم الآية');
    }
  }

  for (const alias of FAMOUS_ALIASES) {
    if (alias.patterns.some((p) => qNorm.includes(p) || p.includes(qNorm))) {
      for (const [sNum, aNum] of alias.refs) {
        const hit = corpus.find((c) => c.surah === sNum && c.ayah === aNum);
        if (hit) addOrImproveHit(hit, 135, alias.hint);
      }
    }
  }

  if (/^\D+$/.test(qNorm) && qNorm.length >= 3) {
    const surahHits = filterSurahsSmart(surahs, qNorm);
    if (surahHits.length > 0 && qNorm.split(' ').length <= 2) {
      const firstOfSurah = corpus.find(
        (c) => c.surah === surahHits[0].number && c.ayah === 1
      );
      if (firstOfSurah) {
        addOrImproveHit(firstOfSurah, 92, 'مطلع السورة المطابقة');
      }
    }
  }

  const qOrtho = collapseQuranOrthography(qNorm);
  const qPhon = toPhoneticSkeleton(qNorm);
  const qWords = qNorm.split(' ').filter((w) => w.length >= 1);
  const qOrthoWords = qWords.map(collapseQuranOrthography);
  const qPhonWords = qWords.map(toPhoneticSkeleton);

  for (const item of corpus) {
    if (item.norm.includes(qNorm)) {
      addOrImproveHit(item, 110, 'مطابقة تامة');
      continue;
    }

    if (qOrtho.length >= 3 && item.ortho.includes(qOrtho)) {
      addOrImproveHit(item, 94, 'تطابق إملائي قريب');
      continue;
    }

    if (qPhon.length >= 4 && item.phonetic.includes(qPhon)) {
      addOrImproveHit(item, 82, 'تطابق صوتي مقارب');
      continue;
    }

    if (qWords.length >= 2) {
      let tokenMatches = 0;
      let fuzzyMatches = 0;

      for (let wi = 0; wi < qWords.length; wi += 1) {
        const qw = qWords[wi];
        const qow = qOrthoWords[wi];
        const qpw = qPhonWords[wi];

        if (item.words.some((w) => w.includes(qw))) {
          tokenMatches += 1;
        } else if (
          item.orthoWords.some((w) => w.includes(qow)) ||
          item.phoneticWords.some((w) => qpw.length >= 2 && w.includes(qpw))
        ) {
          fuzzyMatches += 1;
        } else if (qw.length >= 3) {
          const maxD = qw.length >= 6 ? 2 : 1;
          if (
            item.words.some((w) => boundedEditDistance(qw, w, maxD) <= maxD) ||
            item.phoneticWords.some(
              (w) => qpw.length >= 3 && boundedEditDistance(qpw, w, 1) <= 1
            )
          ) {
            fuzzyMatches += 1;
          }
        }
      }

      const covered = tokenMatches + fuzzyMatches;
      if (covered === qWords.length) {
        const s = tokenMatches === qWords.length ? 88 : 68 + tokenMatches * 4;
        addOrImproveHit(
          item,
          s,
          fuzzyMatches > 0 ? 'تخمين ذكي (أقرب مطابقة)' : 'جميع كلمات البحث'
        );
        continue;
      }
    } else if (qWords.length === 1 && qWords[0].length >= 3) {
      const qw = qWords[0];
      const qpw = qPhonWords[0];
      const maxD = qw.length >= 6 ? 2 : 1;
      let bestDist = maxD + 1;

      for (const w of item.words) {
        if (Math.abs(w.length - qw.length) > maxD) continue;
        const d = boundedEditDistance(qw, w, maxD);
        if (d < bestDist) bestDist = d;
        if (bestDist === 1) break;
      }

      if (bestDist <= maxD) {
        addOrImproveHit(item, 66 - bestDist * 8, 'تخمين ذكي (تجاوز خطأ إملائي)');
        continue;
      }

      if (
        qpw.length >= 3 &&
        item.phoneticWords.some((w) => boundedEditDistance(qpw, w, 1) <= 1)
      ) {
        addOrImproveHit(item, 56, 'تخمين صوتي قريب');
        continue;
      }
    }

    if (qNorm.length >= 3 && item.tafsirText && byKey.size < limit) {
      const tNorm = normalizeArabicSmart(item.tafsirText);
      if (tNorm.includes(qNorm)) {
        addOrImproveHit(item, 48, 'تطابق في التفسير الميسر');
      }
    }
  }

  return Array.from(byKey.values())
    .sort(
      (a, b) =>
        (b.matchScore ?? 0) - (a.matchScore ?? 0) ||
        a.surah - b.surah ||
        a.ayah - b.ayah
    )
    .slice(0, limit);
}
