import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { LogBox, NativeModules, Platform } from 'react-native';
import { processAyahCompletion } from '@/lib/quranAudioCompletion';
import { getCachedAyahAudioUriAsync, getCachedSurahBundleAsync, prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getBundledOfflineAyahUriAsync } from '@/lib/quranOfflineAssets';
import { applyPlayerPlaybackRate, clearAudioLockScreen, isAudioNetOnlineAsync, prepareStandbyAyah, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { getEveryAyahUrl, getReciterMeta, getSurahAudioBundle } from '@/lib/quranAudioTimings';
import { getAyahNeighbor, getSurahAyahs } from '@/lib/quranDb';
import { getWirdPlanStateAsync } from '@/lib/quranPlannerDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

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

async function isAudioPrefetchAllowedAsync(): Promise<boolean> {
  try {
    const plan = await getWirdPlanStateAsync();
    if (!plan.wifiOnlyAudio) return true;
    const wifiState = await isOnWifiOrUnmeteredAsync();
    return wifiState !== false;
  } catch {
    return false;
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
  const rateAppliedPlaySeqRef = useRef<number>(-1);
  const standbyAppliedRateKeyRef = useRef<string>('');
  const standbyRequestedSeqRef = useRef<number>(-1);

  const rtRef = useRef<EngineRuntime>({
    sessionSeq: 0, activeSlot: 0, surah: 0, reciterId: 'Alafasy_128kbps', surahAyahs: [], bundle: null,
    isEveryAyahFallback: false, loadedUrl: null, pendingSeekSec: null, expectedStartSec: 0, expectedEndSec: 99999,
    hasEnteredRange: false, lastCompletionMs: 0, playSeq: 0, completedPlaySeq: -1, playStartedAtMs: 0, wasPlaying: false, advancing: false, isPausedForGap: false,
    playbackRate: 1, lockScreenOn: false, lockScreenFailed: false, lastNonce: 0, lastSyncedClockSec: -1, gapTimer: null, preloaded: null,
  });

  useEffect(() => {
    if (Platform.OS !== 'web') {
      if (Platform.OS === 'android') LogBox.ignoreLogs(['Failed to activate lock screen', 'Failed to start the expo-audio']);
      void ensureBgAudioMode();
    }
    const s0 = player0.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(0, st));
    const s1 = player1.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(1, st));
    return () => {
      s0.remove();
      s1.remove();
      clearGap();
      clearAudioLockScreen(rtRef.current, player0);
      clearAudioLockScreen(rtRef.current, player1);
      try { player0.pause(); } catch {}
      try { player1.pause(); } catch {}
    };
  }, []);

  const ensureBgAudioMode = () =>
    Platform.OS === 'web'
      ? Promise.resolve()
      : setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMixPersistent' }).catch(() =>
          setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {}),
        );

  const pauseAllPlayers = () => {
    try { player0.pause(); } catch {}
    try { player1.pause(); } catch {}
  };

  const clearGap = () => {
    if (rtRef.current.gapTimer) {
      clearTimeout(rtRef.current.gapTimer);
      rtRef.current.gapTimer = null;
    }
    rtRef.current.isPausedForGap = false;
  };

  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    const rt = rtRef.current;
    standbyRequestedSeqRef.current = rt.playSeq;
    standbyAppliedRateKeyRef.current = '';

    void (async () => {
      const allowPrefetch = await isAudioPrefetchAllowedAsync();
      if (rt.sessionSeq !== seq) return;
      if (allowPrefetch) {
        void prefetchAyahAudioAsync(reciterId, surah, nextAyah).catch(() => {});
        const afterNext = rt.surah === surah ? rt.surahAyahs.find((a) => a.ayah === nextAyah + 1) : undefined;
        if (afterNext) void prefetchAyahAudioAsync(reciterId, surah, afterNext.ayah).catch(() => {});
      }
      await prepareStandbyAyah({
        rt,
        sessionSeq: seq,
        standbySlot: slot,
        standbyPlayer: slot === 0 ? player0 : player1,
        surah,
        nextAyah,
        reciterId,
      });
    })();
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
        updateAudioLockScreen(rt, player, nextObj, state.reciterId);
      }
    }
  };

  const executePlay = async (
    targetSurah: number,
    targetAyah: number,
    reciterId: QuranReciterId,
    playbackRate = rtRef.current.playbackRate || 1,
    fastSingle = false,
  ) => {
    const rt = rtRef.current;
    rt.lockScreenFailed = false;
    clearGap();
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

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) rt.surahAyahs = await getSurahAyahs(targetSurah);
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) {
        store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' });
        return;
      }

      const meta = getReciterMeta(reciterId);
      const [cachedUri, cachedBundle, allowPrefetch] = await Promise.all([
        getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
        getCachedSurahBundleAsync(reciterId, targetSurah),
        isAudioPrefetchAllowedAsync(),
      ]);
      if (rt.sessionSeq !== mySeq) return;

      const hasSurahStream = Boolean(meta.qcomId || (meta.mp3QuranReadId && meta.mp3QuranServer));
      const netOk = (cachedUri || cachedBundle) ? true : await isAudioNetOnlineAsync();
      if (rt.sessionSeq !== mySeq) return;

      // Prioritize offline single-ayah cache when already downloaded instead of re-fetching full-surah stream,
      // and respect wifiOnlyAudio before downloading/streaming a full-surah network bundle.
      const preferBundle =
        Boolean(cachedBundle) ||
        (!cachedUri && !fastSingle && store.mode === 'continuous' && netOk && hasSurahStream && allowPrefetch);

      if (preferBundle) {
        if (cachedBundle) rt.bundle = cachedBundle;
        else if (rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle) {
          rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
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
          try { (otherSlot === 0 ? player0 : player1).pause(); } catch {}
          applyPlayerPlaybackRate(p, playbackRate);
          if (rt.loadedUrl !== rt.bundle.url) {
            try { p.pause(); } catch {}
            rt.loadedUrl = rt.bundle.url;
            rt.pendingSeekSec = seekTarget > 0.05 ? seekTarget : null;
            p.replace({ uri: rt.bundle.url });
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
          store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, currentTimeSec: seekTarget, errorMsg: null });
          updateAudioLockScreen(rt, p, ayahObj, reciterId);
          return;
        }
      }

      const bundledUri = !cachedUri && !netOk ? await getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah) : null;
      const uri = cachedUri ?? (netOk ? getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah) : bundledUri);
      if (!cachedUri && netOk && uri && allowPrefetch) {
        void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
      }
      if (!uri || rt.sessionSeq !== mySeq) {
        if (rt.sessionSeq === mySeq) {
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

      rt.surah = targetSurah;
      rt.reciterId = reciterId;
      rt.isEveryAyahFallback = true;
      rt.expectedStartSec = 0;
      rt.expectedEndSec = 99999;
      rt.hasEnteredRange = false;
      rt.loadedUrl = uri;
      rt.wasPlaying = false;
      rt.pendingSeekSec = null;
      rt.playSeq += 1;
      try { (otherSlot === 0 ? player0 : player1).pause(); } catch {}
      p.replace({ uri });
      applyPlayerPlaybackRate(p, playbackRate);
      rt.playStartedAtMs = Date.now();
      p.play();
      store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, currentTimeSec: 0, errorMsg: null });
      updateAudioLockScreen(rt, p, ayahObj, reciterId);
      const latestStore = useQuranAudioStore.getState();
      const nextObj = getStandbyTargetAyah(rt.surahAyahs, ayahObj.ayah, latestStore);
      if (nextObj) {
        triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
      } else if (
        allowPrefetch &&
        latestStore.mode === 'continuous' &&
        targetSurah < 114 &&
        !rt.surahAyahs.some((a) => a.ayah === ayahObj.ayah + 1)
      ) {
        void prefetchAyahAudioAsync(reciterId, targetSurah + 1, 1).catch(() => {});
      }
    } catch {
      if (rt.sessionSeq === mySeq) store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تشغيل التلاوة.' });
    } finally {
      if (rt.sessionSeq === mySeq) rt.advancing = false;
    }
  };

  const executeSkip = async (delta: 1 | -1) => {
    const st = useQuranAudioStore.getState();
    const curr = st.activeAyah;
    if (!st.isActive || !curr) return;
    clearGap();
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
          updateAudioLockScreen(rt, p, nb, latestStore.reciterId);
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
            try { (curSlot === 0 ? player0 : player1).pause(); } catch {}
          }
        }, 35);
        updateAudioLockScreen(rt, np, nb, latestStore.reciterId);
        const afterSyncStore = useQuranAudioStore.getState();
        const aft = getStandbyTargetAyah(rt.surahAyahs, nb.ayah, afterSyncStore);
        if (aft) {
          triggerStandby(mySeq, curSlot, nb.surah, aft.ayah, afterSyncStore.reciterId);
        } else if (
          afterSyncStore.mode === 'continuous' &&
          nb.surah < 114 &&
          !rt.surahAyahs.some((a) => a.ayah === nb.ayah + 1)
        ) {
          const allowPrefetch = await isAudioPrefetchAllowedAsync();
          if (allowPrefetch && rt.sessionSeq === mySeq) {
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
      void ensureBgAudioMode();
      if (!rt.loadedUrl) {
        const a = useQuranAudioStore.getState().activeAyah;
        if (a) void executePlay(a.surah, a.ayah, useQuranAudioStore.getState().reciterId);
        return;
      }
      rt.playStartedAtMs = Date.now();
      try {
        applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
        curP.play();
      } catch {}
      const curA = useQuranAudioStore.getState().activeAyah;
      if (curA) updateAudioLockScreen(rt, curP, curA, useQuranAudioStore.getState().reciterId);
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
    const rt = rtRef.current;
    const state = useQuranAudioStore.getState();
    if (slot !== rt.activeSlot || !state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null) return;

    // Update currentTimeSec & durationSec directly from native playbackStatusUpdate listener
    // so sleep timer & audio clocks stay synchronized even when Android enters deep screen-off sleep.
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

    if (Date.now() - rt.playStartedAtMs < 180) return;
    const stState = (st as { playbackState?: string }).playbackState;
    const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
    const atTrueEnd = st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.12;
    if (rt.bundle?.isTimed && !rt.isEveryAyahFallback && state.mode === 'continuous' && state.gapStyle === 'gapless') {
      if (st.playing && st.duration > 0) {
        rt.wasPlaying = true;
        syncTimedBundleVisualAyah(rt, slot === 0 ? player0 : player1, st.currentTime, state);
      }
      if (rt.wasPlaying && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
        rt.completedPlaySeq = rt.playSeq;
        rt.wasPlaying = false;
        if (rt.surah < 114) void executePlay(rt.surah + 1, 1, state.reciterId, rt.playbackRate || 1);
        else { pauseAllPlayers(); state.stopAudio(); }
      }
      return;
    }
    if (!rt.bundle || !rt.bundle.isTimed || rt.isEveryAyahFallback) {
      if (st.playing && st.duration > 0.12) {
        rt.wasPlaying = true;
        if (st.currentTime < st.duration - 0.02) rt.hasEnteredRange = true;
      }
      if (rt.wasPlaying && rt.hasEnteredRange && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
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
    if (state.isActive && st.playing && st.isLoaded && !rt.lockScreenOn && !rt.lockScreenFailed && state.activeAyah) {
      updateAudioLockScreen(rt, curP, state.activeAyah, state.reciterId);
    }

    if (rt.isEveryAyahFallback && state.isActive && state.mode !== 'single_ayah' && !rt.advancing) {
      if (rt.preloaded && rt.preloaded.slot === otherSlot && standbySt.isLoaded && standbySt.duration > 0) {
        const preKey = `${rt.playSeq}:${rt.preloaded.surah}:${rt.preloaded.ayah}:${rt.playbackRate || 1}`;
        if (standbyAppliedRateKeyRef.current !== preKey) {
          standbyAppliedRateKeyRef.current = preKey;
          applyPlayerPlaybackRate(standbyP, rt.playbackRate || 1);
        }
      } else if (!rt.preloaded && st.playing && standbyRequestedSeqRef.current !== rt.playSeq && state.activeAyah) {
        const nextObj = rt.surah === state.activeAyah.surah ? getStandbyTargetAyah(rt.surahAyahs, state.activeAyah.ayah, state) : undefined;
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

    if (rt.isEveryAyahFallback || !rt.bundle || !rt.bundle.isTimed) {
      if (Date.now() - rt.playStartedAtMs >= 180) {
        const stState = (st as { playbackState?: string }).playbackState;
        const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
        const atTrueEnd = st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.12;
        if (st.playing && st.duration > 0.12) {
          rt.wasPlaying = true;
          if (st.currentTime < st.duration - 0.02) rt.hasEnteredRange = true;
        }
        if (rt.wasPlaying && rt.hasEnteredRange && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
          rt.wasPlaying = false;
          processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
        }
      }
      return;
    }

    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (st.playing) rt.wasPlaying = true;
      const active = state.activeAyah;
      if (!active) return;
      const stState = (st as { playbackState?: string }).playbackState;
      const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
      const atTrueEnd = st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.12;
      if (state.mode === 'continuous' && state.gapStyle === 'gapless') {
        if (st.playing && st.duration > 0) {
          syncTimedBundleVisualAyah(rt, curP, st.currentTime, state);
        } else if (rt.wasPlaying && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
          rt.completedPlaySeq = rt.playSeq;
          rt.wasPlaying = false;
          if (rt.surah < 114) void executePlay(rt.surah + 1, 1, state.reciterId, rt.playbackRate || 1);
          else { pauseAllPlayers(); state.stopAudio(); }
        }
        return;
      }
      const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
      const endSec = active.ayah === lastAyahNum && st.duration > rt.expectedEndSec + 0.35 ? Math.max(rt.expectedEndSec, st.duration - 0.05) : rt.expectedEndSec;
      if (st.playing && st.duration > 0 && st.currentTime >= Math.max(0, rt.expectedStartSec - 0.85) && st.currentTime < endSec) rt.hasEnteredRange = true;
      if (rt.hasEnteredRange && rt.wasPlaying && st.duration > 0 && (didFinish || atTrueEnd || st.currentTime >= Math.min(st.duration - 0.02, endSec + 0.02)) && rt.completedPlaySeq !== rt.playSeq) {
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