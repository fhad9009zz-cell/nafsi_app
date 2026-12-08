import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
  getEveryAyahUrl,
  getReciterMeta,
  getSurahAudioBundle,
  type SurahAudioBundle,
} from '@/lib/quranAudioTimings';
import { getSurahAyahs, getSurahMeta } from '@/lib/quranDb';
import {
  useQuranAudioStore,
  type QuranAudioCommand,
} from '@/store/useQuranAudioStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

interface EngineRuntime {
  surah: number;
  reciterId: QuranReciterId;
  surahAyahs: QuranAyahRecord[];
  bundle: SurahAudioBundle | null;
  isEveryAyahFallback: boolean;
  loadedUrl: string | null;
  pendingSeekSec: number | null;
  seekGraceUntilMs: number;
  wasPlaying: boolean;
  advancing: boolean;
  isPausedForGap: boolean;
  lockScreenOn: boolean;
  lastNonce: number;
  lastSyncedClockSec: number;
  gapTimer: ReturnType<typeof setTimeout> | null;
}

export function GlobalQuranAudioHost() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const command = useQuranAudioStore((s) => s.command);

  const rtRef = useRef<EngineRuntime>({
    surah: 0,
    reciterId: 'Alafasy_128kbps',
    surahAyahs: [],
    bundle: null,
    isEveryAyahFallback: false,
    loadedUrl: null,
    pendingSeekSec: null,
    seekGraceUntilMs: 0,
    wasPlaying: false,
    advancing: false,
    isPausedForGap: false,
    lockScreenOn: false,
    lastNonce: 0,
    lastSyncedClockSec: -1,
    gapTimer: null,
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  const updateLockScreen = (ayah: QuranAyahRecord, reciterId: QuranReciterId) => {
    if (Platform.OS === 'web') return;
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
      // ignore on unsupported clients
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
    reciterId: QuranReciterId
  ) => {
    const rt = rtRef.current;
    clearGapTimer();
    rt.advancing = true;

    const store = useQuranAudioStore.getState();
    store.syncHostState({ isLoading: true, errorMsg: null });

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) {
        rt.surahAyahs = await getSurahAyahs(targetSurah);
      }
      const ayahObj =
        rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) {
        store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' });
        rt.advancing = false;
        return;
      }

      const needNewBundle =
        rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle;
      if (needNewBundle) {
        rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
      }
      rt.surah = targetSurah;
      rt.reciterId = reciterId;

      if (rt.bundle && rt.bundle.isTimed) {
        rt.isEveryAyahFallback = false;
        const timing =
          rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) ??
          rt.bundle.timings[0];
        const startSec = timing?.startSec ?? 0;

        if (rt.loadedUrl !== rt.bundle.url) {
          rt.loadedUrl = rt.bundle.url;
          rt.wasPlaying = false;
          rt.pendingSeekSec = startSec > 0.2 ? startSec : null;
          rt.seekGraceUntilMs = Date.now() + 900;
          player.replace({ uri: rt.bundle.url });
        } else if (Math.abs(player.currentTime - startSec) > 0.85) {
          rt.pendingSeekSec = null;
          rt.seekGraceUntilMs = Date.now() + 700;
          await player.seekTo(startSec);
        }

        player.play();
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
        if (rt.loadedUrl !== rt.bundle.url) {
          rt.loadedUrl = rt.bundle.url;
          rt.wasPlaying = false;
          rt.pendingSeekSec = null;
          rt.seekGraceUntilMs = Date.now() + 900;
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
          rt.advancing = false;
          return;
        }
        rt.isEveryAyahFallback = true;
        rt.loadedUrl = eaUrl;
        rt.wasPlaying = false;
        rt.pendingSeekSec = null;
        rt.seekGraceUntilMs = Date.now() + 900;
        player.replace({ uri: eaUrl });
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
      store.syncHostState({
        isLoading: false,
        isPlaying: false,
        errorMsg: 'تعذر تشغيل التلاوة — تأكد من الاتصال بالإنترنت.',
      });
    } finally {
      rt.advancing = false;
    }
  };

  useEffect(() => {
    if (!command || command.nonce === rtRef.current.lastNonce) return;
    rtRef.current.lastNonce = command.nonce;
    const rt = rtRef.current;

    if (command.action === 'stop') {
      clearGapTimer();
      rt.pendingSeekSec = null;
      rt.loadedUrl = null;
      rt.wasPlaying = false;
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
      void executePlay(command.surah, command.ayah, rec);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(() => {
    const rt = rtRef.current;
    const state = useQuranAudioStore.getState();

    if (state.isActive && !rt.isPausedForGap) {
      const floored = Math.floor(status.currentTime);
      if (
        status.playing !== state.isPlaying ||
        floored !== rt.lastSyncedClockSec ||
        Math.floor(status.duration) !== Math.floor(state.durationSec)
      ) {
        rt.lastSyncedClockSec = floored;
        state.syncHostState({
          isPlaying: status.playing,
          currentTimeSec: status.currentTime,
          durationSec: status.duration,
        });
      }
    }

    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;

    if (rt.pendingSeekSec !== null && status.isLoaded && status.duration > 0) {
      const sec = rt.pendingSeekSec;
      rt.pendingSeekSec = null;
      rt.seekGraceUntilMs = Date.now() + 700;
      void player.seekTo(sec);
      return;
    }

    if (status.playing) {
      rt.wasPlaying = true;
    }

    if (Date.now() < rt.seekGraceUntilMs || rt.pendingSeekSec !== null) return;

    const active = state.activeAyah;
    if (!active) return;

    const handleAyahCompleted = () => {
      if (rt.advancing) return;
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
            if (!rt.isEveryAyahFallback && latest.gapStyle === 'gapless') {
              latest.syncHostState({ activeAyah: nextObj });
              updateLockScreen(nextObj, latest.reciterId);
            } else {
              void executePlay(curr.surah, nextObj.ayah, latest.reciterId);
            }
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
            try {
              player.play();
            } catch {
              // ignore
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

    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      const currTiming = rt.bundle.timings.find((t) => t.ayah === active.ayah);
      if (
        currTiming &&
        rt.wasPlaying &&
        status.duration > 0 &&
        status.currentTime >= currTiming.endSec - 0.1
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
