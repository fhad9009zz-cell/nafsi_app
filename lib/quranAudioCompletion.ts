import type { AudioPlayer } from 'expo-audio';
import { updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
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
  if (rt.advancing || Date.now() - rt.lastCompletionMs < 320) return;
  rt.lastCompletionMs = Date.now();

  const latest = useQuranAudioStore.getState();
  const curr = latest.activeAyah;
  if (!curr) return;
  const activePlayer = players[rt.activeSlot];

  if (latest.mode === 'single_ayah') {
    try { activePlayer.pause(); } catch {}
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
            rt.expectedStartSec = nt.startSec; rt.expectedEndSec = nt.endSec; rt.hasEnteredRange = false;
            latest.syncHostState({ activeAyah: nextObj });
            updateAudioLockScreen(rt, activePlayer, nextObj, latest.reciterId);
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
      try { activePlayer.pause(); } catch {}
      latest.syncHostState({ isPlaying: false, repeatDone: nextDone });
    }
    return;
  }

  const nextInSurah = rt.surahAyahs.find((a) => a.ayah === curr.ayah + 1);
  if (!nextInSurah) {
    if (curr.surah < 114) void executePlay(curr.surah + 1, 1, latest.reciterId);
    else latest.stopAudio();
    return;
  }

  if (rt.isEveryAyahFallback) {
    const pre = rt.preloaded;
    if (pre && pre.surah === curr.surah && pre.ayah === nextInSurah.ayah && pre.slot !== rt.activeSlot) {
      const oldSlot = rt.activeSlot;
      rt.activeSlot = pre.slot;
      rt.preloaded = null;
      rt.wasPlaying = false;
      rt.hasEnteredRange = false;
      rt.loadedUrl = pre.uri;
      setActiveSlot(pre.slot);
      const nextPlayer = players[pre.slot];
      const launch = () => {
        if (!useQuranAudioStore.getState().isActive) return;
        try { nextPlayer.play(); } catch {}
        latest.syncHostState({ activeAyah: nextInSurah, isPlaying: true });
        updateAudioLockScreen(rt, nextPlayer, nextInSurah, latest.reciterId);
        const afterNext = rt.surahAyahs.find((a) => a.ayah === nextInSurah.ayah + 1);
        if (afterNext) triggerStandby(rt.sessionSeq, oldSlot, curr.surah, afterNext.ayah, latest.reciterId);
      };
      if (latest.gapStyle === 'pause_after_ayah') {
        rt.isPausedForGap = true;
        rt.gapTimer = setTimeout(() => { rt.isPausedForGap = false; launch(); }, 950);
      } else { launch(); }
      return;
    }
    void executePlay(curr.surah, nextInSurah.ayah, latest.reciterId);
    return;
  }

  const nt = rt.bundle?.timings.find((t) => t.ayah === nextInSurah.ayah);
  if (nt && nt.endSec > nt.startSec) { rt.expectedStartSec = nt.startSec; rt.expectedEndSec = nt.endSec; rt.hasEnteredRange = false; }
  if (latest.gapStyle === 'pause_after_ayah') {
    rt.isPausedForGap = true;
    try { activePlayer.pause(); } catch {}
    latest.syncHostState({ activeAyah: nextInSurah });
    updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
    rt.gapTimer = setTimeout(() => { rt.isPausedForGap = false; if (useQuranAudioStore.getState().isActive) try { activePlayer.play(); } catch {} }, 1000);
    return;
  }
  latest.syncHostState({ activeAyah: nextInSurah });
  updateAudioLockScreen(rt, activePlayer, nextInSurah, latest.reciterId);
}
