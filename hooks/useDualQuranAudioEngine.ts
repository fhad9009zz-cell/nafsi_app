import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { LogBox, Platform } from 'react-native';
import { processAyahCompletion } from '@/lib/quranAudioCompletion';
import { getCachedAyahAudioUriAsync, getCachedSurahBundleAsync, prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getBundledOfflineAyahUriAsync } from '@/lib/quranOfflineAssets';
import { applyPlayerPlaybackRate, clearAudioLockScreen, isAudioNetOnlineAsync, IS_EXPO_GO, prepareStandbyAyah, updateAudioLockScreen, type EngineRuntime } from '@/lib/quranAudioDualQueue';
import { getEveryAyahUrl, getReciterMeta, getSurahAudioBundle } from '@/lib/quranAudioTimings';
import { getAyahNeighbor, getSurahAyahs } from '@/lib/quranDb';
import { stopExternalAudioPreview, useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { QuranReciterId } from '@/types/quran';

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
    return () => { s0.remove(); s1.remove(); clearGap(); clearAudioLockScreen(rtRef.current, player0); clearAudioLockScreen(rtRef.current, player1); try { player0.pause(); } catch {} try { player1.pause(); } catch {} };
  }, []);

  const ensureBgAudioMode = () => Platform.OS === 'web' ? Promise.resolve() : setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMixPersistent' }).catch(() => setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {}));
  const pauseAllPlayers = () => { try { player0.pause(); } catch {} try { player1.pause(); } catch {} };
  const clearGap = () => { if (rtRef.current.gapTimer) { clearTimeout(rtRef.current.gapTimer); rtRef.current.gapTimer = null; } rtRef.current.isPausedForGap = false; };

  const triggerStandby = (seq: number, slot: 0 | 1, surah: number, nextAyah: number, reciterId: QuranReciterId) => {
    const rt = rtRef.current;
    standbyRequestedSeqRef.current = rt.playSeq;
    standbyAppliedRateKeyRef.current = '';
    void prefetchAyahAudioAsync(reciterId, surah, nextAyah).catch(() => {});
    const afterNext = rt.surah === surah ? rt.surahAyahs.find((a) => a.ayah === nextAyah + 1) : undefined;
    if (afterNext) void prefetchAyahAudioAsync(reciterId, surah, afterNext.ayah).catch(() => {});
    void prepareStandbyAyah({ rt, sessionSeq: seq, standbySlot: slot, standbyPlayer: slot === 0 ? player0 : player1, surah, nextAyah, reciterId });
  };

  const syncTimedBundleVisualAyah = (
    rt: EngineRuntime,
    player: typeof player0,
    currentTime: number,
    state: ReturnType<typeof useQuranAudioStore.getState>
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

  const executePlay = async (targetSurah: number, targetAyah: number, reciterId: QuranReciterId, playbackRate = rtRef.current.playbackRate || 1, fastSingle = false) => {
    const rt = rtRef.current; rt.lockScreenFailed = false; clearGap(); stopExternalAudioPreview(); await ensureBgAudioMode();
    const mySeq = ++rt.sessionSeq; rt.advancing = true; rt.preloaded = null; rt.playbackRate = playbackRate;
    rt.lastSyncedClockSec = -1; rateAppliedPlaySeqRef.current = -1; standbyAppliedRateKeyRef.current = ''; standbyRequestedSeqRef.current = -1;
    const store = useQuranAudioStore.getState(); store.syncHostState({ isLoading: true, errorMsg: null });
    const p = rt.activeSlot === 0 ? player0 : player1; const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;
    try {
      if (rt.surah !== targetSurah || rt.surahAyahs.length === 0) rt.surahAyahs = await getSurahAyahs(targetSurah);
      if (rt.sessionSeq !== mySeq) return;
      const ayahObj = rt.surahAyahs.find((a) => a.ayah === targetAyah) ?? rt.surahAyahs[0];
      if (!ayahObj) { store.syncHostState({ isLoading: false, errorMsg: 'تعذر تحميل الآية.' }); return; }

      const meta = getReciterMeta(reciterId);
      const [cachedUri, cachedBundle] = await Promise.all([
        getCachedAyahAudioUriAsync(reciterId, targetSurah, ayahObj.ayah),
        getCachedSurahBundleAsync(reciterId, targetSurah),
      ]);
      if (rt.sessionSeq !== mySeq) return;
      const hasSurahStream = Boolean(meta.qcomId || (meta.mp3QuranReadId && meta.mp3QuranServer));
      const netOk = (cachedUri || cachedBundle) ? true : await isAudioNetOnlineAsync();
      if (rt.sessionSeq !== mySeq) return;
      const preferBundle = (Boolean(cachedBundle) && (!cachedUri || store.mode === 'continuous')) || (!fastSingle && store.mode === 'continuous' && netOk && hasSurahStream);
      if (preferBundle) {
        if (cachedBundle) rt.bundle = cachedBundle;
        else if (rt.surah !== targetSurah || rt.reciterId !== reciterId || !rt.bundle) rt.bundle = await getSurahAudioBundle(reciterId, targetSurah);
        if (rt.sessionSeq !== mySeq) return;
        const tm = rt.bundle?.isTimed ? rt.bundle.timings.find((t) => t.ayah === ayahObj.ayah) : undefined;
        if (rt.bundle?.isTimed && tm) {
          rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = false;
          const leadMargin = meta.qcomId ? 0.45 : 0.85;
          const seekTarget = ayahObj.ayah === 1 ? 0 : Math.max(0, tm.startSec - leadMargin);
          rt.expectedStartSec = tm.startSec; rt.expectedEndSec = tm.endSec;
          rt.hasEnteredRange = ayahObj.ayah === 1;
          rt.playSeq += 1; rt.playStartedAtMs = Date.now(); rt.wasPlaying = false;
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
          updateAudioLockScreen(rt, p, ayahObj, reciterId); return;
        }
      }

      const bundledUri = !cachedUri && !netOk ? await getBundledOfflineAyahUriAsync(targetSurah, ayahObj.ayah) : null;
      const uri = cachedUri ?? (netOk ? getEveryAyahUrl(reciterId, targetSurah, ayahObj.ayah) : bundledUri);
      if (!cachedUri && netOk && uri) void prefetchAyahAudioAsync(reciterId, targetSurah, ayahObj.ayah).catch(() => {});
      if (!uri || rt.sessionSeq !== mySeq) {
        if (rt.sessionSeq === mySeq) store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: !netOk ? 'لا يوجد اتصال بالإنترنت ولم تُحمَّل هذه السورة بصوت هذا القارئ — حمّلها من زر «أوفلاين».' : 'تعذر جلب التلاوة.' });
        return;
      }

      rt.surah = targetSurah; rt.reciterId = reciterId; rt.isEveryAyahFallback = true;
      rt.expectedStartSec = 0; rt.expectedEndSec = 99999; rt.hasEnteredRange = false;
      rt.loadedUrl = uri; rt.wasPlaying = false; rt.pendingSeekSec = null; rt.playSeq += 1;
      try { (otherSlot === 0 ? player0 : player1).pause(); } catch {}
      p.replace({ uri });
      applyPlayerPlaybackRate(p, playbackRate);
      rt.playStartedAtMs = Date.now();
      p.play();
      store.syncHostState({ isActive: true, isLoading: false, isFullSurahMode: false, activeAyah: ayahObj, currentTimeSec: 0, errorMsg: null });
      updateAudioLockScreen(rt, p, ayahObj, reciterId);
      const nextObj = rt.surahAyahs.find((a) => a.ayah === ayahObj.ayah + 1);
      if (nextObj && store.mode !== 'single_ayah') {
        triggerStandby(mySeq, otherSlot, targetSurah, nextObj.ayah, reciterId);
      } else if (!nextObj && store.mode === 'continuous' && targetSurah < 114) {
        void prefetchAyahAudioAsync(reciterId, targetSurah + 1, 1).catch(() => {});
      }
    } catch { if (rt.sessionSeq === mySeq) store.syncHostState({ isLoading: false, isPlaying: false, errorMsg: 'تعذر تشغيل التلاوة.' }); }
    finally { if (rt.sessionSeq === mySeq) rt.advancing = false; }
  };

  const executeSkip = async (delta: 1 | -1) => {
    const st = useQuranAudioStore.getState(); const curr = st.activeAyah; if (!st.isActive || !curr) return;
    clearGap(); const mySeq = ++rtRef.current.sessionSeq; const rt = rtRef.current; const curSlot = rt.activeSlot; const p = curSlot === 0 ? player0 : player1;
    let nb = rt.surah === curr.surah && rt.surahAyahs.length > 0 ? rt.surahAyahs.find((a) => a.ayah === curr.ayah + delta) ?? null : null;
    if (!nb) { nb = await getAyahNeighbor(curr.surah, curr.ayah, delta); if (rt.sessionSeq !== mySeq || !useQuranAudioStore.getState().isActive) return; }
    if (!nb) return;
    if (st.mode === 'single_ayah') { await executePlay(nb.surah, nb.ayah, st.reciterId, rt.playbackRate || 1, true); return; }
    if (rt.bundle?.isTimed && !rt.isEveryAyahFallback && rt.loadedUrl === rt.bundle.url && nb.surah === rt.surah) {
      const tm = rt.bundle.timings.find((t) => t.ayah === nb.ayah);
      if (tm) {
        rt.expectedStartSec = tm.startSec; rt.expectedEndSec = tm.endSec; rt.hasEnteredRange = nb.ayah === 1; rt.wasPlaying = true; rt.playSeq += 1; rt.playStartedAtMs = Date.now(); rt.pendingSeekSec = null;
        st.syncHostState({ activeAyah: nb, isLoading: false, isPlaying: true, errorMsg: null });
        updateAudioLockScreen(rt, p, nb, st.reciterId);
        const skipMargin = getReciterMeta(st.reciterId).qcomId ? 0.45 : 0.85;
        await p.seekTo(nb.ayah === 1 ? 0 : Math.max(0, tm.startSec - skipMargin));
        if (rt.sessionSeq === mySeq && useQuranAudioStore.getState().isActive) try { rt.playStartedAtMs = Date.now(); applyPlayerPlaybackRate(p, rt.playbackRate || 1); p.play(); } catch {}
        return;
      }
    }
    if (delta === 1 && rt.isEveryAyahFallback && rt.preloaded && rt.preloaded.surah === nb.surah && rt.preloaded.ayah === nb.ayah && rt.preloaded.slot !== curSlot) {
      const pre = rt.preloaded; const np = pre.slot === 0 ? player0 : player1;
      rt.activeSlot = pre.slot; rt.preloaded = null; rt.wasPlaying = false; rt.hasEnteredRange = false;
      rt.loadedUrl = pre.uri; rt.playSeq += 1; rt.playStartedAtMs = Date.now();
      setActiveSlot(pre.slot);
      st.syncHostState({ activeAyah: nb, isLoading: false, isPlaying: true, errorMsg: null });
      try { applyPlayerPlaybackRate(np, rt.playbackRate || 1); np.play(); } catch {}
      setTimeout(() => { if (rt.sessionSeq === mySeq && rt.activeSlot !== curSlot) try { (curSlot === 0 ? player0 : player1).pause(); } catch {} }, 35);
      updateAudioLockScreen(rt, np, nb, st.reciterId);
      const aft = rt.surahAyahs.find((a) => a.ayah === nb.ayah + 1);
      if (aft) triggerStandby(mySeq, curSlot, nb.surah, aft.ayah, st.reciterId);
      return;
    }
    st.syncHostState({ activeAyah: nb, isLoading: true }); await executePlay(nb.surah, nb.ayah, st.reciterId, rt.playbackRate || 1, false);
  };

  useEffect(() => {
    if (!command || command.nonce === rtRef.current.lastNonce) return;
    rtRef.current.lastNonce = command.nonce; const rt = rtRef.current; const curP = rt.activeSlot === 0 ? player0 : player1;
    if (command.action === 'stop') { rt.sessionSeq += 1; rt.lastSyncedClockSec = -1; rateAppliedPlaySeqRef.current = -1; standbyAppliedRateKeyRef.current = ''; standbyRequestedSeqRef.current = -1; rt.wasPlaying = false; rt.hasEnteredRange = false; clearGap(); rt.advancing = false; rt.preloaded = null; rt.loadedUrl = null; rt.bundle = null; pauseAllPlayers(); clearAudioLockScreen(rt, player0); clearAudioLockScreen(rt, player1); return; }
    if (command.action === 'pause') { rt.pendingSeekSec = null; rt.advancing = false; rt.wasPlaying = false; clearGap(); pauseAllPlayers(); useQuranAudioStore.getState().syncHostState({ isPlaying: false, isLoading: false }); return; }
    if (command.action === 'resume') { clearGap(); stopExternalAudioPreview(); rt.lockScreenFailed = false; void ensureBgAudioMode(); if (!rt.loadedUrl) { const a = useQuranAudioStore.getState().activeAyah; if (a) void executePlay(a.surah, a.ayah, useQuranAudioStore.getState().reciterId); return; } rt.playStartedAtMs = Date.now(); try { applyPlayerPlaybackRate(curP, rt.playbackRate || 1); curP.play(); } catch {} const curA = useQuranAudioStore.getState().activeAyah; if (curA) updateAudioLockScreen(rt, curP, curA, useQuranAudioStore.getState().reciterId); return; }
    if (command.action === 'skip' && command.skipDelta) { void executeSkip(command.skipDelta); return; }
    if (command.action === 'play' && command.surah && command.ayah) void executePlay(command.surah, command.ayah, command.reciterId ?? useQuranAudioStore.getState().reciterId, command.playbackRate ?? 1, Boolean(command.fastSingle));
  }, [command]);

  onStatusEventRef.current = (slot, st) => {
    const rt = rtRef.current; const state = useQuranAudioStore.getState();
    if (slot !== rt.activeSlot || !state.isActive || rt.advancing || rt.isPausedForGap || rt.pendingSeekSec !== null) return;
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
        rt.completedPlaySeq = rt.playSeq; rt.wasPlaying = false;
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
    const rt = rtRef.current; const state = useQuranAudioStore.getState();
    const curP = rt.activeSlot === 0 ? player0 : player1; const st = rt.activeSlot === 0 ? status0 : status1;
    const otherSlot: 0 | 1 = rt.activeSlot === 0 ? 1 : 0;
    const standbyP = otherSlot === 0 ? player0 : player1;
    const standbySt = otherSlot === 0 ? status0 : status1;

    if (state.isActive && !rt.isPausedForGap && st.playing !== state.isPlaying) state.syncHostState({ isPlaying: st.playing });
    if (state.isActive && st.isLoaded) {
      const wholeSec = Math.floor(Math.max(0, st.currentTime || 0));
      const wholeDur = Math.floor(Math.max(0, st.duration || 0));
      if (wholeSec !== rt.lastSyncedClockSec || wholeDur !== Math.floor(state.durationSec || 0)) {
        rt.lastSyncedClockSec = wholeSec;
        state.syncHostState({ currentTimeSec: st.currentTime || 0, durationSec: st.duration || 0 });
      }
    }
    if (state.isActive && st.playing && st.isLoaded && rateAppliedPlaySeqRef.current !== rt.playSeq) {
      rateAppliedPlaySeqRef.current = rt.playSeq;
      applyPlayerPlaybackRate(curP, rt.playbackRate || 1);
    }
    if (state.isActive && st.playing && st.isLoaded && !rt.lockScreenOn && !rt.lockScreenFailed && state.activeAyah) updateAudioLockScreen(rt, curP, state.activeAyah, state.reciterId);

    if (rt.isEveryAyahFallback && state.isActive && state.mode !== 'single_ayah' && !rt.advancing) {
      if (rt.preloaded && rt.preloaded.slot === otherSlot && standbySt.isLoaded && standbySt.duration > 0) {
        const preKey = `${rt.playSeq}:${rt.preloaded.surah}:${rt.preloaded.ayah}:${rt.playbackRate || 1}`;
        if (standbyAppliedRateKeyRef.current !== preKey) {
          standbyAppliedRateKeyRef.current = preKey;
          applyPlayerPlaybackRate(standbyP, rt.playbackRate || 1);
        }
      } else if (!rt.preloaded && st.playing && standbyRequestedSeqRef.current !== rt.playSeq && state.activeAyah) {
        const nextObj = rt.surah === state.activeAyah.surah ? rt.surahAyahs.find((a) => a.ayah === state.activeAyah!.ayah + 1) : undefined;
        if (nextObj) triggerStandby(rt.sessionSeq, otherSlot, state.activeAyah.surah, nextObj.ayah, state.reciterId);
      }
    }

    if (!state.isActive || rt.advancing || rt.isPausedForGap) return;
    if (rt.pendingSeekSec !== null && st.isLoaded && st.duration > 0) {
      const sec = rt.pendingSeekSec; const mySeq = rt.sessionSeq; rt.pendingSeekSec = null;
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
      const active = state.activeAyah; if (!active) return;
      const stState = (st as { playbackState?: string }).playbackState;
      const didFinish = Boolean((st as { didJustFinish?: boolean }).didJustFinish) || stState === 'ended';
      const atTrueEnd = st.isLoaded && !st.playing && !st.isBuffering && st.duration > 0.15 && st.currentTime >= st.duration - 0.12;
      if (state.mode === 'continuous' && state.gapStyle === 'gapless') {
        if (st.playing && st.duration > 0) {
          syncTimedBundleVisualAyah(rt, curP, st.currentTime, state);
        } else if (rt.wasPlaying && (didFinish || atTrueEnd) && rt.completedPlaySeq !== rt.playSeq) {
          rt.completedPlaySeq = rt.playSeq; rt.wasPlaying = false;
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
  }, [activeSlot, status0.currentTime, status0.duration, status0.isLoaded, status0.playing, status0.isBuffering, status1.currentTime, status1.duration, status1.isLoaded, status1.playing, status1.isBuffering]);
}