import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { ChevronDown, Pause, Play, Square, Volume2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import {
  getReciterMeta,
  QURAN_RECITERS,
  resolveAyahAudioTarget,
  type ResolvedAyahAudio,
} from '@/lib/quranAudioTimings';
import { getSurahMeta } from '@/lib/quranDb';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord } from '@/types/quran';

export { QURAN_RECITERS };

interface QuranPagePlayerBarProps {
  ayahs: QuranAyahRecord[];
  currentStepKey: number;
  selectedAyah: QuranAyahRecord | null;
  stopSignal?: number;
  onActiveAyahChange: (ayah: QuranAyahRecord | null) => void;
  onPlaybackStarted?: () => void;
  onRequestNextSection: () => boolean;
  paperSurface: string;
  inkColor: string;
  mutedInk: string;
  accentSage: string;
  accentGold: string;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function QuranPagePlayerBar({
  ayahs,
  currentStepKey,
  selectedAyah,
  stopSignal = 0,
  onActiveAyahChange,
  onPlaybackStarted,
  onRequestNextSection,
  paperSurface,
  inkColor,
  mutedInk,
  accentSage,
  accentGold,
}: QuranPagePlayerBarProps) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  const reciterId = useQuranStore((s) => s.reciterId ?? 'Alafasy_128kbps');
  const setReciterId = useQuranStore((s) => s.setReciterId);

  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [activeTarget, setActiveTarget] = useState<ResolvedAyahAudio | null>(null);

  const wasPlayingRef = useRef(false);
  const loadedUrlRef = useRef<string | null>(null);
  const pendingSeekSecRef = useRef<number | null>(null);
  const advancingRef = useRef(false);
  const autoNextRef = useRef(false);
  const prevStepKeyRef = useRef(currentStepKey);

  const reciter = getReciterMeta(reciterId);

  useEffect(() => {
    if (stopSignal > 0 && isPlayingSeq) {
      setIsPlayingSeq(false);
      pendingSeekSecRef.current = null;
      try {
        player.pause();
      } catch {
        // ignore
      }
      onActiveAyahChange(null);
    }
  }, [stopSignal, isPlayingSeq, player, onActiveAyahChange]);

  useEffect(() => {
    if (prevStepKeyRef.current !== currentStepKey) {
      prevStepKeyRef.current = currentStepKey;
      if (isPlayingSeq) {
        autoNextRef.current = false;
        setActiveIdx(0);
      }
    }
  }, [currentStepKey, isPlayingSeq]);

  useEffect(() => {
    if (autoNextRef.current && ayahs.length > 0 && isPlayingSeq) {
      autoNextRef.current = false;
      setActiveIdx(0);
    }
  }, [ayahs, currentStepKey, isPlayingSeq]);

  useEffect(() => {
    if (!isPlayingSeq) return;
    const safeIdx = activeIdx < ayahs.length ? activeIdx : 0;
    const targetAyah = ayahs[safeIdx];
    if (!targetAyah) return;

    let cancelled = false;
    advancingRef.current = false;

    const loadAndPlay = async () => {
      setIsLoadingAudio(true);
      setAudioError(null);
      const resolved = await resolveAyahAudioTarget(
        reciter.id,
        targetAyah.surah,
        targetAyah.ayah
      );
      if (cancelled) return;
      setActiveTarget(resolved);

      try {
        const isSameUrl = loadedUrlRef.current === resolved.url;
        if (!isSameUrl) {
          loadedUrlRef.current = resolved.url;
          wasPlayingRef.current = false;
          pendingSeekSecRef.current =
            resolved.mode === 'timed_surah' && resolved.startSec !== null && resolved.startSec > 0.25
              ? resolved.startSec
              : null;
          player.replace({ uri: resolved.url });
        } else if (
          resolved.mode === 'timed_surah' &&
          resolved.startSec !== null &&
          Math.abs(status.currentTime - resolved.startSec) > 1.5
        ) {
          pendingSeekSecRef.current = resolved.startSec;
        } else {
          pendingSeekSecRef.current = null;
        }

        player.play();
        onActiveAyahChange(resolved.mode === 'full_surah' ? null : targetAyah);
      } catch {
        setIsPlayingSeq(false);
        setAudioError('تعذر تشغيل التلاوة — تأكد من توفر الإنترنت.');
      } finally {
        if (!cancelled) setIsLoadingAudio(false);
      }
    };

    void loadAndPlay();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, ayahs, isPlayingSeq, player, reciter.id]);

  useEffect(() => {
    if (!isPlayingSeq) return;
    if (
      pendingSeekSecRef.current !== null &&
      status.duration > 0
    ) {
      const targetSec = pendingSeekSecRef.current;
      pendingSeekSecRef.current = null;
      void player.seekTo(targetSec);
      return;
    }

    if (status.playing) {
      wasPlayingRef.current = true;
      setAudioError(null);
    }

    if (!activeTarget || advancingRef.current || pendingSeekSecRef.current !== null) return;

    const advanceAyahOrPage = () => {
      advancingRef.current = true;
      if (activeTarget.mode === 'full_surah') {
        const currSurah = ayahs[activeIdx]?.surah;
        const nextSurahIdx = ayahs.findIndex((a, idx) => idx > activeIdx && a.surah !== currSurah);
        if (nextSurahIdx >= 0) {
          setActiveIdx(nextSurahIdx);
        } else if (onRequestNextSection()) {
          autoNextRef.current = true;
        } else {
          setIsPlayingSeq(false);
          onActiveAyahChange(null);
        }
        return;
      }

      if (activeIdx + 1 < ayahs.length) {
        setActiveIdx((i) => i + 1);
      } else if (onRequestNextSection()) {
        autoNextRef.current = true;
      } else {
        setIsPlayingSeq(false);
        onActiveAyahChange(null);
      }
    };

    if (
      activeTarget.mode === 'timed_surah' &&
      activeTarget.endSec !== null &&
      wasPlayingRef.current &&
      status.duration > 0 &&
      status.currentTime >= activeTarget.endSec - 0.12
    ) {
      advanceAyahOrPage();
      return;
    }

    if (
      wasPlayingRef.current &&
      !status.playing &&
      status.duration > 0 &&
      status.currentTime >= status.duration - 0.35
    ) {
      wasPlayingRef.current = false;
      advanceAyahOrPage();
    }
  }, [
    activeIdx,
    activeTarget,
    ayahs,
    isPlayingSeq,
    onActiveAyahChange,
    onRequestNextSection,
    player,
    status.currentTime,
    status.duration,
    status.playing,
  ]);

  const handleTogglePlay = () => {
    setAudioError(null);
    if (isPlayingSeq) {
      setIsPlayingSeq(false);
      pendingSeekSecRef.current = null;
      try {
        player.pause();
      } catch {
        // ignore
      }
      return;
    }
    if (ayahs.length === 0) return;
    onPlaybackStarted?.();
    const foundIdx = selectedAyah
      ? ayahs.findIndex((a) => a.surah === selectedAyah.surah && a.ayah === selectedAyah.ayah)
      : 0;
    setActiveIdx(foundIdx >= 0 ? foundIdx : 0);
    setIsPlayingSeq(true);
  };

  const handleStop = () => {
    setIsPlayingSeq(false);
    setAudioError(null);
    autoNextRef.current = false;
    wasPlayingRef.current = false;
    loadedUrlRef.current = null;
    pendingSeekSecRef.current = null;
    setActiveTarget(null);
    try {
      player.pause();
    } catch {
      // ignore
    }
    onActiveAyahChange(null);
  };

  const currentAyah = isPlayingSeq ? ayahs[activeIdx] : null;
  const activeSurahName = currentAyah ? getSurahMeta(currentAyah.surah).name : '';

  return (
    <View>
      <View style={{ backgroundColor: paperSurface }} className="flex-row items-center justify-between rounded-2xl px-3 py-1.5">
        <View className="flex-row items-center gap-1.5">
          <Pressable onPress={handleTogglePlay} style={{ backgroundColor: accentSage }} className="flex-row items-center gap-1 rounded-xl px-3 py-1.5">
            {isLoadingAudio ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : isPlayingSeq ? (
              <Pause size={13} color="#FFFFFF" />
            ) : (
              <Play size={13} color="#FFFFFF" />
            )}
            <Text className="text-white text-[11px] font-bold">{isPlayingSeq ? 'إيقاف مؤقت' : 'تشغيل متواصل'}</Text>
          </Pressable>
          {isPlayingSeq ? (
            <Pressable onPress={handleStop} className="w-7 h-7 rounded-xl items-center justify-center bg-black/10">
              <Square size={12} color={inkColor} />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row items-center gap-2">
          {currentAyah ? (
            activeTarget?.mode === 'full_surah' ? (
              <Text style={{ color: accentGold }} className="text-[10px] font-bold">
                {activeSurahName} • {formatClock(status.currentTime)}
              </Text>
            ) : (
              <Text style={{ color: accentGold }} className="text-[11px] font-bold">
                آية {currentAyah.ayah}
              </Text>
            )
          ) : (
            <Text style={{ color: mutedInk }} className="text-[10px]">
              {QURAN_RECITERS.length} قراء
            </Text>
          )}

          <Pressable onPress={() => setPickerOpen(true)} className="flex-row items-center gap-1 rounded-lg px-2 py-1 bg-black/5">
            <ChevronDown size={12} color={mutedInk} />
            <Text style={{ color: inkColor }} className="text-[11px] font-bold">{reciter.label}</Text>
            <Volume2 size={12} color={accentGold} />
          </Pressable>
        </View>
      </View>

      {audioError ? (
        <Text style={{ color: '#C26D5B' }} className="text-[10px] font-semibold text-right mt-1 px-1">{audioError}</Text>
      ) : null}

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable onPress={() => setPickerOpen(false)} className="flex-1 bg-black/50 justify-center px-6">
          <View style={{ backgroundColor: paperSurface }} className="rounded-3xl p-4 gap-2">
            <View className="flex-row items-center justify-between mb-1">
              <Pressable onPress={() => setPickerOpen(false)}>
                <X size={18} color={inkColor} />
              </Pressable>
              <Text style={{ color: inkColor }} className="text-sm font-black">اختر القارئ ({QURAN_RECITERS.length})</Text>
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {QURAN_RECITERS.map((r) => {
                const selected = r.id === reciter.id;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => {
                      loadedUrlRef.current = null;
                      pendingSeekSecRef.current = null;
                      setReciterId(r.id);
                      setPickerOpen(false);
                    }}
                    style={{ backgroundColor: selected ? accentSage : 'transparent' }}
                    className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5 mb-1"
                  >
                    <Text style={{ color: selected ? '#E2F2E9' : mutedInk }} className="text-[10px] font-semibold">
                      {r.badge}
                    </Text>
                    <Text style={{ color: selected ? '#FFFFFF' : inkColor }} className="text-xs font-bold text-right">
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
