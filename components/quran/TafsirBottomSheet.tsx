import type { SkTypefaceFontProvider } from '@shopify/react-native-skia';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  Pause,
  Play,
  Repeat,
  Share2,
  Square,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { QuranAyahMasteryBox } from '@/components/quran/QuranAyahMasteryBox';
import { QuranEncyclopediaLinkCard } from '@/components/quran/QuranEncyclopediaLinkCard';
import { TajweedSkiaText } from '@/components/quran/TajweedSkiaText';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import { getTajweedRuleColor, getTajweedRuleMeta } from '@/data/tajweedGlossary';
import { detectWaqfMarksInText, getQuranThemeMeta } from '@/data/waqfGlossary';
import { getReciterMeta } from '@/lib/quranAudioTimings';
import { getSurahMeta, getTafsirBySource } from '@/lib/quranDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';
import type {
  QuranAyahRecord,
  SelectedTafsirSource,
  TajweedSpan,
  WaqfMarkInfo,
} from '@/types/quran';

interface TafsirBottomSheetProps {
  visible: boolean;
  ayah: QuranAyahRecord | null;
  isPageBookmarked: boolean;
  initialTajweedSpan?: TajweedSpan | null;
  skiaFontMgr?: SkTypefaceFontProvider | null;
  onToggleBookmark: () => void;
  onStepAyah: (direction: 1 | -1) => void;
  onClose: () => void;
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function formatMadinahAyahEnd(num: number): string {
  return String(num).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const TAFSIR_SOURCES: { id: SelectedTafsirSource; label: string }[] = [
  { id: 'muyassar', label: 'التفسير الميسر (محلي)' },
  { id: 'saadi', label: 'السعدي' },
  { id: 'ibn_kathir', label: 'ابن كثير' },
  { id: 'baghawi', label: 'البغوي' },
  { id: 'tabari', label: 'الطبري' },
];

export function TafsirBottomSheet({
  visible,
  ayah,
  isPageBookmarked,
  initialTajweedSpan = null,
  skiaFontMgr = null,
  onToggleBookmark,
  onStepAyah,
  onClose,
}: TafsirBottomSheetProps) {
  const theme = useNafsiTheme();
  const reciterId = useQuranStore((s) => s.reciterId ?? 'Alafasy_128kbps');
  const tafsirSource = useQuranStore((s) => s.tafsirSource ?? 'muyassar');
  const setTafsirSource = useQuranStore((s) => s.setTafsirSource);
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const thematicColoringEnabled = useQuranStore(
    (s) => s.thematicColoringEnabled,
  );
  const [emptyAyahBookmarks] = useState<never[]>([]);
  const ayahBookmarks = useQuranStore((s) => s.ayahBookmarks ?? emptyAyahBookmarks);
  const toggleAyahBookmark = useQuranStore((s) => s.toggleAyahBookmark);

  const isAudioActive = useQuranAudioStore((s) => s.isActive);
  const isAudioPlaying = useQuranAudioStore((s) => s.isPlaying);
  const activeAudioAyah = useQuranAudioStore((s) => s.activeAyah);
  const isFullSurahMode = useQuranAudioStore((s) => s.isFullSurahMode);
  const audioError = useQuranAudioStore((s) => s.errorMsg);
  const playSingleAyah = useQuranAudioStore((s) => s.playSingleAyah);
  const startContinuousFrom = useQuranAudioStore((s) => s.startContinuousFrom);
  const startHifzLoop = useQuranAudioStore((s) => s.startHifzLoop);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);

  const [selectedWaqf, setSelectedWaqf] = useState<WaqfMarkInfo | null>(null);
  const [focusedTajweed, setFocusedTajweed] = useState<TajweedSpan | null>(
    initialTajweedSpan,
  );
  const [tafsirBody, setTafsirBody] = useState<string>('');
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirNotice, setTafsirNotice] = useState<string | null>(null);

  const waqfMarks = useMemo(
    () =>
      ayah
        ? detectWaqfMarksInText(ayah.uthmaniText, ayah.surah, ayah.ayah)
        : [],
    [ayah],
  );

  useEffect(() => {
    setSelectedWaqf(waqfMarks[0] ?? null);
    setFocusedTajweed(initialTajweedSpan ?? null);
  }, [ayah?.surah, ayah?.ayah, visible, waqfMarks, initialTajweedSpan]);

  useEffect(() => {
    if (!visible || !ayah) return;
    let active = true;
    setTafsirNotice(null);
    if (tafsirSource === 'muyassar') {
      setTafsirBody(ayah.tafsirText);
      setTafsirLoading(false);
      return;
    }
    setTafsirLoading(true);
    void getTafsirBySource(tafsirSource, ayah).then((res) => {
      if (!active) return;
      setTafsirBody(res.text);
      setTafsirNotice(res.errorNotice ?? null);
      setTafsirLoading(false);
    });
    return () => {
      active = false;
    };
  }, [visible, ayah, tafsirSource]);

  const surahMeta = useMemo(
    () => (ayah ? getSurahMeta(ayah.surah) : null),
    [ayah],
  );
  if (!visible || !ayah || !surahMeta) return null;

  const isAyahBookmarked = ayahBookmarks.some(
    (b) => b.surah === ayah.surah && b.ayah === ayah.ayah,
  );
  const isThisAyahPlaying =
    isAudioActive &&
    isAudioPlaying &&
    activeAudioAyah?.surah === ayah.surah &&
    activeAudioAyah?.ayah === ayah.ayah;
  const themeMeta = thematicColoringEnabled
    ? getQuranThemeMeta(ayah.themeCategory, theme.isDark)
    : null;
  const reciterMeta = getReciterMeta(reciterId);
  const focusedTajweedMeta = focusedTajweed
    ? getTajweedRuleMeta(focusedTajweed.rule)
    : null;

  const handleShareAyah = async () => {
    try {
      await Share.share({
        message: `﴿${ayah.uthmaniText}﴾\n[${surahMeta.name}: ${ayah.ayah}]\n\nالتفسير:\n${tafsirBody || ayah.tafsirText}\n\n— تطبيق صحبة القرآن`,
      });
    } catch {
      // ignore
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end items-center bg-black/45">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            borderColor: theme.border,
            width: '100%',
            maxWidth: 680,
            alignSelf: 'center',
          }}
          className="rounded-t-3xl border-t border-x max-h-[82%] overflow-hidden"
        >
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
            <View className="flex-row items-center gap-1.5">
              <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
                <X size={16} color={theme.textPrimary} />
              </Pressable>
              <Pressable onPress={() => onStepAyah(1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
                <ChevronLeft size={17} color={theme.textPrimary} />
              </Pressable>
              <Pressable onPress={() => onStepAyah(-1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
                <ChevronRight size={17} color={theme.textPrimary} />
              </Pressable>
            </View>
            <View className="items-end">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">{surahMeta.name} • آية {ayah.ayah}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px]">
                صفحة {ayah.page} • الجزء {ayah.juz}{ayah.sajda ? ' • موضع سجدة ۩' : ''}
              </Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 28 }}>
            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: themeMeta?.color ?? theme.border,
                borderRightWidth: themeMeta ? 4 : 1,
              }}
              className="rounded-2xl border p-4 mb-3.5"
            >
              {tajweedEnabled && skiaFontMgr ? (
                <TajweedSkiaText
                  segments={[{ key: `${ayah.surah}-${ayah.ayah}-sheet`, surah: ayah.surah, ayah: ayah.ayah, text: ayah.uthmaniText, ayahEndText: formatMadinahAyahEnd(ayah.ayah) }]}
                  fontSize={22}
                  lineMultiplier={1.85}
                  inkColor={theme.textPrimary}
                  ayahNumberColor={theme.gold}
                  paletteId={tajweedPalette}
                  isNight={theme.isDark}
                  tajweedEnabled
                  showUnderlines={tajweedUnderlines}
                  textAlign="right"
                  fontMgr={skiaFontMgr}
                  onTapHit={(hit) => { if (hit.span) setFocusedTajweed(hit.span); }}
                />
              ) : (
                <Text style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs', fontSize: 22, lineHeight: 38, writingDirection: 'rtl' }} className="text-right">
                  {ayah.uthmaniText} <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }}>{formatMadinahAyahEnd(ayah.ayah)}</Text>
                </Text>
              )}
              {themeMeta ? (
                <View className="flex-row-reverse mt-2">
                  <View style={{ backgroundColor: themeMeta.bgSoft }} className="rounded-lg px-2 py-0.5">
                    <Text style={{ color: themeMeta.color }} className="text-[11px] font-bold">محور الآية: {themeMeta.labelAr}</Text>
                  </View>
                </View>
              ) : null}
            </View>

            {focusedTajweed && focusedTajweedMeta ? (
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: getTajweedRuleColor(focusedTajweed.rule, tajweedPalette, theme.isDark) }} className="rounded-2xl border p-3 mb-3.5">
                <View className="flex-row items-center justify-between mb-1">
                  <Text style={{ color: getTajweedRuleColor(focusedTajweed.rule, tajweedPalette, theme.isDark) }} className="text-[11px] font-bold">
                    {focusedTajweedMeta.countsAr}
                  </Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                    حكم التجويد في «{focusedTajweed.wordText}»: {focusedTajweedMeta.titleAr}
                  </Text>
                </View>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{focusedTajweedMeta.reasonAr}</Text>
              </View>
            ) : null}

            <View className="flex-row-reverse items-center justify-between gap-2 mb-2.5">
              {TAFSIR_SOURCES.map((src) => {
                const selected = tafsirSource === src.id;
                return (
                  <Pressable
                    key={src.id}
                    onPress={() => setTafsirSource(src.id)}
                    style={{ backgroundColor: selected ? theme.sage : theme.surfaceElevated, borderColor: selected ? theme.sage : theme.border }}
                    className="flex-1 rounded-xl border py-1.5 items-center"
                  >
                    <Text style={{ color: selected ? '#FFFFFF' : theme.textSecondary }} className="text-[11px] font-bold">{src.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {tafsirNotice ? <Text style={{ color: theme.gold }} className="text-[11px] font-semibold text-right mb-2">{tafsirNotice}</Text> : null}

            {tafsirLoading ? (
              <View className="py-5 items-center">
                <ActivityIndicator size="small" color={theme.sage} />
                <Text style={{ color: theme.textMuted }} className="text-[11px] mt-1.5">جارٍ تحميل التفسير وحفظ السورة للعمل بدون إنترنت...</Text>
              </View>
            ) : (
              <Text style={{ color: theme.textPrimary }} className="text-sm text-right leading-7 mb-4">{tafsirBody || 'التفسير غير متوفر لهذه الآية.'}</Text>
            )}

            {waqfMarks.length > 0 ? (
              <View className="mb-4">
                <Text style={{ color: theme.gold }} className="text-xs font-bold text-right mb-2">علامات الوقف والسكت والرموز في هذه الآية:</Text>
                <View className="flex-row-reverse flex-wrap gap-2 mb-2">
                  {waqfMarks.map((mark) => {
                    const active = selectedWaqf?.id === mark.id;
                    return (
                      <Pressable
                        key={mark.id}
                        onPress={() => setSelectedWaqf(active ? null : mark)}
                        style={{ backgroundColor: active ? theme.gold : theme.goldSoftBg, borderColor: theme.gold }}
                        className="rounded-xl border px-3 py-1.5"
                      >
                        <Text style={{ color: active ? '#FFFFFF' : theme.gold }} className="text-xs font-bold">({mark.symbol}) {mark.termAr}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {selectedWaqf ? (
                  <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-1">{selectedWaqf.rulingAr}</Text>
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{selectedWaqf.interactiveTipAr}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {isFullSurahMode && isAudioActive ? (
              <Text style={{ color: theme.gold }} className="text-[11px] font-semibold text-right mb-2">
                {reciterMeta.label}: تشغيل متصل للسورة كاملةً.
              </Text>
            ) : null}
            {audioError ? <Text style={{ color: theme.coral }} className="text-[11px] font-semibold text-right mb-2">{audioError}</Text> : null}

            <View className="flex-row items-center gap-1.5 mb-2">
              <Pressable
                onPress={() => {
                  if (isThisAyahPlaying) togglePlayPause();
                  else playSingleAyah(ayah, reciterId);
                }}
                style={{ backgroundColor: theme.sage }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-2.5 px-2"
              >
                {isThisAyahPlaying ? <Pause size={14} color="#FFFFFF" /> : <Play size={14} color="#FFFFFF" />}
                <Text numberOfLines={1} className="text-white text-[11px] font-bold">
                  {isThisAyahPlaying ? 'إيقاف مؤقت' : `استماع للآية (${reciterMeta.label})`}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => startContinuousFrom(ayah, reciterId)}
                style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                className="rounded-2xl border px-3 py-2.5 flex-row items-center gap-1"
              >
                <Play size={12} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-[11px] font-bold">أكمل منها</Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  startHifzLoop({
                    surah: ayah.surah,
                    page: ayah.page,
                    startAyah: ayah.ayah,
                    endAyah: ayah.ayah,
                    repeatTarget: 3,
                    reciterId,
                  })
                }
                style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                className="rounded-2xl border px-2.5 py-2.5 flex-row items-center gap-1"
              >
                <Repeat size={13} color={theme.sage} />
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold">3×</Text>
              </Pressable>

              {isAudioActive ? (
                <Pressable
                  onPress={stopAudio}
                  style={{ backgroundColor: theme.coralSoftBg }}
                  className="w-9 h-9 rounded-2xl items-center justify-center"
                >
                  <Square size={13} color={theme.coral} />
                </Pressable>
              ) : null}
            </View>

            <QuranAyahMasteryBox ayah={ayah} />
            <QuranEncyclopediaLinkCard
              surah={ayah.surah}
              ayah={ayah.ayah}
              themeCategory={ayah.themeCategory}
              onCloseSheet={onClose}
            />
            <View className="flex-row items-center gap-2">
              <Pressable onPress={() => { void handleShareAyah(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border py-2">
                <Share2 size={14} color={theme.textPrimary} />
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مشاركة</Text>
              </Pressable>
              <Pressable
                onPress={() => toggleAyahBookmark({ surah: ayah.surah, ayah: ayah.ayah, page: ayah.page })}
                style={{ backgroundColor: isAyahBookmarked ? theme.coralSoftBg : theme.surfaceElevated, borderColor: isAyahBookmarked ? theme.coral : theme.border }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border py-2"
              >
                <Heart size={14} color={isAyahBookmarked ? theme.coral : theme.textPrimary} />
                <Text style={{ color: isAyahBookmarked ? theme.coral : theme.textPrimary }} className="text-xs font-bold">{isAyahBookmarked ? 'محفوظة' : 'حفظ الآية'}</Text>
              </Pressable>
              <Pressable
                onPress={onToggleBookmark}
                style={{ backgroundColor: isPageBookmarked ? theme.goldSoftBg : theme.surfaceElevated, borderColor: isPageBookmarked ? theme.gold : theme.border }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border py-2"
              >
                <Bookmark size={14} color={isPageBookmarked ? theme.gold : theme.textPrimary} />
                <Text style={{ color: isPageBookmarked ? theme.gold : theme.textPrimary }} className="text-xs font-bold">{isPageBookmarked ? 'الصفحة محفوظة' : 'حفظ الصفحة'}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}