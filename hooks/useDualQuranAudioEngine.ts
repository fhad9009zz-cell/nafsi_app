import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { AppState, LogBox, NativeModules, Platform } from 'react-native';
import { processAyahCompletion } from '@/lib/quranAudioCompletion';
import { getCachedAyahAudioUriAsync, getCachedSurahBundleAsync, prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getBundledOfflineAyahUriAsync } from '@/lib/quranOfflineAssets';
import {
  applyPlayerPlaybackRate,
  clearAudioLockScreen,
  getDeviceNetworkConnectedAsync,
  isAudioNetOnlineAsync,
  markAudioNetOnline,
  prepareStandbyAyah,
  updateAudioLockScreen,
  type EngineRuntime,
} from '@/lib/quranAudioDualQueue';
import {
  getEveryAyahUrl,
  getFallbackAyahAudioUrlAsync,
  getReciterMeta,
  invalidateSurahAudioBundleCache,
} from '@/lib/quranAudioTimings';
import { getAyahNeighbor, getSurahAyahs } from '@/lib/quranDb';
import { getWirdPlanStateAsync } from '@/lib/quranPlannerDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

interface AudioNetworkPolicy {
  allowPrefetch: boolean;
}

interface PendingBasmalahState {
  surah: number;
  ayah: number;
  nextUri: string;
  reciterId: QuranReciterId;
}

interface LoadWatchMeta {
  playSeq: number;
  sessionSeq: number;
  surah: number;
  ayah: number;
  reciterId: QuranReciterId;
  playbackRate: number;
  fastSingle: boolean;
  uri: string;
  isBundle: boolean;
  isBasmalah: boolean;
  didLoad: boolean;
  handledFail: boolean;
  extendedOnce: boolean;
  attemptCount: number;
}

async function isOnWifiOrUnmeteredAsync(): Promise<boolean | null> {
  try {
    const expoNet = (
      globalThis as {
        expo?: {
          modules?: {
            ExpoNetwork?: {
              getNetworkStateAsync?: () => Promise<{ type?: string; isConnected?: boolean }>;
            };
          };
        };
      }
    ).expo?.modules?.ExpoNetwork;
    if (typeof expoNet?.getNetworkStateAsync === 'function') {
      const st = await expoNet.getNetworkStateAsync();
      const t = String(st?.type ?? '').toUpperCase();
      if (t === 'WIFI' || t === 'ETHERNET') return true;
      if (t === 'CELLULAR' || t === 'NONE') return false;
    }
  } catch {}

  try {
    const netInfo = NativeModules?.RNCNetInfo as
      | { getCurrentState?: (requestedInterface?: string) => Promise<{ type?: string }> }
      | undefined;
    if (typeof netInfo?.getCurrentState === 'function') {
      const st = await netInfo.getCurrentState();
      const t = String(st?.type ?? '').toLowerCase();
      if (t === 'wifi' || t === 'ethernet') return true;
      if (t === 'cellular' || t === 'none') return false;
    }
  } catch {}

  try {
    const nav = (globalThis as { navigator?: { connection?: { type?: string } } }).navigator;
    const connType = nav?.connection?.type;
    if (typeof connType === 'string') {
      if (connType === 'wifi' || connType === 'ethernet') return true;
      if (connType === 'cellular' || connType === 'none') return false;
    }
  } catch {}

  return null;
}

async function getAudioNetworkPolicyAsync(): Promise<AudioNetworkPolicy> {
  try {
    const plan = await getWirdPlanStateAsync();
    // wifiOnlyAudio only restricts background auto-caching/prefetching on cellular, never direct user playback streaming.
    if (plan?.wifiOnlyAudio !== true) {
      return { allowPrefetch: true };
    }
    const wifiState = await isOnWifiOrUnmeteredAsync();
    return { allowPrefetch: wifiState !== false };
  } catch {
    return { allowPrefetch: true };
  }
}

function getStandbyTargetAyah(
  surahAyahs: EngineRuntime['surahAyahs'],
  curAyahNum: number,
  state: ReturnType<typeof useQuranAudioStore.getState>,
) {
  if (state.mode === 'single_ayah') return undefined;
  if (state.mode === 'hifz_loop' && state.loopStartAyah !== null && state.loopEndAyah !== null) {
    const canRepeat = state.repeatTarget === 0 || state.repeatDone + 1 < state.repeatTarget;
    if (curAyahNum >= state.loopEndAyah) {
      return canRepeat ? surahAyahs.find((a) => a.ayah === state.loopStartAyah) : undefined;
    }
    return surahAyahs.find((a) => a.ayah === curAyahNum + 1);
  }
  return surahAyahs.find((a) => a.ayah === curAyahNum + 1);
}

export function useDualQuranAudioEngine() {
  const player0 = useAudioPlayer(null, {
    updateInterval: 50,
    keepAudioSessionActive: true,
    preferredForwardBufferDuration: 0,
  });
  const player1 = useAudioPlayer(null, {
    updateInterval: 50,
    keepAudioSessionActive: true,
    preferredForwardBufferDuration: 0,
  });
  const status0 = useAudioPlayerStatus(player0);
  const status1 = useAudioPlayerStatus(player1);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const command = useQuranAudioStore((s) => s.command);

  const onStatusEventRef = useRef<(slot: 0 | 1, st: AudioStatus) => void>(() => {});
  const latestStatusRef = useRef<{ 0: AudioStatus; 1: AudioStatus }>({ 0: status0, 1: status1 });
  latestStatusRef.current = { 0: status0, 1: status1 };

  const audioModeReadyRef = useRef<boolean>(false);
  const pendingSeekInFlightRef = useRef<boolean>(false);
  const rateAppliedPlaySeqRef = useRef<number>(-1);
  const standbyAppliedRateKeyRef = useRef<string>('');
  const standbyRequestedSeqRef = useRef<number>(-1);
  const freshTrackSeqRef = useRef<number>(-1);
  const autoPlayRetrySeqRef = useRef<number>(-1);
  const wantsToPlayRef = useRef<boolean>(false);
  const hasPlayedInSessionRef = useRef<boolean>(false);
  const consecutiveAyahFailuresRef = useRef<number>(0);
  const lastLockKeyRef = useRef<string>('');
  const warmedNextSurahRef = useRef<string>('');
  const failedBundleKeysRef = useRef<Set<string>>(new Set());
  const basmalahNextRef = useRef<PendingBasmalahState | null>(null);
  const loadMetaRef = useRef<LoadWatchMeta | null>(null);
  const loadWatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rtRef = useRef<EngineRuntime>({
    sessionSeq: 0,
    activeSlot: 0,
    surah: 0,
    reciterId: 'Alafasy_128kbps',
    surahAyahs: [],
    bundle: null,
    isEveryAyahFallback: false,
    loadedUrl: null,
    pendingSeekSec: null,
    expectedStartSec: 0,
    expectedEndSec: 99999,
    hasEnteredRange: false,
    lastCompletionMs: 0,
    playSeq: 0,
    completedPlaySeq: -1,
    playStartedAtMs: 0,
    wasPlaying: false,
    advancing: false,
    isPausedForGap: false,
    playbackRate: 1,
    lockScreenOn: false,
    lockScreenFailed: false,
    lastNonce: 0,
    lastSyncedClockSec: -1,
    gapTimer: null,
    preloaded: null,
  });

  const ensureBgAudioMode = async (forceRefresh = false) => {
    if (Platform.OS === 'web') return;
    if (audioModeReadyRef.current && !forceRefresh && AppState.currentState !== 'active') return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMixPersistent',
      });
      audioModeReadyRef.current = true;
    } catch {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
        });
        audioModeReadyRef.current = true;
      } catch {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          interruptionMode: 'doNotMix',
        }).catch(() => {});
      }
    }
  };

  const pauseAllPlayers = () => {
    try {
      player0.pause();
    } catch {}
    try {
      player1.pause();
    } catch {}
  };

  const clearGap = () => {
    if (rtRef.current.gapTimer) {
      clearTimeout(rtRef.current.gapTimer);
      rtRef.current.gapTimer = null;
    }
    rtRef.current.isPausedForGap = false;
  };

  const clearLoadWatch = () => {
    if (loadWatchTimerRef.current) {
      clearTimeout(loadWatchTimerRef.current);
      loadWatchTimerRef.current = null;
    }
    if (retryDelayTimerRef.current) {
      clearTimeout(retryDelayTimerRef.current);
      retryDelayTimerRef.current = null;
    }
    loadMetaRef.current = null;
  };

  const syncLockScreen = (
    rt: EngineRuntime,
    player: typeof player0,
    ayah: QuranAyahRecord,
    reciterId: QuranReciterId,
  ) => {
    const key = `${player.id}:${ayah.surah}:${ayah.ayah}:${reciterId}`;
    if (lastLockKeyRef.current === key && rt.lockScreenOn) return;
    updateAudioLockScreen(rt, player, ayah, reciterId);
    if (rt.lockScreenOn) {
      lastLockKeyRef.current = key;
    }
  };

  const warmNextTwoAndNextSurah = (
    rt: EngineRuntime,
    curSurah: number,
    curAyahNum: number,
    reciterId: QuranReciterId,
  ) => {
    const store = useQuranAudioStore.getState();
    if (store.mode === 'single_ayah') return;

    const totalInSurah =
      rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : curAyahNum;

    // Pre-cache the next two ayahs locally whenever prefetch is enabled
    void getAudioNetworkPolicyAsync().then((pol) => {
      if (!pol.allowPrefetch) return;
      if (store.mode === 'hifz_loop' && store.loopStartAyah !== null && store.loopEndAyah !== null) {
        const a1 = curAyahNum < store.loopEndAyah ? curAyahNum + 1 : store.loopStartAyah;
        const a2 = a1 < store.loopEndAyah ? a1 + 1 : store.loopStartAyah;
        void prefetchAyahAudioAsync(reciterId, curSurah, a1).catch(() => {});
        if (a2 !== a1) void prefetchAyahAudioAsync(reciterId, curSurah, a2).catch(() => {});
        return;
      }

      if (curAyahNum + 1 <= totalInSurah) {
        void prefetchAyahAudioAsync(reciterId, curSurah, curAyahNum + 1).catch(() => {});
      }
      if (curAyahNum + 2 <= totalInSurah) {
        void prefetchAyahAudioAsync(reciterId, curSurah, curAyahNum + 2).catch(() => {});
      }
    });

    if (store.mode === 'continuous' && curSurah < 114 && curAyahNum >= Math.max(1, totalInSurah - 2)) {
      const warmKey = `${curSurah}:${reciterId}`;
      if (warmedNextSurahRef.current === warmKey) return;
      warmedNextSurahRef.current = warmKey;

      const nextSurah = curSurah + 1;
      void getSurahAyahs(nextSurah).catch(() => {});
      void getAudioNetworkPolicyAsync().then((pol) => {
        if (!pol.allowPrefetch) return;
        if (nextSurah !== 9) void prefetchAyahAudioAsync(reciterId, 1, 1).catch(() => {});
        void prefetchAyahAudioAsync(reciterId, nextSurah, 1).catch(() => {});
        void prefetchAyahAudioAsync(reciterId, nextSurah, 2).catch(() => {});
      });
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web') {
      if (Platform.OS === 'android') {
        LogBox.ignoreLogs(['Failed to activate lock screen', 'Failed to start the expo-audio']);
      }
      void ensureBgAudioMode(true);
    }
    const s0 = player0.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(0, st));
    const s1 = player1.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(1, st));
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const rt = rtRef.current;
        rt.lockScreenFailed = false;
        lastLockKeyRef.current = '';
        const stStore = useQuranAudioStore.getState();
        if (stStore.isActive && stStore.activeAyah) {
          void ensureBgAudioMode(true);
          const curP = rt.activeSlot === 0 ? player0 : player1;
          syncLockScreen(rt, curP, stStore.activeAyah, stStore.reciterId);
        }
      }
    });
    return () => {
      s0.remove();
      s1.remove();
      appSub.remove();
      clearGap();
      clearLoadWatch();
      clearAudioLockScreen(rtRef.current, player0);
      clearAudioLockScreen(rtRef.current, player1);
      pauseAllPlayers();
    };
  }, []);

  const armLoadWatch = (
    meta: Omit<LoadWatchMeta, 'didLoad' | 'handledFail' | 'extendedOnce' | 'attemptCount'>,
    timeoutMs: number,
    overrides?: Partial<Pick<LoadWatchMeta, 'extendedOnce' | 'attemptCount'>>,
  ) => {
    clearLoadWatch();
    const entry: LoadWatchMeta = {
      ...meta,
      didLoad: false,
      handledFail: false,
      extendedOnce: overrides?.extendedOnce ?? false,
      attemptCount: overrides?.attemptCount ?? 0,
    };
    loadMetaRef.current = entry;
    loadWatchTimerRef.current = setTimeout(() => {
      const rt = rtRef.current;
      if (entry.handledFail || entry.didLoad || rt.sessionSeq !== entry.sessionSeq || rt.playSeq !== entry.playSeq) {
        return;
      }
      const curSt = latestStatusRef.current[rt.activeSlot];
      if (curSt?.isBuffering && !entry.extendedOnce) {
        entry.extendedOnce = true;
        armLoadWatch(meta, 6500, {
          extendedOnce: true,
          attemptCount: entry.attemptCount,
        });
        return;
      }
      void handleLoadFailureAsync(entry);
    }, timeoutMs);
  };

  const advanceToNextAfterFailureAsync = async (meta: LoadWatchMeta): Promise<boolean> => {
    const rt = rtRef.current;
    const store = useQuranAudioStore.getState();
    if (!store.isActive || !wantsToPlayRef.current) return false;
    if (store.mode === 'single_ayah') return false;

    let nextTarget: QuranAyahRecord | null = null;
    if (store.mode === 'hifz_loop' && store.loopStartAyah !== null && store.loopEndAyah !== null) {
      const nextNum = meta.ayah < store.loopEndAyah ? meta.ayah + 1 : store.loopStartAyah;
      nextTarget = rt.surahAyahs.find((a) => a.ayah === nextNum) ?? null;
    } else {
      nextTarget =
        rt.surahAyahs.find((a) => a.ayah === meta.ayah + 1) ??
        (await getAyahNeighbor(meta.surah, meta.ayah, 1));
    }

    if (!nextTarget || rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return false;
    await executePlay(nextTarget.surah, nextTarget.ayah, meta.reciterId, meta.playbackRate, false, true);
    return true;
  };

  const handleLoadFailureAsync = async (meta: LoadWatchMeta) => {
    const rt = rtRef.current;
    if (meta.handledFail || meta.didLoad || rt.sessionSeq !== meta.sessionSeq || rt.playSeq !== meta.playSeq) return;
    meta.handledFail = true;
    clearLoadWatch();

    const store = useQuranAudioStore.getState();
    if (!store.isActive || !wantsToPlayRef.current) return;

    // 1) If an offline bundle failed, switch immediately to fast per-ayah dual-player streaming.
    if (meta.isBundle) {
      failedBundleKeysRef.current.add(`${meta.reciterId}:${meta.surah}`);
      invalidateSurahAudioBundleCache(meta.reciterId, meta.surah);
      rt.bundle = null;
      rt.loadedUrl = null;
      rt.pendingSeekSec = null;
      pendingSeekInFlightRef.current = false;
      await executePlay(meta.surah, meta.ayah, meta.reciterId, meta.playbackRate, meta.fastSingle, true);
      return;
    }

    // 2) If Basmalah stream failed while Ayah 1 is queued, jump straight to Ayah 1.
    if (meta.isBasmalah && basmalahNextRef.current && basmalahNextRef.current.surah === meta.surah) {
      completeBasmalahTransition(rt.activeSlot);
      return;
    }

    // 3) Automatic retry up to 2 times across fast CDN mirrors (verses.quran.foundation / www.everyayah.com / everyayah.com).
    if (meta.attemptCount < 2 && meta.uri.startsWith('http')) {
      const nextAttempt = meta.attemptCount + 1;
      const runRetry = async () => {
        if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current || !useQuranAudioStore.getState().isActive) {
          return;
        }
        const altUrl =
          (await getFallbackAyahAudioUrlAsync(meta.reciterId, meta.surah, meta.ayah, meta.uri)) ??
          getEveryAyahUrl(meta.reciterId, meta.surah, meta.ayah) ??
          meta.uri;
        if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return;

        const p = rt.activeSlot === 0 ? player0 : player1;
        rt.loadedUrl = altUrl;
        rt.wasPlaying = false;
        rt.hasEnteredRange = false;
        rt.playSeq += 1;
        rt.playStartedAtMs = Date.now();
        try {
          p.replace({ uri: altUrl });
          applyPlayerPlaybackRate(p, meta.playbackRate);
          p.play();
        } catch {}
        armLoadWatch(
          {
            playSeq: rt.playSeq,
            sessionSeq: meta.sessionSeq,
            surah: meta.surah,
            ayah: meta.ayah,
            reciterId: meta.reciterId,
            playbackRate: meta.playbackRate,
            fastSingle: meta.fastSingle,
            uri: altUrl,
            isBundle: false,
            isBasmalah: false,
          },
          7000,
          { attemptCount: nextAttempt },
        );
      };

      // Brief backoff before the 2nd retry in case Android is switching Wi-Fi <-> 4G
      if (nextAttempt === 2) {
        retryDelayTimerRef.current = setTimeout(() => {
          retryDelayTimerRef.current = null;
          void runRetry();
        }, 750);
      } else {
        await runRetry();
      }
      return;
    }

    // 4) Check bundled offline asset for this ayah before skipping/stopping.
    const bundledFallback = await getBundledOfflineAyahUriAsync(meta.surah, meta.ayah);
    if (bundledFallback && rt.sessionSeq === meta.sessionSeq && bundledFallback !== meta.uri) {
      const p = rt.activeSlot === 0 ? player0 : player1;
      rt.loadedUrl = bundledFallback;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      rt.playSeq += 1;
      rt.playStartedAtMs = Date.now();
      try {
        p.replace({ uri: bundledFallback });
        applyPlayerPlaybackRate(p, meta.playbackRate);
        p.play();
      } catch {}
      return;
    }

    // 5) In continuous / hifz_loop modes, seamlessly skip to the next ayah on transient drop instead of killing playback!
    consecutiveAyahFailuresRef.current += 1;
    const onlineNow = await isAudioNetOnlineAsync(true, 3200);
    if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return;

    const canAdvanceSmoothly =
      store.mode !== 'single_ayah' &&
      consecutiveAyahFailuresRef.current < 3 &&
      (onlineNow || hasPlayedInSessionRef.current);

    if (canAdvanceSmoothly) {
      const advanced = await advanceToNextAfterFailureAsync(meta);
      if (advanced) return;
    }

    wantsToPlayRef.current = false;
    rt.wasPlaying = false;
    pauseAllPlayers();
    store.syncHostState({
      isLoading: false,
      isPlaying: false,
      errorMsg: !onlineNow
        ? 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».'
        : 'تعذر تحميل التلاوة — تحقق من الاتصال وحاول مرة أخرى.',
    });
  };

  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    const rt = rtRef.current;
    standbyRequestedSeqRef.current = rt.playSeq;
    standbyAppliedRateKeyRef.current = '';

    void (async () => {
      const policy = await getAudioNetworkPolicyAsync();
      if (rt.sessionSeq !== seq || rt.activeSlot === slot) return;

      // Immediately prepare standby player (cached file:// if available, else remote URL so it's ready right away)
      await prepareStandbyAyah({
        rt,
        sessionSeq: seq,
        standbySlot: slot,
        standbyPlayer: slot === 0 ? player0 : player1,
        surah,
        nextAyah,
        reciterId,
        allowPrefetch: policy.allowPrefetch,
        allowRemoteStream: true,
      });

      // Also prefetch the next two ayahs into local disk cache and upgrade standby to local file:// if safe
      if (policy.allowPrefetch && rt.sessionSeq === seq && rt.activeSlot !== slot) {
        const curAyahObj = useQuranAudioStore.getState().activeAyah;
        if (curAyahObj) {
          warmNextTwoAndNextSurah(rt, curAyahObj.surah, curAyahObj.ayah, reciterId);
        }

        if (
          rt.preloaded?.slot === slot &&
          rt.preloaded.surah === surah &&
          rt.preloaded.ayah === nextAyah &&
          rt.preloaded.uri.startsWith('http')
        ) {
          await prefetchAyahAudioAsync(reciterId, surah, nextAyah).catch(() => {});
          if (rt.sessionSeq !== seq || rt.activeSlot === slot) return;
          const localUri = await getCachedAyahAudioUriAsync(reciterId, surah, nextAyah);
          if (
            localUri &&
            rt.sessionSeq === seq &&
            rt.activeSlot !== slot &&
            rt.preloaded?.slot === slot &&
            rt.preloaded.surah === surah &&
            rt.preloaded.ayah === nextAyah
          ) {
            const activeSt = latestStatusRef.current[rt.activeSlot];
            const remaining = (activeSt?.duration ?? 0) - (activeSt?.currentTime ?? 0);
            if (!activeSt?.isLoaded || activeSt.duration <= 0 || remaining > 0.65) {
              const sp = slot === 0 ? player0 : player1;
              try {
                sp.pause();
                sp.replace({ uri: localUri });
                applyPlayerPlaybackRate(sp, rt.playbackRate || 1);
                rt.preloaded = { slot, surah, ayah: nextAyah, uri: localUri };
              } catch {}
            }
          }
        }
      }
    })();
  };

  const completeBasmalahTransition = (curSlot: 0 | 1): boolean => {
    const rt = rtRef.current;
    const pending = basmalahNextRef.current;
    if (!pending || rt.completedPlaySeq === rt.playSeq) return false;

    const otherSlot: 0 | 1 = curSlot === 0 ? 1 : 0;
    const np = otherSlot === 0 ? player0 : player1;
    const oldP = curSlot === 0 ? player0 : player1;
    const mySeq = rt.sessionSeq;
    const store = useQuranAudioStore.getState();

    basmalahNextRef.current = null;
    rt.completedPlaySeq = rt.playSeq;
    rt.wasPlaying = false;
    rt.hasEnteredRange = false;
    rt.expectedStartSec = 0;
    rt.expectedEndSec = 99999;
    rt.pendingSeekSec = null;
    pendingSeekInFlightRef.current = false;
    rt.lastSyncedClockSec = -1;
    rt.activeSlot = otherSlot;
    rt.loadedUrl = pending.nextUri;
    rt.playSeq += 1;
    rt.playStartedAtMs = Date.now();
    rateAppliedPlaySeqRef.current = -1;
    standbyAppliedRateKeyRef.current = '';
    standbyRequestedSeqRef.current = -1;
    setActiveSlot(otherSlot);

    const standbySt = latestStatusRef.current[otherSlot];
    const standbyErr = (standbySt as { error?: string | null } | undefined)?.error;
    const standbyState = (standbySt as { playbackState?: string } | undefined)?.playbackState;
    const standbyBroken = Boolean(standbyErr || standbyState === 'error' || standbyState === 'failed');

    // Play next player IMMEDIATELY (0ms gap!) before updating UI/LockScreen
    try {
      if (standbyBroken) {
        np.replace({ uri: pending.nextUri });
      }
      applyPlayerPlaybackRate(np, rt.playbackRate || 1);
      np.play();
    } catch {}

    setTimeout(() => {
      if (rt.sessionSeq === mySeq && rt.activeSlot !== curSlot) {
        try {
          oldP.pause();
        } catch {}
      }
    }, 65);

    const ayahObj =
      rt.surah === pending.surah
        ? rt.surahAyahs.find((a) => a.ayah === pending.ayah) ?? store.activeAyah
        : store.activeAyah;

    store.syncHostState({
      isActive: true,
      isLoading: false,
      isPlaying: true,
      isFullSurahMode: false,
      ...(ayahObj ? { activeAyah: ayahObj } : {}),
      currentTimeSec: 0,
      errorMsg: null,
    });

    if (ayahObj) {
      queueMicrotask(() => {
        if (rt.sessionSeq === mySeq && rt.activeSlot === otherSlot) {
          syncLockScreen(rt, np, ayahObj, pending.reciterId);
        }
      });
    }

    if (
      pending.nextUri.startsWith('http') &&
      (standbyBroken || !(standbySt?.isLoaded && (standbySt.duration ?? 0) > 0))
    ) {
      armLoadWatch(
        {
          playSeq: rt.playSeq,
          sessionSeq: mySeq,
          surah: pending.surah,
          ayah: pending.ayah,
          reciterId: pending.reciterId,
          playbackRate: rt.playbackRate || 1,
          fastSingle: false,
          uri: pending.nextUri,
          isBundle: false,
          isBasmalah: false,
        },
        8500,
      );
    } else {
      clearLoadWatch();
    }

    const latestStore = useQuranAudioStore.getState();
    const nextObj = getStandbyTargetAyah(rt.surahAyahs, pending.ayah, latestStore);
    if (nextObj) {
      triggerStandby(mySeq, curSlot, pending.surah, nextObj.ayah, pending.reciterId);
    } else {
      warmNextTwoAndNextSurah(rt, pending.surah, pending.ayah, pending.reciterId);
    }
    return true;
  };

  const syncTimedBundleVisualAyah = (
    rt: EngineRuntime,
    player: typeof player0,
    currentTime: number,
    state: ReturnType<typeof useQuranAudioStore.getState>,
  ) => {
    if (!rt.bundle?.isTimed || rt.isEveryAyahFallback) return;
    const active = state.activeAyah;
    if (!active) return;

    const pos = currentTime + 0.02;
    if (!rt.hasEnteredRange) {
      if (pos < rt.expectedStartSec) return;
      rt.hasEnteredRange = true;
    }

    let hit = rt.bundle.timings[0];
    for (const tm of rt.bundle.timings) {
      if (tm.startSec <= pos) hit = tm;
      else break;
    }
    if (hit && hit.ayah !== active.ayah) {
      const nextObj = rt.surahAyahs.find((a) => a.ayah === hit.ayah);
      if (nextObj) {
        rt.expectedStartSec = hit.startSec;
        rt.expectedEndSec = hit.endSec;
        state.syncHostState({ activeAyah: nextObj });
        syncLockScreen(rt, player, nextObj, state.reciterId);
      }
    }

    warmNextTwoAndNextSurah(rt, rt.surah, hit?.ayah ?? active.ayah, state.reciterId);
  };

  const executePlay = async (
    targetSurah: number,
    targetAyah: number,
    reciterId: QuranReciterId,
    playbackRate = rtRef.current.playbackRate || 1,
    fastSingle = false,
    skipBundle = false,
  ) => {
    const rt = rtRef.current;
    rt.lockScreenFailed = false;
    lastLockKeyRef.current = '';
    clearGap();
    clearLoadWatch();
    pendingSeekInFlightRef.current = false;
    basmalahNextRef.current = null;
    wantsToPlayRef.current = true;
    stopExternalAudioPreview();
    await ensureBgAudioMode(false);
    const mySeq = ++rt.sessionSeq;
    rt.advancing = true;
    rt.preloaded = null;
    rt.playbackRate = playbackRate;
    rt.lastSyncedClockSec = -1;
    rateAppliedPlaySeqRef.current = -1;
    standbyAppliedRateKeyRef.current = '';
    standbyRequestedSeqRef.current = -1;

    const store = useQuranAudioStore.getState();
    store.syncHostState({ isLoading: true, errorMsg: null });
    const p = rt.activeSlot === 0 ? player0 : player1;
    const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;
    const otherP = otherSlot === 0 ? player0 : player1;

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) {
        rt.surahAyahs = await getSurahAyahs(targetSurah);
      }
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) {
        wantsToPlayRef.current = false;
        store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تحميل الآية.' });
        return;
      }

      // Immediately sync activeAyah so Mushaf flips to the new surah/page right away.
      store.syncHostState({
        isActive: true,
        isLoading: true,
        isFullSurahMode: false,
        activeAyah: ayahObj,
        currentTimeSec: 0,
        errorMsg: null,
      });

      const meta = getReciterMeta(reciterId);
      const bundleBlacklisted = failedBundleKeysRef.current.has(`${reciterId}:${targetSurah}`);
      const [cachedUri, cachedBundle, bundledUri, policy] = await Promise.all([
        getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
        skipBundle || bundleBlacklisted
          ? Promise.resolve(null)
          : getCachedSurahBundleAsync(reciterId, targetSurah),
        getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah),
        getAudioNetworkPolicyAsync(),
      ]);
      if (rt.sessionSeq !== mySeq) return;

      const hasLocalAudio = Boolean(cachedUri || cachedBundle || bundledUri);
      const devConnected = hasLocalAudio ? true : await getDeviceNetworkConnectedAsync();
      if (rt.sessionSeq !== mySeq) return;

      // Only do upfront network check when OS explicitly claims disconnected AND no local audio exists.
      // When OS reports connected (or unknown), launch stream directly for <300ms startup!
      let netOk = true;
      if (!hasLocalAudio && devConnected === false) {
        netOk = await isAudioNetOnlineAsync(true, 2200);
        if (rt.sessionSeq !== mySeq) return;
        if (!netOk) {
          wantsToPlayRef.current = false;
          pauseAllPlayers();
          store.syncHostState({
            isLoading: false,
            isPlaying: false,
            errorMsg: 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».',
          });
          return;
        }
      }

      // During live streaming, ONLY use cached offline bundles on disk (never stall on 120MB+ remote full-surah files!).
      // Live playback uses True Dual-Player Cross-Queue per-ayah streaming (<300ms startup, 0ms transitions).
      if (cachedBundle && !skipBundle && !bundleBlacklisted && !fastSingle && store.mode === 'continuous') {
        const tm = cachedBundle.isTimed
          ? cachedBundle.timings.find((t) => t.ayah === ayahObj.ayah)
          : undefined;
        if (cachedBundle.isTimed && tm) {
          rt.bundle = cachedBundle;
          rt.surah = targetSurah;
          rt.reciterId = reciterId;
          rt.isEveryAyahFallback = false;
          const leadMargin = meta.qcomId ? 0.45 : 0.85;
          const seekTarget = ayahObj.ayah === 1 ? 0 : Math.max(0, tm.startSec - leadMargin);
          rt.expectedStartSec = tm.startSec;
          rt.expectedEndSec = tm.endSec;
          rt.hasEnteredRange = ayahObj.ayah === 1;
          rt.playSeq += 1;
          rt.playStartedAtMs = Date.now();
          rt.wasPlaying = false;
          try {
            otherP.pause();
          } catch {}
          applyPlayerPlaybackRate(p, playbackRate);

          const activeSt = latestStatusRef.current[rt.activeSlot];
          const activeErr = (activeSt as { error?: string | null } | undefined)?.error;
          const canReuseLoadedBundle =
            rt.loadedUrl === cachedBundle.url &&
            !activeErr &&
            Boolean(activeSt?.isLoaded && (activeSt.duration ?? 0) > 0);

          if (!canReuseLoadedBundle) {
            try {
              p.pause();
            } catch {}
            rt.loadedUrl = cachedBundle.url;
            rt.pendingSeekSec = seekTarget > 0.05 ? seekTarget : null;
            p.replace({ uri: cachedBundle.url });
            if (!rt.pendingSeekSec) {
              applyPlayerPlaybackRate(p, playbackRate);
              p.play();
            }
          } else if (Math.abs(p.currentTime - seekTarget) > 0.35) {
            rt.pendingSeekSec = null;
            await p.seekTo(seekTarget);
            if (rt.sessionSeq === mySeq) {
              rt.playStartedAtMs = Date.now();
              applyPlayerPlaybackRate(p, playbackRate);
              p.play();
            }
          } else {
            rt.pendingSeekSec = null;
            applyPlayerPlaybackRate(p, playbackRate);
            p.play();
          }

          store.syncHostState({
            isActive: true,
            isLoading: false,
            isFullSurahMode: false,
            activeAyah: ayahObj,
            currentTimeSec: seekTarget,
            errorMsg: null,
          });
          syncLockScreen(rt, p, ayahObj, reciterId);
          warmNextTwoAndNextSurah(rt, targetSurah, ayahObj.ayah, reciterId);
          return;
        }
      }

      const remoteUri = getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);
      const uri = cachedUri ?? remoteUri ?? bundledUri;

      if (!uri || rt.sessionSeq !== mySeq) {
        if (rt.sessionSeq === mySeq) {
          wantsToPlayRef.current = false;
          pauseAllPlayers();
          store.syncHostState({
            isLoading: false,
            isPlaying: false,
            errorMsg: !netOk
              ? 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».'
              : 'تعذر جلب التلاوة.',
          });
        }
        return;
      }

      if (!cachedUri && uri.startsWith('http') && policy.allowPrefetch) {
        void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
      }

      // In continuous mode, prepend Basmalah before Ayah 1 for Surahs 2..114 except Surah 9 (At-Tawbah).
      const shouldPlayBasmalah =
        store.mode === 'continuous' && !fastSingle && targetSurah !== 1 && targetSurah !== 9 && ayahObj.ayah === 1;

      let basmalahUri: string | null = null;
      if (shouldPlayBasmalah) {
        const [cachedBas, bundledBas] = await Promise.all([
          getCachedAyahAudioUriAsync(reciterId, 1, 1),
          getBundledOfflineAyahUriAsync(1, 1),
        ]);
        if (rt.sessionSeq !== mySeq) return;
        const remoteBas = getEveryAyahUrl(reciterId, 1, 1);

        basmalahUri = cachedBas ?? (netOk ? (remoteBas ?? bundledBas) : (bundledBas ?? remoteBas));

        if (!cachedBas && basmalahUri?.startsWith('http') && policy.allowPrefetch) {
          void prefetchAyahAudioAsync(reciterId, 1, 1).catch(() => {});
        }
      }

      rt.surah = targetSurah;
      rt.reciterId = reciterId;
      rt.bundle = null;
      rt.isEveryAyahFallback = true;
      rt.expectedStartSec = 0;
      rt.expectedEndSec = 99999;
      rt.hasEnteredRange = false;
      rt.wasPlaying = false;
      rt.pendingSeekSec = null;
      rt.playSeq += 1;

      if (basmalahUri) {
        basmalahNextRef.current = {
          surah: targetSurah,
          ayah: ayahObj.ayah,
          nextUri: uri,
          reciterId,
        };
        rt.loadedUrl = basmalahUri;
        try {
          otherP.pause();
          otherP.replace({ uri });
          applyPlayerPlaybackRate(otherP, playbackRate);
        } catch {}
        p.replace({ uri: basmalahUri });
        applyPlayerPlaybackRate(p, playbackRate);
        rt.playStartedAtMs = Date.now();
        p.play();

        if (basmalahUri.startsWith('http')) {
          armLoadWatch(
            {
              playSeq: rt.playSeq,
              sessionSeq: mySeq,
              surah: targetSurah,
              ayah: ayahObj.ayah,
              reciterId,
              playbackRate,
              fastSingle,
              uri: basmalahUri,
              isBundle: false,
              isBasmalah: true,
            },
            7500,
          );
        }

        store.syncHostState({
          isActive: true,
          isLoading: false,
          isFullSurahMode: false,
          activeAyah: ayahObj,
          currentTimeSec: 0,
          errorMsg: null,
        });
        syncLockScreen(rt, p, ayahObj, reciterId);
        warmNextTwoAndNextSurah(rt, targetSurah, ayahObj.ayah, reciterId);
        return;
      }

      rt.loadedUrl = uri;
      try {
        otherP.pause();
      } catch {}
      p.replace({ uri });
      applyPlayerPlaybackRate(p, playbackRate);
      rt.playStartedAtMs = Date.now();
      p.play();

      if (uri.startsWith('http')) {
        armLoadWatch(
          {
            playSeq: rt.playSeq,
            sessionSeq: mySeq,
            surah: targetSurah,
            ayah: ayahObj.ayah,
            reciterId,
            playbackRate,
            fastSingle,
            uri,
            isBundle: false,
            isBasmalah: false,
          },
          8000,
        );
      }

      store.syncHostState({
        isActive: true,
        isLoading: false,
        isFullSurahMode: false,
        activeAyah: ayahObj,
        currentTimeSec: 0,
        errorMsg: null,
      });
      syncLockScreen(rt, p, ayahObj, reciterId);

      const latestStore = useQuranAudioStore.getState();
      const nextObj = getStandbyTargetAyah(rt.surahAyahs, ayahObj.ayah, latestStore);
      if (nextObj) {
        triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
      } else {
        warmNextTwoAndNextSurah(rt, targetSurah, ayahObj.ayah, reciterId);
      }
    } catch {
      if (rt.sessionSeq === mySeq) {
        wantsToPlayRef.current = false;
        store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تشغيل التلاوة.' });
      }
    } finally {
      if (rt.sessionSeq === mySeq) rt.advancing = false;
    }
  };

  const executeSkip = async (delta: 1 | -1) => {
    const st = useQuranAudioStore.getState();
    const curr = st.activeAyah;
    if (!st.isActive || !curr) return;
    clearGap();
    clearLoadWatch();
    pendingSeekInFlightRef.current = false;
    consecutiveAyahFailuresRef.current = 0;
    basmalahNextRef.current = null;
    wantsToPlayRef.current = true;

    const rt = rtRef.current;
    const mySeq = ++rt.sessionSeq;
    const curSlot = rt.activeSlot;
    const p = curSlot === 0 ? player0 : player1;
    rt.advancing = true;

    try {
      let nb =
        rt.surah === curr.surah && rt.surahAyahs.length > 0
          ? rt.surahAyahs.find((a) => a.ayah === curr.ayah + delta) ?? null
          : null;
      if (!nb) {
        st.syncHostState({ isLoading: true, errorMsg: null });
        nb = await getAyahNeighbor(curr.surah, curr.ayah, delta);
        if (rt.sessionSeq !== mySeq || !useQuranAudioStore.getState().isActive) return;
      }
      if (!nb) {
        st.syncHostState({ isLoading: false });
        return;
      }

      const latestStore = useQuranAudioStore.getState();
      const hifzPatch: Partial<ReturnType<typeof useQuranAudioStore.getState>> =
        latestStore.mode === 'hifz_loop' &&
        (nb.surah !== curr.surah ||
          (latestStore.loopStartAyah !== null &&
            latestStore.loopEndAyah !== null &&
            latestStore.loopStartAyah === latestStore.loopEndAyah &&
            nb.ayah !== latestStore.loopStartAyah))
          ? { loopStartAyah: nb.ayah, loopEndAyah: nb.ayah, repeatDone: 0 }
          : latestStore.mode === 'single_ayah'
            ? { loopStartAyah: nb.ayah, loopEndAyah: nb.ayah }
            : {};

      if (latestStore.mode === 'single_ayah') {
        st.syncHostState({ activeAyah: nb, isLoading: true, errorMsg: null, ...hifzPatch });
        await executePlay(nb.surah, nb.ayah, latestStore.reciterId, rt.playbackRate || 1, true);
        return;
      }

      if (rt.bundle?.isTimed && !rt.isEveryAyahFallback && rt.loadedUrl === rt.bundle.url && nb.surah === rt.surah) {
        const tm = rt.bundle.timings.find((t) => t.ayah === nb.ayah);
        if (tm) {
          rt.expectedStartSec = tm.startSec;
          rt.expectedEndSec = tm.endSec;
          rt.hasEnteredRange = false;
          rt.wasPlaying = true;
          rt.playSeq += 1;
          rt.playStartedAtMs = Date.now();
          rt.pendingSeekSec = null;
          rt.lastSyncedClockSec = -1;
          rateAppliedPlaySeqRef.current = -1;
          st.syncHostState({ activeAyah: nb, isLoading: false, isPlaying: true, errorMsg: null, ...hifzPatch });
          syncLockScreen(rt, p, nb, latestStore.reciterId);
          const skipMargin = getReciterMeta(latestStore.reciterId).qcomId ? 0.45 : 0.85;
          await p.seekTo(nb.ayah === 1 ? 0 : Math.max(0, tm.startSec - skipMargin));
          if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
            rt.hasEnteredRange = nb.ayah === 1;
            rt.playStartedAtMs = Date.now();
            try {
              applyPlayerPlaybackRate(p, rt.playbackRate || 1);
              p.play();
            } catch {}
          }
          return;
        }
      }

      if (
        rt.isEveryAyahFallback &&
        rt.preloaded &&
        rt.preloaded.surah === nb.surah &&
        rt.preloaded.ayah === nb.ayah &&
        rt.preloaded.slot !== curSlot
      ) {
        const pre = rt.preloaded;
        const preSt = latestStatusRef.current[pre.slot];
        const preErr = (preSt as { error?: string | null } | undefined)?.error;
        const preState = (preSt as { playbackState?: string } | undefined)?.playbackState;
        if (!preErr && preState !== 'error' && preState !== 'failed') {
          const np = pre.slot === 0 ? player0 : player1;
          rt.activeSlot = pre.slot;
          rt.preloaded = null;
          rt.wasPlaying = false;
          rt.hasEnteredRange = false;
          rt.expectedStartSec = 0;
          rt.expectedEndSec = 99999;
          rt.pendingSeekSec = null;
          rt.lastSyncedClockSec = -1;
          rt.loadedUrl = pre.uri;
          rt.playSeq += 1;
          rt.playStartedAtMs = Date.now();
          rateAppliedPlaySeqRef.current = -1;
          standbyAppliedRateKeyRef.current = '';
          standbyRequestedSeqRef.current = -1;
          setActiveSlot(pre.slot);
          try {
            applyPlayerPlaybackRate(np, rt.playbackRate || 1);
            np.play();
          } catch {}
          setTimeout(() => {
            if (rt.sessionSeq === mySeq && rt.activeSlot !== curSlot) {
              try {
                (curSlot === 0 ? player0 : player1).pause();
              } catch {}
            }
          }, 35);
          st.syncHostState({
            activeAyah: nb,
            isLoading: false,
            isPlaying: true,
            currentTimeSec: 0,
            errorMsg: null,
            ...hifzPatch,
          });
          syncLockScreen(rt, np, nb, latestStore.reciterId);

          const afterSyncStore = useQuranAudioStore.getState();
          const aft = getStandbyTargetAyah(rt.surahAyahs, nb.ayah, afterSyncStore);
          if (aft) {
            triggerStandby(mySeq, curSlot, nb.surah, aft.ayah, afterSyncStore.reciterId);
          } else {
            warmNextTwoAndNextSurah(rt, nb.surah, nb.ayah, afterSyncStore.reciterId);
          }
          return;
        }
        rt.preloaded = null;
      }

      st.syncHostState({ activeAyah: nb, isLoading: true, errorMsg: null, ...hifzPatch });
      await executePlay(nb.surah, nb.ayah, latestStore.reciterId, rt.playbackRate || 1, false);
    } finally {
      if (rt.sessionSeq === mySeq) rt.advancing = false;
    }
  };

  useEffect(() => {
    if (!command || command.nonce === rtRef.current.lastNonce) return;
    rtRef.current.lastNonce = command.nonce;
    const rt = rtRef.current;
    const curP = rt.activeSlot === 0 ? player0 : player1;

    if (command.action === 'stop') {
      rt.sessionSeq += 1;
      wantsToPlayRef.current = false;
      hasPlayedInSessionRef.current = false;
      consecutiveAyahFailuresRef.current = 0;
      basmalahNextRef.current = null;
      lastLockKeyRef.current = '';
      clearLoadWatch();
      pendingSeekInFlightRef.current = false;
      rt.pendingSeekSec = null;
      rt.lastSyncedClockSec = -1;
      rateAppliedPlaySeqRef.current = -1;
      standbyAppliedRateKeyRef.current = '';
      standbyRequestedSeqRef.current = -1;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      clearGap();
      rt.advancing = false;
      rt.preloaded = null;
      rt.loadedUrl = null;
      rt.bundle = null;
      pauseAllPlayers();
      clearAudioLockScreen(rt, player0);
      clearAudioLockScreen(rt, player1);
      return;
    }

    if (command.action === 'pause') {
      wantsToPlayRef.current = false;
      clearLoadWatch();
      pendingSeekInFlightRef.current = false;
      rt.pendingSeekSec = null;
      rt.advancing = false;
      rt.wasPlaying = false;
      clearGap();
      pauseAllPlayers();
      useQuranAudioStore.getState().syncHostState({ isPlaying: false, isLoading: false });
      return;
    }

    if (command.action === 'resume') {
      clearGap();
      stopExternalAudioPreview();
      consecutiveAyahFailuresRef.current = 0;
      rt.lockScreenFailed = false;
      wantsToPlayRef.current = true;
      void ensureBgAudioMode(true);
      const curSt = latestStatusRef.current[rt.activeSlot];
      const stErr = (curSt as { error?: string | null } | undefined)?.error;
      if (!rt.loadedUrl || stErr || (!curSt?.isLoaded && !curSt?.isBuffering)) {
        const stStore = useQuranAudioStore.getState();
        const a = stStore.activeAyah;
        if (a) void executePlay(a.surah, a.ayah, stStore.reciterId, rt.playbackRate || 1);
        return;
      }
      rt.playStartedAtMs = Date.now();
      try {
        applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
        curP.play();
      } catch {}
      const curStore = useQuranAudioStore.getState();
      if (curStore.activeAyah) syncLockScreen(rt, curP, curStore.activeAyah, curStore.reciterId);
      return;
    }

    if (command.action === 'skip' && command.skipDelta) {
      void executeSkip(command.skipDelta);
      return;
    }

    if (command.action === 'play' && command.surah && command.ayah) {
      consecutiveAyahFailuresRef.current = 0;
      void executePlay(
        command.surah,
        command.ayah,
        command.reciterId ?? useQuranAudioStore.getState().reciterId,
        command.playbackRate ?? 1,
        Boolean(command.fastSingle),
      );
    }
  }, [command]);

  onStatusEventRef.current = (slot, st) => {
    latestStatusRef.current[slot] = st;
    const rt = rtRef.current;
    const state = useQuranAudioStore.getState();
    if (slot !== rt.activeSlot || !state.isActive || rt.advancing || rt.isPausedForGap) return;

    const activeP = slot === 0 ? player0 : player1;
    const stError = (st as { error?: string | null }).error;
    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd =
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.18;

    // 1) Check load watchdog BEFORE pendingSeekSec gate so errors/loads are caught immediately.
    const lm = loadMetaRef.current;
    if (lm && lm.playSeq === rt.playSeq && lm.sessionSeq === rt.sessionSeq && !lm.handledFail) {
      if (stError || stState === 'error' || stState === 'failed') {
        void handleLoadFailureAsync(lm);
        return;
      }
      if (st.isLoaded && (st.playing || st.duration > 0)) {
        lm.didLoad = true;
        clearLoadWatch();
        consecutiveAyahFailuresRef.current = 0;
        if (lm.uri.startsWith('http')) markAudioNetOnline();
      }
    } else if ((stError || stState === 'error' || stState === 'failed') && wantsToPlayRef.current) {
      // Mid-stream failure recovery (e.g. network switch in background)
      if (rt.bundle?.isTimed && !rt.isEveryAyahFallback && state.activeAyah) {
        failedBundleKeysRef.current.add(`${state.reciterId}:${state.activeAyah.surah}`);
        invalidateSurahAudioBundleCache(state.reciterId, state.activeAyah.surah);
        rt.bundle = null;
        rt.loadedUrl = null;
        rt.pendingSeekSec = null;
        pendingSeekInFlightRef.current = false;
        void executePlay(
          state.activeAyah.surah,
          state.activeAyah.ayah,
          state.reciterId,
          rt.playbackRate || 1,
          state.mode === 'single_ayah',
          true,
        );
        return;
      }
      if (state.activeAyah && rt.loadedUrl) {
        void handleLoadFailureAsync({
          playSeq: rt.playSeq,
          sessionSeq: rt.sessionSeq,
          surah: state.activeAyah.surah,
          ayah: state.activeAyah.ayah,
          reciterId: state.reciterId,
          playbackRate: rt.playbackRate || 1,
          fastSingle: state.mode === 'single_ayah',
          uri: rt.loadedUrl,
          isBundle: false,
          isBasmalah: Boolean(basmalahNextRef.current),
          didLoad: false,
          handledFail: false,
          extendedOnce: false,
          attemptCount: 0,
        });
        return;
      }
    }

    // 2) Execute deferred seek inside real-time playback listener so it works reliably with locked screen.
    if (rt.pendingSeekSec !== null) {
      if (st.isLoaded && st.duration > 0 && !pendingSeekInFlightRef.current) {
        pendingSeekInFlightRef.current = true;
        const sec = rt.pendingSeekSec;
        const mySeq = rt.sessionSeq;
        const myPlaySeq = rt.playSeq;
        void activeP
          .seekTo(sec)
          .then(() => {
            pendingSeekInFlightRef.current = false;
            if (
              rt.sessionSeq !== mySeq ||
              rt.playSeq !== myPlaySeq ||
              !useQuranAudioStore.getState().isActive ||
              !wantsToPlayRef.current
            ) {
              return;
            }
            rt.pendingSeekSec = null;
            rt.playStartedAtMs = Date.now();
            applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
            try {
              activeP.play();
            } catch {}
          })
          .catch(() => {
            pendingSeekInFlightRef.current = false;
            if (rt.sessionSeq === mySeq && rt.playSeq === myPlaySeq) {
              rt.pendingSeekSec = null;
            }
          });
      }
      return;
    }

    // 3) Keep clock synchronized directly from native events even when screen is locked.
    if (st.isLoaded) {
      const nextTime = Math.max(0, st.currentTime || 0);
      const nextDur = Math.max(0, st.duration || 0);
      const wholeSec = Math.floor(nextTime);
      const wholeDur = Math.floor(nextDur);
      if (wholeSec !== rt.lastSyncedClockSec || wholeDur !== Math.floor(state.durationSec || 0)) {
        rt.lastSyncedClockSec = wholeSec;
        state.syncHostState({ currentTimeSec: nextTime, durationSec: nextDur });
      }
    }

    if (st.playing && st.isLoaded) {
      hasPlayedInSessionRef.current = true;
      consecutiveAyahFailuresRef.current = 0;
      if (rateAppliedPlaySeqRef.current !== rt.playSeq) {
        rateAppliedPlaySeqRef.current = rt.playSeq;
        applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
      }
      if (state.activeAyah) {
        syncLockScreen(rt, activeP, state.activeAyah, state.reciterId);
      }
    }

    // 4) Un-stick player if replace()/seekTo() + play() loaded paused (works in background and at any timestamp).
    if (
      wantsToPlayRef.current &&
      !rt.wasPlaying &&
      st.isLoaded &&
      !st.playing &&
      !st.isBuffering &&
      !didFinish &&
      !atTrueEnd &&
      Date.now() - rt.playStartedAtMs > 180 &&
      autoPlayRetrySeqRef.current !== rt.playSeq
    ) {
      autoPlayRetrySeqRef.current = rt.playSeq;
      try {
        applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
        activeP.play();
      } catch {}
    }

    if (!didFinish && !atTrueEnd && (st.isLoaded || st.playing)) {
      freshTrackSeqRef.current = rt.playSeq;
    }

    if (Date.now() - rt.playStartedAtMs < 120) return;

    // 5) Sync Play/Pause toggled via Lock Screen controls directly in the background.
    if (st.playing && !state.isPlaying) {
      wantsToPlayRef.current = true;
      state.syncHostState({ isPlaying: true, isLoading: false });
    } else if (
      !st.playing &&
      state.isPlaying &&
      st.isLoaded &&
      !st.isBuffering &&
      !didFinish &&
      !atTrueEnd &&
      rt.wasPlaying &&
      Date.now() - rt.playStartedAtMs > 500
    ) {
      const inTimedAyahEnd =
        Boolean(rt.bundle?.isTimed) &&
        !rt.isEveryAyahFallback &&
        state.gapStyle !== 'gapless' &&
        st.currentTime >= rt.expectedEndSec - 0.05;
      if (!inTimedAyahEnd) {
        wantsToPlayRef.current = false;
        state.syncHostState({ isPlaying: false });
      }
    }

    // Pre-compute whether standby player is 100% loaded for True 0ms Dual-Player Cross-Queue handoff
    const standbySlot: 0 | 1 = slot === 0 ? 1 : 0;
    const standbySt = latestStatusRef.current[standbySlot];
    const standbyErr = (standbySt as { error?: string | null } | undefined)?.error;
    const standbyState = (standbySt as { playbackState?: string } | undefined)?.playbackState;
    const standbyReady =
      Boolean(standbySt?.isLoaded && (standbySt.duration ?? 0) > 0) &&
      !standbyErr &&
      standbyState !== 'error' &&
      standbyState !== 'failed';

    // 6) Handle Basmalah completion before Ayah 1 in Dual-Player Cross-Queue mode.
    if (basmalahNextRef.current && rt.isEveryAyahFallback) {
      if (st.playing && !didFinish) {
        rt.wasPlaying = true;
        rt.hasEnteredRange = true;
        freshTrackSeqRef.current = rt.playSeq;
      }
      const nearBasmalahTail =
        standbyReady &&
        state.gapStyle === 'gapless' &&
        rt.wasPlaying &&
        st.playing &&
        st.isLoaded &&
        !st.isBuffering &&
        st.duration > 0.55 &&
        st.currentTime > 0.3 &&
        st.currentTime >= st.duration - 0.055;

      if (
        rt.wasPlaying &&
        rt.hasEnteredRange &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd || nearBasmalahTail) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.wasPlaying = false;
        completeBasmalahTransition(slot);
      }
      return;
    }

    // 7) Offline timed bundle completion & ayah visual tracking.
    if (rt.bundle?.isTimed && !rt.isEveryAyahFallback) {
      if (st.playing) rt.wasPlaying = true;
      const active = state.activeAyah;
      if (!active) return;

      if (state.mode === 'continuous' && state.gapStyle === 'gapless') {
        if (st.playing && st.duration > 0) {
          syncTimedBundleVisualAyah(rt, activeP, st.currentTime, state);
        }
        if (rt.wasPlaying && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
          rt.completedPlaySeq = rt.playSeq;
          rt.wasPlaying = false;
          if (rt.surah < 114) void executePlay(rt.surah + 1, 1, state.reciterId, rt.playbackRate || 1);
          else {
            wantsToPlayRef.current = false;
            pauseAllPlayers();
            state.stopAudio();
          }
        }
        return;
      }

      const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
      const endSec =
        active.ayah === lastAyahNum && st.duration > rt.expectedEndSec + 0.35
          ? Math.max(rt.expectedEndSec, st.duration - 0.05)
          : rt.expectedEndSec;
      if (st.playing && st.duration > 0 && st.currentTime >= Math.max(0, rt.expectedStartSec - 0.85) && st.currentTime < endSec) {
        rt.hasEnteredRange = true;
      }
      if (st.playing) {
        warmNextTwoAndNextSurah(rt, rt.surah, active.ayah, state.reciterId);
      }
      if (
        rt.hasEnteredRange &&
        rt.wasPlaying &&
        st.duration > 0 &&
        (didFinish || atTrueEnd || st.currentTime >= Math.min(st.duration - 0.02, endSec + 0.02)) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        processAyahCompletion({
          rt,
          players: [player0, player1],
          setActiveSlot,
          executePlay,
          triggerStandby,
          latestStatusRef,
        });
      }
      return;
    }

    // 8) True Dual-Player Cross-Queue completion (0ms gap handoff at tail when standby player is loaded).
    if (!rt.bundle || !rt.bundle.isTimed || rt.isEveryAyahFallback) {
      if (st.playing && !didFinish) {
        rt.wasPlaying = true;
        rt.hasEnteredRange = true;
        freshTrackSeqRef.current = rt.playSeq;
        if (state.activeAyah) {
          warmNextTwoAndNextSurah(rt, state.activeAyah.surah, state.activeAyah.ayah, state.reciterId);
        }
      }

      const preloadedForStandby = Boolean(rt.preloaded && rt.preloaded.slot === standbySlot && standbyReady);
      const nearGaplessTail =
        preloadedForStandby &&
        state.gapStyle === 'gapless' &&
        (state.mode === 'continuous' || state.mode === 'hifz_loop') &&
        rt.wasPlaying &&
        rt.hasEnteredRange &&
        st.playing &&
        st.isLoaded &&
        !st.isBuffering &&
        st.duration > 0.55 &&
        st.currentTime > 0.3 &&
        st.currentTime >= st.duration - 0.055;

      if (
        rt.wasPlaying &&
        rt.hasEnteredRange &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd || nearGaplessTail) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.wasPlaying = false;
        processAyahCompletion({
          rt,
          players: [player0, player1],
          setActiveSlot,
          executePlay,
          triggerStandby,
          latestStatusRef,
        });
      }
    }
  };

  useEffect(() => {
    const rt = rtRef.current;
    const state = useQuranAudioStore.getState();
    const curP = rt.activeSlot === 0 ? player0 : player1;
    const st = rt.activeSlot === 0 ? status0 : status1;
    const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;
    const standbyP = otherSlot === 0 ? player0 : player1;
    const standbySt = otherSlot === 0 ? status0 : status1;

    if (state.isActive && st.playing && !state.isPlaying && !rt.isPausedForGap) {
      state.syncHostState({ isPlaying: true, isLoading: false });
    }
    if (state.isActive && st.playing && st.isLoaded && rateAppliedPlaySeqRef.current !== rt.playSeq) {
      rateAppliedPlaySeqRef.current = rt.playSeq;
      applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
    }
    if (state.isActive && st.playing && st.isLoaded && state.activeAyah) {
      syncLockScreen(rt, curP, state.activeAyah, state.reciterId);
    }

    if (
      rt.isEveryAyahFallback &&
      state.isActive &&
      state.mode !== 'single_ayah' &&
      !rt.advancing &&
      !basmalahNextRef.current
    ) {
      if (rt.preloaded && rt.preloaded.slot === otherSlot && standbySt.isLoaded && standbySt.duration > 0) {
        const preKey = `${rt.playSeq}:${rt.preloaded.surah}:${rt.preloaded.ayah}:${rt.playbackRate || 1}`;
        if (standbyAppliedRateKeyRef.current !== preKey) {
          standbyAppliedRateKeyRef.current = preKey;
          applyPlayerPlaybackRate(standbyP, rt.playbackRate || 1);
        }
      } else if (!rt.preloaded && st.playing && standbyRequestedSeqRef.current !== rt.playSeq && state.activeAyah) {
        const nextObj =
          rt.surah === state.activeAyah.surah ? getStandbyTargetAyah(rt.surahAyahs, state.activeAyah.ayah, state) : undefined;
        if (nextObj) triggerStandby(rt.sessionSeq, otherSlot, state.activeAyah.surah, nextObj.ayah, state.reciterId);
      }
    }

    if (!state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null) return;

    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd =
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.18;

    if (Date.now() - rt.playStartedAtMs < 120) return;

    if (basmalahNextRef.current && rt.isEveryAyahFallback) {
      if (st.playing && !didFinish) {
        rt.wasPlaying = true;
        rt.hasEnteredRange = true;
        freshTrackSeqRef.current = rt.playSeq;
      }
      if (
        rt.wasPlaying &&
        rt.hasEnteredRange &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.wasPlaying = false;
        completeBasmalahTransition(rt.activeSlot);
      }
      return;
    }

    if (rt.isEveryAyahFallback || !rt.bundle || !rt.bundle.isTimed) {
      if (st.playing && !didFinish) {
        rt.wasPlaying = true;
        rt.hasEnteredRange = true;
        freshTrackSeqRef.current = rt.playSeq;
      }
      if (
        rt.wasPlaying &&
        rt.hasEnteredRange &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.wasPlaying = false;
        processAyahCompletion({
          rt,
          players: [player0, player1],
          setActiveSlot,
          executePlay,
          triggerStandby,
          latestStatusRef,
        });
      }
      return;
    }

    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (st.playing) rt.wasPlaying = true;
      const active = state.activeAyah;
      if (!active) return;

      if (state.mode === 'continuous' && state.gapStyle === 'gapless') {
        if (st.playing && st.duration > 0) {
          syncTimedBundleVisualAyah(rt, curP, st.currentTime, state);
        } else if (rt.wasPlaying && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
          rt.completedPlaySeq = rt.playSeq;
          rt.wasPlaying = false;
          if (rt.surah < 114) void executePlay(rt.surah + 1, 1, state.reciterId, rt.playbackRate || 1);
          else {
            wantsToPlayRef.current = false;
            pauseAllPlayers();
            state.stopAudio();
          }
        }
        return;
      }

      const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
      const endSec =
        active.ayah === lastAyahNum && st.duration > rt.expectedEndSec + 0.35
          ? Math.max(rt.expectedEndSec, st.duration - 0.05)
          : rt.expectedEndSec;
      if (st.playing && st.duration > 0 && st.currentTime >= Math.max(0, rt.expectedStartSec - 0.85) && st.currentTime < endSec) {
        rt.hasEnteredRange = true;
      }
      if (
        rt.hasEnteredRange &&
        rt.wasPlaying &&
        st.duration > 0 &&
        (didFinish || atTrueEnd || st.currentTime >= Math.min(st.duration - 0.02, endSec + 0.02)) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        processAyahCompletion({
          rt,
          players: [player0, player1],
          setActiveSlot,
          executePlay,
          triggerStandby,
          latestStatusRef,
        });
      }
    }
  }, [
    activeSlot,
    status0.currentTime,
    status0.duration,
    status0.isLoaded,
    status0.playing,
    status0.isBuffering,
    status1.currentTime,
    status1.duration,
    status1.isLoaded,
    status1.playing,
    status1.isBuffering,
  ]);
}