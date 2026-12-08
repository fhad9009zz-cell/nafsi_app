import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  ChevronDown,
  Pause,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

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

export const QURAN_RECITERS: readonly {
  id: QuranReciterId;
  label: string;
}[] = [
  { id: 'Alafasy_128kbps', label: 'مشاري العفاسي' },
  { id: 'MaherAlMuaiqly128kbps', label: 'ماهر المعيقلي' },
  { id: 'Yasser_Ad-Dussary_128kbps', label: 'ياسر الدوسري' },
  { id: 'Abdul_Basit_Murattal_192kbps', label: 'عبد الباسط (مرتل)' },
  { id: 'Minshawy_Murattal_128kbps', label: 'محمد صديق المنشاوي' },
  { id: 'Husary_128kbps', label: 'محمود خليل الحصري' },
  { id: 'Hudhaify_128kbps', label: 'علي الحذيفي' },
] as const;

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
  const [activeIdx, setActiveIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const wasPlayingRef = useRef(false);
  const loadedUrlRef = useRef<string | null>(null);
  const autoNextRef = useRef(false);
  const prevStepKeyRef = useRef(currentStepKey);

  const reciter =
    QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0];

  useEffect(() => {
    if (stopSignal > 0 && isPlayingSeq) {
      setIsPlayingSeq(false);
      try {
        player.pause();
      } catch {
        // تجاهل آمن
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
    const target = ayahs[safeIdx];
    if (!target) return;

    const sPad = String(target.surah).padStart(3, '0');
    const aPad = String(target.ayah).padStart(3, '0');
    const url = `https://everyayah.com/data/${reciter.id}/${sPad}${aPad}.mp3`;

    try {
      if (loadedUrlRef.current !== url) {
        loadedUrlRef.current = url;
        wasPlayingRef.current = false;
        setAudioError(null);
        player.replace({ uri: url });
      }
      player.play();
      onActiveAyahChange(target);
    } catch {
      setIsPlayingSeq(false);
      setAudioError('تعذر تشغيل التلاوة — تأكد من توفر الإنترنت.');
    }
  }, [activeIdx, ayahs, isPlayingSeq, onActiveAyahChange, player, reciter.id]);

  useEffect(() => {
    if (status.playing) {
      wasPlayingRef.current = true;
      setAudioError(null);
      return;
    }
    if (
      isPlayingSeq &&
      wasPlayingRef.current &&
      status.duration > 0 &&
      status.currentTime >= status.duration - 0.35
    ) {
      wasPlayingRef.current = false;
      if (activeIdx + 1 < ayahs.length) {
        setActiveIdx((i) => i + 1);
      } else if (onRequestNextSection()) {
        autoNextRef.current = true;
      } else {
        setIsPlayingSeq(false);
        onActiveAyahChange(null);
      }
    }
  }, [
    activeIdx,
    ayahs.length,
    isPlayingSeq,
    onActiveAyahChange,
    onRequestNextSection,
    status.currentTime,
    status.duration,
    status.playing,
  ]);

  const handleTogglePlay = () => {
    setAudioError(null);
    if (isPlayingSeq) {
      setIsPlayingSeq(false);
      try {
        player.pause();
      } catch {
        // تجاهل آمن
      }
      return;
    }
    if (ayahs.length === 0) return;
    onPlaybackStarted?.();
    const foundIdx = selectedAyah
      ? ayahs.findIndex(
          (a) => a.surah === selectedAyah.surah && a.ayah === selectedAyah.ayah
        )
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
    try {
      player.pause();
    } catch {
      // تجاهل آمن
    }
    onActiveAyahChange(null);
  };

  const currentAyah = isPlayingSeq ? ayahs[activeIdx] : null;

  return (
    <View>
      <View
        style={{ backgroundColor: paperSurface }}
        className="flex-row items-center justify-between rounded-2xl px-3 py-1.5"
      >
        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={handleTogglePlay}
            style={{ backgroundColor: accentSage }}
            className="flex-row items-center gap-1 rounded-xl px-3 py-1.5"
          >
            {isPlayingSeq ? (
              <Pause size={13} color="#FFFFFF" />
            ) : (
              <Play size={13} color="#FFFFFF" />
            )}
            <Text className="text-white text-[11px] font-bold">
              {isPlayingSeq ? 'إيقاف مؤقت' : 'تشغيل متواصل'}
            </Text>
          </Pressable>

          {isPlayingSeq ? (
            <Pressable
              onPress={handleStop}
              className="w-7 h-7 rounded-xl items-center justify-center bg-black/10"
            >
              <Square size={12} color={inkColor} />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row items-center gap-2">
          {currentAyah ? (
            <Text style={{ color: accentGold }} className="text-[11px] font-bold">
              آية {currentAyah.ayah}
            </Text>
          ) : (
            <Text style={{ color: mutedInk }} className="text-[10px]">
              7 قراء
            </Text>
          )}

          <Pressable
            onPress={() => setPickerOpen(true)}
            className="flex-row items-center gap-1 rounded-lg px-2 py-1 bg-black/5"
          >
            <ChevronDown size={12} color={mutedInk} />
            <Text style={{ color: inkColor }} className="text-[11px] font-bold">
              {reciter.label}
            </Text>
            <Volume2 size={12} color={accentGold} />
          </Pressable>
        </View>
      </View>

      {audioError ? (
        <Text
          style={{ color: '#C26D5B' }}
          className="text-[10px] font-semibold text-right mt-1 px-1"
        >
          {audioError}
        </Text>
      ) : null}

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          onPress={() => setPickerOpen(false)}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <View
            style={{ backgroundColor: paperSurface }}
            className="rounded-3xl p-4 gap-2"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Pressable onPress={() => setPickerOpen(false)}>
                <X size={18} color={inkColor} />
              </Pressable>
              <Text style={{ color: inkColor }} className="text-sm font-black">
                اختر القارئ
              </Text>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {QURAN_RECITERS.map((r) => {
                const selected = r.id === reciter.id;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => {
                      loadedUrlRef.current = null;
                      setReciterId(r.id);
                      setPickerOpen(false);
                    }}
                    style={{
                      backgroundColor: selected ? accentSage : 'transparent',
                    }}
                    className="rounded-2xl px-3.5 py-2.5 mb-1"
                  >
                    <Text
                      style={{
                        color: selected ? '#FFFFFF' : inkColor,
                      }}
                      className="text-xs font-bold text-right"
                    >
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
