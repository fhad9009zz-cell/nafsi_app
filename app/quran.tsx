import { FlashList } from '@shopify/flash-list';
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
  Maximize2,
  Minus,
  Moon,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { I18nManager, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuranNavigatorModal, type QuranNavigationTarget } from '@/components/quran/QuranNavigatorModal';
import { QuranPagePlayerBar } from '@/components/quran/QuranPagePlayerBar';
import { TafsirBottomSheet } from '@/components/quran/TafsirBottomSheet';
import { TajweedGuideModal } from '@/components/quran/TajweedGuideModal';
import {
  computeAutoFitMushafFontSize,
  TajweedSkiaText,
  useQuranSkiaFont,
  type SkiaAyahSegment,
  type TajweedTapHit,
} from '@/components/quran/TajweedSkiaText';
import { getTajweedRuleColor, getTajweedRuleMeta } from '@/data/tajweedGlossary';
import { detectWaqfMarksInText, getQuranThemeMeta } from '@/data/waqfGlossary';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { getAyahNeighbor, getPageAyahs, getSurahAyahs, getSurahMeta } from '@/lib/quranDb';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { MushafViewMode, QuranAyahRecord, TajweedSpan, WaqfMarkInfo } from '@/types/quran';

interface PageSurahSection {
  surah: number;
  ayahs: QuranAyahRecord[];
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function formatMadinahAyahEnd(num: number): string {
  return String(num).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const VIEW_MODE_CYCLE: Record<MushafViewMode, MushafViewMode> = {
  mushaf_page: 'verse_cards',
  verse_cards: 'compact_flow',
  compact_flow: 'mushaf_page',
};

const VIEW_MODE_LABELS: Record<MushafViewMode, string> = {
  mushaf_page: 'صفحة',
  verse_cards: 'آيات',
  compact_flow: 'مدمجة',
};

export default function QuranMushafScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ page?: string; surah?: string; ayah?: string }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ayahOffsetsRef = useRef<Map<string, number>>(new Map());
  const sectionOffsetsRef = useRef<Map<number, number>>(new Map());
  const skiaFontMgr = useQuranSkiaFont();

  const lastPage = useQuranStore((s) => s.lastPage);
  const bookmarks = useQuranStore((s) => s.bookmarks);
  const fontSize = useQuranStore((s) => s.fontSize);
  const fullFaceMode = useQuranStore((s) => s.fullFaceMode ?? true);
  const viewMode = useQuranStore((s) => s.viewMode);
  const mushafTheme = useQuranStore((s) => s.mushafTheme);
  const thematicColoringEnabled = useQuranStore((s) => s.thematicColoringEnabled);
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const hasSeenTajweedNotice = useQuranStore((s) => s.hasSeenTajweedNotice);

  const setLastPosition = useQuranStore((s) => s.setLastPosition);
  const toggleBookmarkPage = useQuranStore((s) => s.toggleBookmarkPage);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setFullFaceMode = useQuranStore((s) => s.setFullFaceMode);
  const toggleFullFaceMode = useQuranStore((s) => s.toggleFullFaceMode);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const acknowledgeTajweedNotice = useQuranStore((s) => s.acknowledgeTajweedNotice);

  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const completedWindowsByDate = useNafsiStore((s) => s.completedWindowsByDate);

  const initialTargetPage = useMemo(() => {
    if (params.page) {
      const p = parseInt(params.page, 10);
      if (!Number.isNaN(p) && p >= 1 && p <= 604) return p;
    }
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) return getSurahMeta(sNum).startPage;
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
  const [isolatedSurahNum, setIsolatedSurahNum] = useState<number>(initialSurahNum);
  const [surahAllAyahs, setSurahAllAyahs] = useState<QuranAyahRecord[]>([]);
  const [surahFaceIdx, setSurahFaceIdx] = useState<number>(0);
  const [pageAyahs, setPageAyahs] = useState<QuranAyahRecord[]>([]);
  const [frameBox, setFrameBox] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [selectedAyah, setSelectedAyah] = useState<QuranAyahRecord | null>(null);
  const [selectedTajweedSpan, setSelectedTajweedSpan] = useState<TajweedSpan | null>(null);
  const [inlineTajweedTip, setInlineTajweedTip] = useState<{ ayah: QuranAyahRecord; span: TajweedSpan } | null>(null);
  const [focusedTarget, setFocusedTarget] = useState<{ surah: number; ayah: number } | null>(null);
  const [playingAyah, setPlayingAyah] = useState<QuranAyahRecord | null>(null);
  const [playerStopSignal, setPlayerStopSignal] = useState(0);
  const [activePageWaqf, setActivePageWaqf] = useState<WaqfMarkInfo | null>(null);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [navigatorTab, setNavigatorTab] = useState<'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf'>('surahs');
  const [guideOpen, setGuideOpen] = useState(false);
  const [immersiveHidden, setImmersiveHidden] = useState(false);
  const [showTajweedNoticeBanner, setShowTajweedNoticeBanner] = useState(false);

  const slideOffsetX = useSharedValue(0);

  useEffect(() => {
    setCurrentPage(initialTargetPage);
    if (params.surah && params.ayah) {
      const sNum = parseInt(params.surah, 10);
      const aNum = parseInt(params.ayah, 10);
      if (!Number.isNaN(sNum) && !Number.isNaN(aNum)) {
        setIsolateSurah(false);
        setFocusedTarget({ surah: sNum, ayah: aNum });
      }
    }
  }, [initialTargetPage, params.surah, params.ayah]);

  const surahFaces = useMemo(() => {
    const map = new Map<number, QuranAyahRecord[]>();
    for (const a of surahAllAyahs) {
      const list = map.get(a.page);
      if (list) list.push(a);
      else map.set(a.page, [a]);
    }
    return Array.from(map.entries()).map(([page, ayahs]) => ({ page, ayahs }));
  }, [surahAllAyahs]);

  useEffect(() => {
    let active = true;
    setActivePageWaqf(null);
    setInlineTajweedTip(null);
    ayahOffsetsRef.current.clear();
    sectionOffsetsRef.current.clear();

    if (isolateSurah) {
      void getSurahAyahs(isolatedSurahNum).then((all) => {
        if (!active) return;
        setSurahAllAyahs(all);
        const pages = Array.from(new Set(all.map((a) => a.page)));
        const idx = pages.indexOf(currentPage);
        const safeIdx = idx >= 0 ? idx : 0;
        setSurahFaceIdx(safeIdx);
        const targetPage = pages[safeIdx] ?? currentPage;
        const faceList = all.filter((a) => a.page === targetPage);
        setPageAyahs(viewMode === 'mushaf_page' ? faceList : all);
        if (faceList.length > 0) setLastPosition(faceList[0].page, faceList[0].surah, faceList[0].ayah);
      });
    } else {
      void getPageAyahs(currentPage).then((list) => {
        if (!active) return;
        setPageAyahs(list);
        if (list.length > 0) {
          setLastPosition(list[0].page, list[0].surah, list[0].ayah);
          setIsolatedSurahNum(list[0].surah);
        }
        if (!focusedTarget) scrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }
    return () => {
      active = false;
    };
  }, [currentPage, isolateSurah, isolatedSurahNum, viewMode, setLastPosition, focusedTarget]);

  const activeAyahs = useMemo(() => {
    if (isolateSurah && viewMode === 'mushaf_page') {
      return surahFaces[surahFaceIdx]?.ayahs ?? pageAyahs;
    }
    return pageAyahs;
  }, [isolateSurah, viewMode, surahFaces, surahFaceIdx, pageAyahs]);

  const stepSection = useCallback(
    (delta: 1 | -1): boolean => {
      setFocusedTarget(null);
      setInlineTajweedTip(null);
      if (isolateSurah) {
        if (viewMode === 'mushaf_page' && surahFaces.length > 0) {
          const nextFace = surahFaceIdx + delta;
          if (nextFace >= 0 && nextFace < surahFaces.length) {
            if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
            setSurahFaceIdx(nextFace);
            setCurrentPage(surahFaces[nextFace].page);
            return true;
          }
        }
        const nextS = Math.max(1, Math.min(114, isolatedSurahNum + delta));
        if (nextS === isolatedSurahNum) return false;
        if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
        setIsolatedSurahNum(nextS);
        setSurahFaceIdx(0);
        setCurrentPage(getSurahMeta(nextS).startPage);
        return true;
      }
      const nextP = Math.max(1, Math.min(604, currentPage + delta));
      if (nextP === currentPage) return false;
      if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
      setCurrentPage(nextP);
      return true;
    },
    [currentPage, isolateSurah, isolatedSurahNum, surahFaceIdx, surahFaces, viewMode]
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
          if (e.translationX > 48 || e.velocityX > 480) stepSection(1);
          else if (e.translationX < -48 || e.velocityX < -480) stepSection(-1);
        }),
    [slideOffsetX, stepSection]
  );

  const pageSlideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideOffsetX.value }],
  }));

  useEffect(() => {
    if (!focusedTarget || activeAyahs.length === 0) return;
    const timer = setTimeout(() => {
      const ayahY = ayahOffsetsRef.current.get(`${focusedTarget.surah}:${focusedTarget.ayah}`);
      const secY = sectionOffsetsRef.current.get(focusedTarget.surah);
      const targetY = typeof ayahY === 'number' ? Math.max(0, ayahY - 24) : typeof secY === 'number' ? Math.max(0, secY - 12) : 0;
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    }, 140);
    return () => clearTimeout(timer);
  }, [focusedTarget, activeAyahs, viewMode]);

  const sections = useMemo<PageSurahSection[]>(() => {
    const grouped: PageSurahSection[] = [];
    for (const item of activeAyahs) {
      const last = grouped[grouped.length - 1];
      if (last && last.surah === item.surah) last.ayahs.push(item);
      else grouped.push({ surah: item.surah, ayahs: [item] });
    }
    return grouped;
  }, [activeAyahs]);

  const pageWaqfMarks = useMemo(() => {
    const seen = new Map<string, WaqfMarkInfo>();
    for (const a of activeAyahs) {
      for (const m of detectWaqfMarksInText(a.uthmaniText, a.surah, a.ayah)) {
        if (!seen.has(m.id)) seen.set(m.id, m);
      }
    }
    return Array.from(seen.values());
  }, [activeAyahs]);

  const hasSajdahOnPage = useMemo(() => activeAyahs.some((a) => a.sajda), [activeAyahs]);

  const isNight = mushafTheme === 'slate_night';
  const paperBg = isNight ? '#14171A' : '#FBF8F1';
  const paperSurface = isNight ? '#1D2228' : '#F3EDE0';
  const inkColor = isNight ? '#EDE8DD' : '#1C242B';
  const mutedInk = isNight ? '#96A0AA' : '#64707C';
  const borderCol = isNight ? '#2B323A' : '#E3DAC6';
  const accentSage = isNight ? '#6EA888' : '#5E8C72';
  const accentGold = isNight ? '#C8A45D' : '#B8924A';

  const firstAyah = activeAyahs[0];
  const headerSurah = firstAyah ? getSurahMeta(firstAyah.surah) : getSurahMeta(isolatedSurahNum);
  const isBookmarked = bookmarks.includes(currentPage);
  const isOpeningFullFrame = !isolateSurah && (currentPage === 1 || currentPage === 2);

  const isFullFaceActive = fullFaceMode && viewMode === 'mushaf_page';
  const innerTextWidth = frameBox.width > 40 ? frameBox.width - 30 : 320;
  const compactHeaders = sections.length > 1;

  const autoFit = useMemo(() => {
    if (!isFullFaceActive || frameBox.height < 120 || sections.length === 0) {
      return { fontSize, fitsWithoutScroll: false };
    }
    let headersH = 22 + (sections.length - 1) * 8;
    const sectionStrings: string[] = [];
    for (const sec of sections) {
      const startsHere = sec.ayahs[0]?.ayah === 1;
      const isFatihah = sec.surah === 1;
      if (startsHere) {
        headersH += compactHeaders ? 46 : 58;
        if (isFatihah && sec.ayahs[0]) headersH += 44;
        if (!isFatihah && sec.surah !== 9) headersH += compactHeaders ? 28 : 34;
        headersH += 10;
      }
      const disp = isFatihah ? sec.ayahs.slice(1) : sec.ayahs;
      sectionStrings.push(disp.map((a) => `${a.uthmaniText} ${formatMadinahAyahEnd(a.ayah)}`).join(' '));
    }
    const footerH = hasSajdahOnPage || pageWaqfMarks.length > 0 ? 32 : 0;
    const availH = Math.max(120, frameBox.height - headersH - footerH - 14);
    const lineMult = isOpeningFullFrame ? 1.82 : 1.62;
    return computeAutoFitMushafFontSize(sectionStrings, innerTextWidth, availH, skiaFontMgr, lineMult);
  }, [
    isFullFaceActive,
    frameBox.height,
    innerTextWidth,
    sections,
    compactHeaders,
    hasSajdahOnPage,
    pageWaqfMarks.length,
    isOpeningFullFrame,
    skiaFontMgr,
    fontSize,
  ]);

  const effectiveMushafSize = isFullFaceActive
    ? autoFit.fontSize
    : isOpeningFullFrame
      ? Math.min(30, fontSize + 3)
      : fontSize;
  const effectiveLineMult = isFullFaceActive ? (isOpeningFullFrame ? 1.82 : 1.62) : 1.95;

  const todayKey = formatGregorianDateKey(new Date());
  const isWirdDoneToday = (completedWindowsByDate[todayKey] ?? []).includes('daily_wird');

  const handleJumpToTarget = async (target: QuranNavigationTarget) => {
    setInlineTajweedTip(null);
    if (target.surah && target.ayah) {
      const list = await getSurahAyahs(target.surah);
      const exact = list.find((a) => a.ayah === target.ayah);
      setIsolateSurah(false);
      setCurrentPage(exact?.page ?? target.page);
      setFocusedTarget({ surah: target.surah, ayah: target.ayah });
      return;
    }
    setFocusedTarget(null);
    setIsolateSurah(false);
    setCurrentPage(target.page);
  };

  const handleStepAyah = async (direction: 1 | -1) => {
    if (!selectedAyah) return;
    const neighbor = await getAyahNeighbor(selectedAyah.surah, selectedAyah.ayah, direction);
    if (!neighbor) return;
    if (isolateSurah && neighbor.surah !== isolatedSurahNum) setIsolatedSurahNum(neighbor.surah);
    else if (!isolateSurah && neighbor.page !== currentPage) setCurrentPage(neighbor.page);
    setSelectedTajweedSpan(null);
    setSelectedAyah(neighbor);
  };

  const handleToggleTajweed = () => {
    if (!tajweedEnabled && !hasSeenTajweedNotice) {
      acknowledgeTajweedNotice();
      setShowTajweedNoticeBanner(true);
    }
    setInlineTajweedTip(null);
    toggleTajweed();
  };

  const handleMarkWirdDone = () => {
    if (!isWirdDoneToday) toggleWindowCompletion(todayKey, 'daily_wird', 'افتح وردك اليومي من القرآن الكريم');
  };

  const handleTapAyahHit = (ayahList: QuranAyahRecord[], hit: TajweedTapHit) => {
    const targetAyah = ayahList.find((a) => a.surah === hit.surah && a.ayah === hit.ayah);
    if (!targetAyah) return;
    if (hit.span) {
      setInlineTajweedTip({ ayah: targetAyah, span: hit.span });
      return;
    }
    setInlineTajweedTip(null);
    setSelectedTajweedSpan(null);
    setSelectedAyah(targetAyah);
  };

  const focusedAyahRecord = useMemo(() => {
    if (!focusedTarget) return null;
    return activeAyahs.find((a) => a.surah === focusedTarget.surah && a.ayah === focusedTarget.ayah) ?? null;
  }, [focusedTarget, activeAyahs]);

  const useVirtualLongSurah = isolateSurah && activeAyahs.length > 35 && (viewMode === 'verse_cards' || viewMode === 'compact_flow');
  const useNoScrollFullFace = isFullFaceActive && autoFit.fitsWithoutScroll;

  const renderAyahCard = (ayah: QuranAyahRecord, isCompact: boolean) => {
    const isHighlighted =
      (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
      (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
      (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
    const themeMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight) : null;
    const seg: SkiaAyahSegment = {
      key: `${ayah.surah}:${ayah.ayah}`,
      surah: ayah.surah,
      ayah: ayah.ayah,
      text: ayah.uthmaniText,
      ayahEndText: formatMadinahAyahEnd(ayah.ayah),
      isHighlighted: false,
      numberColor: themeMeta?.color ?? accentGold,
    };
    const cardFont = isCompact ? Math.max(18, fontSize - 2) : fontSize;

    return (
      <Pressable
        key={`${ayah.surah}:${ayah.ayah}`}
        onLayout={(e) => { ayahOffsetsRef.current.set(`${ayah.surah}:${ayah.ayah}`, e.nativeEvent.layout.y); }}
        onPress={() => { setSelectedTajweedSpan(null); setSelectedAyah(ayah); }}
        style={{
          backgroundColor: isHighlighted ? 'rgba(184, 146, 74, 0.16)' : themeMeta && !isCompact ? themeMeta.bgSoft : 'transparent',
          borderColor: isHighlighted ? accentGold : borderCol,
          borderRightColor: themeMeta ? themeMeta.color : borderCol,
          borderRightWidth: themeMeta ? 4 : 1,
        }}
        className={isCompact ? 'rounded-xl border px-3 py-2' : 'rounded-2xl border p-3.5'}
      >
        {tajweedEnabled ? (
          <TajweedSkiaText
            segments={[seg]}
            fontSize={cardFont}
            lineMultiplier={isCompact ? 1.75 : 1.85}
            inkColor={inkColor}
            ayahNumberColor={accentGold}
            paletteId={tajweedPalette}
            isNight={isNight}
            tajweedEnabled
            showUnderlines={tajweedUnderlines}
            textAlign="right"
            fontMgr={skiaFontMgr}
            onTapHit={(hit) => handleTapAyahHit([ayah], hit)}
          />
        ) : (
          <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: cardFont, lineHeight: Math.round(cardFont * (isCompact ? 1.75 : 1.85)), writingDirection: 'rtl' }} className="text-right">
            {ayah.uthmaniText} <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs' }}>{formatMadinahAyahEnd(ayah.ayah)}</Text>
          </Text>
        )}
        {!isCompact && (themeMeta || ayah.sajda) ? (
          <View className="flex-row-reverse flex-wrap items-center gap-2 mt-1.5">
            {themeMeta ? <Text style={{ color: themeMeta.color }} className="text-[10px] font-bold">• {themeMeta.labelAr}</Text> : null}
            {ayah.sajda ? <Text style={{ color: accentGold }} className="text-[10px] font-bold">۩ موضع سجدة تلاوة</Text> : null}
          </View>
        ) : null}
      </Pressable>
    );
  };

  const renderMushafBody = () => (
    <View
      style={{
        flexGrow: 1,
        flex: useNoScrollFullFace ? 1 : undefined,
        justifyContent: isOpeningFullFrame ? 'center' : 'space-between',
        borderColor: accentGold,
        backgroundColor: isNight ? '#171B20' : '#FCF9F3',
      }}
      className={useNoScrollFullFace ? 'rounded-3xl border px-3.5 py-2.5 overflow-hidden' : 'rounded-3xl border px-4 py-4'}
    >
      <View>
        {sections.map((section) => {
          const sMeta = getSurahMeta(section.surah);
          const startsHere = section.ayahs[0]?.ayah === 1;
          const isFatihah = section.surah === 1;
          const fatihahBismillah = isFatihah ? section.ayahs[0] : null;
          const displayAyahs = isFatihah ? section.ayahs.slice(1) : section.ayahs;

          const mushafSegments: SkiaAyahSegment[] = displayAyahs.map((ayah) => {
            const isHighlighted =
              (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
              (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
              (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
            const themeMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight) : null;
            return {
              key: `${ayah.surah}:${ayah.ayah}`,
              surah: ayah.surah,
              ayah: ayah.ayah,
              text: ayah.uthmaniText,
              ayahEndText: formatMadinahAyahEnd(ayah.ayah),
              isHighlighted,
              numberColor: themeMeta?.color ?? accentGold,
              themeBgColor: themeMeta?.bgSoft ?? null,
            };
          });

          return (
            <View
              key={`sec-${section.surah}`}
              onLayout={(e) => { sectionOffsetsRef.current.set(section.surah, e.nativeEvent.layout.y); }}
              className={useNoScrollFullFace ? 'mb-2' : 'mb-5'}
            >
              {startsHere ? (
                <View className={useNoScrollFullFace ? 'mb-1.5 items-center' : 'mb-3.5 items-center'}>
                  <View
                    style={{ backgroundColor: paperSurface, borderColor: accentGold }}
                    className={compactHeaders ? 'w-full rounded-xl border py-1.5 px-3 items-center mb-1' : 'w-full rounded-2xl border py-2 px-4 items-center mb-1.5'}
                  >
                    <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: compactHeaders ? 18 : isOpeningFullFrame ? 25 : 21 }}>
                      {sMeta.name}
                    </Text>
                    <Text style={{ color: mutedInk }} className="text-[10px]">
                      {sMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • {sMeta.ayahCount} آية
                    </Text>
                    {isFatihah && fatihahBismillah ? (
                      <Pressable onPress={() => { setSelectedTajweedSpan(null); setSelectedAyah(fatihahBismillah); }} className="mt-1 pt-1 border-t border-sand/30 w-full items-center">
                        <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.min(28, effectiveMushafSize + 1), lineHeight: 40 }} className="text-center">
                          {fatihahBismillah.uthmaniText} {formatMadinahAyahEnd(1)}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {!isFatihah && section.surah !== 9 ? (
                    <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: compactHeaders ? 19 : Math.min(26, effectiveMushafSize), lineHeight: compactHeaders ? 28 : 34 }} className="text-center">
                      بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {viewMode === 'mushaf_page' ? (
                tajweedEnabled || isFullFaceActive || thematicColoringEnabled ? (
                  <TajweedSkiaText
                    segments={mushafSegments}
                    fontSize={effectiveMushafSize}
                    lineMultiplier={effectiveLineMult}
                    fixedWidth={isFullFaceActive ? innerTextWidth : undefined}
                    inkColor={inkColor}
                    ayahNumberColor={accentGold}
                    paletteId={tajweedPalette}
                    isNight={isNight}
                    tajweedEnabled={tajweedEnabled}
                    showUnderlines={tajweedUnderlines}
                    textAlign={isFatihah ? 'center' : 'justify'}
                    fontMgr={skiaFontMgr}
                    onTapHit={(hit) => handleTapAyahHit(displayAyahs, hit)}
                  />
                ) : (
                  <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: effectiveMushafSize, lineHeight: Math.round(effectiveMushafSize * 2.0), writingDirection: 'rtl', textAlign: isFatihah ? 'center' : 'justify' }}>
                    {displayAyahs.map((ayah) => {
                      const isHighlighted =
                        (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
                        (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
                        (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
                      return (
                        <Text
                          key={`${ayah.surah}:${ayah.ayah}`}
                          onPress={() => { setSelectedTajweedSpan(null); setSelectedAyah(ayah); }}
                          style={{ backgroundColor: isHighlighted ? 'rgba(184, 146, 74, 0.24)' : undefined }}
                        >
                          {ayah.uthmaniText}{' '}
                          <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.max(18, effectiveMushafSize) }}>
                            {formatMadinahAyahEnd(ayah.ayah)}{' '}
                          </Text>
                        </Text>
                      );
                    })}
                  </Text>
                )
              ) : (
                <View className={viewMode === 'compact_flow' ? 'gap-1.5' : 'gap-3'}>
                  {displayAyahs.map((ayah) => renderAyahCard(ayah, viewMode === 'compact_flow'))}
                </View>
              )}
            </View>
          );
        })}
      </View>

      {(hasSajdahOnPage || pageWaqfMarks.length > 0 || !useNoScrollFullFace) ? (
        <View className="pt-1">
          {(hasSajdahOnPage || pageWaqfMarks.length > 0) ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}>
              {hasSajdahOnPage ? (
                <Pressable
                  onPress={() => { const sAyah = activeAyahs.find((a) => a.sajda); if (sAyah) setSelectedAyah(sAyah); }}
                  style={{ backgroundColor: paperSurface, borderColor: accentGold }}
                  className="rounded-lg border px-2 py-0.5 flex-row items-center gap-1"
                >
                  <Text style={{ color: accentGold }} className="text-[10px] font-bold">۩ سجدة تلاوة</Text>
                </Pressable>
              ) : null}
              {pageWaqfMarks.map((mark) => {
                const active = activePageWaqf?.id === mark.id;
                return (
                  <Pressable
                    key={mark.id}
                    onPress={() => setActivePageWaqf(active ? null : mark)}
                    style={{ backgroundColor: active ? accentGold : paperSurface, borderColor: accentGold }}
                    className="rounded-lg border px-2 py-0.5"
                  >
                    <Text style={{ color: active ? '#FFFFFF' : accentGold }} className="text-[10px] font-bold">
                      {mark.symbol} • {mark.termAr}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
          {!useNoScrollFullFace ? (
            <Text style={{ color: mutedInk }} className="text-center text-[10px] font-semibold mt-1.5">
              اسحب يميناً أو يساراً للتقليب • اضغط أي آية للتفسير
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paperBg }} edges={['top', 'bottom', 'left', 'right']}>
      {!immersiveHidden ? (
        <View style={{ borderBottomColor: borderCol, backgroundColor: paperBg }} className="flex-row items-center justify-between px-3.5 py-2 border-b">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => router.back()} style={{ backgroundColor: paperSurface }} className="w-8 h-8 rounded-full items-center justify-center">
              <ArrowRight size={17} color={inkColor} />
            </Pressable>
            <Pressable onPress={() => setImmersiveHidden(true)} style={{ backgroundColor: paperSurface }} className="w-8 h-8 rounded-full items-center justify-center">
              <EyeOff size={15} color={mutedInk} />
            </Pressable>
            <Pressable
              onPress={() => toggleBookmarkPage(currentPage)}
              style={{ backgroundColor: isBookmarked ? 'rgba(184, 146, 74, 0.16)' : paperSurface }}
              className="w-8 h-8 rounded-full items-center justify-center"
            >
              <Bookmark size={15} color={isBookmarked ? accentGold : mutedInk} />
            </Pressable>
            <Pressable
              onPress={() => setGuideOpen(true)}
              style={{ backgroundColor: tajweedEnabled || thematicColoringEnabled ? 'rgba(94, 140, 114, 0.18)' : paperSurface }}
              className="w-8 h-8 rounded-full items-center justify-center"
            >
              <SlidersHorizontal size={14} color={tajweedEnabled || thematicColoringEnabled ? accentSage : mutedInk} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => { setNavigatorTab('surahs'); setNavigatorOpen(true); }}
            style={{ backgroundColor: paperSurface, borderColor: borderCol }}
            className="flex-row items-center gap-2 rounded-2xl border px-3 py-1"
          >
            <List size={14} color={accentSage} />
            <View className="items-end">
              <Text style={{ color: inkColor }} className="text-xs font-bold">{headerSurah.name}</Text>
              <Text style={{ color: mutedInk }} className="text-[10px]">
                {isolateSurah && viewMode === 'mushaf_page' && surahFaces.length > 0
                  ? `سورة مستقلة • وجه ${surahFaceIdx + 1} / ${surahFaces.length}`
                  : isolateSurah
                    ? `سورة مستقلة • ${headerSurah.ayahCount} آية`
                    : `صفحة ${currentPage} / 604 • الجزء ${firstAyah?.juz ?? 1}`}
              </Text>
            </View>
          </Pressable>
        </View>
      ) : (
        <View className="flex-row items-center justify-between px-3 pt-1">
          <Pressable
            onPress={() => setImmersiveHidden(false)}
            style={{ backgroundColor: paperSurface, borderColor: borderCol }}
            className="rounded-full border px-3 py-1 flex-row items-center gap-1"
          >
            <Eye size={13} color={accentSage} />
            <Text style={{ color: mutedInk }} className="text-[10px] font-bold">إظهار الأدوات • ص {currentPage}</Text>
          </Pressable>
          <Text style={{ color: mutedInk }} className="text-[10px] font-bold">{headerSurah.name}</Text>
        </View>
      )}

      {focusedAyahRecord ? (
        <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="mx-3 mt-1.5 rounded-2xl border px-3 py-1.5 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => setFocusedTarget(null)} className="w-6 h-6 rounded-full items-center justify-center bg-black/10">
              <X size={12} color={inkColor} />
            </Pressable>
            <Pressable onPress={() => { setSelectedTajweedSpan(null); setSelectedAyah(focusedAyahRecord); }} style={{ backgroundColor: accentGold }} className="rounded-xl px-2.5 py-1">
              <Text className="text-white text-[10px] font-bold">التفسير</Text>
            </Pressable>
          </View>
          <Text style={{ color: accentGold }} className="flex-1 text-[11px] font-bold text-right">
            تم الانتقال والتظليل: {getSurahMeta(focusedAyahRecord.surah).name} • آية {focusedAyahRecord.ayah}
          </Text>
        </View>
      ) : null}

      {showTajweedNoticeBanner ? (
        <Pressable onPress={() => setShowTajweedNoticeBanner(false)} style={{ backgroundColor: paperSurface, borderColor: accentSage }} className="mx-3 mt-1.5 rounded-2xl border p-2.5">
          <Text style={{ color: inkColor }} className="text-[11px] text-right leading-5 font-semibold">
            تنبيه تربوي: التلوين التجويدي يعين المبتدئ على الأداء، ويُفضّل إطفاؤه لطلاب التحفيظ كي يعتاد الذهن استنباط الحكم. (اضغط للإخفاء)
          </Text>
        </Pressable>
      ) : null}

      {useVirtualLongSurah ? (
        <View className="flex-1 px-3.5 pt-2">
          <FlashList
            data={activeAyahs}
            keyExtractor={(a) => `${a.surah}:${a.ayah}`}
            renderItem={({ item }) => <View className="mb-2.5">{renderAyahCard(item, viewMode === 'compact_flow')}</View>}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        </View>
      ) : (
        <GestureDetector gesture={swipeGesture}>
          <Animated.View
            onLayout={(e) => {
              const w = Math.floor(e.nativeEvent.layout.width);
              const h = Math.floor(e.nativeEvent.layout.height);
              if (w > 40 && h > 80 && (Math.abs(w - frameBox.width) >= 2 || Math.abs(h - frameBox.height) >= 2)) {
                setFrameBox({ width: w, height: h });
              }
            }}
            style={[{ flex: 1 }, pageSlideStyle]}
          >
            {useNoScrollFullFace ? (
              <View style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 6 }}>
                {renderMushafBody()}
              </View>
            ) : (
              <ScrollView ref={scrollRef} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 12, paddingVertical: 8 }} showsVerticalScrollIndicator={false}>
                {renderMushafBody()}
              </ScrollView>
            )}
          </Animated.View>
        </GestureDetector>
      )}

      {activePageWaqf ? (
        <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="mx-3 mb-1.5 rounded-2xl border p-2.5">
          <View className="flex-row items-center justify-between mb-0.5">
            <Pressable onPress={() => setActivePageWaqf(null)} className="w-6 h-6 rounded-full items-center justify-center bg-black/10">
              <X size={12} color={inkColor} />
            </Pressable>
            <Text style={{ color: accentGold }} className="text-xs font-bold">{activePageWaqf.symbol} • {activePageWaqf.termAr}</Text>
          </View>
          <Text style={{ color: inkColor }} className="text-[11px] font-bold text-right">{activePageWaqf.rulingAr}</Text>
          <Text style={{ color: accentSage }} className="text-[10px] font-semibold text-right mt-0.5">{activePageWaqf.interactiveTipAr}</Text>
        </View>
      ) : null}

      {inlineTajweedTip ? (
        <View style={{ backgroundColor: paperSurface, borderColor: getTajweedRuleColor(inlineTajweedTip.span.rule, tajweedPalette, isNight) }} className="mx-3 mb-1.5 rounded-2xl border p-2.5">
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-1.5">
              <Pressable onPress={() => setInlineTajweedTip(null)} className="w-6 h-6 rounded-full items-center justify-center bg-black/10">
                <X size={12} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => { setSelectedTajweedSpan(inlineTajweedTip.span); setSelectedAyah(inlineTajweedTip.ayah); setInlineTajweedTip(null); }}
                style={{ backgroundColor: accentSage }}
                className="rounded-xl px-2.5 py-1"
              >
                <Text className="text-white text-[10px] font-bold">تفسير الآية</Text>
              </Pressable>
            </View>
            <Text style={{ color: getTajweedRuleColor(inlineTajweedTip.span.rule, tajweedPalette, isNight) }} className="text-xs font-bold">
              «{inlineTajweedTip.span.wordText}» — {getTajweedRuleMeta(inlineTajweedTip.span.rule).titleAr} ({getTajweedRuleMeta(inlineTajweedTip.span.rule).countsAr})
            </Text>
          </View>
          <Text style={{ color: mutedInk }} className="text-[11px] text-right leading-5">
            {getTajweedRuleMeta(inlineTajweedTip.span.rule).reasonAr}
          </Text>
        </View>
      ) : null}

      {!immersiveHidden ? (
        <View style={{ borderTopColor: borderCol, backgroundColor: paperBg }} className="border-t px-3 py-2 gap-1.5">
          <QuranPagePlayerBar
            ayahs={activeAyahs}
            currentStepKey={isolateSurah ? isolatedSurahNum * 1000 + surahFaceIdx : currentPage}
            selectedAyah={selectedAyah ?? focusedAyahRecord}
            stopSignal={playerStopSignal}
            onActiveAyahChange={setPlayingAyah}
            onRequestNextSection={() => stepSection(1)}
            paperSurface={paperSurface}
            inkColor={inkColor}
            mutedInk={mutedInk}
            accentSage={accentSage}
            accentGold={accentGold}
          />

          <View className="flex-row items-center justify-between gap-1">
            <View className="flex-row items-center gap-1">
              <Pressable
                onPress={() => { if (isFullFaceActive) setFullFaceMode(false); setFontSize(fontSize - 2); }}
                style={{ backgroundColor: paperSurface }}
                className="w-7 h-7 rounded-lg items-center justify-center"
              >
                <Minus size={13} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => { if (isFullFaceActive) setFullFaceMode(false); setFontSize(fontSize + 2); }}
                style={{ backgroundColor: paperSurface }}
                className="w-7 h-7 rounded-lg items-center justify-center"
              >
                <Plus size={13} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => setMushafTheme(isNight ? 'ivory_day' : 'slate_night')}
                style={{ backgroundColor: paperSurface }}
                className="w-7 h-7 rounded-lg items-center justify-center"
              >
                {isNight ? <Sun size={14} color={accentGold} /> : <Moon size={14} color={inkColor} />}
              </Pressable>
            </View>

            <View className="flex-row items-center gap-1">
              {viewMode === 'mushaf_page' ? (
                <Pressable
                  onPress={toggleFullFaceMode}
                  style={{ backgroundColor: fullFaceMode ? 'rgba(94, 140, 114, 0.2)' : paperSurface }}
                  className="flex-row items-center gap-1 rounded-xl px-2 py-1.5"
                >
                  <Maximize2 size={11} color={fullFaceMode ? accentSage : mutedInk} />
                  <Text style={{ color: fullFaceMode ? accentSage : mutedInk }} className="text-[10px] font-bold">
                    {fullFaceMode ? 'وجه كامل' : 'تمرير'}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setIsolateSurah((v) => !v)}
                style={{ backgroundColor: isolateSurah ? 'rgba(184, 146, 74, 0.2)' : paperSurface }}
                className="rounded-xl px-2 py-1.5"
              >
                <Text style={{ color: isolateSurah ? accentGold : inkColor }} className="text-[10px] font-bold">
                  {isolateSurah ? 'سورة' : 'مصحف'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleToggleTajweed}
                style={{ backgroundColor: tajweedEnabled ? 'rgba(94, 140, 114, 0.2)' : paperSurface }}
                className="flex-row items-center gap-1 rounded-xl px-2 py-1.5"
              >
                <Sparkles size={11} color={tajweedEnabled ? accentSage : mutedInk} />
                <Text style={{ color: tajweedEnabled ? accentSage : mutedInk }} className="text-[10px] font-bold">تجويد</Text>
              </Pressable>

              <Pressable
                onPress={() => setViewMode(VIEW_MODE_CYCLE[viewMode])}
                style={{ backgroundColor: paperSurface }}
                className="flex-row items-center gap-1 rounded-xl px-2 py-1.5"
              >
                <BookOpen size={11} color={accentGold} />
                <Text style={{ color: inkColor }} className="text-[10px] font-bold">{VIEW_MODE_LABELS[viewMode]}</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }} className="items-center justify-between gap-2">
            <Pressable onPress={() => stepSection(-1)} style={{ backgroundColor: paperSurface }} className="flex-row items-center gap-1 rounded-xl px-3.5 py-2">
              <ChevronRight size={15} color={inkColor} />
              <Text style={{ color: inkColor }} className="text-xs font-bold">السابقة</Text>
            </Pressable>

            <Pressable
              onPress={handleMarkWirdDone}
              style={{ backgroundColor: isWirdDoneToday ? 'rgba(94, 140, 114, 0.16)' : accentSage }}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2"
            >
              <CheckCircle2 size={14} color={isWirdDoneToday ? accentSage : '#FFFFFF'} />
              <Text style={{ color: isWirdDoneToday ? accentSage : '#FFFFFF' }} className="text-xs font-bold">
                {isWirdDoneToday ? 'تم توثيق وردك اليوم' : 'وثّق وردك اليومي'}
              </Text>
            </Pressable>

            <Pressable onPress={() => stepSection(1)} style={{ backgroundColor: paperSurface }} className="flex-row items-center gap-1 rounded-xl px-3.5 py-2">
              <Text style={{ color: inkColor }} className="text-xs font-bold">التالية</Text>
              <ChevronLeft size={15} color={inkColor} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <TafsirBottomSheet
        visible={Boolean(selectedAyah)}
        ayah={selectedAyah}
        isPageBookmarked={isBookmarked}
        initialTajweedSpan={selectedTajweedSpan}
        skiaFontMgr={skiaFontMgr}
        onRequestPausePagePlayer={() => setPlayerStopSignal((n) => n + 1)}
        onToggleBookmark={() => toggleBookmarkPage(currentPage)}
        onStepAyah={(dir) => { void handleStepAyah(dir); }}
        onClose={() => { setSelectedAyah(null); setSelectedTajweedSpan(null); }}
      />

      <QuranNavigatorModal
        visible={navigatorOpen}
        currentPage={currentPage}
        bookmarks={bookmarks}
        initialTab={navigatorTab}
        onJumpToTarget={(target) => { void handleJumpToTarget(target); }}
        onClose={() => setNavigatorOpen(false)}
      />

      <TajweedGuideModal visible={guideOpen} onClose={() => setGuideOpen(false)} />
    </SafeAreaView>
  );
}
