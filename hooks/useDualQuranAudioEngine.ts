import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { AppState, LogBox, Platform } from 'react-native';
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
  fetchSurahTimingsOnlyAsync,
  getCachedTimingsSync,
  getDirectFullSurahMp3Url,
  getEveryAyahUrl,
  getFallbackAyahAudioUrlAsync,
  getFallbackFullSurahMp3UrlAsync,
  getReciterMeta,
  getSurahAudioBundle,
  invalidateSurahAudioBundleCache,
  type AyahTimingPoint,
} from '@/lib/quranAudioTimings';
import { getAyahNeighbor, getSurahAyahs } from '@/lib/quranDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

interface LoadWatchMeta {
  playSeq: number;
  sessionSeq: number;
  surah: number;
  ayah: number;
  reciterId: QuranReciterId;
  playbackRate: number;
  fastSingle: boolean;
  uri: string;
  isFullSurahStream: boolean;
  didLoad: boolean;
  handledFail: boolean;
  extendedOnce: boolean;
  attemptCount: number;
  resumeTimeSec: number;
}

interface ProportionalAyahSpan {
  ayah: number;
  startRatio: number;
  endRatio: number;
}

const proportionalSpansCache = new Map<number, ProportionalAyahSpan[]>();

function getProportionalSpans(surah: number, ayahs: QuranAyahRecord[]): ProportionalAyahSpan[] {
  const cached = proportionalSpansCache.get(surah);
  if (cached && cached.length === ayahs.length) return cached;

  const hasOpeningBasmalah = surah !== 1 && surah !== 9;
  const basmalahWeight = hasOpeningBasmalah ? 36 : 0;
  const weights = ayahs.map((a) => Math.max(10, (a.cleanText || a.uthmaniText || '').length) + 12);
  const totalWeight = basmalahWeight + weights.reduce((acc, w) => acc + w, 0);

  const spans: ProportionalAyahSpan[] = [];
  let acc = 0;
  for (let i = 0; i < ayahs.length; i += 1) {
    const startRatio = i === 0 ? 0 : (basmalahWeight + acc) / Math.max(1, totalWeight);
    acc += weights[i];
    const endRatio = (basmalahWeight + acc) / Math.max(1, totalWeight);
    spans.push({
      ayah: ayahs[i].ayah,
      startRatio,
      endRatio: i === ayahs.length - 1 ? 1 : endRatio,
    });
  }

  if (proportionalSpansCache.size >= 30) {
    const oldest = proportionalSpansCache.keys().next().value;
    if (typeof oldest === 'number') proportionalSpansCache.delete(oldest);
  }
  proportionalSpansCache.set(surah, spans);
  return spans;
}

function getAyahStartRatio(surah: number, ayahs: QuranAyahRecord[], targetAyah: number): number {
  const spans = getProportionalSpans(surah, ayahs);
  const hit = spans.find((s) => s.ayah === targetAyah);
  return hit ? hit.startRatio : 0;
}

function resolveContinuousVisualAyah(
  surah: number,
  ayahs: QuranAyahRecord[],
  timings: AyahTimingPoint[] | undefined,
  isTimed: boolean,
  currentTimeSec: number,
  durationSec: number,
): QuranAyahRecord | null {
  if (ayahs.length === 0) return null;
  const pos = Math.max(0, currentTimeSec) + 0.05;

  if (isTimed && timings && timings.length > 0) {
    const lastTm = timings[timings.length - 1];
    if (pos <= lastTm.endSec + 1.5) {
      let hit = timings[0];
      for (let i = 0; i < timings.length; i += 1) {
        if (timings[i].startSec <= pos) hit = timings[i];
        else break;
      }
      if (hit) {
        const matched = ayahs.find((a) => a.ayah === hit.ayah);
        if (matched) return matched;
      }
    }
  }

  if (durationSec > 0) {
    const ratio = Math.max(0, Math.min(0.999999, pos / durationSec));
    const spans = getProportionalSpans(surah, ayahs);
    for (let i = 0; i < spans.length; i += 1) {
      if (ratio < spans[i].endRatio) {
        return ayahs[i] ?? null;
      }
    }
    return ayahs[ayahs.length - 1] ?? null;
  }

  return null;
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
    updateInterval: 200,
    keepAudioSessionActive: true,
    preferredForwardBufferDuration: 0,
  });
  const player1 = useAudioPlayer(null, {
    updateInterval: 200,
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
  const pendingSeekRatioRef = useRef<number | null>(null);
  const lastKnownStreamTimeRef = useRef<{ surah: number; reciterId: QuranReciterId; sec: number }>({
    surah: 0,
    reciterId: 'Alafasy_128kbps',
    sec: 0,
  });
  const preloadedNextSurahRef = useRef<{
    slot: 0 | 1;
    surah: number;
    reciterId: QuranReciterId;
    url: string;
  } | null>(null);
  const nextSurahPreloadReqRef = useRef<string>('');
  const rateAppliedPlaySeqRef = useRef<number>(-1);
  const standbyAppliedRateKeyRef = useRef<string>('');
  const standbyRequestedSeqRef = useRef<number>(-1);
  const freshTrackSeqRef = useRef<number>(-1);
  const autoPlayRetrySeqRef = useRef<number>(-1);
  const wantsToPlayRef = useRef<boolean>(false);
  const lastLockKeyRef = useRef<string>('');
  const failedFullSurahKeysRef = useRef<Set<string>>(new Set());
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
    if (audioModeReadyRef.current && !forceRefresh) return;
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
    forceReactivate = false,
  ) => {
    if (forceReactivate) {
      rt.lockScreenOn = false;
      lastLockKeyRef.current = '';
    }
    const key = `${player.id}:${ayah.surah}:${ayah.ayah}:${reciterId}`;
    if (lastLockKeyRef.current === key && rt.lockScreenOn) return;
    updateAudioLockScreen(rt, player, ayah, reciterId);
    if (rt.lockScreenOn) {
      lastLockKeyRef.current = key;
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
      const rt = rtRef.current;
      const stStore = useQuranAudioStore.getState();
      if (nextState === 'active') {
        rt.lockScreenFailed = false;
        lastLockKeyRef.current = '';
        if (stStore.isActive && stStore.activeAyah) {
          void ensureBgAudioMode(true);
          const curP = rt.activeSlot === 0 ? player0 : player1;
          syncLockScreen(rt, curP, stStore.activeAyah, stStore.reciterId, true);
        }
      } else if (
        (nextState === 'background' || nextState === 'inactive') &&
        stStore.isActive &&
        stStore.activeAyah &&
        wantsToPlayRef.current
      ) {
        void ensureBgAudioMode(true);
        const curP = rt.activeSlot === 0 ? player0 : player1;
        syncLockScreen(rt, curP, stStore.activeAyah, stStore.reciterId, !rt.lockScreenOn);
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
    meta: Omit<LoadWatchMeta, 'didLoad' | 'handledFail' | 'extendedOnce' | 'attemptCount' | 'resumeTimeSec'>,
    timeoutMs: number,
    overrides?: Partial<Pick<LoadWatchMeta, 'extendedOnce' | 'attemptCount' | 'resumeTimeSec'>>,
  ) => {
    clearLoadWatch();
    const entry: LoadWatchMeta = {
      ...meta,
      didLoad: false,
      handledFail: false,
      extendedOnce: overrides?.extendedOnce ?? false,
      attemptCount: overrides?.attemptCount ?? 0,
      resumeTimeSec: overrides?.resumeTimeSec ?? 0,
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
        armLoadWatch(meta, 10000, {
          extendedOnce: true,
          attemptCount: entry.attemptCount,
          resumeTimeSec: entry.resumeTimeSec,
        });
        return;
      }
      void handleLoadFailureAsync(entry);
    }, timeoutMs);
  };

  const handleLoadFailureAsync = async (meta: LoadWatchMeta) => {
    const rt = rtRef.current;
    if (meta.handledFail || meta.didLoad || rt.sessionSeq !== meta.sessionSeq || rt.playSeq !== meta.playSeq) return;
    meta.handledFail = true;
    clearLoadWatch();

    const store = useQuranAudioStore.getState();
    if (!store.isActive || !wantsToPlayRef.current) return;

    // 1) Retry up to 2 times using fallback full-surah or single-ayah servers before giving up.
    if (meta.attemptCount < 2) {
      const nextAttempt = meta.attemptCount + 1;
      const runRetry = async () => {
        if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current || !useQuranAudioStore.getState().isActive) {
          return;
        }
        let nextUri: string | null = null;
        if (meta.isFullSurahStream) {
          nextUri =
            (await getFallbackFullSurahMp3UrlAsync(meta.reciterId, meta.surah, meta.uri)) ??
            meta.uri;
        } else if (meta.uri.startsWith('http')) {
          nextUri =
            (await getFallbackAyahAudioUrlAsync(meta.reciterId, meta.surah, meta.ayah, meta.uri)) ??
            getEveryAyahUrl(meta.reciterId, meta.surah, meta.ayah) ??
            meta.uri;
        }
        if (!nextUri || rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return;

        await ensureBgAudioMode(true);
        if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return;

        const p = rt.activeSlot === 0 ? player0 : player1;
        rt.loadedUrl = nextUri;
        if (meta.isFullSurahStream && rt.bundle) {
          rt.bundle = { ...rt.bundle, url: nextUri };
        }
        rt.pendingSeekSec = meta.resumeTimeSec > 0.5 ? meta.resumeTimeSec : null;
        pendingSeekInFlightRef.current = false;
        rt.wasPlaying = false;
        rt.hasEnteredRange = false;
        rt.playSeq += 1;
        rt.playStartedAtMs = Date.now();
        try {
          p.replace({ uri: nextUri });
          applyPlayerPlaybackRate(p, meta.playbackRate);
          const curAyahObj =
            rt.surahAyahs.find((a) => a.ayah === meta.ayah) ?? useQuranAudioStore.getState().activeAyah;
          if (curAyahObj) syncLockScreen(rt, p, curAyahObj, meta.reciterId, true);
          if (!rt.pendingSeekSec) {
            p.play();
          }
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
            uri: nextUri,
            isFullSurahStream: meta.isFullSurahStream,
          },
          12000,
          { attemptCount: nextAttempt, resumeTimeSec: meta.resumeTimeSec },
        );
      };

      if (nextAttempt === 2) {
        retryDelayTimerRef.current = setTimeout(() => {
          retryDelayTimerRef.current = null;
          void runRetry();
        }, 850);
      } else {
        await runRetry();
      }
      return;
    }

    // 2) If full-surah stream exhausted all retries, fall back cleanly to EveryAyah single-ayah stream.
    if (meta.isFullSurahStream) {
      failedFullSurahKeysRef.current.add(`${meta.reciterId}:${meta.surah}`);
      invalidateSurahAudioBundleCache(meta.reciterId, meta.surah);
      rt.bundle = null;
      rt.loadedUrl = null;
      rt.pendingSeekSec = null;
      pendingSeekInFlightRef.current = false;
      pendingSeekRatioRef.current = null;
      const curActiveAyah = store.activeAyah?.surah === meta.surah ? store.activeAyah.ayah : meta.ayah;
      await executePlay(meta.surah, curActiveAyah, meta.reciterId, meta.playbackRate, meta.fastSingle, true);
      return;
    }

    // 3) Check bundled offline asset before surfacing an error.
    const bundledFallback = await getBundledOfflineAyahUriAsync(meta.surah, meta.ayah);
    if (bundledFallback && rt.sessionSeq === meta.sessionSeq && bundledFallback !== meta.uri) {
      await ensureBgAudioMode(true);
      if (rt.sessionSeq !== meta.sessionSeq || !wantsToPlayRef.current) return;
      const p = rt.activeSlot === 0 ? player0 : player1;
      rt.loadedUrl = bundledFallback;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      rt.playSeq += 1;
      rt.playStartedAtMs = Date.now();
      try {
        p.replace({ uri: bundledFallback });
        applyPlayerPlaybackRate(p, meta.playbackRate);
        const curAyahObj =
          rt.surahAyahs.find((a) => a.ayah === meta.ayah) ?? useQuranAudioStore.getState().activeAyah;
        if (curAyahObj) syncLockScreen(rt, p, curAyahObj, meta.reciterId, true);
        p.play();
      } catch {}
      return;
    }

    const onlineNow = await isAudioNetOnlineAsync(true, 3500);
    if (rt.sessionSeq !== meta.sessionSeq) return;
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
      if (rt.sessionSeq !== seq || rt.activeSlot === slot) return;
      await prepareStandbyAyah({
        rt,
        sessionSeq: seq,
        standbySlot: slot,
        standbyPlayer: slot === 0 ? player0 : player1,
        surah,
        nextAyah,
        reciterId,
        allowPrefetch: true,
        allowRemoteStream: true,
      });
    })();
  };

  const preloadNextSurahForContinuous = (
    rt: EngineRuntime,
    currentSurah: number,
    reciterId: QuranReciterId,
    currentTimeSec: number,
    durationSec: number,
  ) => {
    if (currentSurah >= 114 || durationSec <= 0) return;
    const nearEnd = currentTimeSec >= durationSec * 0.82 || durationSec - currentTimeSec <= 15;
    if (!nearEnd) return;

    const nextSurah = currentSurah + 1;
    if (failedFullSurahKeysRef.current.has(`${reciterId}:${nextSurah}`)) return;
    const reqKey = `${rt.sessionSeq}:${currentSurah}:${nextSurah}:${reciterId}`;
    if (nextSurahPreloadReqRef.current === reqKey) return;
    nextSurahPreloadReqRef.current = reqKey;

    const standbySlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;
    const standbyPlayer = standbySlot === 0 ? player0 : player1;
    const mySeq = rt.sessionSeq;

    void (async () => {
      void getSurahAyahs(nextSurah).catch(() => {});
      const [cachedBundle, directUrl] = await Promise.all([
        getCachedSurahBundleAsync(reciterId, nextSurah),
        Promise.resolve(getDirectFullSurahMp3Url(reciterId, nextSurah)),
      ]);
      if (rt.sessionSeq !== mySeq || rt.activeSlot === standbySlot) return;

      const nextBundle = cachedBundle ?? (await getSurahAudioBundle(reciterId, nextSurah));
      const nextUrl = nextBundle?.url ?? directUrl;
      if (!nextUrl || rt.sessionSeq !== mySeq || rt.activeSlot === standbySlot) return;

      try {
        standbyPlayer.pause();
        standbyPlayer.replace({ uri: nextUrl });
        applyPlayerPlaybackRate(standbyPlayer, rt.playbackRate || 1);
        preloadedNextSurahRef.current = {
          slot: standbySlot,
          surah: nextSurah,
          reciterId,
          url: nextUrl,
        };
      } catch {}
    })();
  };

  const transitionToNextSurahContinuous = async (
    currentSurah: number,
    reciterId: QuranReciterId,
    playbackRate: number,
  ) => {
    const rt = rtRef.current;
    const store = useQuranAudioStore.getState();
    clearLoadWatch();

    if (currentSurah >= 114) {
      wantsToPlayRef.current = false;
      pauseAllPlayers();
      store.stopAudio();
      return;
    }

    const nextSurah = currentSurah + 1;
    const pre = preloadedNextSurahRef.current;
    if (
      pre &&
      pre.surah === nextSurah &&
      pre.reciterId === reciterId &&
      pre.slot !== rt.activeSlot &&
      !failedFullSurahKeysRef.current.has(`${reciterId}:${nextSurah}`)
    ) {
      const preSt = latestStatusRef.current[pre.slot];
      const preErr = (preSt as { error?: string | null } | undefined)?.error;
      const preState = (preSt as { playbackState?: string } | undefined)?.playbackState;
      if (!preErr && preState !== 'error' && preState !== 'failed') {
        const mySeq = ++rt.sessionSeq;
        rt.advancing = true;
        const oldSlot = rt.activeSlot;
        const oldP = oldSlot === 0 ? player0 : player1;
        const np = pre.slot === 0 ? player0 : player1;
        preloadedNextSurahRef.current = null;

        try {
          await ensureBgAudioMode(true);
          const nextAyahs = await getSurahAyahs(nextSurah);
          if (rt.sessionSeq !== mySeq || !wantsToPlayRef.current || !useQuranAudioStore.getState().isActive) {
            return;
          }
          const firstAyah = nextAyahs[0];
          if (!firstAyah) return;

          const cachedTimings = getCachedTimingsSync(reciterId, nextSurah);
          rt.surah = nextSurah;
          rt.reciterId = reciterId;
          rt.surahAyahs = nextAyahs;
          rt.bundle = {
            url: pre.url,
            timings: cachedTimings ?? [],
            isTimed: Boolean(cachedTimings && cachedTimings.length > 0),
          };
          rt.isEveryAyahFallback = false;
          rt.activeSlot = pre.slot;
          rt.loadedUrl = pre.url;
          rt.pendingSeekSec = null;
          pendingSeekInFlightRef.current = false;
          pendingSeekRatioRef.current = null;
          rt.wasPlaying = false;
          rt.hasEnteredRange = true;
          rt.lastSyncedClockSec = -1;
          rt.playSeq += 1;
          rt.playStartedAtMs = Date.now();
          lastKnownStreamTimeRef.current = { surah: nextSurah, reciterId, sec: 0 };
          setActiveSlot(pre.slot);

          // Transfer lock-screen & foreground-service ownership to np BEFORE starting np or pausing oldP.
          syncLockScreen(rt, np, firstAyah, reciterId, true);

          try {
            applyPlayerPlaybackRate(np, playbackRate);
            np.play();
          } catch {}
          try {
            oldP.pause();
          } catch {}

          const npCurSt = latestStatusRef.current[pre.slot];
          if (pre.url.startsWith('http') && !npCurSt?.isLoaded) {
            armLoadWatch(
              {
                playSeq: rt.playSeq,
                sessionSeq: mySeq,
                surah: nextSurah,
                ayah: firstAyah.ayah,
                reciterId,
                playbackRate,
                fastSingle: false,
                uri: pre.url,
                isFullSurahStream: true,
              },
              15000,
              { resumeTimeSec: 0 },
            );
          }

          store.syncHostState({
            isActive: true,
            isLoading: false,
            isPlaying: true,
            isFullSurahMode: false,
            activeAyah: firstAyah,
            currentTimeSec: 0,
            errorMsg: null,
          });

          if (!rt.bundle.isTimed) {
            void fetchSurahTimingsOnlyAsync(reciterId, nextSurah).then((timings) => {
              if (
                rt.sessionSeq === mySeq &&
                rt.surah === nextSurah &&
                rt.reciterId === reciterId &&
                timings.length > 0 &&
                rt.bundle
              ) {
                rt.bundle = { ...rt.bundle, timings, isTimed: true };
              }
            });
          }
          return;
        } finally {
          if (rt.sessionSeq === mySeq) rt.advancing = false;
        }
      }
    }

    preloadedNextSurahRef.current = null;
    await executePlay(nextSurah, 1, reciterId, playbackRate, false, false);
  };

  const executePlay = async (
    targetSurah: number,
    targetAyah: number,
    reciterId: QuranReciterId,
    playbackRate = rtRef.current.playbackRate || 1,
    fastSingle = false,
    forceSingleAyahMode = false,
  ) => {
    const rt = rtRef.current;
    rt.lockScreenFailed = false;
    lastLockKeyRef.current = '';
    clearGap();
    clearLoadWatch();
    pendingSeekInFlightRef.current = false;
    pendingSeekRatioRef.current = null;
    preloadedNextSurahRef.current = null;
    nextSurahPreloadReqRef.current = '';
    wantsToPlayRef.current = true;
    stopExternalAudioPreview();
    audioModeReadyRef.current = false;
    await ensureBgAudioMode(true);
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

      store.syncHostState({
        isActive: true,
        isLoading: true,
        isFullSurahMode: false,
        activeAyah: ayahObj,
        currentTimeSec: 0,
        errorMsg: null,
      });

      const isContinuousSurahStream =
        !forceSingleAyahMode &&
        !fastSingle &&
        store.mode === 'continuous' &&
        !failedFullSurahKeysRef.current.has(`${reciterId}:${targetSurah}`);

      // =========================================================================
      // 1) CONTINUOUS MODE: Single uninterrupted full-surah MP3 stream (001.mp3, 002.mp3, ...)
      // =========================================================================
      if (isContinuousSurahStream) {
        const cachedBundle = await getCachedSurahBundleAsync(reciterId, targetSurah);
        if (rt.sessionSeq !== mySeq) return;

        const directUrl = cachedBundle?.url ?? getDirectFullSurahMp3Url(reciterId, targetSurah);
        const devConnected = cachedBundle ? true : await getDeviceNetworkConnectedAsync();
        if (rt.sessionSeq !== mySeq) return;

        if (!cachedBundle && devConnected === false) {
          const onlineCheck = await isAudioNetOnlineAsync(true, 2200);
          if (rt.sessionSeq !== mySeq) return;
          if (!onlineCheck) {
            // If offline, check whether single-ayah offline cache/bundle exists before giving offline message
            const [hasAyahCached, hasAyahBundled] = await Promise.all([
              getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
              getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah),
            ]);
            if (rt.sessionSeq !== mySeq) return;
            if (!hasAyahCached && !hasAyahBundled) {
              wantsToPlayRef.current = false;
              pauseAllPlayers();
              store.syncHostState({
                isLoading: false,
                isPlaying: false,
                errorMsg: 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».',
              });
              return;
            }
            // Fall through to offline single-ayah playback below
            await executePlay(targetSurah, ayahObj.ayah, reciterId, playbackRate, fastSingle, true);
            return;
          }
        }

        let streamUrl = directUrl;
        let timings: AyahTimingPoint[] = cachedBundle?.timings ?? getCachedTimingsSync(reciterId, targetSurah) ?? [];

        // If reciter has no static server (e.g. Husary_Muallim) OR starting mid-surah without cached timings, fetch bundle metadata once
        if (!streamUrl || (ayahObj.ayah > 1 && timings.length === 0)) {
          const fetchedBundle = await getSurahAudioBundle(reciterId, targetSurah);
          if (rt.sessionSeq !== mySeq) return;
          if (fetchedBundle) {
            streamUrl = fetchedBundle.url;
            if (fetchedBundle.timings.length > 0) timings = fetchedBundle.timings;
          }
        }

        if (streamUrl) {
          rt.surah = targetSurah;
          rt.reciterId = reciterId;
          rt.isEveryAyahFallback = false;
          rt.bundle = {
            url: streamUrl,
            timings,
            isTimed: timings.length > 0,
          };
          rt.expectedStartSec = 0;
          rt.expectedEndSec = 99999;
          rt.hasEnteredRange = true;
          rt.playSeq += 1;
          rt.playStartedAtMs = Date.now();
          rt.wasPlaying = false;

          let seekTargetSec = 0;
          if (ayahObj.ayah > 1) {
            const tm = timings.find((t) => t.ayah === ayahObj.ayah);
            if (tm) {
              seekTargetSec = Math.max(0, tm.startSec - 0.15);
            } else {
              pendingSeekRatioRef.current = getAyahStartRatio(targetSurah, rt.surahAyahs, ayahObj.ayah);
            }
          }
          lastKnownStreamTimeRef.current = { surah: targetSurah, reciterId, sec: seekTargetSec };

          try {
            otherP.pause();
          } catch {}

          const activeSt = latestStatusRef.current[rt.activeSlot];
          const activeErr = (activeSt as { error?: string | null } | undefined)?.error;
          const canReuseLoaded =
            rt.loadedUrl === streamUrl &&
            !activeErr &&
            Boolean(activeSt?.isLoaded && (activeSt.duration ?? 0) > 0);

          if (!canReuseLoaded) {
            try {
              p.pause();
            } catch {}
            rt.loadedUrl = streamUrl;
            rt.pendingSeekSec = seekTargetSec > 0.05 ? seekTargetSec : null;
            p.replace({ uri: streamUrl });
            applyPlayerPlaybackRate(p, playbackRate);
            syncLockScreen(rt, p, ayahObj, reciterId, true);
            if (!rt.pendingSeekSec && pendingSeekRatioRef.current === null) {
              p.play();
            }
            if (streamUrl.startsWith('http')) {
              armLoadWatch(
                {
                  playSeq: rt.playSeq,
                  sessionSeq: mySeq,
                  surah: targetSurah,
                  ayah: ayahObj.ayah,
                  reciterId,
                  playbackRate,
                  fastSingle,
                  uri: streamUrl,
                  isFullSurahStream: true,
                },
                15000,
                { resumeTimeSec: seekTargetSec },
              );
            }
          } else {
            const resolvedSeek =
              seekTargetSec > 0.05
                ? seekTargetSec
                : pendingSeekRatioRef.current !== null && activeSt.duration > 0
                  ? pendingSeekRatioRef.current * activeSt.duration
                  : 0;
            pendingSeekRatioRef.current = null;
            rt.pendingSeekSec = null;
            await p.seekTo(resolvedSeek);
            if (rt.sessionSeq === mySeq) {
              rt.playStartedAtMs = Date.now();
              applyPlayerPlaybackRate(p, playbackRate);
              syncLockScreen(rt, p, ayahObj, reciterId, true);
              p.play();
            }
          }

          store.syncHostState({
            isActive: true,
            isLoading: false,
            isFullSurahMode: false,
            activeAyah: ayahObj,
            currentTimeSec: seekTargetSec,
            errorMsg: null,
          });

          // Non-blocking background timings fetch when starting at Ayah 1
          if (timings.length === 0) {
            void fetchSurahTimingsOnlyAsync(reciterId, targetSurah).then((bgTimings) => {
              if (
                rt.sessionSeq === mySeq &&
                rt.surah === targetSurah &&
                rt.reciterId === reciterId &&
                bgTimings.length > 0 &&
                rt.bundle &&
                !rt.isEveryAyahFallback
              ) {
                rt.bundle = { ...rt.bundle, timings: bgTimings, isTimed: true };
              }
            });
          }
          return;
        }
      }

      // =========================================================================
      // 2) SINGLE AYAH / HIFZ LOOP / EMERGENCY FALLBACK MODE
      // =========================================================================
      const [cachedUri, bundledUri] = await Promise.all([
        getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
        getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah),
      ]);
      if (rt.sessionSeq !== mySeq) return;

      const remoteUri = getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);
      const uri = cachedUri ?? remoteUri ?? bundledUri;

      if (!uri || rt.sessionSeq !== mySeq) {
        if (rt.sessionSeq === mySeq) {
          wantsToPlayRef.current = false;
          pauseAllPlayers();
          store.syncHostState({
            isLoading: false,
            isPlaying: false,
            errorMsg: 'تعذر جلب التلاوة.',
          });
        }
        return;
      }

      if (!cachedUri && uri.startsWith('http')) {
        void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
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
      rt.loadedUrl = uri;

      try {
        otherP.pause();
      } catch {}
      p.replace({ uri });
      applyPlayerPlaybackRate(p, playbackRate);
      rt.playStartedAtMs = Date.now();
      syncLockScreen(rt, p, ayahObj, reciterId, true);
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
            isFullSurahStream: false,
          },
          10000,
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

      const latestStore = useQuranAudioStore.getState();
      const nextObj = getStandbyTargetAyah(rt.surahAyahs, ayahObj.ayah, latestStore);
      if (nextObj) {
        triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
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
    pendingSeekRatioRef.current = null;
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

      // In continuous full-surah streaming within the same surah, seek smoothly inside the SAME file without replacing!
      if (
        latestStore.mode === 'continuous' &&
        !rt.isEveryAyahFallback &&
        rt.bundle &&
        nb.surah === rt.surah &&
        rt.loadedUrl === rt.bundle.url
      ) {
        const curSt = latestStatusRef.current[curSlot];
        const tm = rt.bundle.isTimed ? rt.bundle.timings.find((t) => t.ayah === nb.ayah) : undefined;
        let targetSec = 0;
        if (tm) {
          targetSec = nb.ayah === 1 ? 0 : Math.max(0, tm.startSec - 0.15);
        } else if (curSt?.isLoaded && curSt.duration > 0) {
          targetSec = getAyahStartRatio(nb.surah, rt.surahAyahs, nb.ayah) * curSt.duration;
        }
        rt.wasPlaying = true;
        rt.hasEnteredRange = true;
        rt.playSeq += 1;
        rt.playStartedAtMs = Date.now();
        rt.pendingSeekSec = null;
        rt.lastSyncedClockSec = -1;
        lastKnownStreamTimeRef.current = { surah: nb.surah, reciterId: latestStore.reciterId, sec: targetSec };
        st.syncHostState({ activeAyah: nb, isLoading: false, isPlaying: true, currentTimeSec: targetSec, errorMsg: null });
        syncLockScreen(rt, p, nb, latestStore.reciterId);
        await p.seekTo(targetSec);
        if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
          rt.playStartedAtMs = Date.now();
          try {
            applyPlayerPlaybackRate(p, rt.playbackRate || 1);
            p.play();
          } catch {}
        }
        return;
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
      lastLockKeyRef.current = '';
      clearLoadWatch();
      pendingSeekInFlightRef.current = false;
      pendingSeekRatioRef.current = null;
      preloadedNextSurahRef.current = null;
      nextSurahPreloadReqRef.current = '';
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
      pendingSeekRatioRef.current = null;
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
      rt.lockScreenFailed = false;
      wantsToPlayRef.current = true;
      audioModeReadyRef.current = false;
      void ensureBgAudioMode(true);
      const curSt = latestStatusRef.current[rt.activeSlot];
      const stErr = (curSt as { error?: string | null } | undefined)?.error;
      if (!rt.loadedUrl || stErr || (!curSt?.isLoaded && !curSt?.isBuffering)) {
        const stStore = useQuranAudioStore.getState();
        const a = stStore.activeAyah;
        if (a) void executePlay(a.surah, a.ayah, stStore.reciterId, rt.playbackRate || 1);
        return;
      }
      const curStore = useQuranAudioStore.getState();
      if (curStore.activeAyah) {
        syncLockScreen(rt, curP, curStore.activeAyah, curStore.reciterId, true);
      }
      rt.playStartedAtMs = Date.now();
      try {
        applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
        curP.play();
      } catch {}
      return;
    }

    if (command.action === 'skip' && command.skipDelta) {
      void executeSkip(command.skipDelta);
      return;
    }

    if (command.action === 'play' && command.surah && command.ayah) {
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
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.4 && st.currentTime >= st.duration - 0.25;

    // 1) Load watchdog & mid-stream network recovery
    const lm = loadMetaRef.current;
    if (lm && lm.playSeq === rt.playSeq && lm.sessionSeq === rt.sessionSeq && !lm.handledFail) {
      if (stError || stState === 'error' || stState === 'failed') {
        void handleLoadFailureAsync(lm);
        return;
      }
      if (st.isLoaded && (st.playing || st.duration > 0)) {
        lm.didLoad = true;
        clearLoadWatch();
        if (lm.uri.startsWith('http')) markAudioNetOnline();
      }
    } else if ((stError || stState === 'error' || stState === 'failed') && wantsToPlayRef.current && state.activeAyah && rt.loadedUrl) {
      const resumeSec =
        lastKnownStreamTimeRef.current.surah === state.activeAyah.surah &&
        lastKnownStreamTimeRef.current.reciterId === state.reciterId
          ? lastKnownStreamTimeRef.current.sec
          : 0;
      void handleLoadFailureAsync({
        playSeq: rt.playSeq,
        sessionSeq: rt.sessionSeq,
        surah: state.activeAyah.surah,
        ayah: state.activeAyah.ayah,
        reciterId: state.reciterId,
        playbackRate: rt.playbackRate || 1,
        fastSingle: state.mode === 'single_ayah',
        uri: rt.loadedUrl,
        isFullSurahStream: !rt.isEveryAyahFallback,
        didLoad: false,
        handledFail: false,
        extendedOnce: false,
        attemptCount: 0,
        resumeTimeSec: resumeSec,
      });
      return;
    }

    // 2) Execute initial one-time seek when starting mid-surah (never between ayahs!)
    if (rt.pendingSeekSec !== null || pendingSeekRatioRef.current !== null) {
      if (st.isLoaded && st.duration > 0 && !pendingSeekInFlightRef.current) {
        const targetSec =
          rt.pendingSeekSec !== null
            ? rt.pendingSeekSec
            : Math.max(0, (pendingSeekRatioRef.current ?? 0) * st.duration);
        pendingSeekInFlightRef.current = true;
        const mySeq = rt.sessionSeq;
        const myPlaySeq = rt.playSeq;
        void activeP
          .seekTo(targetSec)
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
            pendingSeekRatioRef.current = null;
            rt.playStartedAtMs = Date.now();
            applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
            const curStore = useQuranAudioStore.getState();
            if (curStore.activeAyah) {
              syncLockScreen(rt, activeP, curStore.activeAyah, curStore.reciterId, !rt.lockScreenOn);
            }
            try {
              activeP.play();
            } catch {}
          })
          .catch(() => {
            pendingSeekInFlightRef.current = false;
            if (rt.sessionSeq === mySeq && rt.playSeq === myPlaySeq) {
              rt.pendingSeekSec = null;
              pendingSeekRatioRef.current = null;
            }
          });
      }
      return;
    }

    // 3) Sync playback clock & track position for seamless mid-stream recovery
    if (st.isLoaded) {
      const nextTime = Math.max(0, st.currentTime || 0);
      const nextDur = Math.max(0, st.duration || 0);
      if (!rt.isEveryAyahFallback && state.activeAyah && nextTime > 0) {
        lastKnownStreamTimeRef.current = {
          surah: state.activeAyah.surah,
          reciterId: state.reciterId,
          sec: nextTime,
        };
      }
      const wholeSec = Math.floor(nextTime);
      const wholeDur = Math.floor(nextDur);
      if (wholeSec !== rt.lastSyncedClockSec || wholeDur !== Math.floor(state.durationSec || 0)) {
        rt.lastSyncedClockSec = wholeSec;
        state.syncHostState({ currentTimeSec: nextTime, durationSec: nextDur });
      }
    }

    if (st.playing && st.isLoaded) {
      if (rateAppliedPlaySeqRef.current !== rt.playSeq) {
        rateAppliedPlaySeqRef.current = rt.playSeq;
        applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
      }
      if (state.activeAyah) {
        syncLockScreen(rt, activeP, state.activeAyah, state.reciterId);
      }
    }

    // 4) Un-stick player if replace()/seekTo() + play() loaded paused
    if (
      wantsToPlayRef.current &&
      !rt.wasPlaying &&
      st.isLoaded &&
      !st.playing &&
      !st.isBuffering &&
      !didFinish &&
      !atTrueEnd &&
      Date.now() - rt.playStartedAtMs > 200 &&
      autoPlayRetrySeqRef.current !== rt.playSeq
    ) {
      autoPlayRetrySeqRef.current = rt.playSeq;
      try {
        if (state.activeAyah) {
          syncLockScreen(rt, activeP, state.activeAyah, state.reciterId, !rt.lockScreenOn);
        }
        applyPlayerPlaybackRate(activeP, rt.playbackRate || 1);
        activeP.play();
      } catch {}
    }

    if (!didFinish && !atTrueEnd && (st.isLoaded || st.playing)) {
      freshTrackSeqRef.current = rt.playSeq;
    }

    if (Date.now() - rt.playStartedAtMs < 140) return;

    // 5) Sync Play/Pause toggled via Lock Screen controls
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
      wantsToPlayRef.current = false;
      state.syncHostState({ isPlaying: false });
    }

    // 6) CONTINUOUS FULL-SURAH SINGLE-FILE STREAMING:
    //    NEVER pause, seek, or replace between ayahs inside the surah!
    //    Only update visual activeAyah highlight + lock screen, and advance when surah completes.
    if (state.mode === 'continuous' && !rt.isEveryAyahFallback && rt.bundle) {
      if (st.playing) {
        rt.wasPlaying = true;
        if (st.duration > 0) {
          const visualAyah = resolveContinuousVisualAyah(
            rt.surah,
            rt.surahAyahs,
            rt.bundle.timings,
            rt.bundle.isTimed,
            st.currentTime,
            st.duration,
          );
          if (visualAyah && state.activeAyah?.ayah !== visualAyah.ayah) {
            state.syncHostState({ activeAyah: visualAyah });
            syncLockScreen(rt, activeP, visualAyah, state.reciterId);
          }
          preloadNextSurahForContinuous(rt, rt.surah, state.reciterId, st.currentTime, st.duration);
        }
      }

      if (
        wantsToPlayRef.current &&
        rt.wasPlaying &&
        st.duration > 0.4 &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.completedPlaySeq = rt.playSeq;
        rt.wasPlaying = false;
        void transitionToNextSurahContinuous(rt.surah, state.reciterId, rt.playbackRate || 1);
      }
      return;
    }

    // 7) Single-ayah / Hifz loop / emergency single-ayah fallback completion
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
      wantsToPlayRef.current = true;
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
      !rt.advancing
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

    if (!state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null || pendingSeekRatioRef.current !== null) {
      return;
    }

    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd =
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.4 && st.currentTime >= st.duration - 0.25;

    if (Date.now() - rt.playStartedAtMs < 140) return;

    if (state.mode === 'continuous' && !rt.isEveryAyahFallback && rt.bundle) {
      if (st.playing) {
        rt.wasPlaying = true;
      }
      if (
        wantsToPlayRef.current &&
        rt.wasPlaying &&
        st.duration > 0.4 &&
        freshTrackSeqRef.current === rt.playSeq &&
        (didFinish || atTrueEnd) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        rt.completedPlaySeq = rt.playSeq;
        rt.wasPlaying = false;
        void transitionToNextSurahContinuous(rt.surah, state.reciterId, rt.playbackRate || 1);
      }
      return;
    }

    if (rt.isEveryAyahFallback) {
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