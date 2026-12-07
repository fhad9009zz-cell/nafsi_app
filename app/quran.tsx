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
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuranNavigatorModal } from '@/components/quran/QuranNavigatorModal';
import { TafsirBottomSheet } from '@/components/quran/TafsirBottomSheet';
import { getToneVisualMeta } from '@/data/waqfGlossary';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import {
  getAyahNeighbor,
  getPageAyahs,
  getSurahMeta,
} from '@/lib/quranDb';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord } from '@/types/quran';

interface PageSurahSection {
  surah: number;
  ayahs: QuranAyahRecord[];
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

  const [currentPage, setCurrentPage] = useState<number>(initialTargetPage);
  const [pageAyahs, setPageAyahs] = useState<QuranAyahRecord[]>([]);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyahRecord | null>(null);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [navigatorTab, setNavigatorTab] = useState<
    'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf'
  >('surahs');
  const [immersiveHidden, setImmersiveHidden] = useState(false);
  const [showColorNoticeBanner, setShowColorNoticeBanner] = useState(false);

  useEffect(() => {
    setCurrentPage(initialTargetPage);
  }, [initialTargetPage]);

  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      const list = await getPageAyahs(currentPage);
      if (!active) return;
      setPageAyahs(list);
      if (list.length > 0) {
        setLastPosition(currentPage, list[0].surah, list[0].ayah);
      }
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    };
    void loadPage();
    return () => {
      active = false;
    };
  }, [currentPage, setLastPosition]);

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
    if (neighbor.page !== currentPage) {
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
      {/* الشريط العلوي (يختفي في وضع الخشوع الكامل) */}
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
              <Text
                style={{ color: inkColor }}
                className="text-xs font-bold"
              >
                {headerSurah.name}
              </Text>
              <Text style={{ color: mutedInk }} className="text-[10px]">
                صفحة {currentPage} / 604 • الجزء {firstAyah?.juz ?? 1}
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

      {/* تنبيه شرعي عند تفعيل التدبر اللوني لأول مرة */}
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

      {/* مساحة القراءة الكاملة */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 14,
          paddingBottom: 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((section) => {
          const sMeta = getSurahMeta(section.surah);
          const startsHere = section.ayahs[0]?.ayah === 1;

          return (
            <View key={`sec-${section.surah}`} className="mb-5">
              {/* ترويسة السورة وبسملة الفاتحة/السور */}
              {startsHere ? (
                <View className="mb-4 items-center">
                  <View
                    style={{
                      backgroundColor: paperSurface,
                      borderColor: accentGold,
                    }}
                    className="w-full rounded-2xl border py-2.5 px-4 items-center mb-3"
                  >
                    <Text
                      style={{
                        color: inkColor,
                        fontFamily: 'UthmanicHafs',
                        fontSize: 22,
                      }}
                    >
                      {sMeta.name}
                    </Text>
                    <Text
                      style={{ color: mutedInk }}
                      className="text-[10px] mt-0.5"
                    >
                      {sMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} •{' '}
                      {sMeta.ayahCount} آية
                    </Text>
                  </View>

                  {section.surah !== 1 && section.surah !== 9 ? (
                    <Text
                      style={{
                        color: accentGold,
                        fontFamily: 'UthmanicHafs',
                        fontSize: Math.min(28, fontSize + 2),
                        lineHeight: 44,
                      }}
                      className="text-center"
                    >
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {/* وضع صفحة المصحف القياسي أو وضع البطاقات التدبرية */}
              {viewMode === 'mushaf_page' ? (
                <Text
                  style={{
                    color: inkColor,
                    fontFamily: 'UthmanicHafs',
                    fontSize,
                    lineHeight: Math.round(fontSize * 1.88),
                    writingDirection: 'rtl',
                    textAlign: 'justify',
                  }}
                >
                  {section.ayahs.map((ayah) => {
                    const isSelected =
                      selectedAyah?.surah === ayah.surah &&
                      selectedAyah?.ayah === ayah.ayah;
                    const toneMeta = contemplativeColoringEnabled
                      ? getToneVisualMeta(ayah.tone, isNight)
                      : null;

                    return (
                      <Text
                        key={`${ayah.surah}:${ayah.ayah}`}
                        onPress={() => setSelectedAyah(ayah)}
                        style={{
                          backgroundColor: isSelected
                            ? 'rgba(184, 146, 74, 0.22)'
                            : undefined,
                        }}
                      >
                        {ayah.uthmaniText}{' '}
                        <Text
                          style={{
                            color: toneMeta ? toneMeta.color : accentGold,
                            fontSize: Math.max(16, fontSize - 4),
                          }}
                        >
                          ﴿{ayah.ayah}﴾{' '}
                        </Text>
                      </Text>
                    );
                  })}
                </Text>
              ) : (
                <View className="gap-3">
                  {section.ayahs.map((ayah) => {
                    const isSelected =
                      selectedAyah?.surah === ayah.surah &&
                      selectedAyah?.ayah === ayah.ayah;
                    const toneMeta = contemplativeColoringEnabled
                      ? getToneVisualMeta(ayah.tone, isNight)
                      : null;

                    return (
                      <Pressable
                        key={`${ayah.surah}:${ayah.ayah}`}
                        onPress={() => setSelectedAyah(ayah)}
                        style={{
                          backgroundColor: isSelected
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
                          <Text style={{ color: accentGold }}>
                            ﴿{ayah.ayah}﴾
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

        <Text
          style={{ color: mutedInk }}
          className="text-center text-xs font-semibold mt-2"
        >
          اضغط على أي آية لقراءة التفسير الميسر وعلامات الوقف فوراً
        </Text>
      </ScrollView>

      {/* الشريط السفلي للتحكم بالقراءة والتنقل بين الصفحات الـ 604 */}
      {!immersiveHidden ? (
        <View
          style={{ borderTopColor: borderCol, backgroundColor: paperBg }}
          className="border-t px-3 py-2.5 gap-2"
        >
          {/* صف الأدوات: حجم الخط + ليلي/نهاري + تلوين تدبري + وضع العرض + علامات الوقف */}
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
                onPress={handleToggleContemplative}
                style={{
                  backgroundColor: contemplativeColoringEnabled
                    ? 'rgba(94, 140, 114, 0.18)'
                    : paperSurface,
                }}
                className="flex-row items-center gap-1 rounded-xl px-2.5 py-1.5"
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
                  تدبر لوني
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  setViewMode(
                    viewMode === 'mushaf_page' ? 'verse_cards' : 'mushaf_page'
                  )
                }
                style={{ backgroundColor: paperSurface }}
                className="flex-row items-center gap-1 rounded-xl px-2.5 py-1.5"
              >
                <BookOpen size={13} color={accentGold} />
                <Text
                  style={{ color: inkColor }}
                  className="text-[10px] font-bold"
                >
                  {viewMode === 'mushaf_page' ? 'صفحة' : 'آيات'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setNavigatorTab('waqf');
                  setNavigatorOpen(true);
                }}
                style={{ backgroundColor: paperSurface }}
                className="rounded-xl px-2.5 py-1.5"
              >
                <Text
                  style={{ color: accentGold }}
                  className="text-[10px] font-bold"
                >
                  الوقف
                </Text>
              </Pressable>
            </View>
          </View>

          {/* صف تقليب الصفحات (RTL: اليمين للصفحة السابقة، اليسار للصفحة التالية) + توثيق الورد */}
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={() => setCurrentPage((p) => Math.min(604, p + 1))}
              disabled={currentPage >= 604}
              style={{ backgroundColor: paperSurface }}
              className="flex-row items-center gap-1 rounded-xl px-3.5 py-2"
            >
              <ChevronLeft size={16} color={inkColor} />
              <Text style={{ color: inkColor }} className="text-xs font-bold">
                التالية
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
              onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              style={{ backgroundColor: paperSurface }}
              className="flex-row items-center gap-1 rounded-xl px-3.5 py-2"
            >
              <Text style={{ color: inkColor }} className="text-xs font-bold">
                السابقة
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
        onJumpToPage={(page) => setCurrentPage(page)}
        onClose={() => setNavigatorOpen(false)}
      />
    </SafeAreaView>
  );
}
