import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { LogBox, Platform } from 'react-native';
import { processAyahCompletion } from '@/lib/quranAudioCompletion';
import { getCachedAyahAudioUriAsync } from '@/lib/quranAudioCache';
import { applyPlayerPlaybackRate, clearAudioLockScreen, IS_EXPO_GO, prepareStandbyAyah, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { getEveryAyahUrl, getReciterMeta, getSurahAudioBundle } from '@/lib/quranAudioTimings';
import { getSurahAyahs } from '@/lib/quranDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

export function useDualQuranAudioEngine() {
  const player0 = useAudioPlayer(null, { updateInterval: 50 });
  const player1 = useAudioPlayer(null, { updateInterval: 50 });
  const status0 = useAudioPlayerStatus(player0);
  const status1 = useAudioPlayerStatus(player1);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const command = useQuranAudioStore((s) => s.command);
  const onStatusEventRef = useRef<(slot: 0 | 1, st: AudioStatus) => void>(() => {});

  const rtRef = useRef<EngineRuntime>({
    sessionSeq: 0, activeSlot: 0, surah: 0, reciterId: 'Alafasy_128kbps', surahAyahs: [], bundle: null,
    isEveryAyahFallback: false, loadedUrl: null, pendingSeekSec: null, expectedStartSec: 0, expectedEndSec: 99999,
    hasEnteredRange: false, lastCompletionMs: 0, playSeq: 0, completedPlaySeq: -1, playStartedAtMs: 0, wasPlaying: false, advancing: false, isPausedForGap: false,
    lockScreenOn: false, lockScreenFailed: false, lastNonce: 0, lastSyncedClockSec: -1, gapTimer: null, playbackRate: 1, preloaded: null,
  });

  useEffect(() => {
    if (Platform.OS !== 'web') {
      if (Platform.OS === 'android') LogBox.ignoreLogs(['Failed to activate lock screen', 'Failed to start the expo-audio', ...(IS_EXPO_GO ? ['expo-notifications'] : [])]);
      void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO, interruptionMode: 'doNotMix' }).catch(() => {});
    }
    const s0 = player0.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(0, st));
    const s1 = player1.addListener('playbackStatusUpdate', (st) => onStatusEventRef.current(1, st));
    return () => { s0.remove(); s1.remove(); clearGap(); try { player0.pause(); } catch {} try { player1.pause(); } catch {} };
  }, []);

  const ensureBgAudioMode = () => Platform.OS === 'web' ? Promise.resolve() : setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO, interruptionMode: 'doNotMix' }).catch(() => {});
  const pauseAllPlayers = () => { try { player0.pause(); } catch {} try { player1.pause(); } catch {} };
  const clearGap = () => {
    if (rtRef.current.gapTimer) { clearTimeout(rtRef.current.gapTimer); rtRef.current.gapTimer = null; }
    rtRef.current.isPausedForGap = false;
  };
  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    void prepareStandbyAyah({ rt: rtRef.current, sessionSeq: seq, standbySlot: slot, standbyPlayer: slot === 0 ? player0 : player1, surah, nextAyah, reciterId });
  };

  const executePlay = async (targetSurah: number, targetAyah: number, reciterId: QuranReciterId, playbackRate = rtRef.current.playbackRate, fastSingle = false) => {
    const rt = rtRef.current; rt.playbackRate = playbackRate; rt.lockScreenFailed = false; clearGap(); pauseAllPlayers(); stopExternalAudioPreview();
    const mySeq = ++rt.sessionSeq; rt.advancing = true; rt.preloaded = null;
    await ensureBgAudioMode();
    if (rt.sessionSeq !== mySeq) return;
    const store = useQuranAudioStore.getState(); store.syncHostState({ isLoading: true, errorMsg: null });
    const p = rt.activeSlot === 0 ? player0 : player1; const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;

    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) rt.surahAyahs = await getSurahAyahs(targetSurah);
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) { store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' }); return; }

      const meta = getReciterMeta(reciterId);
      const preferStream = !fastSingle && store.mode === 'continuous' && !meta.everyAyahFolder;
      if (preferStream) {
        if (rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle) rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
        if (rt.sessionSeq !== mySeq) return;
        if (rt.bundle?.isTimed) {
          rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = false;
          const tm = rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) ?? rt.bundle.timings[0];
          rt.expectedStartSec = tm?.startSec ?? 0; rt.expectedEndSec = tm?.endSec ?? 99999; rt.hasEnteredRange = false;
          rt.playSeq += 1; rt.playStartedAtMs = Date.now(); rt.wasPlaying = false;
          try { (otherSlot === 0 ? player0 : player1).pause(); } catch {}
          if (rt.loadedUrl !== rt.bundle.url) {
            rt.loadedUrl = rt.bundle.url;
            rt.pendingSeekSec = rt.expectedStartSec > 0.2 ? rt.expectedStartSec : null;
            p.replace({ uri: rt.bundle.url }); applyPlayerPlaybackRate(p, playbackRate);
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
      rt.playSeq += 1; rt.playStartedAtMs = Date.now();
      try { (otherSlot === 0 ? player0 : player1).pause(); } catch {}
      p.replace({ uri }); applyPlayerPlaybackRate(p, playbackRate);
      p.play();
      store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, errorMsg: null });
      updateAudioLockScreen(rt, p, ayahObj, reciterId);
      if (store.mode === 'hifz_loop') {
        const lStart = store.loopStartAyah ?? ayahObj.ayah;
        const lEnd = store.loopEndAyah ?? ayahObj.ayah;
        const standbyNum = ayahObj.ayah < lEnd ? ayahObj.ayah + 1 : (lStart < lEnd ? lStart : null);
        if (standbyNum !== null) triggerStandby(mySeq, otherSlot, targetSurah, standbyNum, reciterId);
      } else if (store.mode !== 'single_ayah') {
        const nextObj = rt.surahAyahs.find((a) => a.ayah === ayahObj.ayah + 1);
        if (nextObj) triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
      }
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
    if (command.action === 'pause') { clearGap(); pauseAllPlayers(); useQuranAudioStore.getState().syncHostState({ isPlaying: false }); return; }
    if (command.action === 'resume') {
      clearGap(); stopExternalAudioPreview(); rt.lockScreenFailed = false;
      const resumeSeq = rt.sessionSeq;
      try { (rt.activeSlot === 0 ? player1 : player0).pause(); } catch {}
      void ensureBgAudioMode().then(() => {
        if (rt.sessionSeq !== resumeSeq || !useQuranAudioStore.getState().isActive) return;
        try { curPlayer.play(); } catch {}
        const curAyah = useQuranAudioStore.getState().activeAyah;
        if (curAyah) updateAudioLockScreen(rt, curPlayer, curAyah, useQuranAudioStore.getState().reciterId);
      });
      return;
    }
    if (command.action === 'play' && command.surah && command.ayah) {
      void executePlay(command.surah, command.ayah, command.reciterId ?? useQuranAudioStore.getState().reciterId, command.playbackRate ?? 1, Boolean(command.fastSingle));
    }
  }, [command]);

  onStatusEventRef.current = (slot, st) => {
    const rt = rtRef.current; const state = useQuranAudioStore.getState();
    if (slot !== rt.activeSlot || !state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null) return;
    if (st.playing) rt.wasPlaying = true;
    const active = state.activeAyah; if (!active) return;
    if (!rt.bundle || !rt.bundle.isTimed || rt.isEveryAyahFallback) {
      if (st.playing && st.duration > 0 && st.currentTime < st.duration - 0.22) rt.hasEnteredRange = true;
      const trimLead = state.mode !== 'single_ayah' && state.gapStyle === 'gapless' && rt.preloaded ? (st.duration > 2.6 ? 0.34 : st.duration > 1.3 ? 0.22 : 0.16) : 0.16;
      const nearEnd = state.mode !== 'single_ayah' && rt.hasEnteredRange && rt.wasPlaying && st.playing && st.duration > 0.45 && st.currentTime >= st.duration - trimLead;
      const armed = rt.wasPlaying || (Date.now() - rt.playStartedAtMs > 250 && st.isLoaded && st.duration > 0 && st.currentTime >= st.duration - 0.15);
      const ended = nearEnd || (armed && (Boolean((st as { didJustFinish?: boolean }).didJustFinish) || (rt.hasEnteredRange && rt.wasPlaying && !st.playing && st.duration > 0 && st.currentTime >= st.duration - 0.5)));
      if (ended && rt.completedPlaySeq !== rt.playSeq) { rt.wasPlaying = false; processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby }); }
    }
  };
  const d0 = Boolean((status0 as { didJustFinish?: boolean }).didJustFinish);
  const d1 = Boolean((status1 as { didJustFinish?: boolean }).didJustFinish);
  useEffect(() => {
    const rt = rtRef.current; const state = useQuranAudioStore.getState();
    const curP = rt.activeSlot === 0 ? player0 : player1;
    const st = rt.activeSlot === 0 ? status0 : status1;
    const stDidFinish = rt.activeSlot === 0 ? d0 : d1;
    if (state.isActive && !rt.isPausedForGap && st.playing !== state.isPlaying) state.syncHostState({ isPlaying: st.playing });
    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;
    if (rt.pendingSeekSec !== null) {
      if (st.isLoaded && st.duration > 0) {
        const sec = rt.pendingSeekSec; const mySession = rt.sessionSeq; rt.pendingSeekSec = null;
        void curP.seekTo(sec).then(() => { if (rt.sessionSeq === mySession && useQuranAudioStore.getState().isActive) curP.play(); });
      }
      return;
    }
    if (st.playing) rt.wasPlaying = true;
    const active = state.activeAyah; if (!active) return;
    const lastAyahNum = rt.surahAyahs.length > 0 ? rt.surahAyahs[rt.surahAyahs.length - 1].ayah : active.ayah;
    const endSec = active.ayah === lastAyahNum && st.duration > rt.expectedEndSec + 0.35 ? Math.max(rt.expectedEndSec, st.duration - 0.15) : rt.expectedEndSec;
    const finish = () => processAyahCompletion({ rt, players: [player0, player1], setActiveSlot, executePlay, triggerStandby });
    if (rt.bundle && rt.bundle.isTimed && !rt.isEveryAyahFallback) {
      if (st.playing && st.duration > 0 && st.currentTime >= Math.max(0, rt.expectedStartSec - 0.8)) rt.hasEnteredRange = true;
      if (rt.hasEnteredRange && rt.wasPlaying && st.duration > 0 && st.currentTime >= endSec - 0.08 && rt.completedPlaySeq !== rt.playSeq) finish();
      return;
    }
    if (st.playing && st.duration > 0 && st.currentTime < st.duration - 0.22) rt.hasEnteredRange = true;
    const trimLead = state.mode !== 'single_ayah' && state.gapStyle === 'gapless' && rt.preloaded ? (st.duration > 2.6 ? 0.34 : st.duration > 1.3 ? 0.22 : 0.16) : 0.16;
      const nearEnd = state.mode !== 'single_ayah' && rt.hasEnteredRange && rt.wasPlaying && st.playing && st.duration > 0.45 && st.currentTime >= st.duration - trimLead;
    const armed = rt.wasPlaying || (Date.now() - rt.playStartedAtMs > 280 && st.isLoaded && st.duration > 0 && st.currentTime >= st.duration - 0.15);
    const endedNaturally = nearEnd || (armed && (stDidFinish || (rt.hasEnteredRange && rt.wasPlaying && !st.playing && st.duration > 0 && st.currentTime >= st.duration - 0.55)));
    if (endedNaturally && rt.completedPlaySeq !== rt.playSeq) { rt.wasPlaying = false; finish(); }
  }, [activeSlot, status0.currentTime, status0.duration, status0.isLoaded, status0.playing, d0, status1.currentTime, status1.duration, status1.isLoaded, status1.playing, d1]);
}
