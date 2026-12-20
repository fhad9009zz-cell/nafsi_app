import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  I18nManager,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { getReciterMeta, QURAN_RECITERS } from '@/lib/quranAudioTimings';
import { getSurahMeta } from '@/lib/quranDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord } from '@/types/quran';

export { QURAN_RECITERS };

interface QuranPagePlayerBarProps {
  ayahs: QuranAyahRecord[];
  selectedAyah: QuranAyahRecord | null;
  paperSurface: string;
  inkColor: string;
  mutedInk: string;
  accentSage: string;
  accentGold: string;
}

const REPEAT_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 3, label: '3×' },
  { value: 5, label: '5×' },
  { value: 10, label: '10×' },
  { value: 15, label: '15×' },
  { value: 0, label: 'لا نهائي ∞' },
];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function formatRepeatBadge(val: number): string {
  if (val === 0) return 'تكرار لا نهائي ∞';
  if (val === 1) return 'مرة واحدة';
  return `${val}× مرات`;
}

function getReadableTextOnAccent(
  hex: string,
  fallback: '#FFFFFF' | '#101413'
): '#FFFFFF' | '#101413' {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length < 6) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 145 ? '#FFFFFF' : '#101413';
}

export function QuranPagePlayerBar({
  ayahs,
  selectedAyah,
  paperSurface,
  inkColor,
  mutedInk,
  accentSage,
  accentGold,
}: QuranPagePlayerBarProps) {
  const storedReciterId = useQuranStore((s) => s.reciterId ?? 'MaherAlMuaiqly128kbps');
  const setStoredReciterId = useQuranStore((s) => s.setReciterId);

  const isActive = useQuranAudioStore((s) => s.isActive);
  const isPlaying = useQuranAudioStore((s) => s.isPlaying);
  const isLoading = useQuranAudioStore((s) => s.isLoading);
  const isFullSurahMode = useQuranAudioStore((s) => s.isFullSurahMode);
  const errorMsg = useQuranAudioStore((s) => s.errorMsg);
  const activeAyah = useQuranAudioStore((s) => s.activeAyah);
  const mode = useQuranAudioStore((s) => s.mode);
  const repeatTarget = useQuranAudioStore((s) => s.repeatTarget);
  const repeatDone = useQuranAudioStore((s) => s.repeatDone);
  const currentTimeSec = useQuranAudioStore((s) => s.currentTimeSec);

  const startContinuousFrom = useQuranAudioStore((s) => s.startContinuousFrom);
  const startHifzLoop = useQuranAudioStore((s) => s.startHifzLoop);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const skipAyah = useQuranAudioStore((s) => s.skipAyah);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);
  const switchReciterLive = useQuranAudioStore((s) => s.switchReciterLive);
  const setRepeatTarget = useQuranAudioStore((s) => s.setRepeatTarget);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [hifzOpen, setHifzOpen] = useState(false);
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(1);

  const reciter = getReciterMeta(storedReciterId);
  const onSageText = getReadableTextOnAccent(accentSage, '#FFFFFF');
  const onGoldText = getReadableTextOnAccent(accentGold, '#FFFFFF');

  const firstPageAyah = ayahs[0];
  const surahTarget = selectedAyah?.surah ?? firstPageAyah?.surah ?? 1;
  const targetSurahMeta = getSurahMeta(surahTarget);
  const minSurahAyah = 1;
  const maxSurahAyah = Math.max(1, targetSurahMeta.ayahCount);

  const targetSurahPageAyahs = ayahs.filter((a) => a.surah === surahTarget);
  const defaultPageMinAyah = targetSurahPageAyahs[0]?.ayah ?? 1;
  const defaultPageMaxAyah =
    targetSurahPageAyahs[targetSurahPageAyahs.length - 1]?.ayah ?? maxSurahAyah;

  useEffect(() => {
    const initialStart = Math.min(
      maxSurahAyah,
      Math.max(minSurahAyah, selectedAyah?.ayah ?? defaultPageMinAyah)
    );
    const initialEnd = Math.min(
      maxSurahAyah,
      Math.max(initialStart, defaultPageMaxAyah)
    );
    setRangeStart(initialStart);
    setRangeEnd(initialEnd);
  }, [surahTarget, maxSurahAyah, defaultPageMinAyah, defaultPageMaxAyah, selectedAyah?.ayah]);

  const handleMainButton = () => {
    if (isActive) {
      togglePlayPause();
      return;
    }
    const target = selectedAyah ?? ayahs[0];
    if (!target) return;
    startContinuousFrom(target, storedReciterId);
  };

  const adjustRangeStart = (delta: number) => {
    setRangeStart((prev) => {
      const next = Math.min(maxSurahAyah, Math.max(minSurahAyah, prev + delta));
      if (next > rangeEnd) setRangeEnd(next);
      return next;
    });
  };

  const adjustRangeEnd = (delta: number) => {
    setRangeEnd((prev) => {
      const next = Math.min(maxSurahAyah, Math.max(minSurahAyah, prev + delta));
      if (next < rangeStart) setRangeStart(next);
      return next;
    });
  };

  const handleStartLoop = () => {
    if (!firstPageAyah && !selectedAyah) return;
    const startAyah = Math.min(rangeStart, rangeEnd);
    const endAyah = Math.max(rangeStart, rangeEnd);
    startHifzLoop({
      surah: surahTarget,
      page: selectedAyah?.page ?? firstPageAyah?.page ?? targetSurahMeta.startPage,
      startAyah,
      endAyah,
      repeatTarget,
      reciterId: storedReciterId,
    });
    setHifzOpen(false);
  };

  const handleStopLoop = () => {
    stopAudio();
    setHifzOpen(false);
  };

  const activeSurahName = activeAyah ? getSurahMeta(activeAyah.surah).name : '';
  const activeBadgeText =
    isActive && activeAyah
      ? isFullSurahMode
        ? `${activeSurahName} • ${formatClock(currentTimeSec)}`
        : mode === 'hifz_loop'
          ? `آية ${activeAyah.ayah} (${repeatDone + 1}/${repeatTarget === 0 ? '∞' : repeatTarget})`
          : `آية ${activeAyah.ayah} • ${reciter.label}`
      : reciter.label;

  const isLoopActive = isActive && mode === 'hifz_loop';

  return (
    <View>
      {/* شريط التلاوة المدمج في سطر واحد فقط */}
      <View
        style={{
          backgroundColor: paperSurface,
          flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
        }}
        className="rounded-2xl px-2 py-1.5 items-center justify-between gap-1.5"
      >
        {/* أزرار التحكم بالصوت */}
        <View
          style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }}
          className="items-center gap-1 flex-shrink-0"
        >
          <Pressable
            onPress={handleMainButton}
            accessibilityRole="button"
            accessibilityLabel={
              !isActive ? 'تشغيل التلاوة' : isPlaying ? 'إيقاف مؤقت' : 'استئناف التلاوة'
            }
            style={{ backgroundColor: accentSage }}
            className="flex-row-reverse items-center justify-center gap-1 rounded-xl px-2.5 h-8"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={onSageText} />
            ) : isPlaying ? (
              <Pause size={13} color={onSageText} />
            ) : (
              <Play size={13} color={onSageText} />
            )}
            {!isActive ? (
              <Text style={{ color: onSageText }} className="text-[11px] font-bold">
                تلاوة
              </Text>
            ) : null}
          </Pressable>

          {isActive ? (
            <>
              <Pressable
                onPress={() => skipAyah(-1)}
                accessibilityRole="button"
                accessibilityLabel="الآية السابقة"
                style={{ backgroundColor: 'rgba(128,128,128,0.12)' }}
                className="w-7 h-8 rounded-xl items-center justify-center"
              >
                <ChevronRight size={14} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => skipAyah(1)}
                accessibilityRole="button"
                accessibilityLabel="الآية التالية"
                style={{ backgroundColor: 'rgba(128,128,128,0.12)' }}
                className="w-7 h-8 rounded-xl items-center justify-center"
              >
                <ChevronLeft size={14} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={stopAudio}
                accessibilityRole="button"
                accessibilityLabel="إيقاف التلاوة"
                style={{ backgroundColor: 'rgba(194,109,91,0.16)' }}
                className="w-7 h-8 rounded-xl items-center justify-center"
              >
                <Square size={11} color="#C26D5B" />
              </Pressable>
            </>
          ) : null}
        </View>

        {/* اسم القارئ أو حالة التلاوة الحالية (يفتح اختيار القارئ السريع) */}
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="اختيار القارئ"
          style={{
            backgroundColor:
              isActive && activeAyah ? 'rgba(184,146,74,0.14)' : 'rgba(128,128,128,0.09)',
          }}
          className="flex-1 min-w-0 h-8 flex-row-reverse items-center justify-center gap-1.5 rounded-xl px-2.5"
        >
          <Volume2 size={13} color={isActive ? accentGold : accentSage} />
          <Text
            numberOfLines={1}
            style={{ color: isActive ? accentGold : inkColor }}
            className="text-[11px] font-bold flex-shrink"
          >
            {activeBadgeText}
          </Text>
        </Pressable>

        {/* اختصار حلقة تكرار المقطع للحفظ (من آية – إلى آية) */}
        <Pressable
          onPress={() => setHifzOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="تكرار مقطع للحفظ"
          style={{
            backgroundColor: isLoopActive
              ? 'rgba(184,146,74,0.22)'
              : 'rgba(128,128,128,0.11)',
          }}
          className="w-8 h-8 rounded-xl items-center justify-center flex-shrink-0"
        >
          <Repeat size={14} color={isLoopActive ? accentGold : mutedInk} />
        </Pressable>
      </View>

      {errorMsg ? (
        <Text
          style={{ color: '#C26D5B' }}
          className="text-[10px] font-semibold text-right mt-1 px-1"
        >
          {errorMsg}
        </Text>
      ) : null}

      {/* نافذة التبديل السريع للقارئ (دون تكرار خيارات الإعدادات) */}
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
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ backgroundColor: paperSurface }}
            className="rounded-3xl p-4 gap-2"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Pressable onPress={() => setPickerOpen(false)}>
                <X size={18} color={inkColor} />
              </Pressable>
              <Text style={{ color: inkColor }} className="text-sm font-black">
                اختر القارئ ({QURAN_RECITERS.length})
              </Text>
            </View>

            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
              {QURAN_RECITERS.map((r) => {
                const selected = r.id === reciter.id;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => {
                      setStoredReciterId(r.id);
                      switchReciterLive(r.id);
                      setPickerOpen(false);
                    }}
                    style={{
                      backgroundColor: selected ? accentSage : 'transparent',
                    }}
                    className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5 mb-1"
                  >
                    <Text
                      style={{ color: selected ? '#E2F2E9' : mutedInk }}
                      className="text-[10px] font-semibold"
                    >
                      {r.badge}
                    </Text>
                    <View className="flex-row-reverse items-center gap-1.5">
                      {selected ? <Check size={12} color={onSageText} /> : null}
                      <Text
                        style={{ color: selected ? onSageText : inkColor }}
                        className="text-xs font-bold text-right"
                      >
                        {r.label}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* نافذة تحديد نطاق الآيات لتكرار التسميع عبر السورة كاملة */}
      <Modal
        visible={hifzOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHifzOpen(false)}
      >
        <Pressable
          onPress={() => setHifzOpen(false)}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ backgroundColor: paperSurface }}
            className="rounded-3xl p-4 gap-3"
          >
            <View className="flex-row items-center justify-between">
              <Pressable onPress={() => setHifzOpen(false)}>
                <X size={18} color={inkColor} />
              </Pressable>
              <View className="items-end">
                <Text style={{ color: inkColor }} className="text-sm font-black">
                  التكرار المقطعي الذكي للتحفيظ
                </Text>
                <Text style={{ color: mutedInk }} className="text-[11px] font-semibold mt-0.5">
                  {targetSurahMeta.name} • من آية 1 إلى {maxSurahAyah}
                </Text>
              </View>
            </View>

            <View className="gap-2">
              <View
                style={{ backgroundColor: 'rgba(128,128,128,0.08)' }}
                className="rounded-2xl px-3 py-2.5 gap-2"
              >
                <View className="flex-row-reverse items-center justify-between">
                  <Text style={{ color: mutedInk }} className="text-[11px] font-bold">
                    من آية
                  </Text>
                  <Text style={{ color: mutedInk }} className="text-[10px] font-semibold">
                    1 – {maxSurahAyah}
                  </Text>
                </View>
                <View className="flex-row items-center justify-center gap-1.5">
                  <Pressable
                    onPress={() => adjustRangeStart(-5)}
                    disabled={rangeStart <= minSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeStart <= minSurahAyah ? 0.4 : 1,
                    }}
                    className="w-10 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      -5
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => adjustRangeStart(-1)}
                    disabled={rangeStart <= minSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeStart <= minSurahAyah ? 0.4 : 1,
                    }}
                    className="w-9 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      -1
                    </Text>
                  </Pressable>
                  <View className="min-w-[46px] items-center justify-center px-1">
                    <Text style={{ color: accentGold }} className="text-base font-black">
                      {rangeStart}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => adjustRangeStart(1)}
                    disabled={rangeStart >= maxSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeStart >= maxSurahAyah ? 0.4 : 1,
                    }}
                    className="w-9 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      +1
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => adjustRangeStart(5)}
                    disabled={rangeStart >= maxSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeStart >= maxSurahAyah ? 0.4 : 1,
                    }}
                    className="w-10 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      +5
                    </Text>
                  </Pressable>
                </View>
              </View>

              <View
                style={{ backgroundColor: 'rgba(128,128,128,0.08)' }}
                className="rounded-2xl px-3 py-2.5 gap-2"
              >
                <View className="flex-row-reverse items-center justify-between">
                  <Text style={{ color: mutedInk }} className="text-[11px] font-bold">
                    إلى آية
                  </Text>
                  <Text style={{ color: mutedInk }} className="text-[10px] font-semibold">
                    1 – {maxSurahAyah}
                  </Text>
                </View>
                <View className="flex-row items-center justify-center gap-1.5">
                  <Pressable
                    onPress={() => adjustRangeEnd(-5)}
                    disabled={rangeEnd <= minSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeEnd <= minSurahAyah ? 0.4 : 1,
                    }}
                    className="w-10 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      -5
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => adjustRangeEnd(-1)}
                    disabled={rangeEnd <= minSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeEnd <= minSurahAyah ? 0.4 : 1,
                    }}
                    className="w-9 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      -1
                    </Text>
                  </Pressable>
                  <View className="min-w-[46px] items-center justify-center px-1">
                    <Text style={{ color: accentGold }} className="text-base font-black">
                      {rangeEnd}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => adjustRangeEnd(1)}
                    disabled={rangeEnd >= maxSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeEnd >= maxSurahAyah ? 0.4 : 1,
                    }}
                    className="w-9 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      +1
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => adjustRangeEnd(5)}
                    disabled={rangeEnd >= maxSurahAyah}
                    style={{
                      backgroundColor: 'rgba(128,128,128,0.14)',
                      opacity: rangeEnd >= maxSurahAyah ? 0.4 : 1,
                    }}
                    className="w-10 h-8 rounded-xl items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      +5
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <View className="gap-2">
              <View className="flex-row-reverse items-center justify-between">
                <Text style={{ color: mutedInk }} className="text-[11px] font-bold">
                  عدد التكرار:
                </Text>
                <Text style={{ color: accentGold }} className="text-[11px] font-black">
                  {formatRepeatBadge(repeatTarget)}
                </Text>
              </View>
              <View className="flex-row-reverse items-center justify-between gap-1.5">
                {REPEAT_OPTIONS.map((opt) => {
                  const active = repeatTarget === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setRepeatTarget(opt.value)}
                      style={{
                        backgroundColor: active ? accentGold : 'rgba(128,128,128,0.12)',
                        flexGrow: opt.value === 0 ? 1.6 : 1,
                      }}
                      className="rounded-xl py-2 px-2 items-center justify-center"
                    >
                      <Text
                        numberOfLines={1}
                        style={{ color: active ? onGoldText : inkColor }}
                        className="text-[11px] font-bold"
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-2">
              <Pressable
                onPress={handleStartLoop}
                style={{ backgroundColor: accentSage }}
                className="rounded-2xl py-3 items-center flex-row justify-center gap-2"
              >
                <Repeat size={15} color={onSageText} />
                <Text style={{ color: onSageText }} className="text-xs font-bold">
                  بدء تكرار المقطع الآن
                </Text>
              </Pressable>

              {isLoopActive ? (
                <Pressable
                  onPress={handleStopLoop}
                  style={{ backgroundColor: 'rgba(194,109,91,0.16)' }}
                  className="rounded-2xl py-2.5 items-center flex-row justify-center gap-2"
                >
                  <Square size={13} color="#C26D5B" />
                  <Text style={{ color: '#C26D5B' }} className="text-xs font-bold">
                    إيقاف التكرار
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}