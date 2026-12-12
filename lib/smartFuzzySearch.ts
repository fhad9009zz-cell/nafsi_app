import { boundedEditDistance, normalizeArabicSmart, toPhoneticSkeleton } from '@/lib/quranSmartSearch';

const ISLAMIC_SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ['صلاة', 'صلوات', 'فرض', 'فروض', 'تطوع', 'سنة', 'نافلة', 'وتر', 'ضحى'],
  ['سهو', 'نسيان', 'شك', 'سجود', 'ركعة', 'صلاة'],
  ['وضوء', 'طهارة', 'غسل', 'تيمم', 'نواقض', 'خفين', 'مسح'],
  ['حيض', 'نفاس', 'عذر', 'طهر', 'قضاء', 'غسل'],
  ['صدقة', 'انفاق', 'عطاء', 'احسان', 'وقف', 'جارية', 'زكاة', 'سقيا'],
  ['مال', 'قرض', 'ربا', 'زكاة', 'صدقة', 'وقف', 'دين'],
  ['موت', 'ميت', 'جنازة', 'قبر', 'والدين', 'دعاء', 'جارية'],
  ['صوم', 'صيام', 'رمضان', 'قضاء', 'فطر', 'فدية', 'كفارة', 'عذر', 'سحور'],
  ['ذكر', 'اذكار', 'تسبيح', 'استغفار', 'دعاء', 'ادعية', 'تهليل', 'صلاة على النبي'],
  ['قران', 'مصحف', 'تلاوة', 'تجويد', 'حفظ', 'ورد', 'ترتيل', 'تفسير'],
  ['سفر', 'قصر', 'جمع', 'مسافر', 'رخصة', 'اعتكاف'],
  ['رقية', 'تحصين', 'سحر', 'حسد', 'عين', 'وسواس', 'سدر'],
  ['رؤيا', 'رؤى', 'حلم', 'احلام', 'كابوس', 'منام', 'فزع', 'نوم', 'ارق'],
  ['عفة', 'غض', 'بصر', 'حجاب', 'ستر', 'جوارح', 'حياء'],
  ['فتوى', 'فتاوى', 'فقه', 'حكم', 'حديث', 'صحيح', 'ضعيف', 'موضوع', 'شبهة', 'تخريج'],
  ['توبة', 'ذنب', 'معصية', 'استغفار', 'رجوع', 'ندم'],
  ['خشوع', 'قلب', 'طمأنينة', 'سكينة', 'هم', 'حزن', 'كرب'],
];

const PROTECTED_AL_WORDS = new Set(['الله', 'الذي', 'التي', 'الذين', 'اللاتي', 'اللائي']);

function stripArabicPrefixes(word: string): string {
  if (PROTECTED_AL_WORDS.has(word)) return word;
  if (word.length >= 5 && /^(وال|بال|كال|فال|لل)/.test(word)) {
    const rest = word.slice(3);
    if (rest.length >= 2) return rest;
  }
  if (word.length >= 4 && word.startsWith('ال')) {
    return word.slice(2);
  }
  if (word.length >= 4 && /^[وبفلك]/.test(word)) {
    const rest = word.slice(1);
    if (rest.length >= 3) return rest;
  }
  return word;
}

export function expandIslamicSynonyms(query: string): string[] {
  const norm = normalizeArabicSmart(query);
  if (!norm) return [];
  const words = norm.split(' ').filter((w) => w.length >= 2);
  const out = new Set<string>();
  for (const w of words) {
    out.add(w);
    const stem = stripArabicPrefixes(w);
    if (stem !== w) out.add(stem);
    for (const group of ISLAMIC_SYNONYM_GROUPS) {
      const matched = group.some((item) => {
        const nItem = normalizeArabicSmart(item);
        return (
          nItem === w ||
          nItem === stem ||
          boundedEditDistance(nItem, w, 1) <= 1 ||
          boundedEditDistance(nItem, stem, 1) <= 1
        );
      });
      if (matched) {
        for (const syn of group) out.add(normalizeArabicSmart(syn));
      }
    }
  }
  return Array.from(out);
}

export function scoreArabicFuzzyMatch(query: string, candidateText: string): number {
  const qNorm = normalizeArabicSmart(query);
  const cNorm = normalizeArabicSmart(candidateText);
  if (!qNorm || !cNorm) return 0;
  if (cNorm.includes(qNorm)) return 100;

  const qSkel = toPhoneticSkeleton(qNorm);
  const cSkel = toPhoneticSkeleton(cNorm);
  if (qSkel.length >= 3 && cSkel.includes(qSkel)) return 88;

  const qTokens = qNorm.split(' ').filter((t) => t.length >= 2);
  const cWords = cNorm.split(' ').filter((w) => w.length >= 2);
  if (qTokens.length === 0 || cWords.length === 0) return 0;

  let hits = 0;
  for (const qt of qTokens) {
    const qtStem = stripArabicPrefixes(qt);
    const qSk = toPhoneticSkeleton(qtStem);
    const maxDist = qtStem.length >= 6 ? 2 : 1;
    let bestTokenScore = 0;
    for (const cw of cWords) {
      const cwStem = stripArabicPrefixes(cw);
      if (cw.includes(qt) || cw.includes(qtStem) || (qtStem.length >= 3 && cwStem === qtStem)) {
        bestTokenScore = 1;
        break;
      }
      const d = Math.min(boundedEditDistance(qt, cw, maxDist), boundedEditDistance(qtStem, cwStem, maxDist));
      if (d <= maxDist) {
        bestTokenScore = Math.max(bestTokenScore, d === 0 ? 0.95 : 0.78);
        continue;
      }
      const ds = boundedEditDistance(qSk, toPhoneticSkeleton(cwStem), 1);
      if (ds <= 1) bestTokenScore = Math.max(bestTokenScore, 0.72);
    }
    hits += bestTokenScore;
  }

  let score = Math.round((hits / qTokens.length) * 80);
  if (score < 45) {
    const syns = expandIslamicSynonyms(qNorm);
    const synHits = syns.filter((s) => cNorm.includes(s)).length;
    if (synHits > 0) score = Math.max(score, Math.min(68, 42 + synHits * 8));
  }
  return score;
}

export function fuzzyMatchArabicQuery<T>(
  query: string,
  items: readonly T[],
  getSearchText: (item: T) => string,
  minScore = 46,
  limit = 25
): T[] {
  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const sc = scoreArabicFuzzyMatch(query, getSearchText(item));
    if (sc >= minScore) scored.push({ item, score: sc });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.item);
}
