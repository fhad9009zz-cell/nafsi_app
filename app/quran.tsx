import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  List,
  Minus,
  Moon,
  Palette,
  Plus,
  Sun,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuranNavigatorModal } from '@/components/quran/QuranNavigatorModal';
import { QuranPagePlayerBar } from '@/components/quran/QuranPagePlayerBar';
import { TafsirBottomSheet } from '@/components/quran/TafsirBottomSheet';
import {
  detectWaqfMarksInText,
  getToneVisualMeta,
} from '@/data/waqfGlossary';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import {
  getAyahNeighbor,
  getPageAyahs,
  getSurahAyahs,
  getSurahMeta,
} from '@/lib/quranDb';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord, WaqfMarkInfo } from '@/types/quran';

interface PageSurahSection {
  surah: number;
  ayahs: QuranAyahRecord[];
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function formatMadinahAyahEnd(num: number): string {
  return String(num).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export default function QuranMushafScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ page?: string; surah?: string }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const lastPage = useQuranStore((s) => s.lastPage);
  const bookmarks = useQuranStore((s) => s.bookmarks);
  const fontSize = useQuranStore((s) => s.fontSize);
  const viewMode = useQuranStore((s) => s.viewMode);
  const mushafTheme = useQuranStore((s) => s.mushafTheme);
  const contemplativeColoringEnabled = useQuranStore(
    (s) => s.contemplativeColoringEnabled
  );
  const hasSeenColoringNotice = useQuranStore((s) => s.hasSeenColoringNotice);

  const setLastPosition = useQuranStore((s) => s.setLastPosition);
  const toggleBookmarkPage = useQuranStore((s) => s.toggleBookmarkPage);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleContemplativeColoring = useQuranStore(
    (s) => s.toggleContemplativeColoring
  );
  const acknowledgeColoringNotice = useQuranStore(
    (s) => s.acknowledgeColoringNotice
  );

  const toggleWindowCompletion = useNafsiStore(
    (s) => s.toggleWindowCompletion
  );
  const completedWindowsByDate = useNafsiStore(
    (s) => s.completedWindowsByDate
  );

  const initialTargetPage = useMemo(() => {
    if (params.page) {
      const p = parseInt(params.page, 10);
      if (!Number.isNaN(p) && p >= 1 && p <= 604) return p;
    }
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) {
        return getSurahMeta(sNum).startPage;
      }
    }
    return lastPage || 1;
  }, [params.page, params.surah, lastPage]);

  const initialSurahNum = useMemo(() => {
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) return sNum;
    }
    return 1;
  }, [params.surah]);

  const [currentPage, setCurrentPage] = useState<number>(initialTargetPage);
  const [isolateSurah, setIsolateSurah] = useState<boolean>(false);
  const [isolatedSurahNum, setIsolatedSurahNum] =
    useState<number>(initialSurahNum);
  const [pageAyahs, setPageAyahs] = useState<QuranAyahRecord[]>([]);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyahRecord | null>(null);
  const [playingAyah, setPlayingAyah] = useState<QuranAyahRecord | null>(null);
  const [activePageWaqf, setActivePageWaqf] = useState<WaqfMarkInfo | null>(null);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [navigatorTab, setNavigatorTab] = useState<
    'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf'
  >('surahs');
  const [immersiveHidden, setImmersiveHidden] = useState(false);
  const [showColorNoticeBanner, setShowColorNoticeBanner] = useState(false);

  const slideOffsetX = useSharedValue(0);

  const stepSection = useCallback(
    (delta: 1 | -1): boolean => {
      if (isolateSurah) {
        const nextS = Math.max(1, Math.min(114, isolatedSurahNum + delta));
        if (nextS === isolatedSurahNum) return false;
        if (Platform.OS !== 'web') {
          void Haptics.selectionAsync().catch(() => {});
        }
        setIsolatedSurahNum(nextS);
        return true;
      }
      const nextP = Math.max(1, Math.min(604, currentPage + delta));
      if (nextP === currentPage) return false;
      if (Platform.OS !== 'web') {
        void Haptics.selectionAsync().catch(() => {});
      }
      setCurrentPage(nextP);
      return true;
    },
    [currentPage, isolateSurah, isolatedSurahNum]
  );

  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-26, 26])
        .failOffsetY([-18, 18])
        .runOnJS(true)
        .onUpdate((e) => {
          slideOffsetX.value = Math.max(-64, Math.min(64, e.translationX * 0.35));
        })
        .onEnd((e) => {
          slideOffsetX.value = withTiming(0, { duration: 150 });
          if (e.translationX > 48 || e.velocityX > 480) {
            stepSection(1);
          } else if (e.translationX < -48 || e.velocityX < -480) {
            stepSection(-1);
          }
        }),
    [slideOffsetX, stepSection]
  );

  const pageSlideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideOffsetX.value }],
  }));

  useEffect(() => {
    setCurrentPage(initialTargetPage);
  }, [initialTargetPage]);

  useEffect(() => {
    let active = true;
    setActivePageWaqf(null);
    const loadData = async () => {
      const list = isolateSurah
        ? await getSurahAyahs(isolatedSurahNum)
        : await getPageAyahs(currentPage);
      if (!active) return;
      setPageAyahs(list);
      if (list.length > 0) {
        setLastPosition(list[0].page, list[0].surah, list[0].ayah);
        if (!isolateSurah) setIsolatedSurahNum(list[0].surah);
      }
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    };
    void loadData();
    return () => {
      active = false;
    };
  }, [currentPage, isolateSurah, isolatedSurahNum, setLastPosition]);

  const sections = useMemo<PageSurahSection[]>(() => {
    const grouped: PageSurahSection[] = [];
    for (const item of pageAyahs) {
      const last = grouped[grouped.length - 1];
      if (last && last.surah === item.surah) {
        last.ayahs.push(item);
      } else {
        grouped.push({ surah: item.surah, ayahs: [item] });
      }
    }
    return grouped;
  }, [pageAyahs]);

  const pageWaqfMarks = useMemo(() => {
    const seen = new Map<string, WaqfMarkInfo>();
    for (const a of pageAyahs) {
      for (const m of detectWaqfMarksInText(a.uthmaniText)) {
        if (!seen.has(m.id)) seen.set(m.id, m);
      }
    }
    return Array.from(seen.values());
  }, [pageAyahs]);
  const isNight = mushafTheme === 'slate_night';
  const paperBg = isNight ? '#14171A' : '#FBF8F1';
  const paperSurface = isNight ? '#1D2228' : '#F3EDE0';
  const inkColor = isNight ? '#EDE8DD' : '#1C242B';
  const mutedInk = isNight ? '#96A0AA' : '#64707C';
  const borderCol = isNight ? '#2B323A' : '#E3DAC6';
  const accentSage = isNight ? '#6EA888' : '#5E8C72';
  const accentGold = isNight ? '#C8A45D' : '#B8924A';

  const firstAyah = pageAyahs[0];
  const headerSurah = firstAyah ? getSurahMeta(firstAyah.surah) : getSurahMeta(1);
  const isBookmarked = bookmarks.includes(currentPage);
  const isOpeningFullFrame =
    !isolateSurah && (currentPage === 1 || currentPage === 2);

  const todayKey = formatGregorianDateKey(new Date());
  const isWirdDoneToday = (completedWindowsByDate[todayKey] ?? []).includes(
    'daily_wird'
  );

  const handleStepAyah = async (direction: 1 | -1) => {
    if (!selectedAyah) return;
    const neighbor = await getAyahNeighbor(
      selectedAyah.surah,
      selectedAyah.ayah,
      direction
    );
    if (!neighbor) return;
    if (isolateSurah && neighbor.surah !== isolatedSurahNum) {
      setIsolatedSurahNum(neighbor.surah);
    } else if (!isolateSurah && neighbor.page !== currentPage) {
      setCurrentPage(neighbor.page);
    }
    setSelectedAyah(neighbor);
  };

  const handleToggleContemplative = () => {
    if (!contemplativeColoringEnabled && !hasSeenColoringNotice) {
      acknowledgeColoringNotice();
      setShowColorNoticeBanner(true);
    }
    toggleContemplativeColoring();
  };

  const handleMarkWirdDone = () => {
    if (!isWirdDoneToday) {
      toggleWindowCompletion(
        todayKey,
        'daily_wird',
        'افتح وردك اليومي من القرآن الكريم'
      );
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: paperBg }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      {!immersiveHidden ? (
        <View
          style={{ borderBottomColor: borderCol, backgroundColor: paperBg }}
          className="flex-row items-center justify-between px-3.5 py-2.5 border-b"
        >
          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => router.back()}
              style={{ backgroundColor: paperSurface }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <ArrowRight size={18} color={inkColor} />
            </Pressable>

            <Pressable
              onPress={() => setImmersiveHidden(true)}
              style={{ backgroundColor: paperSurface }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <EyeOff size={16} color={mutedInk} />
            </Pressable>

            <Pressable
              onPress={() => toggleBookmarkPage(currentPage)}
              style={{
                backgroundColor: isBookmarked
                  ? 'rgba(184, 146, 74, 0.16)'
                  : paperSurface,
              }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <Bookmark
                size={16}
                color={isBookmarked ? accentGold : mutedInk}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              setNavigatorTab('surahs');
              setNavigatorOpen(true);
            }}
            style={{
              backgroundColor: paperSurface,
              borderColor: borderCol,
            }}
            className="flex-row items-center gap-2 rounded-2xl border px-3.5 py-1.5"
          >
            <List size={15} color={accentSage} />
            <View className="items-end">
              <Text style={{ color: inkColor }} className="text-xs font-bold">
                {headerSurah.name}
              </Text>
              <Text style={{ color: mutedInk }} className="text-[10px]">
                {isolateSurah
                  ? `سورة مستقلة • ${headerSurah.ayahCount} آية`
                  : `صفحة ${currentPage} / 604 • الجزء ${firstAyah?.juz ?? 1}`}
              </Text>
            </View>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => setImmersiveHidden(false)}
          style={{ backgroundColor: paperSurface, borderColor: borderCol }}
          className="self-start ml-3 mt-2 rounded-full border px-3 py-1 flex-row items-center gap-1"
        >
          <Eye size={13} color={accentSage} />
          <Text style={{ color: mutedInk }} className="text-[10px] font-bold">
            إظهار الأدوات • ص {currentPage}
          </Text>
        </Pressable>
      )}

      {showColorNoticeBanner ? (
        <Pressable
          onPress={() => setShowColorNoticeBanner(false)}
          style={{
            backgroundColor: paperSurface,
            borderColor: accentGold,
          }}
          className="mx-4 mt-2.5 rounded-2xl border p-3"
        >
          <Text
            style={{ color: inkColor }}
            className="text-[11px] text-right leading-5 font-semibold"
          >
            تنويه: الشريط الجانبي اللوني للتدبر اجتهادٌ بشري للاستئناس القلبي
            فقط وليس حكماً توقيفياً، وتبقى الحروف العثمانية موحدةً نقية بلا
            تلوين. (اضغط للإخفاء)
          </Text>
        </Pressable>
      ) : null}

      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={[{ flex: 1 }, pageSlideStyle]}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: 14,
              paddingTop: 10,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={{
                flexGrow: 1,
                justifyContent: isOpeningFullFrame ? 'center' : 'space-between',
                borderColor: accentGold,
                backgroundColor: isNight ? '#171B20' : '#FCF9F3',
              }}
              className="rounded-3xl border px-4 py-5"
            >
              <View>
                {sections.map((section) => {
                  const sMeta = getSurahMeta(section.surah);
                  const startsHere = section.ayahs[0]?.ayah === 1;
                  const isFatihah = section.surah === 1;
                  const fatihahBismillah = isFatihah ? section.ayahs[0] : null;
                  const displayAyahs = isFatihah
                    ? section.ayahs.slice(1)
                    : section.ayahs;
                  const effectiveSize = isOpeningFullFrame
                    ? Math.min(30, fontSize + 3)
                    : fontSize;

                  return (
                    <View key={`sec-${section.surah}`} className="mb-5">
                      {startsHere ? (
                        <View className="mb-4 items-center">
                          <View
                            style={{
                              backgroundColor: paperSurface,
                              borderColor: accentGold,
                            }}
                            className="w-full rounded-2xl border py-3 px-4 items-center mb-3"
                          >
                            <Text
                              style={{
                                color: inkColor,
                                fontFamily: 'UthmanicHafs',
                                fontSize: isOpeningFullFrame ? 26 : 22,
                              }}
                            >
                              {sMeta.name}
                            </Text>
                            <Text
                              style={{ color: mutedInk }}
                              className="text-[10px] mt-0.5"
                            >
                              {sMeta.revelationType === 'Meccan'
                                ? 'مكية'
                                : 'مدنية'}{' '}
                              • {sMeta.ayahCount} آية
                            </Text>

                            {isFatihah && fatihahBismillah ? (
                              <Pressable
                                onPress={() => setSelectedAyah(fatihahBismillah)}
                                className="mt-2 pt-2 border-t border-sand/30 w-full items-center"
                              >
                                <Text
                                  style={{
                                    color: accentGold,
                                    fontFamily: 'UthmanicHafs',
                                    fontSize: Math.min(30, effectiveSize + 1),
                                    lineHeight: 48,
                                  }}
                                  className="text-center"
                                >
                                  {fatihahBismillah.uthmaniText}{' '}
                                  {formatMadinahAyahEnd(1)}
                                </Text>
                              </Pressable>
                            ) : null}
                          </View>

                          {!isFatihah && section.surah !== 9 ? (
                            <Text
                              style={{
                                color: accentGold,
                                fontFamily: 'UthmanicHafs',
                                fontSize: Math.min(28, effectiveSize + 1),
                                lineHeight: 44,
                              }}
                              className="text-center"
                            >
                              بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                            </Text>
                          ) : null}
                        </View>
                      ) : null}

                      {viewMode === 'mushaf_page' ? (
                        <Text
                          style={{
                            color: inkColor,
                            fontFamily: 'UthmanicHafs',
                            fontSize: effectiveSize,
                            lineHeight: Math.round(effectiveSize * 2.0),
                            writingDirection: 'rtl',
                            textAlign: isFatihah ? 'center' : 'justify',
                          }}
                        >
                          {displayAyahs.map((ayah) => {
                            const isHighlighted =
                              (selectedAyah?.surah === ayah.surah &&
                                selectedAyah?.ayah === ayah.ayah) ||
                              (playingAyah?.surah === ayah.surah &&
                                playingAyah?.ayah === ayah.ayah);
                            const toneMeta = contemplativeColoringEnabled
                              ? getToneVisualMeta(ayah.tone, isNight)
                              : null;

                            return (
                              <Text
                                key={`${ayah.surah}:${ayah.ayah}`}
                                onPress={() => setSelectedAyah(ayah)}
                                style={{
                                  backgroundColor: isHighlighted
                                    ? 'rgba(184, 146, 74, 0.22)'
                                    : undefined,
                                }}
                              >
                                {ayah.uthmaniText}{' '}
                                <Text
                                  style={{
                                    color: toneMeta
                                      ? toneMeta.color
                                      : accentGold,
                                    fontFamily: 'UthmanicHafs',
                                    fontSize: Math.max(18, effectiveSize),
                                  }}
                                >
                                  {formatMadinahAyahEnd(ayah.ayah)}{' '}
                                </Text>
                              </Text>
                            );
                          })}
                        </Text>
                      ) : (
                        <View className="gap-3">
                          {displayAyahs.map((ayah) => {
                            const isHighlighted =
                              (selectedAyah?.surah === ayah.surah &&
                                selectedAyah?.ayah === ayah.ayah) ||
                              (playingAyah?.surah === ayah.surah &&
                                playingAyah?.ayah === ayah.ayah);
                            const toneMeta = contemplativeColoringEnabled
                              ? getToneVisualMeta(ayah.tone, isNight)
                              : null;

                            return (
                              <Pressable
                                key={`${ayah.surah}:${ayah.ayah}`}
                                onPress={() => setSelectedAyah(ayah)}
                                style={{
                                  backgroundColor: isHighlighted
                                    ? paperSurface
                                    : 'transparent',
                                  borderColor: borderCol,
                                  borderRightColor: toneMeta
                                    ? toneMeta.color
                                    : borderCol,
                                  borderRightWidth: toneMeta ? 4 : 1,
                                }}
                                className="rounded-2xl border p-3.5"
                              >
                                <Text
                                  style={{
                                    color: inkColor,
                                    fontFamily: 'UthmanicHafs',
                                    fontSize,
                                    lineHeight: Math.round(fontSize * 1.85),
                                    writingDirection: 'rtl',
                                  }}
                                  className="text-right"
                                >
                                  {ayah.uthmaniText}{' '}
                                  <Text
                                    style={{
                                      color: accentGold,
                                      fontFamily: 'UthmanicHafs',
                                    }}
                                  >
                                    {formatMadinahAyahEnd(ayah.ayah)}
                                  </Text>
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              <View>
                {pageWaqfMarks.length > 0 ? (
                  <View
                    style={{ borderTopColor: borderCol }}
                    className="mt-3 pt-3 border-t"
                  >
                    <Text
                      style={{ color: mutedInk }}
                      className="text-[11px] font-bold text-right mb-2"
                    >
                      علامات الوقف (اضغط لأحكام الوقف والوصل):
                    </Text>
                    <View className="flex-row-reverse flex-wrap gap-1.5">
                      {pageWaqfMarks.map((mark) => {
                        const active = activePageWaqf?.id === mark.id;
                        return (
                          <Pressable
                            key={mark.id}
                            onPress={() =>
                              setActivePageWaqf(active ? null : mark)
                            }
                            style={{
                              backgroundColor: active
                                ? accentGold
                                : paperSurface,
                              borderColor: accentGold,
                            }}
                            className="rounded-xl border px-2.5 py-1"
                          >
                            <Text
                              style={{
                                color: active ? '#FFFFFF' : accentGold,
                              }}
                              className="text-[11px] font-bold"
                            >
                              {mark.symbol} • {mark.termAr}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {activePageWaqf ? (
                      <View
                        style={{
                          backgroundColor: paperSurface,
                          borderColor: accentGold,
                        }}
                        className="mt-2.5 rounded-2xl border p-3"
                      >
                        <Text
                          style={{ color: inkColor }}
                          className="text-xs font-bold text-right mb-1"
                        >
                          {activePageWaqf.rulingAr}
                        </Text>
                        <Text
                          style={{ color: accentSage }}
                          className="text-[11px] font-semibold text-right leading-5"
                        >
                          {activePageWaqf.interactiveTipAr}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <Text
                  style={{ color: mutedInk }}
                  className="text-center text-[11px] font-semibold mt-3"
                >
                  اسحب يميناً أو يساراً للتنقل • اضغط أي آية للتفسير
                </Text>
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </GestureDetector>

      {!immersiveHidden ? (
        <View
          style={{ borderTopColor: borderCol, backgroundColor: paperBg }}
          className="border-t px-3 py-2.5 gap-2"
        >
          <QuranPagePlayerBar
            ayahs={pageAyahs}
            currentStepKey={isolateSurah ? isolatedSurahNum : currentPage}
            selectedAyah={selectedAyah}
            onActiveAyahChange={setPlayingAyah}
            onRequestNextSection={() => stepSection(1)}
            paperSurface={paperSurface}
            inkColor={inkColor}
            mutedInk={mutedInk}
            accentSage={accentSage}
            accentGold={accentGold}
          />

          <View className="flex-row items-center justify-between gap-1.5">
            <View className="flex-row items-center gap-1">
              <Pressable
                onPress={() => setFontSize(fontSize - 2)}
                style={{ backgroundColor: paperSurface }}
                className="w-8 h-8 rounded-xl items-center justify-center"
              >
                <Minus size={14} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => setFontSize(fontSize + 2)}
                style={{ backgroundColor: paperSurface }}
                className="w-8 h-8 rounded-xl items-center justify-center"
              >
                <Plus size={14} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() =>
                  setMushafTheme(isNight ? 'ivory_day' : 'slate_night')
                }
                style={{ backgroundColor: paperSurface }}
                className="w-8 h-8 rounded-xl items-center justify-center"
              >
                {isNight ? (
                  <Sun size={15} color={accentGold} />
                ) : (
                  <Moon size={15} color={inkColor} />
                )}
              </Pressable>
            </View>

            <View className="flex-row items-center gap-1.5">
              <Pressable
                onPress={() => setIsolateSurah((v) => !v)}
                style={{
                  backgroundColor: isolateSurah
                    ? 'rgba(184, 146, 74, 0.2)'
                    : paperSurface,
                }}
                className="rounded-xl px-2.5 py-1.5"
              >
                <Text
                  style={{ color: isolateSurah ? accentGold : inkColor }}
                  className="text-[10px] font-bold"
                >
                  {isolateSurah ? 'سورة مستقلة' : 'صفحة مصحف'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleToggleContemplative}
                style={{
                  backgroundColor: contemplativeColoringEnabled
                    ? 'rgba(94, 140, 114, 0.18)'
                    : paperSurface,
                }}
                className="flex-row items-center gap-1 rounded-xl px-2 py-1.5"
              >
                <Palette
                  size={13}
                  color={contemplativeColoringEnabled ? accentSage : mutedInk}
                />
                <Text
                  style={{
                    color: contemplativeColoringEnabled ? accentSage : mutedInk,
                  }}
                  className="text-[10px] font-bold"
                >
                  تدبر
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setViewMode(
                    viewMode === 'mushaf_page' ? 'verse_cards' : 'mushaf_page'
                  )
                }
                style={{ backgroundColor: paperSurface }}
                className="flex-row items-center gap-1 rounded-xl px-2 py-1.5"
              >
                <BookOpen size={13} color={accentGold} />
                <Text
                  style={{ color: inkColor }}
                  className="text-[10px] font-bold"
                >
                  {viewMode === 'mushaf_page' ? 'صفحة' : 'آيات'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={() => stepSection(1)}
              style={{ backgroundColor: paperSurface }}
              className="flex-row items-center gap-1 rounded-xl px-3.5 py-2"
            >
              <ChevronLeft size={16} color={inkColor} />
              <Text style={{ color: inkColor }} className="text-xs font-bold">
                {isolateSurah ? 'السورة التالية' : 'التالية'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleMarkWirdDone}
              style={{
                backgroundColor: isWirdDoneToday
                  ? 'rgba(94, 140, 114, 0.16)'
                  : accentSage,
              }}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
            >
              <CheckCircle2
                size={14}
                color={isWirdDoneToday ? accentSage : '#FFFFFF'}
              />
              <Text
                style={{ color: isWirdDoneToday ? accentSage : '#FFFFFF' }}
                className="text-xs font-bold"
              >
                {isWirdDoneToday ? 'تم توثيق وردك اليوم' : 'وثّق وردك اليومي'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => stepSection(-1)}
              style={{ backgroundColor: paperSurface }}
              className="flex-row items-center gap-1 rounded-xl px-3.5 py-2"
            >
              <Text style={{ color: inkColor }} className="text-xs font-bold">
                {isolateSurah ? 'السورة السابقة' : 'السابقة'}
              </Text>
              <ChevronRight size={16} color={inkColor} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <TafsirBottomSheet
        visible={Boolean(selectedAyah)}
        ayah={selectedAyah}
        isPageBookmarked={isBookmarked}
        contemplativeColoringEnabled={contemplativeColoringEnabled}
        onToggleBookmark={() => toggleBookmarkPage(currentPage)}
        onStepAyah={(dir) => {
          void handleStepAyah(dir);
        }}
        onClose={() => setSelectedAyah(null)}
      />

      <QuranNavigatorModal
        visible={navigatorOpen}
        currentPage={currentPage}
        bookmarks={bookmarks}
        initialTab={navigatorTab}
        onJumpToPage={(page) => {
          setIsolateSurah(false);
          setCurrentPage(page);
        }}
        onClose={() => setNavigatorOpen(false)}
      />
    </SafeAreaView>
  );
}
