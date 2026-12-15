import type { AudioPlayer } from 'expo-audio';
import { applyPlayerPlaybackRate, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

export function processAyahCompletion(params: {
  rt: EngineRuntime;
  players: readonly [AudioPlayer, AudioPlayer];
  setActiveSlot: (slot: 0 | 1) => void;
  executePlay: (s: number, a: number, r: QuranReciterId) => Promise<void>;
  triggerStandby: (seq: number, slot: 0 | 1, s: number, a: number, r: QuranReciterId) => void;
}) {
  const { rt, players, setActiveSlot, executePlay, triggerStandby } = params;
  const mySeq = rt.sessionSeq;
  if (rt.advancing || rt.completedPlaySeq === rt.playSeq || Date.now() - rt.lastCompletionMs < 300) return;
  rt.completedPlaySeq = rt.playSeq;
  rt.lastCompletionMs = Date.now();
  const latest = useQuranAudioStore.getState();
  const curr = latest.activeAyah;
  if (!curr) return;
  const pauseBoth = () => { try { players[0].pause(); } catch {} try { players[1].pause(); } catch {} };
  const activePlayer = players[rt.activeSlot];
  if (latest.mode === 'single_ayah') { pauseBoth(); latest.syncHostState({ isPlaying: false }); return; }

  const swapToStandby = (targetAyahObj: typeof curr, nextStandbyAyah: number | null): boolean => {
    const pre = rt.preloaded;
    if (!pre || pre.surah !== curr.surah || pre.ayah !== targetAyahObj.ayah || pre.slot === rt.activeSlot) return false;
    const oldSlot = rt.activeSlot;
    if (latest.gapStyle !== 'gapless') try { players[oldSlot].pause(); } catch {}
    rt.activeSlot = pre.slot; rt.preloaded = null; rt.wasPlaying = false; rt.hasEnteredRange = false; rt.loadedUrl = pre.uri;
    rt.playSeq += 1; rt.playStartedAtMs = Date.now();
    setActiveSlot(pre.slot);
    const nextPlayer = players[pre.slot];
    const launch = () => {
      if (rt.sessionSeq !== mySeq || !useQuranAudioStore.getState().isActive) return;
      applyPlayerPlaybackRate(nextPlayer, rt.playbackRate);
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
      latest.syncHostState({ activeAyah: targetAyahObj, isPlaying: true });
      updateAudioLockScreen(rt, nextPlayer, targetAyahObj, latest.reciterId);
      if (nextStandbyAyah !== null) triggerStandby(mySeq, oldSlot, curr.surah, nextStandbyAyah, latest.reciterId);
    };
    if (latest.gapStyle === 'pause_after_ayah' && latest.mode === 'continuous') {
      rt.isPausedForGap = true;
      rt.gapTimer = setTimeout(() => { if (rt.sessionSeq !== mySeq) return; rt.isPausedForGap = false; launch(); }, 950);
    } else { launch(); }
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
            rt.expectedStartSec = nt.startSec; rt.expectedEndSec = nt.endSec; rt.hasEnteredRange = false;
            rt.playSeq += 1; rt.playStartedAtMs = Date.now();
            latest.syncHostState({ activeAyah: nextObj });
            updateAudioLockScreen(rt, activePlayer, nextObj, latest.reciterId);
            return;
          }
        }
        const after = nextObj.ayah < endA ? nextObj.ayah + 1 : (startA < endA ? startA : null);
        if (rt.isEveryAyahFallback && swapToStandby(nextObj, after)) return;
        void executePlay(curr.surah, nextObj.ayah, latest.reciterId);
        return;
      }
    }
    const nextDone = latest.repeatDone + 1;
    if (latest.repeatTarget === 0 || nextDone < latest.repeatTarget) {
      latest.syncHostState({ repeatDone: nextDone });
      if (startA === curr.ayah) {
        if (rt.isEveryAyahFallback && swapToStandby(curr, curr.ayah)) return;
        rt.hasEnteredRange = false; rt.wasPlaying = false; rt.playSeq += 1; rt.playStartedAtMs = Date.now();
        const rewindSec = !rt.isEveryAyahFallback && rt.bundle?.isTimed ? rt.expectedStartSec : 0;
        updateAudioLockScreen(rt, activePlayer, curr, latest.reciterId);
        void activePlayer.seekTo(rewindSec).then(() => {
          if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) {
            applyPlayerPlaybackRate(activePlayer, rt.playbackRate);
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
            rt.expectedStartSec = stTm.startSec; rt.expectedEndSec = stTm.endSec;
            rt.hasEnteredRange = false; rt.wasPlaying = false; rt.playSeq += 1; rt.playStartedAtMs = Date.now();
            latest.syncHostState({ activeAyah: startObj });
            updateAudioLockScreen(rt, activePlayer, startObj, latest.reciterId);
            void activePlayer.seekTo(stTm.startSec).then(() => {
              if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) { try { activePlayer.play(); } catch {} }
            });
            return;
          }
        }
        if (rt.isEveryAyahFallback && swapToStandby(startObj, startA < endA ? startA + 1 : null)) return;
      }
      void executePlay(curr.surah, startA, latest.reciterId);
    } else { pauseBoth(); latest.syncHostState({ isPlaying: false, repeatDone: nextDone }); }
    return;
  }

  const nextInSurah = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
  if (!nextInSurah) {
    if (curr.surah < 114) void executePlay(curr.surah + 1, 1, latest.reciterId);
    else { pauseBoth(); latest.stopAudio(); }
    return;
  }
  if (rt.isEveryAyahFallback) {
    const pre = rt.preloaded;
    if (pre && pre.surah === curr.surah && pre.ayah === nextInSurah.ayah && pre.slot !== rt.activeSlot) {
      const oldSlot = rt.activeSlot;
      if (latest.gapStyle !== 'gapless') try { players[oldSlot].pause(); } catch {}
      rt.activeSlot = pre.slot; rt.preloaded = null; rt.wasPlaying = false; rt.hasEnteredRange = false; rt.loadedUrl = pre.uri;
      rt.playSeq += 1; setActiveSlot(pre.slot);
      const nextPlayer = players[pre.slot];
      const launch = () => {
        if (rt.sessionSeq !== mySeq || !useQuranAudioStore.getState().isActive) return;
        rt.playStartedAtMs = Date.now();
        applyPlayerPlaybackRate(nextPlayer, rt.playbackRate);
        try { nextPlayer.play(); } catch {}
        if (latest.gapStyle === 'gapless') { setTimeout(() => { if (rt.sessionSeq === mySeq && rt.activeSlot !== oldSlot) try { players[oldSlot].pause(); } catch {} }, 45); }
        else { try { players[oldSlot].pause(); } catch {} }
        latest.syncHostState({ activeAyah: nextInSurah, isPlaying: true });
        updateAudioLockScreen(rt, nextPlayer, nextInSurah, latest.reciterId);
        const afterNext = rt.surahAyahs.find((a) => a.ayah === nextInSurah.ayah + 1);
        if (afterNext) triggerStandby(mySeq, oldSlot, curr.surah, afterNext.ayah, latest.reciterId);
      };
      if (latest.gapStyle === 'pause_after_ayah') {
        rt.isPausedForGap = true;
        rt.gapTimer = setTimeout(() => { if (rt.sessionSeq !== mySeq) return; rt.isPausedForGap = false; launch(); }, 900);
      } else launch();
      return;
    }
    void executePlay(curr.surah, nextInSurah.ayah, latest.reciterId);
    return;
  }
  const nt = rt.bundle?.timings.find((t) => t.ayah === nextInSurah.ayah);
  if (nt && nt.endSec > nt.startSec) { rt.expectedStartSec = nt.startSec; rt.expectedEndSec = nt.endSec; rt.hasEnteredRange = false; }
  rt.playSeq += 1; rt.playStartedAtMs = Date.now();
  if (latest.gapStyle === 'pause_after_ayah') {
    rt.isPausedForGap = true; try { activePlayer.pause(); } catch {}
    latest.syncHostState({ activeAyah: nextInSurah });
    updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
    rt.gapTimer = setTimeout(() => { if (rt.sessionSeq !== mySeq) return; rt.isPausedForGap = false; if (useQuranAudioStore.getState().isActive) try { activePlayer.play(); } catch {} }, 1000);
    return;
  }
  latest.syncHostState({ activeAyah: nextInSurah });
  updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
}
