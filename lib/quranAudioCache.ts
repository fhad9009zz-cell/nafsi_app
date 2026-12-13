import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { getEveryAyahUrl } from '@/lib/quranAudioTimings';
import { getSurahAyahs } from '@/lib/quranDb';
import type { QuranReciterId } from '@/types/quran';

export const DAILY_OFFLINE_SURAHS = [
  { surah: 1, labelAr: 'سورة الفاتحة' },
  { surah: 18, labelAr: 'سورة الكهف' },
  { surah: 32, labelAr: 'سورة السجدة' },
  { surah: 36, labelAr: 'سورة يس' },
  { surah: 55, labelAr: 'سورة الرحمن' },
  { surah: 56, labelAr: 'سورة الواقعة' },
  { surah: 67, labelAr: 'سورة الملك' },
  { surah: 78, labelAr: 'سورة النبأ' },
  { surah: 87, labelAr: 'سورة الأعلى' },
  { surah: 93, labelAr: 'سورة الضحى' },
  { surah: 94, labelAr: 'سورة الشرح' },
  { surah: 112, labelAr: 'سورة الإخلاص' },
  { surah: 113, labelAr: 'سورة الفلق' },
  { surah: 114, labelAr: 'سورة الناس' },
] as const;

const CACHE_BASE = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? ''}nafsi_audio_cache/`;

function ayahFilePath(reciterId: QuranReciterId, surah: number, ayah: number): string {
  const sPad = String(surah).padStart(3, '0');
  const aPad = String(ayah).padStart(3, '0');
  return `${CACHE_BASE}${reciterId}/${sPad}${aPad}.mp3`;
}

export async function getCachedAyahAudioUriAsync(
  reciterId: QuranReciterId,
  surah: number,
  ayah: number
): Promise<string | null> {
  if (Platform.OS === 'web' || !CACHE_BASE) return null;
  try {
    const uri = ayahFilePath(reciterId, surah, ayah);
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && info.size > 2048) return uri;
    if (info.exists) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
    return null;
  } catch {
    return null;
  }
}

let cancelBatchDownload = false;
export function requestCancelSurahDownload(): void { cancelBatchDownload = true; }

export async function getDeviceFreeSpaceBytesAsync(): Promise<number | null> {
  if (Platform.OS === 'web') return null;
  try { return await FileSystem.getFreeDiskStorageAsync(); } catch { return null; }
}

export async function downloadSurahForOfflineAsync(
  reciterId: QuranReciterId,
  surah: number,
  onProgress?: (done: number, total: number) => void
): Promise<{ ok: boolean; downloaded: number; messageAr: string }> {
  if (Platform.OS === 'web') {
    return { ok: false, downloaded: 0, messageAr: 'التنزيل متاح على تطبيق الهاتف فقط.' };
  }
  const effectiveReciter: QuranReciterId = getEveryAyahUrl(reciterId, surah, 1) ? reciterId : 'MaherAlMuaiqly128kbps';
  cancelBatchDownload = false;
  const dir = `${CACHE_BASE}${effectiveReciter}/`;
  try {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    const ayahs = await getSurahAyahs(surah);
    let done = 0;
    for (const a of ayahs) {
      if (cancelBatchDownload) return { ok: false, downloaded: done, messageAr: `أُوقف التنزيل مؤقتاً عند الآية ${done} من ${ayahs.length} (يمكنك الاستكمال لاحقاً).` };
      const dest = ayahFilePath(effectiveReciter, surah, a.ayah);
      const info = await FileSystem.getInfoAsync(dest);
      if (!info.exists) {
        const url = getEveryAyahUrl(effectiveReciter, surah, a.ayah);
        if (url) await FileSystem.downloadAsync(url, dest);
      }
      done += 1;
      onProgress?.(done, ayahs.length);
    }
    return { ok: true, downloaded: done, messageAr: 'تم تنزيل السورة للقراءة والاستماع بلا إنترنت.' };
  } catch {
    return { ok: false, downloaded: 0, messageAr: 'تعذر الاتصال الآن؛ تأكد من شبكة Wi-Fi وأعد المحاولة.' };
  }
}

export async function getAudioCacheStatsAsync(reciterId: QuranReciterId): Promise<{ filesCount: number }> {
  if (Platform.OS === 'web') return { filesCount: 0 };
  const effectiveReciter: QuranReciterId = getEveryAyahUrl(reciterId, 1, 1) ? reciterId : 'MaherAlMuaiqly128kbps';
  try {
    const dir = `${CACHE_BASE}${effectiveReciter}/`;
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) return { filesCount: 0 };
    const files = await FileSystem.readDirectoryAsync(dir);
    return { filesCount: files.length };
  } catch {
    return { filesCount: 0 };
  }
}

export async function clearOfflineAudioCacheAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const info = await FileSystem.getInfoAsync(CACHE_BASE);
    if (info.exists) await FileSystem.deleteAsync(CACHE_BASE, { idempotent: true });
  } catch {
    // ignore
  }
}

const inflightPrefetch = new Map<string, Promise<void>>();
export async function prefetchAyahAudioAsync(reciterId: QuranReciterId, surah: number, ayah: number): Promise<void> {
  if (Platform.OS === 'web' || !CACHE_BASE) return;
  const eff: QuranReciterId = getEveryAyahUrl(reciterId, surah, ayah) ? reciterId : 'MaherAlMuaiqly128kbps';
  const dest = ayahFilePath(eff, surah, ayah);
  if (inflightPrefetch.has(dest)) return inflightPrefetch.get(dest);
  const p = (async () => {
    try {
      const info = await FileSystem.getInfoAsync(dest);
      if (info.exists && info.size > 2048) return;
      await FileSystem.makeDirectoryAsync(`${CACHE_BASE}${eff}/`, { intermediates: true });
      const url = getEveryAyahUrl(eff, surah, ayah);
      if (url) await FileSystem.downloadAsync(url, dest);
    } catch {} finally { inflightPrefetch.delete(dest); }
  })();
  inflightPrefetch.set(dest, p);
  return p;
}
