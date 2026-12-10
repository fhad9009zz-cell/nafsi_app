import type { QuranReciterId } from '@/types/quran';

export interface AyahTimingPoint {
  ayah: number;
  startSec: number;
  endSec: number;
}

export interface SurahAudioBundle {
  url: string;
  timings: AyahTimingPoint[];
  isTimed: boolean;
}

export interface ReciterCatalogItem {
  id: QuranReciterId;
  label: string;
  badge: string;
  qcomId?: number;
  mp3QuranReadId?: number;
  mp3QuranServer?: string;
  everyAyahFolder?: string;
}

export const QURAN_RECITERS: readonly ReciterCatalogItem[] = [
  {
    id: 'Alafasy_128kbps',
    label: 'مشاري العفاسي',
    badge: 'متصل • آية بآية',
    qcomId: 7,
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'MaherAlMuaiqly128kbps',
    label: 'ماهر المعيقلي',
    badge: 'متصل • آية بآية',
    mp3QuranReadId: 133,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'Yasser_Ad-Dussary_128kbps',
    label: 'ياسر الدوسري',
    badge: 'متصل • آية بآية',
    mp3QuranReadId: 92,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
    everyAyahFolder: 'Dussary_128kbps',
  },
  {
    id: 'Saood_ash-Shuraym_128kbps',
    label: 'سعود الشريم',
    badge: 'مرتل نقي • متصل',
    qcomId: 10,
    mp3QuranReadId: 31,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
    everyAyahFolder: 'Shuraym_128kbps',
  },
  {
    id: 'mp3q_khalid_jalil',
    label: 'خالد الجليل',
    badge: 'متصل • آية بآية',
    mp3QuranReadId: 20,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/',
  },
  {
    id: 'mp3q_badr_turki',
    label: 'بدر التركي',
    badge: 'سورة كاملة',
    mp3QuranReadId: 254,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/badr-turki/r1/',
  },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', label: 'عبد الرحمن السديس', badge: 'متصل • آية بآية', qcomId: 3, everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'Nasser_Alqatami_128kbps', label: 'ناصر القطامي', badge: 'متصل • آية بآية', everyAyahFolder: 'Nasser_Alqatami_128kbps' },
  { id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', label: 'عبد الله عواد الجهني', badge: 'متصل • آية بآية', everyAyahFolder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps' },
  { id: 'Salah_Al_Budair_128kbps', label: 'صلاح البدير', badge: 'متصل • آية بآية', everyAyahFolder: 'Salah_Al_Budair_128kbps' },
  { id: 'Muhsin_Al_Qasim_192kbps', label: 'عبد المحسن القاسم', badge: 'متصل • آية بآية', everyAyahFolder: 'Muhsin_Al_Qasim_192kbps' },
  { id: 'Muhammad_Ayyoub_128kbps', label: 'محمد أيوب', badge: 'متصل • آية بآية', everyAyahFolder: 'Muhammad_Ayyoub_128kbps' },
  { id: 'Ghamadi_40kbps', label: 'سعد الغامدي', badge: 'متصل • آية بآية', everyAyahFolder: 'Ghamadi_40kbps' },
  { id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', label: 'خالد القحطاني', badge: 'متصل • آية بآية', everyAyahFolder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps' },
  { id: 'Ibrahim_Akhdar_64kbps', label: 'إبراهيم الأخضر', badge: 'متصل • آية بآية', everyAyahFolder: 'Ibrahim_Akhdar_64kbps' },
  { id: 'Ali_Jaber_64kbps', label: 'علي جابر', badge: 'متصل • آية بآية', everyAyahFolder: 'Ali_Jaber_64kbps' },
  { id: 'Husary_Muallim_128kbps', label: 'الحصري (المعلم للتجويد)', badge: 'تعليمي • آية بآية', everyAyahFolder: 'Husary_Muallim_128kbps' },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    label: 'عبد الباسط (مرتل)',
    badge: 'متصل • آية بآية',
    qcomId: 2,
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    label: 'محمد صديق المنشاوي',
    badge: 'متصل • آية بآية',
    qcomId: 9,
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'Husary_128kbps',
    label: 'محمود خليل الحصري',
    badge: 'متصل • آية بآية',
    qcomId: 6,
    everyAyahFolder: 'Husary_128kbps',
  },
  {
    id: 'Hudhaify_128kbps',
    label: 'علي الحذيفي',
    badge: 'متصل • آية بآية',
    mp3QuranReadId: 305,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/',
    everyAyahFolder: 'Hudhaify_128kbps',
  },
] as const;

const bundleCache = new Map<string, SurahAudioBundle>();

export function getReciterMeta(reciterId: QuranReciterId): ReciterCatalogItem {
  return QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];
}

export function getEveryAyahUrl(
  reciterId: QuranReciterId,
  surah: number,
  ayah: number
): string | null {
  const meta = getReciterMeta(reciterId);
  if (!meta.everyAyahFolder) return null;
  const sPad = String(surah).padStart(3, '0');
  const aPad = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${meta.everyAyahFolder}/${sPad}${aPad}.mp3`;
}

async function fetchQcomSurahBundle(
  qcomId: number,
  surah: number
): Promise<SurahAudioBundle | null> {
  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/chapter_recitations/${qcomId}/${surah}?segments=true`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      audio_file?: {
        audio_url?: string;
        timestamps?: {
          verse_key?: string;
          timestamp_from?: number;
          timestamp_to?: number;
        }[];
      };
    };
    const url = data.audio_file?.audio_url;
    const rawTs = data.audio_file?.timestamps;
    if (!url || !Array.isArray(rawTs) || rawTs.length === 0) return null;

    const timings: AyahTimingPoint[] = [];
    for (const item of rawTs) {
      const parts = (item.verse_key ?? '').split(':');
      const ayahNum = parseInt(parts[1] ?? '', 10);
      if (
        !Number.isNaN(ayahNum) &&
        ayahNum > 0 &&
        typeof item.timestamp_from === 'number' &&
        typeof item.timestamp_to === 'number'
      ) {
        timings.push({
          ayah: ayahNum,
          startSec: Math.max(0, item.timestamp_from / 1000),
          endSec: Math.max(0, item.timestamp_to / 1000),
        });
      }
    }
    if (timings.length === 0) return null;
    timings.sort((a, b) => a.ayah - b.ayah);
    return { url, timings, isTimed: true };
  } catch {
    return null;
  }
}

async function fetchMp3QuranSurahBundle(
  readId: number,
  server: string,
  surah: number
): Promise<SurahAudioBundle | null> {
  const sPad = String(surah).padStart(3, '0');
  const url = `${server}${sPad}.mp3`;
  try {
    const res = await fetch(
      `https://mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${readId}`
    );
    if (!res.ok) {
      return { url, timings: [], isTimed: false };
    }
    const data = (await res.json()) as {
      ayah?: number;
      start_time?: number;
      end_time?: number;
    }[];
    if (!Array.isArray(data) || data.length === 0) {
      return { url, timings: [], isTimed: false };
    }
    const timings: AyahTimingPoint[] = data
      .filter(
        (x) =>
          typeof x.ayah === 'number' &&
          x.ayah > 0 &&
          typeof x.start_time === 'number' &&
          typeof x.end_time === 'number' &&
          x.end_time > x.start_time
      )
      .map((x) => ({
        ayah: x.ayah!,
        startSec: Math.max(0, x.start_time! / 1000),
        endSec: Math.max(0, x.end_time! / 1000),
      }))
      .sort((a, b) => a.ayah - b.ayah);

    return {
      url,
      timings,
      isTimed: timings.length > 0,
    };
  } catch {
    return { url, timings: [], isTimed: false };
  }
}

export async function getSurahAudioBundle(
  reciterId: QuranReciterId,
  surah: number
): Promise<SurahAudioBundle | null> {
  const key = `${reciterId}:${surah}`;
  const cached = bundleCache.get(key);
  if (cached) return cached;

  const meta = getReciterMeta(reciterId);

  if (meta.qcomId) {
    const qcomBundle = await fetchQcomSurahBundle(meta.qcomId, surah);
    if (qcomBundle) {
      bundleCache.set(key, qcomBundle);
      return qcomBundle;
    }
  }

  if (meta.mp3QuranReadId && meta.mp3QuranServer) {
    const mp3qBundle = await fetchMp3QuranSurahBundle(
      meta.mp3QuranReadId,
      meta.mp3QuranServer,
      surah
    );
    if (mp3qBundle) {
      if (mp3qBundle.timings.length > 0 || meta.id === 'mp3q_badr_turki') {
        bundleCache.set(key, mp3qBundle);
      }
      return mp3qBundle;
    }
  }

  return null;
}
