import type { AudioPlayer } from 'expo-audio';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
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
  const lockOptions = {
    showSeekForward: true,
    showSeekBackward: true,
    seekForwardIntervalSeconds: 10,
    seekBackwardIntervalSeconds: 10,
  };
  try {
    if (!rt.lockScreenOn || activeLockPlayer?.id !== player.id) {
      // Activate the new player BEFORE clearing the old one so Android's foreground media service stays alive across transitions.
      player.setActiveForLockScreen(true, meta, lockOptions);
      rt.lockScreenOn = true;
      rt.lockScreenFailed = false;
      activeLockPlayer = player;
    } else {
      player.updateLockScreenMetadata(meta);
    }
  } catch {
    if (activeLockPlayer && activeLockPlayer.id !== player.id) {
      try {
        activeLockPlayer.clearLockScreenControls();
      } catch {}
      try {
        player.setActiveForLockScreen(true, meta, lockOptions);
        rt.lockScreenOn = true;
        rt.lockScreenFailed = false;
        activeLockPlayer = player;
        return;
      } catch {}
    }
    rt.lockScreenOn = false;
    rt.lockScreenFailed = true;
  }
}

export async function getDeviceNetworkConnectedAsync(): Promise<boolean | null> {
  try {
    const expoNet = (
      globalThis as {
        expo?: {
          modules?: {
            ExpoNetwork?: {
              getNetworkStateAsync?: () => Promise<{ type?: string; isConnected?: boolean; isInternetReachable?: boolean }>;
            };
          };
        };
      }
    ).expo?.modules?.ExpoNetwork;
    if (typeof expoNet?.getNetworkStateAsync === 'function') {
      const st = await expoNet.getNetworkStateAsync();
      const t = String(st?.type ?? '').toUpperCase();
      if (st?.isConnected === false || t === 'NONE') return false;
      if (st?.isConnected === true && (t === 'WIFI' || t === 'CELLULAR' || t === 'ETHERNET' || t === 'VPN')) {
        return true;
      }
    }
  } catch {}

  try {
    const netInfo = NativeModules?.RNCNetInfo as
      | { getCurrentState?: (requestedInterface?: string) => Promise<{ type?: string; isConnected?: boolean | null }> }
      | undefined;
    if (typeof netInfo?.getCurrentState === 'function') {
      const st = await netInfo.getCurrentState();
      const t = String(st?.type ?? '').toLowerCase();
      if (st?.isConnected === false || t === 'none') return false;
      if (st?.isConnected === true) return true;
    }
  } catch {}

  try {
    const nav = (globalThis as { navigator?: { onLine?: boolean } }).navigator;
    if (typeof nav?.onLine === 'boolean') return nav.onLine;
  } catch {}

  return null;
}

let netCacheMs = 0;
let netCacheVal = true;

export function markAudioNetOnline(): void {
  netCacheVal = true;
  netCacheMs = Date.now();
}

async function probeHttpEndpointAsync(
  url: string,
  timeoutMs = 3500,
  headers?: Record<string, string>,
): Promise<boolean> {
  const c = new AbortController();
  const t = setTimeout(() => {
    try {
      c.abort();
    } catch {}
  }, timeoutMs);
  try {
    const r = await fetch(url, {
      method: 'GET',
      headers,
      signal: c.signal,
    });
    return r.status === 200 || r.status === 206 || (r.status >= 300 && r.status < 400) || r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export async function isAudioNetOnlineAsync(forceFresh = false): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const nav = (globalThis as { navigator?: { onLine?: boolean } }).navigator;
      if (nav?.onLine === false) return false;
    } catch {}
    return true;
  }

  const devConnected = await getDeviceNetworkConnectedAsync();
  if (devConnected === false) {
    netCacheVal = false;
    netCacheMs = 0;
    return false;
  }

  if (!forceFresh && netCacheVal && Date.now() - netCacheMs < 10000) {
    return true;
  }

  // Fast and reliable GET probe with Range bytes=0-15 to EveryAyah CDN, with fallback probes.
  let ok = await probeHttpEndpointAsync(
    'https://everyayah.com/data/Alafasy_128kbps/001001.mp3',
    3500,
    { Range: 'bytes=0-15' },
  );

  if (!ok) {
    const fallbacks = await Promise.all([
      probeHttpEndpointAsync('https://everyayah.com', 3500, { Range: 'bytes=0-15' }),
      probeHttpEndpointAsync('https://api.quran.com/api/v4/chapters/1', 3500),
    ]);
    ok = fallbacks[0] || fallbacks[1];
  }

  netCacheVal = ok;
  // Never poison cache with a negative result; only cache positive connectivity.
  netCacheMs = ok ? Date.now() : 0;
  return ok;
}

export function clearAudioLockScreen(rt: EngineRuntime, player: AudioPlayer) {
  if (Platform.OS === 'web') return;
  rt.lockScreenOn = false;
  if (!activeLockPlayer || activeLockPlayer.id === player.id) activeLockPlayer = null;
  try {
    player.clearLockScreenControls();
  } catch {}
}

export async function prepareStandbyAyah(params: {
  rt: EngineRuntime;
  sessionSeq: number;
  standbySlot: 0 | 1;
  standbyPlayer: AudioPlayer;
  surah: number;
  nextAyah: number;
  reciterId: QuranReciterId;
  allowPrefetch?: boolean;
  allowRemoteStream?: boolean;
}) {
  const {
    rt,
    sessionSeq,
    standbySlot,
    standbyPlayer,
    surah,
    nextAyah,
    reciterId,
    allowPrefetch = true,
    allowRemoteStream = true,
  } = params;

  const surahAyahCount = getSurahMeta(surah).ayahCount;
  const remoteUrl = getEveryAyahUrl(reciterId, surah, nextAyah);
  if (nextAyah > surahAyahCount || !remoteUrl) return;

  const cached = await getCachedAyahAudioUriAsync(reciterId, surah, nextAyah);
  const devConnected = cached ? true : await getDeviceNetworkConnectedAsync();

  if (!cached && devConnected === false) {
    const bundledOffline = await getBundledOfflineAyahUriAsync(surah, nextAyah);
    if (!bundledOffline || rt.sessionSeq !== sessionSeq || rt.activeSlot === standbySlot) return;
    try {
      standbyPlayer.pause();
      standbyPlayer.replace({ uri: bundledOffline });
      rt.preloaded = { slot: standbySlot, surah, ayah: nextAyah, uri: bundledOffline };
    } catch {}
    return;
  }

  const netOk = cached ? true : await isAudioNetOnlineAsync();
  if (!cached && netOk && allowPrefetch && allowRemoteStream) {
    for (const offset of [0, 1, 2]) {
      const target = nextAyah + offset;
      if (target <= surahAyahCount) void prefetchAyahAudioAsync(reciterId, surah, target).catch(() => {});
      else if (surah < 114) void prefetchAyahAudioAsync(reciterId, surah + 1, target - surahAyahCount).catch(() => {});
    }
  }

  const bundled = !cached ? await getBundledOfflineAyahUriAsync(surah, nextAyah) : null;
  // Do not block standby replacement waiting for file download; stream remoteUrl directly if uncached while allowed.
  const standbyUri =
    cached ??
    (!allowRemoteStream
      ? bundled
      : netOk
        ? remoteUrl
        : (bundled ?? (devConnected !== false ? remoteUrl : null)));

  if (!standbyUri || rt.sessionSeq !== sessionSeq || rt.activeSlot === standbySlot) return;
  try {
    standbyPlayer.pause();
    standbyPlayer.replace({ uri: standbyUri });
    rt.preloaded = { slot: standbySlot, surah, ayah: nextAyah, uri: standbyUri };
  } catch {}
}