import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { getEveryAyahUrl, getSurahAudioBundle, QURAN_RECITERS, type AyahTimingPoint, type SurahAudioBundle } from '@/lib/quranAudioTimings';
import { getAllSurahsMeta, getJuzStartPages, getSurahAyahs, getSurahMeta, getSurahPageRange } from '@/lib/quranDb';
import type { QuranReciterId } from '@/types/quran';

export const DAILY_OFFLINE_SURAHS = [
  { surah: 1, labelAr: 'سورة الفاتحة' }, { surah: 18, labelAr: 'سورة الكهف' },
  { surah: 32, labelAr: 'سورة السجدة' }, { surah: 36, labelAr: 'سورة يس' },
  { surah: 55, labelAr: 'سورة الرحمن' }, { surah: 56, labelAr: 'سورة الواقعة' },
  { surah: 67, labelAr: 'سورة الملك' }, { surah: 78, labelAr: 'سورة النبأ' },
  { surah: 87, labelAr: 'سورة الأعلى' }, { surah: 93, labelAr: 'سورة الضحى' },
  { surah: 94, labelAr: 'سورة الشرح' }, { surah: 112, labelAr: 'سورة الإخلاص' },
  { surah: 113, labelAr: 'سورة الفلق' }, { surah: 114, labelAr: 'سورة الناس' },
] as const;

const CACHE_BASE = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? ''}nafsi_audio_cache/`;

export function resolveCacheReciterId(reciterId: QuranReciterId): QuranReciterId {
  return getEveryAyahUrl(reciterId, 1, 1) ? reciterId : 'MaherAlMuaiqly128kbps';
}

function ayahFilePath(reciterId: QuranReciterId, surah: number, ayah: number): string {
  return `${CACHE_BASE}${reciterId}/${String(surah).padStart(3, '0')}${String(ayah).padStart(3, '0')}.mp3`;
}

const surahFilePath = (rec: QuranReciterId, s: number) => `${CACHE_BASE}${rec}/surah_${String(s).padStart(3, '0')}.mp3`;
const surahJsonPath = (rec: QuranReciterId, s: number) => `${CACHE_BASE}${rec}/surah_${String(s).padStart(3, '0')}.json`;

export async function getCachedSurahBundleAsync(reciterId: QuranReciterId, surah: number): Promise<SurahAudioBundle | null> {
  if (Platform.OS === 'web' || !CACHE_BASE) return null;
  try {
    const eff = resolveCacheReciterId(reciterId);
    const mp3 = surahFilePath(eff, surah);
    const js = surahJsonPath(eff, surah);
    const [mi, ji] = await Promise.all([FileSystem.getInfoAsync(mp3), FileSystem.getInfoAsync(js)]);
    if (!mi.exists || (mi.size ?? 0) <= 10240 || !ji.exists) return null;
    const parsed = JSON.parse(await FileSystem.readAsStringAsync(js)) as { timings?: AyahTimingPoint[] };
    if (!Array.isArray(parsed.timings) || parsed.timings.length === 0) return null;
    return { url: mp3, timings: parsed.timings, isTimed: true };
  } catch {
    return null;
  }
}

async function tryDownloadFullSurahOffline(eff: QuranReciterId, surah: number): Promise<boolean> {
  try {
    if (await getCachedSurahBundleAsync(eff, surah)) return true;
    const b = await getSurahAudioBundle(eff, surah);
    if (!b?.isTimed || !b.timings.length || !b.url.startsWith('http')) return false;
    const mp3 = surahFilePath(eff, surah);
    const mp3Part = `${mp3}.part`;
    const js = surahJsonPath(eff, surah);
    await FileSystem.deleteAsync(mp3Part, { idempotent: true }).catch(() => {});
    const dl = await FileSystem.downloadAsync(b.url, mp3Part);
    const st = dl.status === 200 ? await FileSystem.getInfoAsync(mp3Part) : null;
    if (!st || !st.exists || (st.size ?? 0) <= 10240) {
      await FileSystem.deleteAsync(mp3Part, { idempotent: true }).catch(() => {});
      return false;
    }
    await FileSystem.deleteAsync(mp3, { idempotent: true }).catch(() => {});
    await FileSystem.moveAsync({ from: mp3Part, to: mp3 });
    await FileSystem.writeAsStringAsync(js, JSON.stringify({ timings: b.timings }));
    return true;
  } catch {
    return false;
  }
}

export async function getCachedAyahAudioUriAsync(reciterId: QuranReciterId, surah: number, ayah: number): Promise<string | null> {
  if (Platform.OS === 'web' || !CACHE_BASE) return null;
  try {
    const uri = ayahFilePath(resolveCacheReciterId(reciterId), surah, ayah);
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && (info.size ?? 0) > 2048) return uri;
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

export function getSurahNumbersForJuz(juzNumber: number): number[] {
  const juzs = getJuzStartPages();
  const cur = juzs[juzNumber - 1];
  if (!cur) return [];
  const startP = cur.page;
  const endP = juzNumber < 30 && juzs[juzNumber] ? juzs[juzNumber].page : 605;
  return getAllSurahsMeta()
    .filter((s) => {
      const r = getSurahPageRange(s.number);
      return r.startPage < endP && r.endPage >= startP;
    })
    .map((s) => s.number);
}

async function downloadSingleAyahStrict(rec: QuranReciterId, surah: number, ayah: number): Promise<boolean> {
  const dest = ayahFilePath(rec, surah, ayah);
  const info = await FileSystem.getInfoAsync(dest);
  if (info.exists && (info.size ?? 0) > 2048) return true;
  if (info.exists) await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  const url = getEveryAyahUrl(rec, surah, ayah);
  if (!url) return false;
  const tmpDest = `${dest}.part`;
  await FileSystem.deleteAsync(tmpDest, { idempotent: true }).catch(() => {});
  const dl = await FileSystem.downloadAsync(url, tmpDest);
  const check = dl.status === 200 ? await FileSystem.getInfoAsync(tmpDest) : null;
  if (!check || !check.exists || (check.size ?? 0) <= 2048) {
    await FileSystem.deleteAsync(tmpDest, { idempotent: true }).catch(() => {});
    return false;
  }
  await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  await FileSystem.moveAsync({ from: tmpDest, to: dest });
  return true;
}

export async function downloadSurahForOfflineAsync(
  reciterId: QuranReciterId,
  surah: number,
  onProgress?: (done: number, total: number) => void
): Promise<{ ok: boolean; downloaded: number; messageAr: string }> {
  if (Platform.OS === 'web') return { ok: false, downloaded: 0, messageAr: 'التنزيل متاح على تطبيق الهاتف فقط.' };
  const eff = resolveCacheReciterId(reciterId);
  cancelBatchDownload = false;
  try {
    await FileSystem.makeDirectoryAsync(`${CACHE_BASE}${eff}/`, { intermediates: true });
    const ayahs = await getSurahAyahs(surah);
    if (await tryDownloadFullSurahOffline(eff, surah)) {
      onProgress?.(ayahs.length, ayahs.length);
      return { ok: true, downloaded: ayahs.length, messageAr: `تم تنزيل ${getSurahMeta(surah).name} (ملف متصل نقي) للعمل أوفلاين ✓` };
    }
    let done = 0;
    for (const a of ayahs) {
      if (cancelBatchDownload) return { ok: false, downloaded: done, messageAr: `أُوقف التنزيل مؤقتاً عند الآية ${done} من ${ayahs.length} (يمكنك الاستكمال لاحقاً).` };
      if (!(await downloadSingleAyahStrict(eff, surah, a.ayah))) return { ok: false, downloaded: done, messageAr: 'انقطع الاتصال بالشبكة أثناء التنزيل؛ أعد المحاولة عند توفر الإنترنت.' };
      done += 1;
      onProgress?.(done, ayahs.length);
    }
    return { ok: true, downloaded: done, messageAr: `تم تنزيل ${getSurahMeta(surah).name} للعمل أوفلاين ✓` };
  } catch {
    return { ok: false, downloaded: 0, messageAr: 'تعذر الاتصال الآن؛ تأكد من الإنترنت وأعد المحاولة.' };
  }
}

export async function downloadSurahBatchForOfflineAsync(
  reciterId: QuranReciterId,
  surahNumbers: readonly number[],
  onProgress?: (doneAyahs: number, totalAyahs: number, surah: number, labelAr: string) => void
): Promise<{ ok: boolean; downloaded: number; messageAr: string }> {
  if (Platform.OS === 'web') return { ok: false, downloaded: 0, messageAr: 'التنزيل متاح على تطبيق الهاتف فقط.' };
  const eff = resolveCacheReciterId(reciterId);
  cancelBatchDownload = false;
  const totalAyahs = surahNumbers.reduce((acc, s) => acc + getSurahMeta(s).ayahCount, 0);
  let doneAyahs = 0;
  try {
    await FileSystem.makeDirectoryAsync(`${CACHE_BASE}${eff}/`, { intermediates: true });
    for (const surah of surahNumbers) {
      if (cancelBatchDownload) return { ok: false, downloaded: doneAyahs, messageAr: `أُوقف التنزيل مؤقتاً (${doneAyahs}/${totalAyahs} آية) ويمكنك الاستكمال لاحقاً.` };
      const labelAr = getSurahMeta(surah).name;
      const ayahs = await getSurahAyahs(surah);
      if (await tryDownloadFullSurahOffline(eff, surah)) {
        doneAyahs += ayahs.length;
        onProgress?.(doneAyahs, totalAyahs, surah, labelAr);
        continue;
      }
      for (const a of ayahs) {
        if (cancelBatchDownload) return { ok: false, downloaded: doneAyahs, messageAr: `أُوقف التنزيل مؤقتاً (${doneAyahs}/${totalAyahs} آية) ويمكنك الاستكمال لاحقاً.` };
        if (!(await downloadSingleAyahStrict(eff, surah, a.ayah))) return { ok: false, downloaded: doneAyahs, messageAr: `تعذر جلب ${labelAr} (آية ${a.ayah})؛ تحقق من الشبكة واستكمل لاحقاً.` };
        doneAyahs += 1;
        onProgress?.(doneAyahs, totalAyahs, surah, labelAr);
      }
    }
    return { ok: true, downloaded: doneAyahs, messageAr: `اكتمل تنزيل ${surahNumbers.length} سورة بنجاح للعمل بلا إنترنت ✓` };
  } catch {
    return { ok: false, downloaded: doneAyahs, messageAr: 'تعذر إكمال التحميل؛ تأكد من الاتصال بالشبكة.' };
  }
}

export async function getReciterOfflineInventoryAsync(reciterId: QuranReciterId): Promise<{ totalFiles: number; surahCounts: Record<number, number>; completedSurahs: number[] }> {
  if (Platform.OS === 'web') return { totalFiles: 0, surahCounts: {}, completedSurahs: [] };
  const eff = resolveCacheReciterId(reciterId);
  try {
    const dir = `${CACHE_BASE}${eff}/`;
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) return { totalFiles: 0, surahCounts: {}, completedSurahs: [] };
    const rawFiles = await FileSystem.readDirectoryAsync(dir);
    const files = rawFiles.filter((f) => !f.endsWith('.part'));
    const fSet = new Set(files);
    const surahCounts: Record<number, number> = {};
    for (const f of files) {
      const m = /^(\d{3})\d{3}\.mp3$/.exec(f);
      if (m) {
        const s = parseInt(m[1], 10);
        surahCounts[s] = (surahCounts[s] ?? 0) + 1;
      }
    }
    for (const sm of getAllSurahsMeta()) {
      const pad = String(sm.number).padStart(3, '0');
      if (fSet.has(`surah_${pad}.mp3`) && fSet.has(`surah_${pad}.json`)) surahCounts[sm.number] = sm.ayahCount;
    }
    const totalAyahs = Object.values(surahCounts).reduce((a, b) => a + b, 0);
    const completedSurahs = getAllSurahsMeta().filter((s) => (surahCounts[s.number] ?? 0) >= s.ayahCount).map((s) => s.number);
    return { totalFiles: Math.max(files.length, totalAyahs), surahCounts, completedSurahs };
  } catch {
    return { totalFiles: 0, surahCounts: {}, completedSurahs: [] };
  }
}

export async function getAllRecitersCacheCountsAsync(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  if (Platform.OS === 'web') return out;
  await Promise.all(QURAN_RECITERS.map(async (r) => { out[r.id] = (await getAudioCacheStatsAsync(r.id)).filesCount; }));
  return out;
}

export async function getAudioCacheStatsAsync(reciterId: QuranReciterId): Promise<{ filesCount: number }> {
  if (Platform.OS === 'web') return { filesCount: 0 };
  try {
    const dir = `${CACHE_BASE}${resolveCacheReciterId(reciterId)}/`;
    const info = await FileSystem.getInfoAsync(dir);
    return info.exists ? { filesCount: (await getReciterOfflineInventoryAsync(reciterId)).totalFiles } : { filesCount: 0 };
  } catch {
    return { filesCount: 0 };
  }
}

export async function clearReciterOfflineCacheAsync(reciterId: QuranReciterId): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = `${CACHE_BASE}${resolveCacheReciterId(reciterId)}/`;
    if ((await FileSystem.getInfoAsync(dir)).exists) await FileSystem.deleteAsync(dir, { idempotent: true });
  } catch {}
}

export async function clearOfflineAudioCacheAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if ((await FileSystem.getInfoAsync(CACHE_BASE)).exists) await FileSystem.deleteAsync(CACHE_BASE, { idempotent: true });
  } catch {}
}

const inflightPrefetch = new Map<string, Promise<void>>();
export async function prefetchAyahAudioAsync(reciterId: QuranReciterId, surah: number, ayah: number): Promise<void> {
  if (Platform.OS === 'web' || !CACHE_BASE) return;
  const eff = resolveCacheReciterId(reciterId);
  const dest = ayahFilePath(eff, surah, ayah);
  if (inflightPrefetch.has(dest)) return inflightPrefetch.get(dest);
  const p = (async () => {
    try {
      await FileSystem.makeDirectoryAsync(`${CACHE_BASE}${eff}/`, { intermediates: true });
      await downloadSingleAyahStrict(eff, surah, ayah);
    } catch {} finally {
      inflightPrefetch.delete(dest);
    }
  })();
  inflightPrefetch.set(dest, p);
  return p;
}