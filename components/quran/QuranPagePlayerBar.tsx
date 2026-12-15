import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Pause,
  Play,
  Repeat,
  Settings2,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { QuranOfflineDownloadModal } from '@/components/quran/QuranOfflineDownloadModal';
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

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const REPEAT_CHOICES = [
  { val: 1, label: 'مرة' },
  { val: 3, label: '3×' },
  { val: 5, label: '5×' },
  { val: 7, label: '7×' },
  { val: 0, label: '∞' },
] as const;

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
  const gapStyle = useQuranAudioStore((s) => s.gapStyle);
  const repeatTarget = useQuranAudioStore((s) => s.repeatTarget);
  const repeatDone = useQuranAudioStore((s) => s.repeatDone);
  const currentTimeSec = useQuranAudioStore((s) => s.currentTimeSec);

  const startContinuousFrom = useQuranAudioStore((s) => s.startContinuousFrom);
  const startHifzLoop = useQuranAudioStore((s) => s.startHifzLoop);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const skipAyah = useQuranAudioStore((s) => s.skipAyah);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);
  const switchReciterLive = useQuranAudioStore((s) => s.switchReciterLive);
  const setGapStyle = useQuranAudioStore((s) => s.setGapStyle);
  const setRepeatTarget = useQuranAudioStore((s) => s.setRepeatTarget);

  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [hifzOpen, setHifzOpen] = useState(false);
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(1);

  const reciter = getReciterMeta(storedReciterId);
  const firstPageAyah = ayahs[0];
  const firstSurahAyahs = firstPageAyah
    ? ayahs.filter((a) => a.surah === firstPageAyah.surah)
    : [];
  const minPageAyah = firstSurahAyahs[0]?.ayah ?? 1;
  const maxPageAyah =
    firstSurahAyahs[firstSurahAyahs.length - 1]?.ayah ?? minPageAyah;

  useEffect(() => {
    setRangeStart(selectedAyah?.ayah ?? minPageAyah);
    setRangeEnd(maxPageAyah);
  }, [minPageAyah, maxPageAyah, selectedAyah?.surah, selectedAyah?.ayah]);

  const handleMainButton = () => {
    if (isActive) {
      togglePlayPause();
      return;
    }
    const target = selectedAyah ?? ayahs[0];
    if (!target) return;
    startContinuousFrom(target, storedReciterId);
  };

  const handleToggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  };

  const handleStartLoop = () => {
    if (!firstPageAyah) return;
    const surahTarget = selectedAyah?.surah ?? firstPageAyah.surah;
    startHifzLoop({
      surah: surahTarget,
      page: selectedAyah?.page ?? firstPageAyah.page,
      startAyah: rangeStart,
      endAyah: rangeEnd,
      repeatTarget,
      reciterId: storedReciterId,
    });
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
      : '';

  return (
    <View>
      <View
        style={{ backgroundColor: paperSurface }}
        className="rounded-2xl px-2.5 py-1.5 gap-1.5"
      >
        {/* السطر الرئيسي المدمج: التشغيل/الإيقاف + اسم القارئ + زر توسيع الخيارات */}
        <View className="flex-row items-center justify-between gap-1.5">
          <View className="flex-row items-center gap-1 flex-shrink-0">
            <Pressable
              onPress={handleMainButton}
              accessibilityRole="button"
              accessibilityLabel={!isActive ? 'تشغيل التلاوة' : isPlaying ? 'إيقاف مؤقت' : 'استئناف التلاوة'}
              style={{ backgroundColor: accentSage }}
              className="flex-row items-center justify-center gap-1 rounded-xl px-2.5 py-1.5"
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : isPlaying ? (
                <Pause size={13} color="#FFFFFF" />
              ) : (
                <Play size={13} color="#FFFFFF" />
              )}
              {!isActive ? (
                <Text className="text-white text-[11px] font-bold">تشغيل</Text>
              ) : null}
            </Pressable>

            {isActive ? (
              <>
                <Pressable
                  onPress={() => skipAyah(-1)}
                  accessibilityRole="button"
                  accessibilityLabel="الآية السابقة"
                  style={{ backgroundColor: 'rgba(128,128,128,0.12)' }}
                  className="w-7 h-7 rounded-xl items-center justify-center"
                >
                  <ChevronRight size={13} color={inkColor} />
                </Pressable>
                <Pressable
                  onPress={() => skipAyah(1)}
                  accessibilityRole="button"
                  accessibilityLabel="الآية التالية"
                  style={{ backgroundColor: 'rgba(128,128,128,0.12)' }}
                  className="w-7 h-7 rounded-xl items-center justify-center"
                >
                  <ChevronLeft size={13} color={inkColor} />
                </Pressable>
                <Pressable
                  onPress={stopAudio}
                  accessibilityRole="button"
                  accessibilityLabel="إيقاف التلاوة"
                  style={{ backgroundColor: 'rgba(194,109,91,0.16)' }}
                  className="w-7 h-7 rounded-xl items-center justify-center"
                >
                  <Square size={11} color="#C26D5B" />
                </Pressable>
              </>
            ) : null}
          </View>

          <Pressable
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="اختيار القارئ"
            style={{
              backgroundColor:
                isActive && activeAyah
                  ? 'rgba(184,146,74,0.14)'
                  : 'rgba(128,128,128,0.1)',
            }}
            className="flex-1 min-w-0 flex-row items-center justify-end gap-1 rounded-xl px-2.5 py-1.5"
          >
            <ChevronDown size={11} color={isActive ? accentGold : mutedInk} />
            <Text
              numberOfLines={1}
              style={{ color: isActive ? accentGold : inkColor }}
              className="text-[11px] font-bold text-right flex-shrink"
            >
              {isActive && activeAyah ? activeBadgeText : reciter.label}
            </Text>
            <Volume2 size={12} color={accentGold} />
          </Pressable>

          <Pressable
            onPress={handleToggleExpanded}
            accessibilityRole="button"
            accessibilityLabel={expanded ? 'إخفاء خيارات التلاوة' : 'توسيع خيارات التلاوة'}
            style={{
              backgroundColor: expanded
                ? 'rgba(184,146,74,0.18)'
                : 'rgba(128,128,128,0.12)',
            }}
            className="flex-row items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 flex-shrink-0"
          >
            <Settings2 size={13} color={expanded ? accentGold : mutedInk} />
            {expanded ? (
              <ChevronDown size={12} color={accentGold} />
            ) : (
              <ChevronUp size={12} color={mutedInk} />
            )}
          </Pressable>
        </View>

        {/* الخيارات الموسعة: التكرار + التحميل أوفلاين + نمط التلاوة */}
        {expanded ? (
          <View
            style={{ borderTopColor: 'rgba(128,128,128,0.16)' }}
            className="flex-row-reverse items-center justify-between gap-1.5 pt-1.5 border-t"
          >
            <Pressable
              onPress={() => setHifzOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="التكرار والتسميع للحفظ"
              style={{ backgroundColor: 'rgba(184,146,74,0.16)' }}
              className="flex-1 flex-row-reverse items-center justify-center gap-1 rounded-xl py-1.5 px-2"
            >
              <Repeat size={12} color={accentGold} />
              <Text style={{ color: accentGold }} className="text-[10px] font-bold">
                التكرار
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setOfflineOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="تنزيل التلاوات أوفلاين"
              style={{ backgroundColor: 'rgba(94,140,114,0.14)' }}
              className="flex-1 flex-row-reverse items-center justify-center gap-1 rounded-xl py-1.5 px-2"
            >
              <Download size={12} color={accentSage} />
              <Text style={{ color: accentSage }} className="text-[10px] font-bold">
                أوفلاين
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                setGapStyle(gapStyle === 'gapless' ? 'pause_after_ayah' : 'gapless')
              }
              accessibilityRole="button"
              accessibilityLabel="تغيير نمط التلاوة"
              style={{ backgroundColor: 'rgba(128,128,128,0.12)' }}
              className="flex-1 flex-row-reverse items-center justify-center rounded-xl py-1.5 px-2"
            >
              <Text
                numberOfLines={1}
                style={{ color: mutedInk }}
                className="text-[10px] font-bold"
              >
                {gapStyle === 'gapless' ? 'متصل بلا توقف' : 'وقفة 1ث'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {errorMsg ? (
        <Text
          style={{ color: '#C26D5B' }}
          className="text-[10px] font-semibold text-right mt-1 px-1"
        >
          {errorMsg}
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
                اختر القارئ ({QURAN_RECITERS.length})
              </Text>
            </View>

            <View className="flex-row-reverse gap-1.5 mb-2">
              <Pressable
                onPress={() => setGapStyle('gapless')}
                style={{
                  backgroundColor:
                    gapStyle === 'gapless' ? accentSage : 'rgba(128,128,128,0.12)',
                }}
                className="flex-1 rounded-xl py-2 items-center"
              >
                <Text
                  style={{
                    color: gapStyle === 'gapless' ? '#FFFFFF' : inkColor,
                  }}
                  className="text-[11px] font-bold"
                >
                  متصل بلا توقف
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setGapStyle('pause_after_ayah')}
                style={{
                  backgroundColor:
                    gapStyle === 'pause_after_ayah'
                      ? accentGold
                      : 'rgba(128,128,128,0.12)',
                }}
                className="flex-1 rounded-xl py-2 items-center"
              >
                <Text
                  style={{
                    color:
                      gapStyle === 'pause_after_ayah' ? '#FFFFFF' : inkColor,
                  }}
                  className="text-[11px] font-bold"
                >
                  وقفة للترديد (1ث)
                </Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 340 }}>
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
                    <Text
                      style={{ color: selected ? '#FFFFFF' : inkColor }}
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

      <QuranOfflineDownloadModal visible={offlineOpen} onClose={() => setOfflineOpen(false)} />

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
              <Text style={{ color: inkColor }} className="text-sm font-black">
                التكرار والتسميع للحفظ
              </Text>
            </View>

            <View className="flex-row-reverse items-center justify-between gap-2">
              <View className="flex-1 items-center gap-1">
                <Text style={{ color: mutedInk }} className="text-[11px] font-bold">
                  من آية
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() =>
                      setRangeStart((v) => Math.max(minPageAyah, v - 1))
                    }
                    className="w-8 h-8 rounded-xl bg-black/10 items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="font-bold">-</Text>
                  </Pressable>
                  <Text style={{ color: accentGold }} className="text-base font-black">
                    {rangeStart}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setRangeStart((v) => Math.min(maxPageAyah, v + 1))
                    }
                    className="w-8 h-8 rounded-xl bg-black/10 items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="font-bold">+</Text>
                  </Pressable>
                </View>
              </View>

              <View className="flex-1 items-center gap-1">
                <Text style={{ color: mutedInk }} className="text-[11px] font-bold">
                  إلى آية
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() =>
                      setRangeEnd((v) => Math.max(minPageAyah, v - 1))
                    }
                    className="w-8 h-8 rounded-xl bg-black/10 items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="font-bold">-</Text>
                  </Pressable>
                  <Text style={{ color: accentGold }} className="text-base font-black">
                    {rangeEnd}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setRangeEnd((v) => Math.min(maxPageAyah, v + 1))
                    }
                    className="w-8 h-8 rounded-xl bg-black/10 items-center justify-center"
                  >
                    <Text style={{ color: inkColor }} className="font-bold">+</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <View>
              <Text
                style={{ color: mutedInk }}
                className="text-[11px] font-bold text-right mb-1.5"
              >
                عدد التكرارات:
              </Text>
              <View className="flex-row-reverse gap-1.5">
                {REPEAT_CHOICES.map((c) => {
                  const active = repeatTarget === c.val;
                  return (
                    <Pressable
                      key={c.val}
                      onPress={() => setRepeatTarget(c.val)}
                      style={{
                        backgroundColor: active
                          ? accentGold
                          : 'rgba(128,128,128,0.12)',
                      }}
                      className="flex-1 rounded-xl py-2 items-center"
                    >
                      <Text
                        style={{ color: active ? '#FFFFFF' : inkColor }}
                        className="text-xs font-bold"
                      >
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleStartLoop}
              style={{ backgroundColor: accentSage }}
              className="rounded-2xl py-3 items-center flex-row justify-center gap-2"
            >
              <Repeat size={15} color="#FFFFFF" />
              <Text className="text-white text-xs font-bold">
                بدء التسميع والتكرار الآن
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}