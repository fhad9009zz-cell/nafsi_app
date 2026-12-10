import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAyahRangeSync, getSurahMeta } from '@/lib/quranDb';
import type { SalafiTafsirFive } from '@/types/discovery';

export interface SalafiTafsirMeta {
  id: SalafiTafsirFive;
  labelAr: string;
  shortAr: string;
  slug: string;
}

export const SALAFI_FIVE_TAFSIRS: readonly SalafiTafsirMeta[] = [
  { id: 'muyassar', labelAr: 'الميسر (مجمع الملك فهد)', shortAr: 'الميسر', slug: 'ar-tafsir-muyassar' },
  { id: 'saadi', labelAr: 'تفسير السعدي', shortAr: 'السعدي', slug: 'ar-tafsir-as-saadi' },
  { id: 'ibn_kathir', labelAr: 'تفسير ابن كثير', shortAr: 'ابن كثير', slug: 'ar-tafsir-ibn-kathir' },
  { id: 'baghawi', labelAr: 'تفسير البغوي', shortAr: 'البغوي', slug: 'ar-tafsir-al-baghawi' },
  { id: 'tabari', labelAr: 'تفسير الطبري', shortAr: 'الطبري', slug: 'ar-tafsir-al-tabari' },
] as const;

export interface LocalQuranPassage {
  surah: number;
  surahName: string;
  startAyah: number;
  endAyah: number;
  page: number;
  uthmaniJoined: string;
  muyassarJoined: string;
  ayahs: { ayah: number; ayahArabic: string; uthmani: string; muyassar: string; page: number }[];
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
export function toArabicAyahDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

function cleanHtml(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const passageCache = new Map<string, LocalQuranPassage>();

export function getLocalQuranPassage(
  surah: number,
  startAyah: number,
  endAyah?: number
): LocalQuranPassage {
  const end = endAyah && endAyah >= startAyah ? endAyah : startAyah;
  const cacheKey = `${surah}:${startAyah}-${end}`;
  const cached = passageCache.get(cacheKey);
  if (cached) return cached;

  const surahMeta = getSurahMeta(surah);
  const rows = getAyahRangeSync(surah, startAyah, end);
  const ayahs = rows.map((r) => ({
    ayah: r.ayah,
    ayahArabic: toArabicAyahDigits(r.ayah),
    uthmani: r.uthmaniText,
    muyassar: r.tafsirText,
    page: r.page,
  }));

  const passage: LocalQuranPassage = {
    surah,
    surahName: surahMeta?.name ?? `سورة ${surah}`,
    startAyah,
    endAyah: end,
    page: ayahs[0]?.page ?? surahMeta?.startPage ?? 1,
    uthmaniJoined: ayahs.map((a) => `${a.uthmani} ${a.ayahArabic}`).join(' '),
    muyassarJoined: ayahs
      .map((a) => (ayahs.length > 1 ? `(${a.ayahArabic}) ${a.muyassar}` : a.muyassar))
      .join('\n'),
    ayahs,
  };
  if (passageCache.size > 48) passageCache.clear();
  passageCache.set(cacheKey, passage);
  return passage;
}

export async function fetchSalafiTafsirPassage(
  source: SalafiTafsirFive,
  surah: number,
  startAyah: number,
  endAyah?: number
): Promise<{ text: string; notice?: string }> {
  const local = getLocalQuranPassage(surah, startAyah, endAyah);
  if (source === 'muyassar') {
    return { text: local.muyassarJoined };
  }

  const meta = SALAFI_FIVE_TAFSIRS.find((t) => t.id === source);
  const slug = meta?.slug ?? 'ar-tafsir-as-saadi';
  const cacheKey = `nafsi-salafi-tafsir-v1:${slug}:${surah}`;

  let surahMap: Record<string, string> | null = null;
  try {
    const cachedRaw = await AsyncStorage.getItem(cacheKey);
    if (cachedRaw) {
      surahMap = JSON.parse(cachedRaw) as Record<string, string>;
    }
  } catch {
    surahMap = null;
  }

  if (!surahMap) {
    try {
      const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/${slug}/${surah}.json`;
      const ctrl = new AbortController();
      const tId = setTimeout(() => ctrl.abort(), 5000);
      let res: Response;
      try { res = await fetch(url, { signal: ctrl.signal }); } finally { clearTimeout(tId); }
      if (!res.ok) throw new Error('HTTP_FAIL');
      const data = (await res.json()) as { ayahs?: { ayah: number; text: string }[] };
      const list = Array.isArray(data.ayahs) ? data.ayahs : [];
      const built: Record<string, string> = {};
      for (const item of list) {
        const cleaned = cleanHtml(item.text ?? '');
        if (cleaned) built[String(item.ayah)] = cleaned;
      }
      if (Object.keys(built).length === 0) throw new Error('EMPTY_TAFSIR');
      surahMap = built;
      await AsyncStorage.setItem(cacheKey, JSON.stringify(built)).catch(() => {});
    } catch {
      return {
        text: local.muyassarJoined,
        notice: 'تعذر الاتصال الآن؛ يعمل التفسير الميسر المحفوظ على جهازك بالكامل.',
      };
    }
  }

  const end = endAyah && endAyah >= startAyah ? endAyah : startAyah;
  const parts: string[] = [];
  for (let a = startAyah; a <= end; a += 1) {
    const txt = surahMap[String(a)];
    if (txt) {
      parts.push(end > startAyah ? `(${toArabicAyahDigits(a)}) ${txt}` : txt);
    }
  }
  if (parts.length === 0) {
    return {
      text: local.muyassarJoined,
      notice: 'تعذر مطابقة رقم الآية في المصدر المختار؛ عُرض الميسر المحلي.',
    };
  }
  return { text: parts.join('\n\n') };
}
