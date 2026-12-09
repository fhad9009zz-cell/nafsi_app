import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SalafiTafsirFive } from '@/types/discovery';
import type { QuranSurahMeta } from '@/types/quran';

type RawTuple = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  string,
];

interface LocalBundleShape {
  surahs: QuranSurahMeta[];
  ayahs: RawTuple[];
}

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
  ayahs: { ayah: number; uthmani: string; muyassar: string; page: number }[];
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function toArabicDigits(n: number): string {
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

let cachedBundle: LocalBundleShape | null = null;
function getLocalBundle(): LocalBundleShape {
  if (cachedBundle) return cachedBundle;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  cachedBundle = require('@/assets/data/quran_bundle.json') as LocalBundleShape;
  return cachedBundle;
}

export function getLocalQuranPassage(
  surah: number,
  startAyah: number,
  endAyah?: number
): LocalQuranPassage {
  const bundle = getLocalBundle();
  const end = endAyah && endAyah >= startAyah ? endAyah : startAyah;
  const surahMeta = bundle.surahs.find((s) => s.number === surah);
  const rows = bundle.ayahs
    .filter((a) => a[0] === surah && a[1] >= startAyah && a[1] <= end)
    .sort((a, b) => a[1] - b[1]);

  const ayahs = rows.map((r) => ({
    ayah: r[1],
    uthmani: r[6],
    muyassar: r[8],
    page: r[2],
  }));

  return {
    surah,
    surahName: surahMeta?.name ?? `سورة ${surah}`,
    startAyah,
    endAyah: end,
    page: ayahs[0]?.page ?? surahMeta?.startPage ?? 1,
    uthmaniJoined: ayahs.map((a) => `${a.uthmani} ﴿${toArabicDigits(a.ayah)}﴾`).join(' '),
    muyassarJoined: ayahs
      .map((a) => (ayahs.length > 1 ? `(${toArabicDigits(a.ayah)}) ${a.muyassar}` : a.muyassar))
      .join('\n'),
    ayahs,
  };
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
      const res = await fetch(url);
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
        notice: `يتطلب جلب ${meta?.labelAr ?? 'التفسير'} أول مرة اتصالاً بالإنترنت (يُحفظ بعدها أوفلاين)؛ عُرض الميسر المحلي.`,
      };
    }
  }

  const end = endAyah && endAyah >= startAyah ? endAyah : startAyah;
  const parts: string[] = [];
  for (let a = startAyah; a <= end; a += 1) {
    const txt = surahMap[String(a)];
    if (txt) {
      parts.push(end > startAyah ? `(${toArabicDigits(a)}) ${txt}` : txt);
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
