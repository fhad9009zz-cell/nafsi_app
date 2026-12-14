import { create } from 'zustand';
import { getAyahNeighbor } from '@/lib/quranDb';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

export type PlaybackMode = 'continuous' | 'single_ayah' | 'hifz_loop';
export type GapStyle = 'gapless' | 'pause_after_ayah';
export type HifzMaskMode = 'off' | 'first_word' | 'hidden';

export interface QuranAudioCommand {
  nonce: number;
  action: 'play' | 'pause' | 'resume' | 'stop' | 'skip';
  skipDelta?: 1 | -1;
  reciterId?: QuranReciterId;
  surah?: number;
  ayah?: number;
  page?: number;
  mode?: PlaybackMode;
  loopStartAyah?: number;
  loopEndAyah?: number;
  repeatTarget?: number;
  playbackRate?: number;
  fastSingle?: boolean;
}

interface QuranAudioState {
  isActive: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFullSurahMode: boolean;
  errorMsg: string | null;
  reciterId: QuranReciterId;
  activeAyah: QuranAyahRecord | null;
  mode: PlaybackMode;
  gapStyle: GapStyle;
  repeatTarget: number;
  repeatDone: number;
  loopStartAyah: number | null;
  loopEndAyah: number | null;
  hifzMaskMode: HifzMaskMode;
  currentTimeSec: number;
  durationSec: number;
  command: QuranAudioCommand | null;

  startContinuousFrom: (
    ayah: QuranAyahRecord,
    reciterId: QuranReciterId
  ) => void;
  playSingleAyah: (
    ayah: QuranAyahRecord,
    reciterId: QuranReciterId,
    playbackRate?: number,
    fastSingle?: boolean
  ) => void;
  startHifzLoop: (params: {
    surah: number;
    page: number;
    startAyah: number;
    endAyah: number;
    repeatTarget: number;
    reciterId: QuranReciterId;
  }) => void;
  togglePlayPause: () => void;
  skipAyah: (direction: 1 | -1) => void;
  stopAudio: () => void;
  switchReciterLive: (reciterId: QuranReciterId) => void;
  setGapStyle: (style: GapStyle) => void;
  setRepeatTarget: (count: number) => void;
  setHifzMaskMode: (mode: HifzMaskMode) => void;
  syncHostState: (patch: Partial<QuranAudioState>) => void;
}

let cmdSeq = 1;
let pendingSkipRef: { surah: number; ayah: number } | null = null;
let externalAudioStopper: (() => void) | null = null;
export function registerExternalAudioStopper(fn: (() => void) | null): void { externalAudioStopper = fn; }
export function stopExternalAudioPreview(): void { try { externalAudioStopper?.(); } catch {} }

export const useQuranAudioStore = create<QuranAudioState>((set, get) => ({
  isActive: false,
  isPlaying: false,
  isLoading: false,
  isFullSurahMode: false,
  errorMsg: null,
  reciterId: 'Alafasy_128kbps',
  activeAyah: null,
  mode: 'continuous',
  gapStyle: 'gapless',
  repeatTarget: 3,
  repeatDone: 0,
  loopStartAyah: null,
  loopEndAyah: null,
  hifzMaskMode: 'off',
  currentTimeSec: 0,
  durationSec: 0,
  command: null,

  startContinuousFrom: (ayah, reciterId) => {
    stopExternalAudioPreview();
    cmdSeq += 1;
    set({
      isActive: true,
      isLoading: true,
      errorMsg: null,
      reciterId,
      activeAyah: ayah,
      mode: 'continuous',
      loopStartAyah: null,
      loopEndAyah: null,
      repeatDone: 0,
      command: {
        nonce: cmdSeq,
        action: 'play',
        reciterId,
        surah: ayah.surah,
        ayah: ayah.ayah,
        page: ayah.page,
        mode: 'continuous',
      },
    });
  },

  playSingleAyah: (ayah, reciterId, playbackRate = 1, fastSingle = false) => {
    stopExternalAudioPreview();
    cmdSeq += 1;
    set({
      isActive: true,
      isLoading: true,
      errorMsg: null,
      reciterId,
      activeAyah: ayah,
      mode: 'single_ayah',
      loopStartAyah: ayah.ayah,
      loopEndAyah: ayah.ayah,
      repeatDone: 0,
      command: {
        nonce: cmdSeq,
        action: 'play',
        reciterId,
        surah: ayah.surah,
        ayah: ayah.ayah,
        page: ayah.page,
        mode: 'single_ayah',
        playbackRate,
        fastSingle,
      },
    });
  },

  startHifzLoop: ({
    surah,
    page,
    startAyah,
    endAyah,
    repeatTarget,
    reciterId,
  }) => {
    stopExternalAudioPreview();
    cmdSeq += 1;
    const minA = Math.min(startAyah, endAyah);
    const maxA = Math.max(startAyah, endAyah);
    set({
      isActive: true,
      isLoading: true,
      errorMsg: null,
      reciterId,
      mode: 'hifz_loop',
      loopStartAyah: minA,
      loopEndAyah: maxA,
      repeatTarget,
      repeatDone: 0,
      command: {
        nonce: cmdSeq,
        action: 'play',
        reciterId,
        surah,
        ayah: minA,
        page,
        mode: 'hifz_loop',
        loopStartAyah: minA,
        loopEndAyah: maxA,
        repeatTarget,
      },
    });
  },

  togglePlayPause: () => {
    const { isActive, isPlaying } = get();
    if (!isActive) return;
    if (!isPlaying) stopExternalAudioPreview();
    cmdSeq += 1;
    set({ isPlaying: !isPlaying, command: { nonce: cmdSeq, action: isPlaying ? 'pause' : 'resume' } });
  },

  skipAyah: (direction) => {
    const { isActive, activeAyah, reciterId, mode } = get();
    if (!isActive || !activeAyah) return;
    const base = pendingSkipRef ?? { surah: activeAyah.surah, ayah: activeAyah.ayah };
    set({ isLoading: true, errorMsg: null });
    void getAyahNeighbor(base.surah, base.ayah, direction).then((neighbor) => {
      const latest = get();
      if (!neighbor || !latest.isActive) { pendingSkipRef = null; return; }
      pendingSkipRef = { surah: neighbor.surah, ayah: neighbor.ayah };
      if (mode === 'single_ayah') latest.playSingleAyah(neighbor, reciterId);
      else latest.startContinuousFrom(neighbor, reciterId);
      setTimeout(() => { pendingSkipRef = null; }, 350);
    }).catch(() => { pendingSkipRef = null; set({ isLoading: false }); });
  },

  stopAudio: () => {
    cmdSeq += 1;
    set({
      isActive: false,
      isPlaying: false,
      isLoading: false,
      isFullSurahMode: false,
      activeAyah: null,
      errorMsg: null,
      repeatDone: 0,
      currentTimeSec: 0,
      durationSec: 0,
      command: {
        nonce: cmdSeq,
        action: 'stop',
      },
    });
  },

  switchReciterLive: (reciterId) => {
    const { isActive, activeAyah, mode, loopStartAyah, loopEndAyah, repeatTarget } = get();
    set({ reciterId });
    if (!isActive || !activeAyah) return;
    stopExternalAudioPreview();
    cmdSeq += 1;
    set({
      isLoading: true,
      errorMsg: null,
      command: {
        nonce: cmdSeq,
        action: 'play',
        reciterId,
        surah: activeAyah.surah,
        ayah: activeAyah.ayah,
        page: activeAyah.page,
        mode,
        loopStartAyah: loopStartAyah ?? undefined,
        loopEndAyah: loopEndAyah ?? undefined,
        repeatTarget,
      },
    });
  },

  setGapStyle: (gapStyle) => set({ gapStyle }),
  setRepeatTarget: (repeatTarget) => set({ repeatTarget, repeatDone: 0 }),
  setHifzMaskMode: (hifzMaskMode) => set({ hifzMaskMode }),
  syncHostState: (patch) => set(patch),
}));
