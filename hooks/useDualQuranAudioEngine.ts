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
import { getEveryAyahUrl, getReciterMeta, getSurahAudioBundle } from '@/lib/quranAudioTimings';
import { getAyahNeighbor, getSurahAyahs } from '@/lib/quranDb';
import { getWirdPlanStateAsync } from '@/lib/quranPlannerDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

interface AudioNetworkPolicy {
  allowPrefetch: boolean;
  wifiOnlyBlocked: boolean;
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
    // Direct streaming is always permitted unless the user explicitly enabled wifiOnlyAudio.
    if (plan?.wifiOnlyAudio !== true) {
      return { allowPrefetch: true, wifiOnlyBlocked: false };
    }
    const wifiState = await isOnWifiOrUnmeteredAsync();
    if (wifiState === false) {
      return { allowPrefetch: false, wifiOnlyBlocked: true };
    }
    return { allowPrefetch: true, wifiOnlyBlocked: false };
  } catch {
    return { allowPrefetch: true, wifiOnlyBlocked: false };
  }
}

function getStandbyTargetAyah(
  surahAyahs: EngineRuntime['surahAyahs'],
  curAyahNum: number,
  state: ReturnType<typeof useQuranAudioStore.getState>,
) {
  if (state.mode === 'single_ayah') return undefined;
  if (state.mode === 'hifz_loop' && state.loopStartAyah !== null && state.loopEndAyah !== null) {
    if (curAyahNum >= state.loopEndAyah && state.repeatDone + 1 < state.repeatTarget) {
      return surahAyahs.find((a) => a.ayah === state.loopStartAyah);
    }
    return surahAyahs.find((a) => a.ayah === curAyahNum + 1);
  }
  return surahAyahs.find((a) => a.ayah === curAyahNum + 1);
}

export function useDualQuranAudioEngine() {
  const player0 = useAudioPlayer(null, { updateInterval: 50, keepAudioSessionActive: true, preferredForwardBufferDuration: 25 });
  const player1 = useAudioPlayer(null, { updateInterval: 50, keepAudioSessionActive: true, preferredForwardBufferDuration: 25 });
  const status0 = useAudioPlayerStatus(player0);
  const status1 = useAudioPlayerStatus(player1);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const command = useQuranAudioStore((s) => s.command);

  const onStatusEventRef = useRef<(slot: 0 | 1, st: AudioStatus) => void>(() => {});
  const latestStatusRef = useRef<{ 0: AudioStatus; 1: AudioStatus }>({ 0: status0, 1: status1 });
  latestStatusRef.current = { 0: status0, 1: status1 };

  const rateAppliedPlaySeqRef = useRef<number>(-1);
  const standbyAppliedRateKeyRef = useRef<string>('');
  const standbyRequestedSeqRef = useRef<number>(-1);
  const freshTrackSeqRef = useRef<number>(-1);
  const autoPlayRetrySeqRef = useRef<number>(-1);
  const wantsToPlayRef = useRef<boolean>(false);
  const lastLockKeyRef = useRef<string>('');
  const warmedNextSurahRef = useRef<string>('');
  const basmalahNextRef = useRef<PendingBasmalahState | null>(null);
  const loadMetaRef = useRef<LoadWatchMeta | null>(null);
  const loadWatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const ensureBgAudioMode = () =>
    Platform.OS === 'web'
      ? Promise.resolve()
      : setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMixPersistent' }).catch(() =>
          setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() =>
            setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {}),
          ),
        );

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
    loadMetaRef.current = null;
  };

  const syncLockScreen = (rt: EngineRuntime, player: typeof player0, ayah: QuranAyahRecord, reciterId: QuranReciterId) => {
    const key = `${player.id}:${ayah.surah}:${ayah.ayah}:${reciterId}`;
    if (lastLockKeyRef.current === key && rt.lockScreenOn && !rt.lockScreenFailed) return;
    updateAudioLockScreen(rt, player, ayah, reciterId);
    if (rt.lockScreenOn && !rt.lockScreenFailed) {
      lastLockKeyRef.current = key;
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web') {
      if (Platform.OS === 'android') LogBox.ignoreLogs(['Failed to activate lock screen', 'Failed to start the expo-audio']);
      void ensureBgAudioMode();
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
          void ensureBgAudioMode();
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

  const handleLoadFailureAsync = async (meta: LoadWatchMeta) => {
    const rt = rtRef.current;
    if (meta.handledFail || meta.didLoad || rt.sessionSeq !== meta.sessionSeq || rt.playSeq !== meta.playSeq) return;
    meta.handledFail = true;
    clearLoadWatch();

    const store = useQuranAudioStore.getState();
    if (!store.isActive || !wantsToPlayRef.current) return;

    // 1) If a full-surah stream bundle failed to load, seamlessly fall back to EveryAyah direct/offline mode.
    if (meta.isBundle) {
      rt.bundle = null;
      await executePlay(meta.surah, meta.ayah, meta.reciterId, meta.playbackRate, meta.fastSingle, true);
      return;
    }

    // 2) If Basmalah stream failed while Ayah 1 is queued, proceed directly to Ayah 1.
    if (meta.isBasmalah && basmalahNextRef.current && basmalahNextRef.current.surah === meta.surah) {
      completeBasmalahTransition(rt.activeSlot);
      return;
    }

    // 3) Last-resort check for bundled offline asset before surfacing an error.
    const bundledFallback = await getBundledOfflineAyahUriAsync(meta.surah, meta.ayah);
    if (bundledFallback && rt.sessionSeq === meta.sessionSeq && bundledFallback !== meta.uri) {
      const p = rt.activeSlot === 0 ? player0 : player1;
      rt.loadedUrl = bundledFallback;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      rt.playSeq += 1;
      rt.playStartedAtMs = Date.now();
      p.replace({ uri: bundledFallback });
      applyPlayerPlaybackRate(p, meta.playbackRate);
      p.play();
      return;
    }

    const onlineNow = await isAudioNetOnlineAsync(true);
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

  const armLoadWatch = (meta: Omit<LoadWatchMeta, 'didLoad' | 'handledFail'>, timeoutMs: number) => {
    clearLoadWatch();
    const entry: LoadWatchMeta = { ...meta, didLoad: false, handledFail: false };
    loadMetaRef.current = entry;
    loadWatchTimerRef.current = setTimeout(() => {
      void handleLoadFailureAsync(entry);
    }, timeoutMs);
  };

  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    const rt = rtRef.current;
    standbyRequestedSeqRef.current = rt.playSeq;
    standbyAppliedRateKeyRef.current = '';

    void (async () => {
      const policy = await getAudioNetworkPolicyAsync();
      if (rt.sessionSeq !== seq) return;
      await prepareStandbyAyah({
        rt,
        sessionSeq: seq,
        standbySlot: slot,
        standbyPlayer: slot === 0 ? player0 : player1,
        surah,
        nextAyah,
        reciterId,
        allowPrefetch: policy.allowPrefetch && !policy.wifiOnlyBlocked,
        allowRemoteStream: !policy.wifiOnlyBlocked,
      });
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
    rt.lastSyncedClockSec = -1;
    rt.activeSlot = otherSlot;
    rt.loadedUrl = pending.nextUri;
    rt.playSeq += 1;
    rt.playStartedAtMs = Date.now();
    rateAppliedPlaySeqRef.current = -1;
    standbyAppliedRateKeyRef.current = '';
    standbyRequestedSeqRef.current = -1;
    setActiveSlot(otherSlot);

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

    try {
      applyPlayerPlaybackRate(np, rt.playbackRate || 1);
      np.play();
    } catch {}

    setTimeout(() => {
      if (rt.sessionSeq === mySeq && rt.activeSlot !== curSlot) {
        try {
          oldP.pause();
        } catch {}
      }
    }, 35);

    if (ayahObj) syncLockScreen(rt, np, ayahObj, pending.reciterId);

    const standbySt = latestStatusRef.current[otherSlot];
    if (pending.nextUri.startsWith('http') && !(standbySt?.isLoaded && (standbySt.duration ?? 0) > 0)) {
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
    } else if (
      latestStore.mode === 'continuous' &&
      pending.surah < 114 &&
      !rt.surahAyahs.some((a) => a.ayah === pending.ayah + 1)
    ) {
      void getAudioNetworkPolicyAsync().then((pol) => {
        if (pol.allowPrefetch && !pol.wifiOnlyBlocked && rt.sessionSeq === mySeq) {
          void prefetchAyahAudioAsync(pending.reciterId, 1, 1).catch(() => {});
          void prefetchAyahAudioAsync(pending.reciterId, pending.surah + 1, 1).catch(() => {});
        }
      });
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

    // Warm up next surah metadata/bundle once the final ayah of the current surah is playing.
    const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
    const warmKey = `${rt.surah}:${state.reciterId}`;
    if (hit && hit.ayah >= lastAyahNum && rt.surah < 114 && warmedNextSurahRef.current !== warmKey) {
      warmedNextSurahRef.current = warmKey;
      const nextSurah = rt.surah + 1;
      void getSurahAyahs(nextSurah).catch(() => {});
      void getAudioNetworkPolicyAsync().then((pol) => {
        if (pol.allowPrefetch && !pol.wifiOnlyBlocked) {
          void getSurahAudioBundle(state.reciterId, nextSurah).catch(() => {});
        }
      });
    }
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
    basmalahNextRef.current = null;
    wantsToPlayRef.current = true;
    stopExternalAudioPreview();
    await ensureBgAudioMode();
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
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) rt.surahAyahs = await getSurahAyahs(targetSurah);
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) {
        wantsToPlayRef.current = false;
        store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تحميل الآية.' });
        return;
      }

      // Immediately sync activeAyah so Mushaf flips to the new surah/page right away on surah transitions.
      store.syncHostState({
        isActive: true,
        isLoading: true,
        isFullSurahMode: false,
        activeAyah: ayahObj,
        currentTimeSec: 0,
        errorMsg: null,
      });

      const meta = getReciterMeta(reciterId);
      const [cachedUri, cachedBundle, policy] = await Promise.all([
        getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
        skipBundle ? Promise.resolve(null) : getCachedSurahBundleAsync(reciterId, targetSurah),
        getAudioNetworkPolicyAsync(),
      ]);
      if (rt.sessionSeq !== mySeq) return;

      const hasSurahStream = Boolean(meta.qcomId || (meta.mp3QuranReadId && meta.mp3QuranServer));
      const devConnected = cachedUri || cachedBundle ? true : await getDeviceNetworkConnectedAsync();
      if (rt.sessionSeq !== mySeq) return;

      const netOk =
        cachedUri || cachedBundle
          ? true
          : devConnected === false
            ? false
            : await isAudioNetOnlineAsync();
      if (rt.sessionSeq !== mySeq) return;

      // Use cached bundle if present, or stream full-surah bundle when online and not blocked by manual wifiOnlyAudio.
      const preferBundle =
        !skipBundle &&
        (Boolean(cachedBundle) ||
          (!cachedUri &&
            !fastSingle &&
            store.mode === 'continuous' &&
            netOk &&
            hasSurahStream &&
            !policy.wifiOnlyBlocked));

      if (preferBundle) {
        try {
          if (cachedBundle) rt.bundle = cachedBundle;
          else if (rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle) {
            rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
          }
        } catch {
          rt.bundle = null;
        }
        if (rt.sessionSeq !== mySeq) return;
        const tm = rt.bundle?.isTimed ? rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) : undefined;
        if (rt.bundle?.isTimed && tm) {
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
          if (rt.loadedUrl !== rt.bundle.url) {
            try {
              p.pause();
            } catch {}
            rt.loadedUrl = rt.bundle.url;
            rt.pendingSeekSec = seekTarget > 0.05 ? seekTarget : null;
            p.replace({ uri: rt.bundle.url });
            if (!rt.pendingSeekSec) {
              applyPlayerPlaybackRate(p, playbackRate);
              p.play();
            }
            if (rt.bundle.url.startsWith('http')) {
              armLoadWatch(
                {
                  playSeq: rt.playSeq,
                  sessionSeq: mySeq,
                  surah: targetSurah,
                  ayah: ayahObj.ayah,
                  reciterId,
                  playbackRate,
                  fastSingle,
                  uri: rt.bundle.url,
                  isBundle: true,
                  isBasmalah: false,
                },
                9500,
              );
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
          return;
        }
      }

      const bundledUri = !cachedUri ? await getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah) : null;
      if (rt.sessionSeq !== mySeq) return;

      const remoteUri = getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);

      // Only block upfront if there is no local cache/bundle AND OS explicitly confirms offline or user enabled wifiOnlyAudio on cellular.
      if (!cachedUri && !bundledUri && devConnected === false) {
        wantsToPlayRef.current = false;
        pauseAllPlayers();
        store.syncHostState({
          isLoading: false,
          isPlaying: false,
          errorMsg: 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».',
        });
        return;
      }

      if (!cachedUri && !bundledUri && policy.wifiOnlyBlocked) {
        wantsToPlayRef.current = false;
        pauseAllPlayers();
        store.syncHostState({
          isLoading: false,
          isPlaying: false,
          errorMsg: 'وضع التشغيل عبر الواي فاي فقط مفعّل — اتصل بالواي فاي أو أوقف الخيار من إعدادات الورد.',
        });
        return;
      }

      // Attempt direct streaming from EveryAyah whenever OS isn't disconnected, even if the probe had a transient glitch.
      const uri =
        cachedUri ??
        (netOk
          ? (remoteUri ?? bundledUri)
          : (bundledUri ?? (devConnected !== false ? remoteUri : null)));

      if (!uri || rt.sessionSeq !== mySeq) {
        if (rt.sessionSeq === mySeq) {
          wantsToPlayRef.current = false;
          pauseAllPlayers();
          store.syncHostState({
            isLoading: false,
            isPlaying: false,
            errorMsg:
              devConnected === false || !netOk
                ? 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».'
                : 'تعذر جلب التلاوة.',
          });
        }
        return;
      }

      if (!cachedUri && uri.startsWith('http') && policy.allowPrefetch && !policy.wifiOnlyBlocked) {
        void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
      }

      // In continuous mode, prepend Basmalah before Ayah 1 for Surahs 2..114 except Surah 9 (At-Tawbah).
      const shouldPlayBasmalah =
        store.mode === 'continuous' && !fastSingle && targetSurah !== 1 && targetSurah !== 9 && ayahObj.ayah === 1;

      let basmalahUri: string | null = null;
      if (shouldPlayBasmalah) {
        const cachedBas = await getCachedAyahAudioUriAsync(reciterId, 1, 1);
        if (rt.sessionSeq !== mySeq) return;
        const remoteBas =
          devConnected !== false && !policy.wifiOnlyBlocked ? getEveryAyahUrl(reciterId, 1, 1) : null;
        const bundledBas = !cachedBas ? await getBundledOfflineAyahUriAsync(1, 1) : null;
        if (rt.sessionSeq !== mySeq) return;

        basmalahUri =
          cachedBas ??
          (netOk
            ? (remoteBas ?? bundledBas)
            : (bundledBas ?? (devConnected !== false ? remoteBas : null)));

        if (!cachedBas && basmalahUri?.startsWith('http') && policy.allowPrefetch && !policy.wifiOnlyBlocked) {
          void prefetchAyahAudioAsync(reciterId, 1, 1).catch(() => {});
        }
      }

      rt.surah = targetSurah;
      rt.reciterId = reciterId;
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
            netOk ? 9000 : 4500,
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

        if (policy.allowPrefetch && !policy.wifiOnlyBlocked) {
          const nextObj = getStandbyTargetAyah(rt.surahAyahs, ayahObj.ayah, useQuranAudioStore.getState());
          if (nextObj) void prefetchAyahAudioAsync(reciterId, targetSurah, nextObj.ayah).catch(() => {});
        }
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
          netOk ? 9000 : 4500,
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
      } else if (
        policy.allowPrefetch &&
        !policy.wifiOnlyBlocked &&
        latestStore.mode === 'continuous' &&
        targetSurah < 114 &&
        !rt.surahAyahs.some((a) => a.ayah === ayahObj.ayah + 1)
      ) {
        void prefetchAyahAudioAsync(reciterId, 1, 1).catch(() => {});
        void prefetchAyahAudioAsync(reciterId, targetSurah + 1, 1).catch(() => {});
        void prefetchAyahAudioAsync(reciterId, targetSurah + 1, 2).catch(() => {});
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
        st.syncHostState({
          activeAyah: nb,
          isLoading: false,
          isPlaying: true,
          currentTimeSec: 0,
          errorMsg: null,
          ...hifzPatch,
        });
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
        syncLockScreen(rt, np, nb, latestStore.reciterId);

        const afterSyncStore = useQuranAudioStore.getState();
        const aft = getStandbyTargetAyah(rt.surahAyahs, nb.ayah, afterSyncStore);
        if (aft) {
          triggerStandby(mySeq, curSlot, nb.surah, aft.ayah, afterSyncStore.reciterId);
        } else if (
          afterSyncStore.mode === 'continuous' &&
          nb.surah < 114 &&
          !rt.surahAyahs.some((a) => a.ayah === nb.ayah + 1)
        ) {
          const policy = await getAudioNetworkPolicyAsync();
          if (policy.allowPrefetch && !policy.wifiOnlyBlocked && rt.sessionSeq === mySeq) {
            void prefetchAyahAudioAsync(afterSyncStore.reciterId, 1, 1).catch(() => {});
            void prefetchAyahAudioAsync(afterSyncStore.reciterId, nb.surah + 1, 1).catch(() => {});
          }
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
      basmalahNextRef.current = null;
      lastLockKeyRef.current = '';
      clearLoadWatch();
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
      void ensureBgAudioMode();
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
    if (slot !== rt.activeSlot || !state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null) return;

    const activeP = slot === 0 ? player0 : player1;
    const stError = (st as { error?: string | null }).error;
    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd =
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.25;

    // Clear load watchdog & mark internet healthy once the active remote track loads or starts playing.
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
    }

    // Keep clock synchronized directly from native events even when screen is locked.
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

    if (st.playing && st.isLoaded && state.activeAyah) {
      syncLockScreen(rt, activeP, state.activeAyah, state.reciterId);
    }

    if (!didFinish && !atTrueEnd && (st.isLoaded || st.playing)) {
      freshTrackSeqRef.current = rt.playSeq;
    }

    if (Date.now() - rt.playStartedAtMs < 140) return;

    // Sync Play/Pause toggled via Lock Screen controls directly in the background.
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

    // Handle Basmalah completion before Ayah 1 in EveryAyah/offline-single-ayah continuous mode.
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
        completeBasmalahTransition(slot);
      }
      return;
    }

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
      if (
        rt.hasEnteredRange &&
        rt.wasPlaying &&
        st.duration > 0 &&
        (didFinish || atTrueEnd || st.currentTime >= Math.min(st.duration - 0.02, endSec + 0.02)) &&
        rt.completedPlaySeq !== rt.playSeq
      ) {
        processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
      }
      return;
    }

    if (!rt.bundle || !rt.bundle.isTimed || rt.isEveryAyahFallback) {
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
        processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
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

    if (state.isActive && !rt.isPausedForGap && st.playing !== state.isPlaying && (st.playing || !st.isLoaded || st.isBuffering)) {
      state.syncHostState({ isPlaying: st.playing });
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

    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;

    if (rt.pendingSeekSec !== null && st.isLoaded && st.duration > 0) {
      const sec = rt.pendingSeekSec;
      const mySeq = rt.sessionSeq;
      rt.pendingSeekSec = null;
      void curP.seekTo(sec).then(() => {
        if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
          rt.playStartedAtMs = Date.now();
          applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
          curP.play();
        }
      });
      return;
    }

    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd =
      st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.25;

    // Guard against expo-audio replace() + play() startup race where player loads paused at t=0.
    if (
      wantsToPlayRef.current &&
      !rt.wasPlaying &&
      st.isLoaded &&
      !st.playing &&
      !st.isBuffering &&
      !didFinish &&
      !atTrueEnd &&
      st.currentTime < 0.25 &&
      Date.now() - rt.playStartedAtMs > 250 &&
      Date.now() - rt.playStartedAtMs < 2500 &&
      autoPlayRetrySeqRef.current !== rt.playSeq
    ) {
      autoPlayRetrySeqRef.current = rt.playSeq;
      try {
        applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
        curP.play();
      } catch {}
    }

    if (Date.now() - rt.playStartedAtMs < 140) return;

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
        processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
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
        processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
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