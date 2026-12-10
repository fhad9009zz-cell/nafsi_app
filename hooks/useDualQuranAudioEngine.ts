import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { LogBox, Platform } from 'react-native';
import { processAyahCompletion } from '@/lib/quranAudioCompletion';
import { getCachedAyahAudioUriAsync } from '@/lib/quranAudioCache';
import { clearAudioLockScreen, IS_EXPO_GO, prepareStandbyAyah, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { getEveryAyahUrl, getReciterMeta, getSurahAudioBundle } from '@/lib/quranAudioTimings';
import { getSurahAyahs } from '@/lib/quranDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

export function useDualQuranAudioEngine() {
  const player0 = useAudioPlayer(null);
  const player1 = useAudioPlayer(null);
  const status0 = useAudioPlayerStatus(player0);
  const status1 = useAudioPlayerStatus(player1);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const command = useQuranAudioStore((s) => s.command);

  const rtRef = useRef<EngineRuntime>({
    sessionSeq: 0, activeSlot: 0, surah: 0, reciterId: 'Alafasy_128kbps', surahAyahs: [], bundle: null,
    isEveryAyahFallback: false, loadedUrl: null, pendingSeekSec: null, expectedStartSec: 0, expectedEndSec: 99999,
    hasEnteredRange: false, lastCompletionMs: 0, wasPlaying: false, advancing: false, isPausedForGap: false,
    lockScreenOn: false, lockScreenFailed: false, lastNonce: 0, lastSyncedClockSec: -1, gapTimer: null, preloaded: null,
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (Platform.OS === 'android') LogBox.ignoreLogs(['Failed to activate lock screen', 'Failed to start the expo-audio']);
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO, interruptionMode: 'doNotMix' }).catch(() => {});
  }, []);

  const clearGap = () => {
    if (rtRef.current.gapTimer) { clearTimeout(rtRef.current.gapTimer); rtRef.current.gapTimer = null; }
    rtRef.current.isPausedForGap = false;
  };
  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    void prepareStandbyAyah({ rt: rtRef.current, sessionSeq: seq, standbySlot: slot, standbyPlayer: slot === 0 ? player0 : player1, surah, nextAyah, reciterId });
  };

  const executePlay = async (targetSurah: number, targetAyah: number, reciterId: QuranReciterId, playbackRate = 1, fastSingle = false) => {
    const rt = rtRef.current; clearGap();
    const mySeq = ++rt.sessionSeq; rt.advancing = true; rt.preloaded = null;
    const store = useQuranAudioStore.getState(); store.syncHostState({ isLoading: true, errorMsg: null });
    const p = rt.activeSlot === 0 ? player0 : player1; const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) rt.surahAyahs = await getSurahAyahs(targetSurah);
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) { store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' }); return; }

      const meta = getReciterMeta(reciterId);
      const preferStream = !fastSingle && store.mode === 'continuous' && Boolean(meta.qcomId || meta.mp3QuranReadId);
      if (preferStream) {
        if (rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle) rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
        if (rt.sessionSeq !== mySeq) return;
        if (rt.bundle?.isTimed) {
          rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = false;
          const tm = rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) ?? rt.bundle.timings[0];
          rt.expectedStartSec = tm?.startSec ?? 0; rt.expectedEndSec = tm?.endSec ?? 99999; rt.hasEnteredRange = false;
          if (rt.loadedUrl !== rt.bundle.url) {
            rt.loadedUrl = rt.bundle.url; rt.wasPlaying = false;
            rt.pendingSeekSec = rt.expectedStartSec > 0.2 ? rt.expectedStartSec : null;
            p.replace({ uri: rt.bundle.url });
            if (!rt.pendingSeekSec) p.play();
          } else if (Math.abs(p.currentTime - rt.expectedStartSec) > 0.85) {
            rt.pendingSeekSec = null; await p.seekTo(rt.expectedStartSec); if (rt.sessionSeq === mySeq) p.play();
          } else { rt.pendingSeekSec = null; p.play(); }
          store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, errorMsg: null });
          updateAudioLockScreen(rt, p, ayahObj, reciterId); return;
        }
      }

      const uri = (await getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah)) ?? getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah);
      if (!uri) { store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر جلب التلاوة — تأكد من الاتصال.' }); return; }
      rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = true;
      rt.expectedStartSec = 0; rt.expectedEndSec = 99999; rt.hasEnteredRange = false;
      rt.loadedUrl = uri; rt.wasPlaying = false; rt.pendingSeekSec = null;
      p.replace({ uri }); try { p.setPlaybackRate(playbackRate); } catch {}
      p.play();
      store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, errorMsg: null });
      updateAudioLockScreen(rt, p, ayahObj, reciterId);
      const nextObj = rt.surahAyahs.find((a) => a.ayah === ayahObj.ayah + 1);
      if (nextObj && store.mode !== 'single_ayah') triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
    } catch {
      if (rt.sessionSeq === mySeq) store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تشغيل التلاوة.' });
    } finally { if (rt.sessionSeq === mySeq) rt.advancing = false; }
  };

  useEffect(() => {
    if (!command || command.nonce === rtRef.current.lastNonce) return;
    rtRef.current.lastNonce = command.nonce;
    const rt = rtRef.current; const curPlayer = rt.activeSlot === 0 ? player0 : player1;
    if (command.action === 'stop') {
      rt.sessionSeq += 1; clearGap(); rt.advancing = false; rt.preloaded = null; rt.loadedUrl = null; rt.bundle = null;
      try { player0.pause(); } catch {} try { player1.pause(); } catch {}
      clearAudioLockScreen(rt, curPlayer); return;
    }
    if (command.action === 'pause') { clearGap(); try { curPlayer.pause(); } catch {} useQuranAudioStore.getState().syncHostState({ isPlaying: false }); return; }
    if (command.action === 'resume') { clearGap(); try { curPlayer.play(); } catch {} return; }
    if (command.action === 'play' && command.surah && command.ayah) {
      void executePlay(command.surah, command.ayah, command.reciterId ?? useQuranAudioStore.getState().reciterId, command.playbackRate ?? 1, Boolean(command.fastSingle));
    }
  }, [command]);

  const status = activeSlot === 0 ? status0 : status1;
  useEffect(() => {
    const rt = rtRef.current; const state = useQuranAudioStore.getState(); const curP = rt.activeSlot === 0 ? player0 : player1;
    if (state.isActive && !rt.isPausedForGap && status.playing !== state.isPlaying) state.syncHostState({ isPlaying: status.playing });
    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;
    if (rt.pendingSeekSec !== null) {
      if (status.isLoaded && status.duration > 0) {
        const sec = rt.pendingSeekSec; rt.pendingSeekSec = null;
        void curP.seekTo(sec).then(() => { if (useQuranAudioStore.getState().isActive) curP.play(); });
      }
      return;
    }
    if (status.playing) rt.wasPlaying = true;
    const active = state.activeAyah; if (!active) return;
    const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
    const endSec = active.ayah === lastAyahNum && status.duration > rt.expectedEndSec + 0.35 ? Math.max(rt.expectedEndSec, status.duration - 0.15) : rt.expectedEndSec;

    const finish = () => processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (status.playing && status.duration > 0 && status.currentTime >= Math.max(0, rt.expectedStartSec - 0.8)) rt.hasEnteredRange = true;
      if (rt.hasEnteredRange && rt.wasPlaying && status.duration > 0 && status.currentTime >= endSec - 0.08) finish();
      return;
    }
    if (status.playing && status.duration > 0 && status.currentTime < status.duration - 0.25) rt.hasEnteredRange = true;
    if (rt.hasEnteredRange && rt.wasPlaying && !status.playing && status.duration > 0 && status.currentTime >= status.duration - 0.35) {
      rt.wasPlaying = false; finish();
    }
  }, [activeSlot, status.currentTime, status.duration, status.isLoaded, status.playing]);
}
