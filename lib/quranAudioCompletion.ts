import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { applyPlayerPlaybackRate, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

export function processAyahCompletion(params: {
  rt: EngineRuntime;
  players: readonly [AudioPlayer, AudioPlayer];
  setActiveSlot: (slot: 0 | 1) => void;
  executePlay: (s: number, a: number, r: QuranReciterId, playbackRate?: number) => Promise<void>;
  triggerStandby: (seq: number, slot: 0 | 1, s: number, a: number, r: QuranReciterId) => void;
  latestStatusRef?: { current: { 0: AudioStatus; 1: AudioStatus } };
}) {
  const { rt, players, setActiveSlot, executePlay, triggerStandby, latestStatusRef } = params;
  const mySeq = rt.sessionSeq;
  if (rt.advancing || rt.completedPlaySeq === rt.playSeq || Date.now() - rt.lastCompletionMs < 250) return;
  rt.completedPlaySeq = rt.playSeq;
  rt.lastCompletionMs = Date.now();
  const latest = useQuranAudioStore.getState();
  const curr = latest.activeAyah;
  if (!curr) return;

  const pauseBoth = () => {
    try { players[0].pause(); } catch {}
    try { players[1].pause(); } catch {}
  };
  const clearExistingGap = () => {
    if (rt.gapTimer) {
      clearTimeout(rt.gapTimer);
      rt.gapTimer = null;
    }
    rt.isPausedForGap = false;
  };

  const activePlayer = players[rt.activeSlot];
  if (latest.mode === 'single_ayah') {
    pauseBoth();
    latest.syncHostState({ isPlaying: false });
    return;
  }

  const swapToStandby = (targetAyahObj: typeof curr, nextStandbyAyah: number | null): boolean => {
    const pre = rt.preloaded;
    if (!pre || pre.surah !== curr.surah || pre.ayah !== targetAyahObj.ayah || pre.slot === rt.activeSlot) return false;
    const preSt = latestStatusRef?.current[pre.slot];
    const preErr = (preSt as { error?: string | null } | undefined)?.error;
    const preState = (preSt as { playbackState?: string } | undefined)?.playbackState;
    if (preErr || preState === 'error' || preState === 'failed') {
      rt.preloaded = null;
      return false;
    }

    const oldSlot = rt.activeSlot;
    if (latest.gapStyle !== 'gapless') try { players[oldSlot].pause(); } catch {}
    rt.activeSlot = pre.slot;
    rt.preloaded = null;
    rt.wasPlaying = false;
    rt.hasEnteredRange = false;
    rt.loadedUrl = pre.uri;
    rt.lastSyncedClockSec = -1;
    rt.playSeq += 1;
    rt.playStartedAtMs = Date.now();
    setActiveSlot(pre.slot);
    const nextPlayer = players[pre.slot];

    const launch = () => {
      if (rt.sessionSeq !== mySeq || !useQuranAudioStore.getState().isActive) return;
      rt.playStartedAtMs = Date.now();
      applyPlayerPlaybackRate(nextPlayer, rt.playbackRate || 1);
      try { nextPlayer.play(); } catch {}
      if (latest.gapStyle === 'gapless') {
        setTimeout(() => {
          if (rt.sessionSeq === mySeq && rt.activeSlot !== oldSlot) {
            try { players[oldSlot].pause(); } catch {}
          }
        }, 45);
      } else {
        try { players[oldSlot].pause(); } catch {}
      }
      latest.syncHostState({ activeAyah: targetAyahObj, isPlaying: true, currentTimeSec: 0, errorMsg: null });
      updateAudioLockScreen(rt, nextPlayer, targetAyahObj, latest.reciterId);
      if (nextStandbyAyah !== null) triggerStandby(mySeq, oldSlot, curr.surah, nextStandbyAyah, latest.reciterId);
    };

    if (latest.gapStyle === 'pause_after_ayah' && latest.mode === 'continuous') {
      clearExistingGap();
      rt.isPausedForGap = true;
      rt.gapTimer = setTimeout(() => {
        if (rt.sessionSeq !== mySeq) return;
        rt.isPausedForGap = false;
        launch();
      }, 950);
    } else {
      launch();
    }
    return true;
  };

  if (latest.mode === 'hifz_loop') {
    const startA = latest.loopStartAyah ?? curr.ayah;
    const endA = latest.loopEndAyah ?? curr.ayah;
    if (curr.ayah < endA) {
      const nextObj = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
      if (nextObj) {
        if (!rt.isEveryAyahFallback && rt.bundle?.isTimed) {
          const nt = rt.bundle.timings.find((t) => t.ayah === nextObj.ayah);
          if (nt && nt.endSec > nt.startSec) {
            rt.expectedStartSec = nt.startSec;
            rt.expectedEndSec = nt.endSec;
            rt.hasEnteredRange = false;
            rt.playSeq += 1;
            rt.playStartedAtMs = Date.now();
            latest.syncHostState({ activeAyah: nextObj });
            updateAudioLockScreen(rt, activePlayer, nextObj, latest.reciterId);
            return;
          }
        }
        const canRepeatAgain = latest.repeatTarget === 0 || latest.repeatDone + 1 < latest.repeatTarget;
        const after = nextObj.ayah < endA ? nextObj.ayah + 1 : canRepeatAgain ? startA : null;
        if (rt.isEveryAyahFallback && swapToStandby(nextObj, after)) return;
        void executePlay(curr.surah, nextObj.ayah, latest.reciterId, rt.playbackRate || 1);
        return;
      }
    }
    const nextDone = latest.repeatDone + 1;
    if (latest.repeatTarget === 0 || nextDone < latest.repeatTarget) {
      latest.syncHostState({ repeatDone: nextDone });
      if (startA === curr.ayah) {
        const hasMoreAfterNext = latest.repeatTarget === 0 || nextDone + 1 < latest.repeatTarget;
        if (rt.isEveryAyahFallback && swapToStandby(curr, hasMoreAfterNext ? curr.ayah : null)) return;
        rt.hasEnteredRange = false;
        rt.wasPlaying = false;
        rt.playSeq += 1;
        rt.playStartedAtMs = Date.now();
        const rewindSec = !rt.isEveryAyahFallback && rt.bundle?.isTimed ? rt.expectedStartSec : 0;
        updateAudioLockScreen(rt, activePlayer, curr, latest.reciterId);
        void activePlayer.seekTo(rewindSec).then(() => {
          if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
            applyPlayerPlaybackRate(activePlayer, rt.playbackRate || 1);
            try { activePlayer.play(); } catch {}
          }
        });
        return;
      }
      const startObj = rt.surahAyahs.find((a) => a.ayah === startA);
      if (startObj) {
        if (!rt.isEveryAyahFallback && rt.bundle?.isTimed) {
          const stTm = rt.bundle.timings.find((t) => t.ayah === startObj.ayah);
          if (stTm && stTm.endSec > stTm.startSec) {
            rt.expectedStartSec = stTm.startSec;
            rt.expectedEndSec = stTm.endSec;
            rt.hasEnteredRange = false;
            rt.wasPlaying = false;
            rt.playSeq += 1;
            rt.playStartedAtMs = Date.now();
            latest.syncHostState({ activeAyah: startObj });
            updateAudioLockScreen(rt, activePlayer, startObj, latest.reciterId);
            void activePlayer.seekTo(stTm.startSec).then(() => {
              if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
                applyPlayerPlaybackRate(activePlayer, rt.playbackRate || 1);
                try { activePlayer.play(); } catch {}
              }
            });
            return;
          }
        }
        if (rt.isEveryAyahFallback && swapToStandby(startObj, startA < endA ? startA + 1 : null)) return;
      }
      void executePlay(curr.surah, startA, latest.reciterId, rt.playbackRate || 1);
    } else {
      pauseBoth();
      latest.syncHostState({ isPlaying: false, repeatDone: nextDone });
    }
    return;
  }

  const nextInSurah = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
  if (!nextInSurah) {
    if (curr.surah < 114) void executePlay(curr.surah + 1, 1, latest.reciterId, rt.playbackRate || 1);
    else {
      pauseBoth();
      latest.stopAudio();
    }
    return;
  }

  if (rt.isEveryAyahFallback) {
    const afterNext = rt.surahAyahs.find((a) => a.ayah === nextInSurah.ayah + 1);
    if (swapToStandby(nextInSurah, afterNext ? afterNext.ayah : null)) return;
    void executePlay(curr.surah, nextInSurah.ayah, latest.reciterId, rt.playbackRate || 1);
    return;
  }

  const nt = rt.bundle?.timings.find((t) => t.ayah === nextInSurah.ayah);
  if (nt && nt.endSec > nt.startSec) {
    rt.expectedStartSec = nt.startSec;
    rt.expectedEndSec = nt.endSec;
    rt.hasEnteredRange = false;
  }
  rt.playSeq += 1;
  rt.playStartedAtMs = Date.now();
  if (latest.gapStyle === 'pause_after_ayah') {
    clearExistingGap();
    rt.isPausedForGap = true;
    try { activePlayer.pause(); } catch {}
    latest.syncHostState({ activeAyah: nextInSurah });
    updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
    rt.gapTimer = setTimeout(() => {
      if (rt.sessionSeq !== mySeq) return;
      rt.isPausedForGap = false;
      if (useQuranAudioStore.getState().isActive) {
        if (nt && activePlayer.currentTime > nt.endSec - 0.08) {
          void activePlayer.seekTo(nt.startSec).then(() => {
            if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
              applyPlayerPlaybackRate(activePlayer, rt.playbackRate || 1);
              try { activePlayer.play(); } catch {}
            }
          });
        } else {
          applyPlayerPlaybackRate(activePlayer, rt.playbackRate || 1);
          try { activePlayer.play(); } catch {}
        }
      }
    }, 1000);
    return;
  }
  latest.syncHostState({ activeAyah: nextInSurah });
  updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
}