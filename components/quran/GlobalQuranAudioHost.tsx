import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import Constants from 'expo-constants';
import React, { useEffect, useRef } from 'react';
import { LogBox, Platform } from 'react-native';
import {
  getEveryAyahUrl,
  getReciterMeta,
  getSurahAudioBundle,
  type SurahAudioBundle,
} from '@/lib/quranAudioTimings';
import { getCachedAyahAudioUriAsync, prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getSurahAyahs, getSurahMeta } from '@/lib/quranDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

const IS_EXPO_GO =
  Constants.appOwnership === 'expo' ||
  String(Constants.executionEnvironment) === 'storeClient' ||
  Boolean(Constants.expoVersion) ||
  Boolean((Constants as unknown as { expoGoConfig?: unknown }).expoGoConfig);

interface EngineRuntime {
  sessionSeq: number;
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
  wasPlaying: boolean;
  advancing: boolean;
  isPausedForGap: boolean;
  lockScreenOn: boolean;
  lockScreenFailed: boolean;
  lastNonce: number;
  lastSyncedClockSec: number;
  gapTimer: ReturnType<typeof setTimeout> | null;
}

export function GlobalQuranAudioHost() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const command = useQuranAudioStore((s) => s.command);

  const rtRef = useRef<EngineRuntime>({
    sessionSeq: 0,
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
    wasPlaying: false,
    advancing: false,
    isPausedForGap: false,
    lockScreenOn: false,
    lockScreenFailed: false,
    lastNonce: 0,
    lastSyncedClockSec: -1,
    gapTimer: null,
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (Platform.OS === 'android') {
      LogBox.ignoreLogs([
        'Failed to activate lock screen controls',
        'Failed to start the expo-audio playback service',
        'Cannot update lock screen metadata',
      ]);
    }
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: !IS_EXPO_GO,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  const updateLockScreen = (ayah: QuranAyahRecord, reciterId: QuranReciterId) => {
    if (Platform.OS === 'web' || IS_EXPO_GO || rtRef.current.lockScreenFailed) return;
    const surahName = getSurahMeta(ayah.surah).name;
    const reciterLabel = getReciterMeta(reciterId).label;
    const meta = {
      title: `${surahName} • آية ${ayah.ayah}`,
      artist: reciterLabel,
      albumTitle: 'تطبيق نفسي — القرآن الكريم',
    };
    try {
      if (!rtRef.current.lockScreenOn) {
        rtRef.current.lockScreenOn = true;
        player.setActiveForLockScreen(true, meta, {
          showSeekForward: true,
          showSeekBackward: true,
          seekForwardIntervalSeconds: 10,
          seekBackwardIntervalSeconds: 10,
        });
      } else {
        player.updateLockScreenMetadata(meta);
      }
    } catch {
      rtRef.current.lockScreenFailed = true;
    }
  };

  const clearLockScreen = () => {
    if (Platform.OS === 'web' || !rtRef.current.lockScreenOn) return;
    rtRef.current.lockScreenOn = false;
    try {
      player.clearLockScreenControls();
    } catch {
      // ignore
    }
  };

  const clearGapTimer = () => {
    if (rtRef.current.gapTimer) {
      clearTimeout(rtRef.current.gapTimer);
      rtRef.current.gapTimer = null;
    }
    rtRef.current.isPausedForGap = false;
  };

  const executePlay = async (
    targetSurah: number,
    targetAyah: number,
    reciterId: QuranReciterId,
    playbackRate = 1,
    fastSingle = false
  ) => {
    const rt = rtRef.current;
    clearGapTimer();
    const mySeq = ++rt.sessionSeq;
    rt.advancing = true;

    const store = useQuranAudioStore.getState();
    store.syncHostState({ isLoading: true, errorMsg: null });

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) {
        rt.surahAyahs = await getSurahAyahs(targetSurah);
      }
      if (rt.sessionSeq !== mySeq) return;

      const ayahObj =
        rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) {
        store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' });
        return;
      }

      const cachedUri = await getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah);
      if (cachedUri) {
        rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = true;
        rt.expectedStartSec = 0; rt.expectedEndSec = 99999; rt.hasEnteredRange = false;
        rt.loadedUrl = cachedUri; rt.wasPlaying = false; rt.pendingSeekSec = null;
        player.replace({ uri: cachedUri });
        try { player.setPlaybackRate(playbackRate); } catch {}
        player.play();
        store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, errorMsg: null });
        updateLockScreen(ayahObj, reciterId);
        return;
      }
      if (fastSingle) {
        const eaUrl = getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);
        if (eaUrl) {
          rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = true;
          rt.expectedStartSec = 0; rt.expectedEndSec = 99999; rt.hasEnteredRange = false;
          rt.loadedUrl = eaUrl; rt.wasPlaying = false; rt.pendingSeekSec = null;
          player.replace({ uri: eaUrl });
          try { player.setPlaybackRate(playbackRate); } catch {}
          player.play();
          store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, errorMsg: null });
          updateLockScreen(ayahObj, reciterId);
          void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
          return;
        }
      }
      const needNewBundle =
        rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle;
      if (needNewBundle) {
        rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
      }
      if (rt.sessionSeq !== mySeq) return;

      rt.surah = targetSurah;
      rt.reciterId = reciterId;

      if (rt.bundle && rt.bundle.isTimed) {
        rt.isEveryAyahFallback = false;
        const timing =
          rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) ??
          rt.bundle.timings[0];
        const startSec = timing?.startSec ?? 0;
        const endSec = timing?.endSec ?? 99999;

        rt.expectedStartSec = startSec;
        rt.expectedEndSec = endSec;
        rt.hasEnteredRange = false;

        if (rt.loadedUrl !== rt.bundle.url) {
          rt.loadedUrl = rt.bundle.url;
          rt.wasPlaying = false;
          if (startSec > 0.2) {
            rt.pendingSeekSec = startSec;
            player.replace({ uri: rt.bundle.url });
          } else {
            rt.pendingSeekSec = null;
            player.replace({ uri: rt.bundle.url });
            player.play();
          }
        } else if (Math.abs(player.currentTime - startSec) > 0.85) {
          rt.pendingSeekSec = null;
          await player.seekTo(startSec);
          if (rt.sessionSeq !== mySeq) return;
          player.play();
        } else {
          rt.pendingSeekSec = null;
          player.play();
        }

        store.syncHostState({
          isActive: true,
          isLoading: false,
          isFullSurahMode: false,
          activeAyah: ayahObj,
          errorMsg: null,
        });
        updateLockScreen(ayahObj, reciterId);
      } else if (rt.bundle && !rt.bundle.isTimed) {
        rt.isEveryAyahFallback = false;
        rt.expectedStartSec = 0;
        rt.expectedEndSec = 99999;
        rt.hasEnteredRange = false;
        if (rt.loadedUrl !== rt.bundle.url) {
          rt.loadedUrl = rt.bundle.url;
          rt.wasPlaying = false;
          rt.pendingSeekSec = null;
          player.replace({ uri: rt.bundle.url });
        }
        player.play();
        store.syncHostState({
          isActive: true,
          isLoading: false,
          isFullSurahMode: true,
          activeAyah: ayahObj,
          errorMsg: null,
        });
        updateLockScreen(ayahObj, reciterId);
      } else {
        const eaUrl = getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);
        if (!eaUrl) {
          store.syncHostState({
            isLoading: false,
            isPlaying: false,
            errorMsg: 'تعذر جلب التلاوة — تأكد من توفر الإنترنت.',
          });
          return;
        }
        rt.isEveryAyahFallback = true;
        rt.expectedStartSec = 0;
        rt.expectedEndSec = 99999;
        rt.hasEnteredRange = false;
        rt.loadedUrl = eaUrl;
        rt.wasPlaying = false;
        rt.pendingSeekSec = null;
        player.replace({ uri: eaUrl });
        try { player.setPlaybackRate(playbackRate); } catch {}
        player.play();
        store.syncHostState({
          isActive: true,
          isLoading: false,
          isFullSurahMode: false,
          activeAyah: ayahObj,
          errorMsg: null,
        });
        updateLockScreen(ayahObj, reciterId);
      }
    } catch {
      if (rt.sessionSeq === mySeq) {
        store.syncHostState({
          isLoading: false,
          isPlaying: false,
          errorMsg: 'تعذر تشغيل التلاوة — تأكد من الاتصال بالإنترنت.',
        });
      }
    } finally {
      if (rt.sessionSeq === mySeq) {
        rt.advancing = false;
      }
    }
  };

  useEffect(() => {
    if (!command || command.nonce === rtRef.current.lastNonce) return;
    rtRef.current.lastNonce = command.nonce;
    const rt = rtRef.current;

    if (command.action === 'stop') {
      rt.sessionSeq += 1;
      clearGapTimer();
      rt.advancing = false;
      rt.pendingSeekSec = null;
      rt.loadedUrl = null;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      rt.bundle = null;
      try {
        player.pause();
      } catch {
        // ignore
      }
      clearLockScreen();
      return;
    }

    if (command.action === 'pause') {
      clearGapTimer();
      try {
        player.pause();
      } catch {
        // ignore
      }
      useQuranAudioStore.getState().syncHostState({ isPlaying: false });
      return;
    }

    if (command.action === 'resume') {
      clearGapTimer();
      try {
        player.play();
      } catch {
        // ignore
      }
      return;
    }

    if (command.action === 'play' && command.surah && command.ayah) {
      const rec = command.reciterId ?? useQuranAudioStore.getState().reciterId;
      void executePlay(command.surah, command.ayah, rec, command.playbackRate ?? 1, Boolean(command.fastSingle));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(() => {
    const rt = rtRef.current;
    const state = useQuranAudioStore.getState();

    if (state.isActive && !rt.isPausedForGap) {
      const floored = Math.floor(status.currentTime);
      const clockChanged = state.isFullSurahMode && floored !== rt.lastSyncedClockSec;
      if (status.playing !== state.isPlaying || clockChanged) {
        rt.lastSyncedClockSec = floored;
        state.syncHostState({
          isPlaying: status.playing,
          ...(clockChanged ? { currentTimeSec: status.currentTime, durationSec: status.duration } : {}),
        });
      }
    }

    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;

    if (rt.pendingSeekSec !== null) {
      if (status.isLoaded && status.duration > 0) {
        const sec = rt.pendingSeekSec;
        rt.pendingSeekSec = null;
        void player.seekTo(sec).then(() => {
          if (useQuranAudioStore.getState().isActive) {
            player.play();
          }
        });
      }
      return;
    }

    if (status.playing) {
      rt.wasPlaying = true;
    }

    const active = state.activeAyah;
    if (!active) return;

    const lastSurahAyahNum =
      rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
    const isLastAyahInSurah = active.ayah === lastSurahAyahNum;
    const effectiveEndSec =
      isLastAyahInSurah && status.duration > rt.expectedEndSec + 0.35
        ? Math.max(rt.expectedEndSec, status.duration - 0.18)
        : rt.expectedEndSec;

    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (
        status.playing &&
        status.duration > 0 &&
        status.currentTime >= Math.max(0, rt.expectedStartSec - 0.65) &&
        status.currentTime < effectiveEndSec - 0.15
      ) {
        rt.hasEnteredRange = true;
      }
    } else if (status.playing && status.duration > 0 && status.currentTime < status.duration - 0.35) {
      rt.hasEnteredRange = true;
    }

    const handleAyahCompleted = () => {
      if (rt.advancing) return;
      if (Date.now() - rt.lastCompletionMs < 350) return;
      rt.lastCompletionMs = Date.now();

      const latest = useQuranAudioStore.getState();
      const curr = latest.activeAyah;
      if (!curr) return;

      if (latest.mode === 'single_ayah') {
        try {
          player.pause();
        } catch {
          // ignore
        }
        latest.syncHostState({ isPlaying: false });
        return;
      }

      if (latest.mode === 'hifz_loop') {
        const startA = latest.loopStartAyah ?? curr.ayah;
        const endA = latest.loopEndAyah ?? curr.ayah;

        if (curr.ayah < endA) {
          const nextObj = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
          if (nextObj) {
            if (!rt.isEveryAyahFallback && latest.gapStyle === 'gapless' && rt.bundle) {
              const nt = rt.bundle.timings.find((t) => t.ayah === nextObj.ayah);
              if (nt && nt.endSec > nt.startSec) {
                rt.expectedStartSec = nt.startSec;
                rt.expectedEndSec = nt.endSec;
                rt.hasEnteredRange = false;
                latest.syncHostState({ activeAyah: nextObj });
                updateLockScreen(nextObj, latest.reciterId);
                return;
              }
            }
            void executePlay(curr.surah, nextObj.ayah, latest.reciterId);
            return;
          }
        }

        const nextDone = latest.repeatDone + 1;
        if (latest.repeatTarget === 0 || nextDone < latest.repeatTarget) {
          latest.syncHostState({ repeatDone: nextDone });
          void executePlay(curr.surah, startA, latest.reciterId);
        } else {
          try {
            player.pause();
          } catch {
            // ignore
          }
          latest.syncHostState({ isPlaying: false, repeatDone: nextDone });
        }
        return;
      }

      if (state.isFullSurahMode) {
        if (curr.surah < 114) {
          void executePlay(curr.surah + 1, 1, latest.reciterId);
        } else {
          latest.stopAudio();
        }
        return;
      }

      const nextInSurah = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
      if (nextInSurah) {
        if (rt.isEveryAyahFallback) {
          void executePlay(curr.surah, nextInSurah.ayah, latest.reciterId);
          return;
        }
        const nt = rt.bundle?.timings.find((t) => t.ayah === nextInSurah.ayah);
        if (nt && nt.endSec > nt.startSec) {
          rt.expectedStartSec = nt.startSec;
          rt.expectedEndSec = nt.endSec;
          rt.hasEnteredRange = false;
        }
        if (latest.gapStyle === 'pause_after_ayah') {
          rt.isPausedForGap = true;
          try {
            player.pause();
          } catch {
            // ignore
          }
          latest.syncHostState({ activeAyah: nextInSurah });
          updateLockScreen(nextInSurah, latest.reciterId);
          rt.gapTimer = setTimeout(() => {
            rt.isPausedForGap = false;
            if (useQuranAudioStore.getState().isActive) {
              try {
                player.play();
              } catch {
                // ignore
              }
            }
          }, 1100);
          return;
        }
        latest.syncHostState({ activeAyah: nextInSurah });
        updateLockScreen(nextInSurah, latest.reciterId);
        return;
      }

      if (curr.surah < 114) {
        void executePlay(curr.surah + 1, 1, latest.reciterId);
      } else {
        latest.stopAudio();
      }
    };

    if (!rt.hasEnteredRange) return;

    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (
        rt.wasPlaying &&
        status.duration > 0 &&
        status.currentTime >= effectiveEndSec - 0.1
      ) {
        handleAyahCompleted();
        return;
      }
    }

    if (
      rt.wasPlaying &&
      !status.playing &&
      status.duration > 0 &&
      status.currentTime >= status.duration - 0.35
    ) {
      rt.wasPlaying = false;
      handleAyahCompleted();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.currentTime, status.duration, status.isLoaded, status.playing]);

  return null;
}
