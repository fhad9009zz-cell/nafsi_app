import type { AudioPlayer } from 'expo-audio';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getCachedAyahAudioUriAsync, prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getBundledOfflineAyahUriAsync } from '@/lib/quranOfflineAssets';
import { getEveryAyahUrl, getReciterMeta, type SurahAudioBundle } from '@/lib/quranAudioTimings';
import { getSurahMeta } from '@/lib/quranDb';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

export const IS_EXPO_GO =
  Constants.appOwnership === 'expo' ||
  String(Constants.executionEnvironment) === 'storeClient' ||
  Boolean(Constants.expoVersion) ||
  Boolean((Constants as unknown as { expoGoConfig?: unknown }).expoGoConfig);

let activeLockPlayer: AudioPlayer | null = null;

export interface PreloadedAyahSlot {
  slot: 0 | 1;
  surah: number;
  ayah: number;
  uri: string;
}

export interface EngineRuntime {
  sessionSeq: number;
  activeSlot: 0 | 1;
  surah: number;
  reciterId: QuranReciterId;
  surahAyahs: QuranAyahRecord[];
  bundle: SurahAudioBundle | null;
  isEveryAyahFallback: boolean;
  loadedUrl: string | null;
  pendingSeekSec: number | null;
  expectedStartSec: number;
  expectedEndSec: number;
  hasEnteredRange: boolean;
  lastCompletionMs: number;
  playSeq: number;
  completedPlaySeq: number;
  playStartedAtMs: number;
  wasPlaying: boolean;
  advancing: boolean;
  isPausedForGap: boolean;
  lockScreenOn: boolean;
  lockScreenFailed: boolean;
  lastNonce: number;
  lastSyncedClockSec: number;
  gapTimer: ReturnType<typeof setTimeout> | null;
  playbackRate: number;
  preloaded: PreloadedAyahSlot | null;
}

export function applyPlayerPlaybackRate(player: AudioPlayer, rate: number): void {
  const safeRate = Math.max(0.5, Math.min(2, Number.isFinite(rate) ? rate : 1));
  try {
    player.shouldCorrectPitch = true;
    if (Platform.OS === 'ios') player.setPlaybackRate(safeRate, 'high');
    else player.setPlaybackRate(safeRate);
  } catch {}
}

export function updateAudioLockScreen(rt: EngineRuntime, player: AudioPlayer, ayah: QuranAyahRecord, reciterId: QuranReciterId) {
  if (Platform.OS === 'web' || rt.lockScreenFailed) return;
  const meta = {
    title: `${getSurahMeta(ayah.surah).name} • آية ${ayah.ayah}`,
    artist: getReciterMeta(reciterId).label,
    albumTitle: 'تطبيق صحبة القرآن — القرآن الكريم',
  };
  try {
    if (!rt.lockScreenOn || activeLockPlayer?.id !== player.id) {
      if (activeLockPlayer && activeLockPlayer.id !== player.id) { try { activeLockPlayer.clearLockScreenControls(); } catch {} }
      player.setActiveForLockScreen(true, meta, { showSeekForward: true, showSeekBackward: true, seekForwardIntervalSeconds: 10, seekBackwardIntervalSeconds: 10 });
      rt.lockScreenOn = true; rt.lockScreenFailed = false; activeLockPlayer = player;
    } else {
      player.updateLockScreenMetadata(meta);
    }
  } catch { rt.lockScreenOn = false; rt.lockScreenFailed = true; }
}

let netCacheMs = 0; let netCacheVal = true;
export async function isAudioNetOnlineAsync(): Promise<boolean> {
  if (Platform.OS === "web") return true;
  if (Date.now() - netCacheMs < 8000) return netCacheVal;
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 2500);
    const r = await fetch("https://everyayah.com", {
      method: "GET",
      headers: { Range: "bytes=0-15" },
      signal: c.signal,
    });
    clearTimeout(t);
    netCacheVal = r.status === 200 || r.status === 206 || r.ok;
  } catch {
    netCacheVal = false;
  }
  netCacheMs = Date.now();
  return netCacheVal;
}

export function clearAudioLockScreen(rt: EngineRuntime, player: AudioPlayer) {
  if (Platform.OS === 'web') return;
  rt.lockScreenOn = false;
  if (!activeLockPlayer || activeLockPlayer.id === player.id) activeLockPlayer = null;
  try { player.clearLockScreenControls(); } catch {}
}

export async function prepareStandbyAyah(params: {
  rt: EngineRuntime;
  sessionSeq: number;
  standbySlot: 0 | 1;
  standbyPlayer: AudioPlayer;
  surah: number;
  nextAyah: number;
  reciterId: QuranReciterId;
}) {
  const { rt, sessionSeq, standbySlot, standbyPlayer, surah, nextAyah, reciterId } = params;
  const surahAyahCount = getSurahMeta(surah).ayahCount;
  if (nextAyah > surahAyahCount || !getEveryAyahUrl(reciterId, surah, nextAyah)) return;
  let cached = await getCachedAyahAudioUriAsync(reciterId, surah, nextAyah);
  const netOk = cached ? true : await isAudioNetOnlineAsync();
  if (!cached && netOk) {
    for (const offset of [1, 2]) {
      const target = nextAyah + offset;
      if (target <= surahAyahCount) void prefetchAyahAudioAsync(reciterId, surah, target).catch(() => {});
      else if (surah < 114) void prefetchAyahAudioAsync(reciterId, surah + 1, target - surahAyahCount).catch(() => {});
    }
    await prefetchAyahAudioAsync(reciterId, surah, nextAyah).catch(() => {});
    cached = await getCachedAyahAudioUriAsync(reciterId, surah, nextAyah);
  }
  const bundled = !cached && !netOk ? await getBundledOfflineAyahUriAsync(surah, nextAyah) : null;
  const standbyUri = cached ?? (netOk ? getEveryAyahUrl(reciterId, surah, nextAyah) : bundled);
  if (!standbyUri || rt.sessionSeq !== sessionSeq || rt.activeSlot === standbySlot) return;
  try { standbyPlayer.pause(); standbyPlayer.replace({ uri: standbyUri }); rt.preloaded = { slot: standbySlot, surah, ayah: nextAyah, uri: standbyUri }; } catch {}
}
