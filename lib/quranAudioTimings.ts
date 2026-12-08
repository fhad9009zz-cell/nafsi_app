import type { QuranReciterId } from '@/types/quran';

export interface AyahTimingPoint {
  ayah: number;
  startSec: number;
  endSec: number;
}

export interface ReciterCatalogItem {
  id: QuranReciterId;
  label: string;
  badge: string;
  source: 'everyayah' | 'mp3quran';
  everyAyahFolder?: string;
  mp3QuranReadId?: number;
  mp3QuranServer?: string;
  supportsAyahTiming: boolean;
}

export interface ResolvedAyahAudio {
  mode: 'ayah_file' | 'timed_surah' | 'full_surah';
  url: string;
  startSec: number | null;
  endSec: number | null;
}

export const QURAN_RECITERS: readonly ReciterCatalogItem[] = [
  {
    id: 'Alafasy_128kbps',
    label: 'مشاري العفاسي',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Alafasy_128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'MaherAlMuaiqly128kbps',
    label: 'ماهر المعيقلي',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'Yasser_Ad-Dussary_128kbps',
    label: 'ياسر الدوسري',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'Saood_ash-Shuraym_128kbps',
    label: 'سعود الشريم',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'mp3q_khalid_jalil',
    label: 'خالد الجليل',
    badge: 'آية بآية',
    source: 'mp3quran',
    mp3QuranReadId: 20,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/',
    supportsAyahTiming: true,
  },
  {
    id: 'mp3q_badr_turki',
    label: 'بدر التركي',
    badge: 'سورة كاملة',
    source: 'mp3quran',
    mp3QuranReadId: 254,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/badr-turki/r1/',
    supportsAyahTiming: false,
  },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    label: 'عبد الباسط (مرتل)',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    label: 'محمد صديق المنشاوي',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'Husary_128kbps',
    label: 'محمود خليل الحصري',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Husary_128kbps',
    supportsAyahTiming: true,
  },
  {
    id: 'Hudhaify_128kbps',
    label: 'علي الحذيفي',
    badge: 'آية بآية',
    source: 'everyayah',
    everyAyahFolder: 'Hudhaify_128kbps',
    supportsAyahTiming: true,
  },
] as const;

const timingCache = new Map<string, AyahTimingPoint[]>();

export function getReciterMeta(reciterId: QuranReciterId): ReciterCatalogItem {
  return QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];
}

export async function fetchSurahTimings(
  readId: number,
  surah: number
): Promise<AyahTimingPoint[]> {
  const key = `${readId}:${surah}`;
  const cached = timingCache.get(key);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${readId}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      ayah?: number;
      start_time?: number;
      end_time?: number;
    }[];
    if (!Array.isArray(data)) return [];

    const mapped: AyahTimingPoint[] = data
      .filter(
        (x) =>
          typeof x.ayah === 'number' &&
          typeof x.start_time === 'number' &&
          typeof x.end_time === 'number' &&
          x.ayah > 0
      )
      .map((x) => ({
        ayah: x.ayah!,
        startSec: Math.max(0, x.start_time! / 1000),
        endSec: Math.max(0, x.end_time! / 1000),
      }));

    if (mapped.length > 0) {
      timingCache.set(key, mapped);
    }
    return mapped;
  } catch {
    return [];
  }
}

export async function resolveAyahAudioTarget(
  reciterId: QuranReciterId,
  surah: number,
  ayah: number
): Promise<ResolvedAyahAudio> {
  const meta = getReciterMeta(reciterId);
  const sPad = String(surah).padStart(3, '0');
  const aPad = String(ayah).padStart(3, '0');

  if (meta.source === 'everyayah') {
    const folder = meta.everyAyahFolder ?? meta.id;
    return {
      mode: 'ayah_file',
      url: `https://everyayah.com/data/${folder}/${sPad}${aPad}.mp3`,
      startSec: null,
      endSec: null,
    };
  }

  const surahUrl = `${meta.mp3QuranServer}${sPad}.mp3`;
  if (meta.supportsAyahTiming && meta.mp3QuranReadId) {
    const timings = await fetchSurahTimings(meta.mp3QuranReadId, surah);
    const hit = timings.find((t) => t.ayah === ayah);
    if (hit && hit.endSec > hit.startSec) {
      return {
        mode: 'timed_surah',
        url: surahUrl,
        startSec: hit.startSec,
        endSec: hit.endSec,
      };
    }
  }

  return {
    mode: 'full_surah',
    url: surahUrl,
    startSec: null,
    endSec: null,
  };
}
