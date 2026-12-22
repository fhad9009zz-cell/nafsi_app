import { getSurahMeta } from '@/lib/quranDb';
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
  fallbackSurahServer?: string;
  everyAyahFolder?: string;
}

export const QURAN_RECITERS: readonly ReciterCatalogItem[] = [
  {
    id: 'Alafasy_128kbps',
    label: 'مشاري العفاسي',
    badge: 'ترتيل متواصل • آية بآية',
    qcomId: 7,
    mp3QuranReadId: 123,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
    fallbackSurahServer: 'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/',
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'MaherAlMuaiqly128kbps',
    label: 'ماهر المعيقلي',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 133,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'Yasser_Ad-Dussary_128kbps',
    label: 'ياسر الدوسري',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 92,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
  },
  {
    id: 'Saood_ash-Shuraym_128kbps',
    label: 'سعود الشريم',
    badge: 'مرتل نقي • ترتيل متواصل',
    qcomId: 10,
    mp3QuranReadId: 31,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
  },
  {
    id: 'Abdurrahmaan_As-Sudais_192kbps',
    label: 'عبد الرحمن السديس',
    badge: 'ترتيل متواصل • آية بآية',
    qcomId: 3,
    mp3QuranReadId: 54,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
  },
  {
    id: 'Nasser_Alqatami_128kbps',
    label: 'ناصر القطامي',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 86,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/',
    everyAyahFolder: 'Nasser_Alqatami_128kbps',
  },
  {
    id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
    label: 'عبد الله عواد الجهني',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 62,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/',
    everyAyahFolder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
  },
  {
    id: 'Salah_Al_Budair_128kbps',
    label: 'صلاح البدير',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 43,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/salah-budair/r1/',
    everyAyahFolder: 'Salah_Al_Budair_128kbps',
  },
  {
    id: 'Muhsin_Al_Qasim_192kbps',
    label: 'عبد المحسن القاسم',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 67,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/',
    everyAyahFolder: 'Muhsin_Al_Qasim_192kbps',
  },
  {
    id: 'Muhammad_Ayyoub_128kbps',
    label: 'محمد أيوب',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 109,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/',
    everyAyahFolder: 'Muhammad_Ayyoub_128kbps',
  },
  {
    id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps',
    label: 'خالد القحطاني',
    badge: 'ترتيل متواصل • آية بآية',
    mp3QuranReadId: 21,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/khalid-qahtani/r1/',
    everyAyahFolder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps',
  },
  {
    id: 'Husary_Muallim_128kbps',
    label: 'الحصري (المعلم للتجويد)',
    badge: 'تعليمي • ترتيل متواصل',
    qcomId: 12,
    everyAyahFolder: 'Husary_Muallim_128kbps',
  },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    label: 'عبد الباسط (مرتل)',
    badge: 'ترتيل متواصل • آية بآية',
    qcomId: 2,
    mp3QuranReadId: 53,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    label: 'محمد صديق المنشاوي',
    badge: 'ترتيل متواصل • آية بآية',
    qcomId: 9,
    fallbackSurahServer: 'https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'Husary_128kbps',
    label: 'محمود خليل الحصري',
    badge: 'ترتيل متواصل • آية بآية',
    qcomId: 6,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/',
    fallbackSurahServer: 'https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree/',
    everyAyahFolder: 'Husary_128kbps',
  },
  {
    id: 'Hudhaify_128kbps',
    label: 'علي الحذيفي',
    badge: 'مرتل • آية بآية',
    mp3QuranReadId: 74,
    mp3QuranServer: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/',
    everyAyahFolder: 'Hudhaify_128kbps',
  },
] as const;

const bundleCache = new Map<string, SurahAudioBundle>();
const timingsOnlyCache = new Map<string, AyahTimingPoint[]>();

function setBoundedBundleCache(key: string, bundle: SurahAudioBundle) {
  if (bundleCache.size >= 80) {
    const oldest = bundleCache.keys().next().value;
    if (oldest) bundleCache.delete(oldest);
  }
  bundleCache.set(key, bundle);
}

function setBoundedTimingsCache(key: string, timings: AyahTimingPoint[]) {
  if (timingsOnlyCache.size >= 120) {
    const oldest = timingsOnlyCache.keys().next().value;
    if (oldest) timingsOnlyCache.delete(oldest);
  }
  timingsOnlyCache.set(key, timings);
}

export function invalidateSurahAudioBundleCache(reciterId: QuranReciterId, surah: number): void {
  bundleCache.delete(`${reciterId}:${surah}`);
}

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

export function getEveryAyahMirrorUrl(
  reciterId: QuranReciterId,
  surah: number,
  ayah: number
): string | null {
  const meta = getReciterMeta(reciterId);
  if (!meta.everyAyahFolder) return null;
  const sPad = String(surah).padStart(3, '0');
  const aPad = String(ayah).padStart(3, '0');
  return `https://www.everyayah.com/data/${meta.everyAyahFolder}/${sPad}${aPad}.mp3`;
}

export function getDirectFullSurahMp3Url(
  reciterId: QuranReciterId,
  surah: number
): string | null {
  const meta = getReciterMeta(reciterId);
  const sPad = String(surah).padStart(3, '0');
  if (meta.mp3QuranServer) return `${meta.mp3QuranServer}${sPad}.mp3`;
  if (meta.fallbackSurahServer) return `${meta.fallbackSurahServer}${sPad}.mp3`;
  return null;
}

export function getCachedTimingsSync(
  reciterId: QuranReciterId,
  surah: number
): AyahTimingPoint[] | null {
  const key = `${reciterId}:${surah}`;
  return timingsOnlyCache.get(key) ?? bundleCache.get(key)?.timings ?? null;
}

function normalizeQuranFoundationAudioUrl(rawAudioUrl?: string): string | null {
  if (!rawAudioUrl) return null;
  if (rawAudioUrl.startsWith('//')) return `https:${rawAudioUrl}`;
  if (rawAudioUrl.startsWith('http://') || rawAudioUrl.startsWith('https://')) return rawAudioUrl;
  return `https://verses.quran.foundation/${rawAudioUrl.replace(/^\/+/, '')}`;
}

async function fetchWithTimeout(url: string, ms = 3500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try {
      ctrl.abort();
    } catch {}
  }, ms);
  try {
    return await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function getFallbackAyahAudioUrlAsync(
  reciterId: QuranReciterId,
  surah: number,
  ayah: number,
  failedUrl?: string
): Promise<string | null> {
  const meta = getReciterMeta(reciterId);
  const primary = getEveryAyahUrl(reciterId, surah, ayah);
  const mirror = getEveryAyahMirrorUrl(reciterId, surah, ayah);

  if (meta.qcomId && (!failedUrl || !failedUrl.includes('verses.quran.foundation'))) {
    try {
      const res = await fetchWithTimeout(
        `https://api.quran.com/api/v4/recitations/${meta.qcomId}/by_ayah/${surah}:${ayah}`,
        3500
      );
      if (res.ok) {
        const data = (await res.json()) as {
          audio_files?: { url?: string }[];
        };
        const qUrl = normalizeQuranFoundationAudioUrl(data.audio_files?.[0]?.url);
        if (qUrl && qUrl !== failedUrl) return qUrl;
      }
    } catch {}
  }

  if (mirror && mirror !== failedUrl) return mirror;
  if (primary && primary !== failedUrl) return primary;
  return primary ?? mirror;
}

async function fetchQcomSurahBundle(
  qcomId: number,
  surah: number
): Promise<SurahAudioBundle | null> {
  try {
    const res = await fetchWithTimeout(
      `https://api.quran.com/api/v4/chapter_recitations/${qcomId}/${surah}?segments=true`,
      3800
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

    const url = normalizeQuranFoundationAudioUrl(data.audio_file?.audio_url);
    if (!url) return null;
    const rawTs = data.audio_file?.timestamps;

    const timings: AyahTimingPoint[] = [];
    if (Array.isArray(rawTs)) {
      for (const item of rawTs) {
        const parts = (item.verse_key ?? '').split(':');
        const ayahNum = parseInt(parts[1] ?? '', 10);
        if (
          !Number.isNaN(ayahNum) &&
          ayahNum > 0 &&
          typeof item.timestamp_from === 'number' &&
          typeof item.timestamp_to === 'number' &&
          item.timestamp_to > item.timestamp_from
        ) {
          timings.push({
            ayah: ayahNum,
            startSec: Math.max(0, item.timestamp_from / 1000),
            endSec: Math.max(0, item.timestamp_to / 1000),
          });
        }
      }
      timings.sort((a, b) => a.ayah - b.ayah);
    }

    return { url, timings, isTimed: timings.length > 0 };
  } catch {
    return null;
  }
}

async function fetchMp3QuranTimingsOnly(
  readId: number,
  surah: number
): Promise<AyahTimingPoint[]> {
  try {
    const res = await fetchWithTimeout(
      `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${readId}`,
      3000
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      ayah?: number;
      start_time?: number;
      end_time?: number;
    }[];
    if (!Array.isArray(data) || data.length === 0) return [];
    return data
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
  } catch {
    return [];
  }
}

export async function fetchSurahTimingsOnlyAsync(
  reciterId: QuranReciterId,
  surah: number
): Promise<AyahTimingPoint[]> {
  const key = `${reciterId}:${surah}`;
  const cached = timingsOnlyCache.get(key);
  if (cached && cached.length > 0) return cached;

  const meta = getReciterMeta(reciterId);

  if (meta.mp3QuranReadId) {
    const t = await fetchMp3QuranTimingsOnly(meta.mp3QuranReadId, surah);
    if (t.length > 0) {
      setBoundedTimingsCache(key, t);
      return t;
    }
  }

  if (meta.qcomId) {
    const qb = await fetchQcomSurahBundle(meta.qcomId, surah);
    if (qb && qb.timings.length > 0) {
      setBoundedTimingsCache(key, qb.timings);
      return qb.timings;
    }
  }

  return [];
}

export async function getFallbackFullSurahMp3UrlAsync(
  reciterId: QuranReciterId,
  surah: number,
  failedUrl?: string
): Promise<string | null> {
  const meta = getReciterMeta(reciterId);
  const sPad = String(surah).padStart(3, '0');

  if (meta.qcomId) {
    const qb = await fetchQcomSurahBundle(meta.qcomId, surah);
    if (qb?.url && qb.url !== failedUrl) return qb.url;
  }

  if (meta.fallbackSurahServer) {
    const fb = `${meta.fallbackSurahServer}${sPad}.mp3`;
    if (fb !== failedUrl) return fb;
  }

  if (meta.mp3QuranServer) {
    const mp3 = `${meta.mp3QuranServer}${sPad}.mp3`;
    if (mp3 !== failedUrl) return mp3;
  }

  // Verify surah existence doesn't exceed 114
  const totalAyahs = getSurahMeta(surah).ayahCount;
  if (totalAyahs <= 0) return null;

  return null;
}

export async function getSurahAudioBundle(
  reciterId: QuranReciterId,
  surah: number
): Promise<SurahAudioBundle | null> {
  const key = `${reciterId}:${surah}`;
  const cached = bundleCache.get(key);
  if (cached) return cached;

  const meta = getReciterMeta(reciterId);
  const directUrl = getDirectFullSurahMp3Url(reciterId, surah);

  // If reciter has direct mp3QuranServer or fallbackSurahServer, prefer instant single-file URL + timings.
  if (directUrl) {
    const timings = await fetchSurahTimingsOnlyAsync(reciterId, surah);
    const bundle: SurahAudioBundle = {
      url: directUrl,
      timings,
      isTimed: timings.length > 0,
    };
    setBoundedBundleCache(key, bundle);
    return bundle;
  }

  if (meta.qcomId) {
    const qcomBundle = await fetchQcomSurahBundle(meta.qcomId, surah);
    if (qcomBundle?.url) {
      if (qcomBundle.timings.length > 0) {
        setBoundedTimingsCache(key, qcomBundle.timings);
      }
      setBoundedBundleCache(key, qcomBundle);
      return qcomBundle;
    }
  }

  return null;
}