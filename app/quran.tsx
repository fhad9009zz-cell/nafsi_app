import { FlashList } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import * as NavigationBar from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { Modal } from 'react-native';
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
  HelpCircle,
  List,
  Navigation,
  ChevronDown,
  ChevronUp,
  Menu,
  Pause,
  Play,
  Settings2,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, I18nManager, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuranEntranceVeil } from '@/components/quran/QuranEntranceVeil';
import {
  AyahCardItem,
  formatMadinahAyahEnd,
  HIFZ_MASK_CYCLE,
  SurahMushafPageCard,
  VIEW_MODE_CYCLE,
  VIEW_MODE_LABELS,
  type PageSurahSection,
  type SurahPageGroup,
} from '@/components/quran/QuranMushafCards';
import { getMushafThemePreset, QuranThemePickerModal, resolveMushafInkColor } from '@/components/quran/QuranMushafThemes';
import { QuranNavigatorModal, type QuranNavigationTarget } from '@/components/quran/QuranNavigatorModal';
import { QuranOptionsModal } from '@/components/quran/QuranOptionsModal';
import { QuranPagePlayerBar } from '@/components/quran/QuranPagePlayerBar';
import { TafsirBottomSheet } from '@/components/quran/TafsirBottomSheet';
import { QuranWirdSrsModal } from '@/components/quran/QuranWirdSrsModal';
import { TajweedGuideModal } from '@/components/quran/TajweedGuideModal';
import {
  TajweedSkiaText,
  useQuranSkiaFont,
  type SkiaAyahSegment,
  type TajweedTapHit,
} from '@/components/quran/TajweedSkiaText';
import { getTajweedRuleColor, getTajweedRuleMeta } from '@/data/tajweedGlossary';
import { detectWaqfMarksInText, getQuranThemeMeta, SIX_THEMATIC_AXES } from '@/data/waqfGlossary';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { findThemeRangeForAyah, getPageThemesMapAsync, resolveThematicSlotBg, type QuranThemeRange, THEMATIC_SCHEME_GUIDE } from '@/lib/quranThemesDb';
import { checkAndAutoCompleteWirdOnPageAsync, completeTodayWirdManuallyAsync } from '@/lib/quranPlannerDb';
import {
  getAyahNeighbor,
  getAyahPageNumber,
  getPageAyahs,
  getSurahAyahs,
  getSurahMeta,
} from '@/lib/quranDb';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranAudioStore, type HifzMaskMode } from '@/store/useQuranAudioStore';
import { useQuranKeepAwake } from '@/hooks/useQuranKeepAwake';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { MushafViewMode, QuranAyahRecord, TajweedPaletteId, TajweedSpan, WaqfMarkInfo } from '@/types/quran';

export default function QuranMushafScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ page?: string; surah?: string; ayah?: string; modal?: string; thematic?: string; wirdMin?: string; wirdMax?: string }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ayahOffsetsRef = useRef<Map<string, number>>(new Map());
  const sectionOffsetsRef = useRef<Map<number, number>>(new Map());
  const skiaFontMgr = useQuranSkiaFont();

  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);
  const bookmarks = useQuranStore((s) => s.bookmarks);
  const fontSize = useQuranStore((s) => s.fontSize);
  const keepScreenAwake = useQuranStore((s) => s.keepScreenAwake);
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  useQuranKeepAwake(keepScreenAwake);
  const viewMode = useQuranStore((s) => s.viewMode);
  const mushafTheme = useQuranStore((s) => s.mushafTheme);
  const thematicColoringEnabled = useQuranStore((s) => s.thematicColoringEnabled);
  const thematicScheme = useQuranStore((s) => s.thematicScheme);
  const setThematicScheme = useQuranStore((s) => s.setThematicScheme);
  const thematicIntensity = useQuranStore((s) => s.thematicIntensity);
  const setThematicIntensity = useQuranStore((s) => s.setThematicIntensity);
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const hasSeenTajweedNotice = useQuranStore((s) => s.hasSeenTajweedNotice);
  const hasSeenThematicNotice = useQuranStore((s) => s.hasSeenThematicNotice);
  const acknowledgeThematicNotice = useQuranStore((s) => s.acknowledgeThematicNotice);
  const setTajweedPalette = useQuranStore((s) => s.setTajweedPalette);
  const toggleTajweedUnderlines = useQuranStore((s) => s.toggleTajweedUnderlines);
  const customInkColor = useQuranStore((s) => s.customInkColor);
  const setCustomInkColor = useQuranStore((s) => s.setCustomInkColor);
  const hideQuickTools = useQuranStore((s) => s.hideQuickTools);
  const hidePlayerBar = useQuranStore((s) => s.hidePlayerBar);
  const hideBottomNav = useQuranStore((s) => s.hideBottomNav);
  const hideWaqfFooter = useQuranStore((s) => s.hideWaqfFooter);
  const toggleHideQuickTools = useQuranStore((s) => s.toggleHideQuickTools);
  const toggleHidePlayerBar = useQuranStore((s) => s.toggleHidePlayerBar);
  const toggleHideBottomNav = useQuranStore((s) => s.toggleHideBottomNav);
  const toggleHideWaqfFooter = useQuranStore((s) => s.toggleHideWaqfFooter);
  const setAllReaderBarsHidden = useQuranStore((s) => s.setAllReaderBarsHidden);
  const immersiveShowZoom = useQuranStore((s) => s.immersiveShowZoom);
  const immersiveShowAudio = useQuranStore((s) => s.immersiveShowAudio);
  const immersiveShowPageNav = useQuranStore((s) => s.immersiveShowPageNav);
  const toggleImmersiveShowZoom = useQuranStore((s) => s.toggleImmersiveShowZoom);
  const toggleImmersiveShowAudio = useQuranStore((s) => s.toggleImmersiveShowAudio);
  const toggleImmersiveShowPageNav = useQuranStore((s) => s.toggleImmersiveShowPageNav);
  const storedReciterId = useQuranStore((s) => s.reciterId);

  const setLastPosition = useQuranStore((s) => s.setLastPosition);
  const toggleBookmarkPage = useQuranStore((s) => s.toggleBookmarkPage);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const toggleThematicColoring = useQuranStore((s) => s.toggleThematicColoring);
  const acknowledgeTajweedNotice = useQuranStore((s) => s.acknowledgeTajweedNotice);

  const isAudioActive = useQuranAudioStore((s) => s.isActive);
  const isAudioPlaying = useQuranAudioStore((s) => s.isPlaying);
  const playingAyah = useQuranAudioStore((s) => s.activeAyah);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const skipAyah = useQuranAudioStore((s) => s.skipAyah);
  const startContinuousFrom = useQuranAudioStore((s) => s.startContinuousFrom);
  const hifzMaskMode = useQuranAudioStore((s) => s.hifzMaskMode);
  const setHifzMaskMode = useQuranAudioStore((s) => s.setHifzMaskMode);
  const quranReturnContext = useEncyclopediaStore((s) => s.quranReturnContext);
  const setQuranReturnContext = useEncyclopediaStore((s) => s.setQuranReturnContext);
  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const completedWindowsByDate = useNafsiStore((s) => s.completedWindowsByDate);

  const explicitParamPage = useMemo(() => {
    if (params.page) {
      const p = parseInt(params.page, 10);
      if (!Number.isNaN(p) && p >= 1 && p <= 604) return p;
    }
    if (params.surah && params.ayah) {
      const sNum = parseInt(params.surah, 10);
      const aNum = parseInt(params.ayah, 10);
      if (!Number.isNaN(sNum) && !Number.isNaN(aNum) && sNum >= 1 && sNum <= 114) {
        return getAyahPageNumber(sNum, aNum);
      }
    }
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) return getSurahMeta(sNum).startPage;
    }
    return null;
  }, [params.page, params.surah, params.ayah]);

  const initialSurahNum = useMemo(() => {
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) return sNum;
    }
    return lastSurah || 1;
  }, [params.surah, lastSurah]);

  const [currentPage, setCurrentPage] = useState<number>(() => explicitParamPage ?? (lastPage || 1));
  const [isolateSurah, setIsolateSurah] = useState<boolean>(false);
  const [isolatedSurahNum, setIsolatedSurahNum] = useState<number>(initialSurahNum);
  const [pageAyahs, setPageAyahs] = useState<QuranAyahRecord[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyahRecord | null>(null);
  const [selectedTajweedSpan, setSelectedTajweedSpan] = useState<TajweedSpan | null>(null);
  const [inlineTajweedTip, setInlineTajweedTip] = useState<{ ayah: QuranAyahRecord; span: TajweedSpan } | null>(null);
  const [focusedTarget, setFocusedTarget] = useState<{ surah: number; ayah: number } | null>(null);
  const [revealedHifzKeys, setRevealedHifzKeys] = useState<Record<string, boolean>>({});
  const [activePageWaqf, setActivePageWaqf] = useState<WaqfMarkInfo | null>(null);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [navigatorTab, setNavigatorTab] = useState<'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf'>('surahs');
  const [guideOpen, setGuideOpen] = useState(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [immersiveHidden, setImmersiveHidden] = useState(false);
  const [showTajweedNoticeBanner, setShowTajweedNoticeBanner] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [waqfExpanded, setWaqfExpanded] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [mushafHelpOpen, setMushafHelpOpen] = useState(false);
  const [wirdDoneToast, setWirdDoneToast] = useState(false);
  const [quranThemeRanges, setQuranThemeRanges] = useState<QuranThemeRange[]>([]);
  const [wirdBounds, setWirdBounds] = useState<{ min: number; max: number } | null>(null);
  useEffect(() => {
    const a = params.wirdMin ? parseInt(params.wirdMin, 10) : NaN;
    const b = params.wirdMax ? parseInt(params.wirdMax, 10) : NaN;
    setWirdBounds(!Number.isNaN(a) && !Number.isNaN(b) && a >= 1 && b >= a && b <= 604 ? { min: a, max: b } : null);
  }, [params.wirdMin, params.wirdMax]);

  const prevPlayingPageRef = useRef<number | null>(null);
  const focusedTargetRef = useRef(focusedTarget);
  focusedTargetRef.current = focusedTarget;
  const slideOffsetX = useSharedValue(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const applyBar = () => {
      void NavigationBar.setVisibilityAsync(immersiveHidden ? 'hidden' : 'visible').catch(() => {});
    };
    applyBar();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && immersiveHidden) applyBar();
    });
    return () => {
      sub.remove();
      void NavigationBar.setVisibilityAsync('visible').catch(() => {});
    };
  }, [immersiveHidden]);

  useEffect(() => {
    if (!thematicColoringEnabled || thematicScheme === 'general_axes' || pageAyahs.length === 0) {
      setQuranThemeRanges((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let active = true;
    const surahIds = Array.from(new Set(pageAyahs.map((a) => a.surah)));
    void getPageThemesMapAsync(surahIds, thematicScheme).then((rows) => {
      if (active) setQuranThemeRanges(rows);
    });
    return () => { active = false; };
  }, [pageAyahs, thematicColoringEnabled, thematicScheme]);


  useEffect(() => {
    if (params.modal === 'journey') router.replace('/tajweed' as never);
    else if (params.modal === 'wird') setWirdModalOpen(true);
    if (params.thematic === '1' && !useQuranStore.getState().thematicColoringEnabled) {
      useQuranStore.getState().toggleThematicColoring();
    }
  }, [params.modal, params.thematic, router]);

  useEffect(() => {
    if (explicitParamPage !== null) {
      setCurrentPage(explicitParamPage);
    }
    if (params.surah && params.ayah) {
      const sNum = parseInt(params.surah, 10);
      const aNum = parseInt(params.ayah, 10);
      if (!Number.isNaN(sNum) && !Number.isNaN(aNum)) {
        setIsolateSurah(false);
        setFocusedTarget({ surah: sNum, ayah: aNum });
      }
    }
  }, [explicitParamPage, params.surah, params.ayah]);

  useEffect(() => {
    if (!isAudioActive || !playingAyah) {
      prevPlayingPageRef.current = null;
      return;
    }
    const prevPage = prevPlayingPageRef.current;
    prevPlayingPageRef.current = playingAyah.page;
    if (prevPage !== null && prevPage !== playingAyah.page && currentPage === prevPage && !isolateSurah) {
      setCurrentPage(playingAyah.page);
    }
  }, [isAudioActive, playingAyah, currentPage, isolateSurah]);

  const stepSection = useCallback(
    (delta: 1 | -1): boolean => {
      setFocusedTarget(null);
      setInlineTajweedTip(null);
      if (isolateSurah) {
        const nextS = Math.max(1, Math.min(114, isolatedSurahNum + delta));
        if (nextS === isolatedSurahNum) return false;
        if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
        setIsolatedSurahNum(nextS);
        return true;
      }
      const minP = wirdBounds ? wirdBounds.min : 1;
      const maxP = wirdBounds ? wirdBounds.max : 604;
      const nextP = Math.max(minP, Math.min(maxP, currentPage + delta));
      if (nextP === currentPage) return false;
      if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
      setCurrentPage(nextP);
      return true;
    },
    [currentPage, isolateSurah, isolatedSurahNum, wirdBounds]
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
    let active = true;
    setActivePageWaqf(null);
    setInlineTajweedTip(null);
    ayahOffsetsRef.current.clear();
    sectionOffsetsRef.current.clear();

    const loadData = async () => {
      const list = isolateSurah
        ? await getSurahAyahs(isolatedSurahNum)
        : await getPageAyahs(currentPage);
      if (!active) return;
      setPageAyahs(list);
      setHasLoadedOnce(true);
      if (list.length > 0) {
        setLastPosition(list[0].page, list[0].surah, list[0].ayah);
        if (!isolateSurah) {
          setIsolatedSurahNum(list[0].surah);
          void checkAndAutoCompleteWirdOnPageAsync(list[0].page).then((done) => {
            if (done && active) setWirdDoneToast(true);
          });
        }
      }
      if (!focusedTargetRef.current) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    };
    void loadData();
    return () => { active = false; };
  }, [currentPage, isolateSurah, isolatedSurahNum, setLastPosition]);

  useEffect(() => {
    if (!focusedTarget || pageAyahs.length === 0) return;
    const timer = setTimeout(() => {
      const ayahY = ayahOffsetsRef.current.get(`${focusedTarget.surah}:${focusedTarget.ayah}`);
      const secY = sectionOffsetsRef.current.get(focusedTarget.surah);
      const targetY =
        typeof ayahY === 'number'
          ? Math.max(0, ayahY - 24)
          : typeof secY === 'number'
            ? Math.max(0, secY - 12)
            : 0;
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    }, 140);
    return () => clearTimeout(timer);
  }, [focusedTarget, pageAyahs, viewMode]);

  const sections = useMemo<PageSurahSection[]>(() => {
    const grouped: PageSurahSection[] = [];
    for (const item of pageAyahs) {
      const last = grouped[grouped.length - 1];
      if (last && last.surah === item.surah) last.ayahs.push(item);
      else grouped.push({ surah: item.surah, ayahs: [item] });
    }
    return grouped;
  }, [pageAyahs]);

  const surahPageGroups = useMemo<SurahPageGroup[]>(() => {
    if (!isolateSurah) return [];
    const grouped: SurahPageGroup[] = [];
    for (const item of pageAyahs) {
      const last = grouped[grouped.length - 1];
      if (last && last.page === item.page) last.ayahs.push(item);
      else grouped.push({ page: item.page, surah: item.surah, ayahs: [item] });
    }
    return grouped;
  }, [isolateSurah, pageAyahs]);

  const pageWaqfMarks = useMemo(() => {
    const seen = new Map<string, WaqfMarkInfo>();
    for (const a of pageAyahs) {
      for (const m of detectWaqfMarksInText(a.uthmaniText, a.surah, a.ayah)) {
        if (!seen.has(m.id)) seen.set(m.id, m);
      }
    }
    return Array.from(seen.values());
  }, [pageAyahs]);

  const hasSajdahOnPage = useMemo(() => pageAyahs.some((a) => a.sajda), [pageAyahs]);
  const activeTheme = getMushafThemePreset(mushafTheme);
  const { isDark: isNight, paperBg, paperSurface, inkColor, mutedInk, borderCol, accentSage, accentGold } = activeTheme;
  const effectiveInkColor = resolveMushafInkColor(customInkColor, inkColor);

  const firstAyah = pageAyahs[0];
  const headerSurah = firstAyah ? getSurahMeta(firstAyah.surah) : getSurahMeta(initialSurahNum);
  const isBookmarked = bookmarks.includes(currentPage);
  const isOpeningFullFrame = !isolateSurah && (currentPage === 1 || currentPage === 2);
  const todayKey = formatGregorianDateKey(new Date());
  const isWirdDoneToday = (completedWindowsByDate[todayKey] ?? []).includes('daily_wird');

  const handleJumpToTarget = useCallback((target: QuranNavigationTarget) => {
    setInlineTajweedTip(null);
    const wantsSurah = typeof target.isolateSurah === 'boolean' ? target.isolateSurah : false;
    if (target.surah && target.ayah) {
      const resolvedPage = target.page > 0 ? target.page : getAyahPageNumber(target.surah, target.ayah);
      setIsolateSurah(wantsSurah);
      if (wantsSurah) setIsolatedSurahNum(target.surah);
      setCurrentPage(resolvedPage);
      setFocusedTarget({ surah: target.surah, ayah: target.ayah });
      return;
    }
    setFocusedTarget(null);
    setIsolateSurah(wantsSurah);
    if (wantsSurah && target.surah) setIsolatedSurahNum(target.surah);
    setCurrentPage(target.page);
  }, []);

  const handleJumpToPlayingAyah = useCallback(() => {
    if (!playingAyah) return;
    setIsolateSurah(false);
    setCurrentPage(playingAyah.page);
    setFocusedTarget({ surah: playingAyah.surah, ayah: playingAyah.ayah });
  }, [playingAyah]);

  const handleStepAyah = useCallback(async (direction: 1 | -1) => {
    if (!selectedAyah) return;
    const neighbor = await getAyahNeighbor(selectedAyah.surah, selectedAyah.ayah, direction);
    if (!neighbor) return;
    if (isolateSurah && neighbor.surah !== isolatedSurahNum) setIsolatedSurahNum(neighbor.surah);
    else if (!isolateSurah && neighbor.page !== currentPage) setCurrentPage(neighbor.page);
    setSelectedTajweedSpan(null);
    setSelectedAyah(neighbor);
  }, [selectedAyah, isolateSurah, isolatedSurahNum, currentPage]);

  const handleToggleTajweed = useCallback(() => {
    if (!tajweedEnabled && !hasSeenTajweedNotice) {
      acknowledgeTajweedNotice();
      setShowTajweedNoticeBanner(true);
    }
    setInlineTajweedTip(null);
    toggleTajweed();
  }, [tajweedEnabled, hasSeenTajweedNotice, acknowledgeTajweedNotice, toggleTajweed]);

  const handleCycleHifzMask = useCallback(() => {
    setRevealedHifzKeys({});
    setHifzMaskMode(HIFZ_MASK_CYCLE[hifzMaskMode]);
  }, [hifzMaskMode, setHifzMaskMode]);

  const handleMarkWirdDone = useCallback(() => {
    if (!isWirdDoneToday) {
      toggleWindowCompletion(todayKey, 'daily_wird', 'افتح وردك اليومي من القرآن الكريم');
      void completeTodayWirdManuallyAsync().catch(() => {});
    }
  }, [isWirdDoneToday, toggleWindowCompletion, todayKey]);

  const handleTapAyahHit = useCallback((ayahList: QuranAyahRecord[], hit: TajweedTapHit) => {
    const targetAyah = ayahList.find((a) => a.surah === hit.surah && a.ayah === hit.ayah);
    if (!targetAyah) return;
    if (hit.span) {
      setInlineTajweedTip({ ayah: targetAyah, span: hit.span });
      return;
    }
    setInlineTajweedTip(null);
    setSelectedTajweedSpan(null);
    setSelectedAyah(targetAyah);
  }, []);

  const isHifzMasked = hifzMaskMode !== 'off';

  const handleCardPress = useCallback((ayah: QuranAyahRecord) => {
    if (isHifzMasked) {
      const k = `${ayah.surah}:${ayah.ayah}`;
      setRevealedHifzKeys((prev) => ({ ...prev, [k]: !prev[k] }));
      return;
    }
    setSelectedTajweedSpan(null);
    setSelectedAyah(ayah);
  }, [isHifzMasked]);

  const handleCardTajweedHit = useCallback((ayah: QuranAyahRecord, hit: TajweedTapHit) => {
    handleTapAyahHit([ayah], hit);
  }, [handleTapAyahHit]);

  const handleOpenTafsir = useCallback((ayah: QuranAyahRecord) => {
    setSelectedTajweedSpan(null);
    setSelectedAyah(ayah);
  }, []);

  const handleSelectAyah = useCallback((ayah: QuranAyahRecord) => {
    setSelectedTajweedSpan(null);
    setSelectedAyah(ayah);
  }, []);

  const handleAyahLayoutY = useCallback((key: string, y: number) => {
    ayahOffsetsRef.current.set(key, y);
  }, []);

  const focusedAyahRecord = useMemo(() => {
    if (!focusedTarget) return null;
    return pageAyahs.find((a) => a.surah === focusedTarget.surah && a.ayah === focusedTarget.ayah) ?? null;
  }, [focusedTarget, pageAyahs]);

  const showReturnToPlayingBtn = Boolean(
    isAudioActive && playingAyah && (playingAyah.page !== currentPage || (isolateSurah && playingAyah.surah !== isolatedSurahNum))
  );

  const useVirtualSurahMushaf = isolateSurah && viewMode === 'mushaf_page' && !isHifzMasked && pageAyahs.length > 28;
  const useVirtualSurahCards = isolateSurah && !useVirtualSurahMushaf && pageAyahs.length > 28;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paperBg }} edges={immersiveHidden ? ['left', 'right'] : ['top', 'bottom', 'left', 'right']}>
      <StatusBar hidden={immersiveHidden} style={isNight ? 'light' : 'dark'} animated />
      {!immersiveHidden ? (
        <View style={{ borderBottomColor: borderCol, backgroundColor: paperBg }} className="flex-row items-center justify-between px-3.5 py-2.5 border-b">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => { setQuranReturnContext(null); if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); }} style={{ backgroundColor: paperSurface }} className="w-9 h-9 rounded-full items-center justify-center">
              <ArrowRight size={18} color={inkColor} />
            </Pressable>
            <Pressable onPress={() => setImmersiveHidden(true)} style={{ backgroundColor: paperSurface }} className="w-9 h-9 rounded-full items-center justify-center">
              <EyeOff size={16} color={mutedInk} />
            </Pressable>
            <Pressable
              onPress={() => toggleBookmarkPage(currentPage)}
              style={{ backgroundColor: isBookmarked ? 'rgba(184, 146, 74, 0.16)' : paperSurface }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <Bookmark size={16} color={isBookmarked ? accentGold : mutedInk} />
            </Pressable>
            <Pressable onPress={() => setMushafHelpOpen(true)} style={{ backgroundColor: paperSurface }} className="w-9 h-9 rounded-full items-center justify-center">
              <HelpCircle size={16} color={accentGold} />
            </Pressable>
            <Pressable onPress={() => setOptionsOpen(true)} style={{ backgroundColor: paperSurface }} className="w-9 h-9 rounded-full items-center justify-center">
              <Menu size={17} color={inkColor} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => { setNavigatorTab('surahs'); setNavigatorOpen(true); }}
            style={{ backgroundColor: paperSurface, borderColor: borderCol }}
            className="flex-row items-center gap-2 rounded-2xl border px-3.5 py-1.5"
          >
            <List size={15} color={accentSage} />
            <View className="items-end">
              <Text style={{ color: inkColor }} className="text-xs font-bold">{headerSurah.name}</Text>
              <Text style={{ color: mutedInk }} className="text-[10px]">
                {isolateSurah ? `سورة مستقلة • ${headerSurah.ayahCount} آية` : `صفحة ${currentPage} / 604 • الجزء ${firstAyah?.juz ?? 1}`}
              </Text>
            </View>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={{ position: 'absolute', top: Math.max(8, insets.top + 4), left: 10, zIndex: 40 }} className="flex-row items-center gap-1.5">
            <Pressable onPress={() => setImmersiveHidden(false)} style={{ backgroundColor: paperSurface, borderColor: borderCol, opacity: 0.88 }} className="rounded-full border px-3 py-1 flex-row items-center gap-1">
              <Eye size={13} color={accentSage} /><Text style={{ color: mutedInk }} className="text-[10px] font-bold">إظهار • ص {currentPage}</Text>
            </Pressable>
            <Pressable onPress={() => setOptionsOpen(true)} style={{ backgroundColor: paperSurface, borderColor: borderCol, opacity: 0.88 }} className="w-7 h-7 rounded-full border items-center justify-center">
              <Settings2 size={13} color={accentGold} />
            </Pressable>
          </View>
          {(immersiveShowZoom || immersiveShowAudio || immersiveShowPageNav) ? (
            <View style={{ position: 'absolute', bottom: Math.max(12, insets.bottom + 8), left: 12, right: 12, zIndex: 40, backgroundColor: paperSurface, borderColor: borderCol, opacity: 0.92 }} className="rounded-2xl border px-3 py-2 flex-row-reverse items-center justify-between gap-2">
              {immersiveShowZoom ? (
                <View style={{ borderColor: borderCol, backgroundColor: paperBg }} className="flex-row items-center rounded-xl border px-1.5 py-1 gap-1.5">
                  <Pressable onPress={() => setFontSize(fontSize - 2)} className="px-1.5"><Text style={{ color: inkColor }} className="text-xs font-black">−</Text></Pressable>
                  <Text style={{ color: inkColor }} className="text-[11px] font-black">{fontSize}</Text>
                  <Pressable onPress={() => setFontSize(fontSize + 2)} className="px-1.5"><Text style={{ color: inkColor }} className="text-xs font-black">+</Text></Pressable>
                </View>
              ) : null}
              {immersiveShowAudio ? (
                <View className="flex-row items-center gap-1">
                  {isAudioActive ? <Pressable onPress={() => skipAyah(-1)} style={{ backgroundColor: paperBg }} className="w-8 h-8 rounded-xl items-center justify-center"><ChevronRight size={15} color={inkColor} /></Pressable> : null}
                  <Pressable onPress={() => { if (isAudioActive) togglePlayPause(); else if (pageAyahs[0]) startContinuousFrom(selectedAyah ?? pageAyahs[0], storedReciterId); }} style={{ backgroundColor: accentSage }} className="w-9 h-8 rounded-xl items-center justify-center">
                    {isAudioPlaying ? <Pause size={14} color="#FFF" /> : <Play size={14} color="#FFF" />}
                  </Pressable>
                  {isAudioActive ? <Pressable onPress={() => skipAyah(1)} style={{ backgroundColor: paperBg }} className="w-8 h-8 rounded-xl items-center justify-center"><ChevronLeft size={15} color={inkColor} /></Pressable> : null}
                </View>
              ) : null}
              {immersiveShowPageNav ? (
                <View className="flex-row items-center gap-1">
                  <Pressable onPress={() => stepSection(-1)} style={{ backgroundColor: paperBg }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: inkColor }} className="text-[10px] font-bold">السابقة</Text></Pressable>
                  <Pressable onPress={() => stepSection(1)} style={{ backgroundColor: paperBg }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: inkColor }} className="text-[10px] font-bold">التالية</Text></Pressable>
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      )}

      {!immersiveHidden ? (
        <>
      {wirdBounds ? (
        <View style={{ backgroundColor: currentPage >= wirdBounds.max || wirdDoneToast ? accentSage : paperSurface, borderColor: accentGold }} className="mx-3.5 mt-2 rounded-2xl border px-3.5 py-2 flex-row-reverse items-center justify-between gap-2">
          <Text style={{ color: currentPage >= wirdBounds.max || wirdDoneToast ? '#FFFFFF' : inkColor }} className="text-[11px] font-bold flex-1 text-right">{currentPage >= wirdBounds.max || wirdDoneToast ? `ما شاء الله! أتممت وردك (ص ${wirdBounds.min}–${wirdBounds.max}) ✓` : `وضع الورد اليومي فقط: ص ${wirdBounds.min} – ص ${wirdBounds.max}`}</Text>
          <Pressable onPress={() => router.back()} style={{ backgroundColor: accentGold }} className="rounded-xl px-2.5 py-1"><Text style={{ color: '#101413' }} className="text-[10px] font-black">عودة للرئيسية</Text></Pressable>
        </View>
      ) : null}
      {quranReturnContext ? (
        <Pressable
          onPress={() => { const ctx = quranReturnContext; setQuranReturnContext(null); if (ctx.useRouterBack && router.canGoBack()) router.back(); else router.replace(ctx.sourceRoute as never); }}
          style={{ backgroundColor: accentGold }}
          className="mx-3.5 mt-2 rounded-2xl px-3.5 py-2 flex-row items-center justify-between"
        >
          <ArrowRight size={14} color="#101413" />
          <Text style={{ color: '#101413' }} className="text-xs font-bold">
            استئناف القراءة من: {quranReturnContext.titleAr}
          </Text>
        </Pressable>
      ) : null}

      {showReturnToPlayingBtn && playingAyah ? (
        <Pressable
          onPress={handleJumpToPlayingAyah}
          style={{ backgroundColor: accentSage }}
          className="mx-3.5 mt-2 rounded-2xl px-3.5 py-2 flex-row items-center justify-between"
        >
          <Navigation size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-bold">
            استئناف التلاوة من: {getSurahMeta(playingAyah.surah).name} • آية {playingAyah.ayah} (ص {playingAyah.page})
          </Text>
        </Pressable>
      ) : null}

      {isHifzMasked ? (
        <View style={{ backgroundColor: paperSurface, borderColor: accentSage }} className="mx-3.5 mt-2 rounded-2xl border px-3 py-2 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => setHifzMaskMode('off')} className="w-6 h-6 rounded-full items-center justify-center bg-black/10">
              <X size={12} color={inkColor} />
            </Pressable>
            <Pressable
              onPress={() => {
                const allRevealed = pageAyahs.every((a) => revealedHifzKeys[`${a.surah}:${a.ayah}`]);
                if (allRevealed) setRevealedHifzKeys({});
                else {
                  const next: Record<string, boolean> = {};
                  for (const a of pageAyahs) next[`${a.surah}:${a.ayah}`] = true;
                  setRevealedHifzKeys(next);
                }
              }}
              style={{ backgroundColor: accentSage }}
              className="rounded-xl px-2.5 py-1"
            >
              <Text className="text-white text-[10px] font-bold">
                {pageAyahs.every((a) => revealedHifzKeys[`${a.surah}:${a.ayah}`]) ? 'إخفاء الكل' : 'كشف الكل'}
              </Text>
            </Pressable>
          </View>
          <Text style={{ color: accentSage }} className="flex-1 text-[11px] font-bold text-right">
            وضع التسميع ({hifzMaskMode === 'first_word' ? 'تلميح أول كلمتين' : 'إخفاء كامل'}) • المس أي آية لكشفها
          </Text>
        </View>
      ) : null}

      {focusedAyahRecord ? (
        <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="mx-3.5 mt-2 rounded-2xl border px-3 py-2 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => setFocusedTarget(null)} className="w-6 h-6 rounded-full items-center justify-center bg-black/10">
              <X size={12} color={inkColor} />
            </Pressable>
            <Pressable onPress={() => handleOpenTafsir(focusedAyahRecord)} style={{ backgroundColor: accentGold }} className="rounded-xl px-2.5 py-1">
              <Text className="text-white text-[10px] font-bold">التفسير</Text>
            </Pressable>
          </View>
          <Text style={{ color: accentGold }} className="flex-1 text-[11px] font-bold text-right">
            تم التحديد والانتقال: {getSurahMeta(focusedAyahRecord.surah).name} • آية {focusedAyahRecord.ayah}
          </Text>
        </View>
      ) : null}

      {showTajweedNoticeBanner ? (
        <Pressable onPress={() => setShowTajweedNoticeBanner(false)} style={{ backgroundColor: paperSurface, borderColor: accentSage }} className="mx-3.5 mt-2 rounded-2xl border p-3">
          <Text style={{ color: inkColor }} className="text-[11px] text-right leading-5 font-semibold">
            تنبيه تربوي: التلوين التجويدي يعين المبتدئ على الأداء، ويُفضّل إطفاؤه لطلاب التحفيظ كي يعتاد الذهن استنباط الحكم من الحرف. (اضغط للإخفاء)
          </Text>
        </Pressable>
      ) : null}

      {wirdDoneToast ? (
        <Pressable onPress={() => setWirdDoneToast(false)} style={{ backgroundColor: paperSurface, borderColor: accentSage }} className="mx-3.5 mt-2 rounded-2xl border px-3.5 py-2">
          <Text style={{ color: accentSage }} className="text-[11px] font-bold text-right">ما شاء الله! اكتمل وردك اليومي وحُفظ إنجازك في سجلك السري (اضغط للإخفاء)</Text>
        </Pressable>
      ) : null}

      {thematicColoringEnabled ? (
        <View className="mx-3.5 mt-1.5 gap-1.5">
          {!hasSeenThematicNotice ? (
            <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="rounded-2xl border px-3 py-2 flex-row-reverse items-center justify-between gap-2">
              <Text style={{ color: inkColor }} className="flex-1 text-[10px] text-right leading-4">التلوين الموضوعي يميّز مقاصد الآيات؛ اضغط على أي آية لتفسيرها أو على علامة «؟» لشرح الألوان.</Text>
              <Pressable onPress={acknowledgeThematicNotice} style={{ backgroundColor: accentGold }} className="rounded-xl px-2.5 py-1"><Text style={{ color: '#101413' }} className="text-[10px] font-black">فهمت ✓</Text></Pressable>
            </View>
          ) : null}
          <View className="flex-row-reverse items-center gap-1.5">
            {([{ id: 'general_axes', label: 'المحاور العامة' }, { id: 'aysar_tafasir', label: 'أيسر التفاسير' }, { id: 'thematic_mushaf', label: 'المصحف الموضوعي' }] as const).map((sc) => (
              <Pressable key={sc.id} onPress={() => setThematicScheme(sc.id)} style={{ backgroundColor: thematicScheme === sc.id ? accentGold : paperSurface, borderColor: thematicScheme === sc.id ? accentGold : borderCol }} className="flex-1 rounded-xl border py-1.5 items-center">
                <Text style={{ color: thematicScheme === sc.id ? '#FFFFFF' : inkColor }} className="text-[10px] font-bold">{sc.label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setMushafHelpOpen(true)} style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="w-8 h-8 rounded-xl border items-center justify-center"><HelpCircle size={14} color={accentGold} /></Pressable>
            <Pressable onPress={toggleThematicColoring} style={{ backgroundColor: paperSurface, borderColor: borderCol }} className="w-8 h-8 rounded-xl border items-center justify-center"><X size={13} color={mutedInk} /></Pressable>
          </View>
          <View className="flex-row-reverse items-center gap-1">
            <Text style={{ color: mutedInk }} className="text-[10px] font-bold ml-1">الوضوح:</Text>
            {([{ id: 'auto', l: 'تلقائي' }, { id: 'soft', l: 'خفيف' }, { id: 'medium', l: 'متوسط' }, { id: 'strong', l: 'واضح' }, { id: 'deep', l: 'غامق' }] as const).map((lv) => (
              <Pressable key={lv.id} onPress={() => setThematicIntensity(lv.id)} style={{ backgroundColor: thematicIntensity === lv.id ? accentSage : paperSurface, borderColor: thematicIntensity === lv.id ? accentSage : borderCol }} className="flex-1 rounded-lg border py-1 items-center"><Text style={{ color: thematicIntensity === lv.id ? '#FFF' : inkColor }} className="text-[10px] font-bold">{lv.l}</Text></Pressable>
            ))}
          </View>
        </View>
      ) : null}
        </>
      ) : null}


      {useVirtualSurahMushaf ? (
        <View className="flex-1 px-3.5 pt-2">
          <FlashList
            data={surahPageGroups}
            keyExtractor={(g) => `pg-${g.page}`}
            getItemType={() => 'surah_page'}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => (
              <SurahMushafPageCard
                group={item}
                effectiveSize={fontSize}
                frameBg={activeTheme.frameBg}
                paperSurface={paperSurface}
                inkColor={effectiveInkColor}
                mutedInk={mutedInk}
                borderCol={borderCol}
                accentGold={accentGold}
                isNight={isNight}
                thematicColoringEnabled={thematicColoringEnabled}
                tajweedEnabled={tajweedEnabled}
                tajweedPalette={tajweedPalette}
                tajweedUnderlines={tajweedUnderlines}
                skiaFontMgr={skiaFontMgr}
                focusedTarget={focusedTarget}
                selectedAyah={selectedAyah}
                playingAyah={playingAyah}
                onSelectAyah={handleSelectAyah}
                onTapTajweedHit={handleTapAyahHit}
              />
            )}
          />
        </View>
      ) : useVirtualSurahCards ? (
        <View className="flex-1 px-3.5 pt-2">
          <FlashList
            data={pageAyahs}
            keyExtractor={(a) => `${a.surah}:${a.ayah}`}
            getItemType={() => 'ayah_card'}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const ayahKey = `${item.surah}:${item.ayah}`;
              const isHighlighted =
                (focusedTarget?.surah === item.surah && focusedTarget?.ayah === item.ayah) ||
                (selectedAyah?.surah === item.surah && selectedAyah?.ayah === item.ayah) ||
                (playingAyah?.surah === item.surah && playingAyah?.ayah === item.ayah);
              return (
                <View className="mb-2.5">
                  <AyahCardItem
                    ayah={item}
                    isCompact={viewMode === 'compact_flow'}
                    isHighlighted={isHighlighted}
                    isHifzMasked={isHifzMasked}
                    isRevealed={Boolean(revealedHifzKeys[ayahKey])}
                    hifzMaskMode={hifzMaskMode}
                    fontSize={fontSize}
                    inkColor={effectiveInkColor}
                    mutedInk={mutedInk}
                    paperSurface={paperSurface}
                    borderCol={borderCol}
                    accentSage={accentSage}
                    accentGold={accentGold}
                    thematicColoringEnabled={thematicColoringEnabled}
                    tajweedEnabled={tajweedEnabled}
                    tajweedPalette={tajweedPalette}
                    tajweedUnderlines={tajweedUnderlines}
                    isNight={isNight}
                    skiaFontMgr={skiaFontMgr}
                    onPress={handleCardPress}
                    onTapTajweedHit={handleCardTajweedHit}
                    onOpenTafsir={handleOpenTafsir}
                  />
                </View>
              );
            }}
          />
        </View>
      ) : (
        <GestureDetector gesture={swipeGesture}>
          <Animated.View style={[{ flex: 1 }, pageSlideStyle]}>
            <ScrollView
              ref={scrollRef}
              contentContainerStyle={immersiveHidden ? { flexGrow: 1, paddingHorizontal: 4, paddingTop: Math.max(8, insets.top + 2), paddingBottom: Math.max(8, insets.bottom + 4) } : { flexGrow: 1, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 8 }}
              showsVerticalScrollIndicator={false}
            >
              <View
                style={{
                  flexGrow: 1,
                  justifyContent: isOpeningFullFrame ? 'center' : 'space-between',
                  borderColor: accentGold,
                  backgroundColor: activeTheme.frameBg,
                }}
                className={isOpeningFullFrame ? "rounded-3xl border-2 px-3 py-4" : "rounded-3xl border px-2.5 py-3"}
              >
                <View>
                  {sections.map((section) => {
                    const sMeta = getSurahMeta(section.surah);
                    const startsHere = section.ayahs[0]?.ayah === 1;
                    const isFatihah = section.surah === 1;
                    const fatihahBismillah = isFatihah ? section.ayahs[0] : null;
                    const displayAyahs = isFatihah ? section.ayahs.slice(1) : section.ayahs;
                    const effectiveSize = isOpeningFullFrame ? Math.min(34, fontSize + (immersiveHidden ? 7 : 5)) : fontSize;
                    const mushafSegments: SkiaAyahSegment[] = displayAyahs.map((ayah) => {
                      const isHighlighted =
                        (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
                        (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
                        (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
                      const baseMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight, thematicIntensity, paperBg) : null;
                      const dbTheme = thematicColoringEnabled && thematicScheme !== 'general_axes' ? findThemeRangeForAyah(quranThemeRanges, ayah.surah, ayah.ayah) : null;
                      const themeMeta = baseMeta && dbTheme ? { ...baseMeta, bgSoft: resolveThematicSlotBg(dbTheme.colorSlot, isNight, thematicIntensity, paperBg), labelAr: dbTheme.topicTitle } : baseMeta;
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
                        className="mb-5"
                      >
                        {startsHere ? (
                          <View className="mb-4 items-center">
                            <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="w-full rounded-2xl border py-3 px-4 items-center mb-3">
                              <Text style={{ color: effectiveInkColor, fontFamily: 'UthmanicHafs', fontSize: isOpeningFullFrame ? 26 : 22 }}>{sMeta.name}</Text>
                              <Text style={{ color: mutedInk }} className="text-[10px] mt-0.5">
                                {sMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • {sMeta.ayahCount} آية
                              </Text>
                              {isFatihah && fatihahBismillah ? (
                                <Pressable onPress={() => handleSelectAyah(fatihahBismillah)} className="mt-2 pt-2 border-t border-sand/30 w-full items-center">
                                  <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.min(30, effectiveSize + 1), lineHeight: 48 }} className="text-center">
                                    {fatihahBismillah.uthmaniText} {formatMadinahAyahEnd(1)}
                                  </Text>
                                </Pressable>
                              ) : null}
                            </View>
                            {!isFatihah && section.surah !== 9 ? (
                              <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.min(28, effectiveSize + 1), lineHeight: 44 }} className="text-center">
                                بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                              </Text>
                            ) : null}
                          </View>
                        ) : null}

                        {viewMode === 'mushaf_page' && !isHifzMasked ? (
                          tajweedEnabled ? (
                            <TajweedSkiaText
                              segments={mushafSegments}
                              fontSize={effectiveSize}
                              lineMultiplier={lineMult}
                              inkColor={effectiveInkColor}
                              ayahNumberColor={accentGold}
                              paletteId={tajweedPalette}
                              isNight={isNight}
                              tajweedEnabled
                              showUnderlines={tajweedUnderlines}
                              textAlign={isFatihah ? 'center' : 'justify'}
                              fontMgr={skiaFontMgr}
                              onTapHit={(hit) => handleTapAyahHit(displayAyahs, hit)}
                            />
                          ) : (
                            <Text style={{ color: effectiveInkColor, fontFamily: 'UthmanicHafs', fontSize: effectiveSize, lineHeight: Math.round(effectiveSize * lineMult), writingDirection: 'rtl', textAlign: isFatihah ? 'center' : 'justify' }}>
                              {displayAyahs.map((ayah) => {
                                const isHighlighted =
                                  (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
                                  (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
                                  (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
                                const baseMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight, thematicIntensity, paperBg) : null;
                      const dbTheme = thematicColoringEnabled && thematicScheme !== 'general_axes' ? findThemeRangeForAyah(quranThemeRanges, ayah.surah, ayah.ayah) : null;
                      const themeMeta = baseMeta && dbTheme ? { ...baseMeta, bgSoft: resolveThematicSlotBg(dbTheme.colorSlot, isNight, thematicIntensity, paperBg), labelAr: dbTheme.topicTitle } : baseMeta;
                                return (
                                  <Text
                                    key={`${ayah.surah}:${ayah.ayah}`}
                                    onPress={() => handleSelectAyah(ayah)}
                                    style={{ backgroundColor: isHighlighted ? 'rgba(184, 146, 74, 0.24)' : themeMeta?.bgSoft ?? undefined }}
                                  >
                                    {ayah.uthmaniText}{' '}
                                    <Text style={{ color: themeMeta?.color ?? accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.max(18, effectiveSize) }}>
                                      {formatMadinahAyahEnd(ayah.ayah)}{' '}
                                    </Text>
                                  </Text>
                                );
                              })}
                            </Text>
                          )
                        ) : (
                          <View className={viewMode === 'compact_flow' ? 'gap-1.5' : 'gap-2.5'}>
                            {displayAyahs.map((ayah) => {
                              const ayahKey = `${ayah.surah}:${ayah.ayah}`;
                              const isHighlighted =
                                (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
                                (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
                                (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
                              return (
                                <AyahCardItem
                                  key={ayahKey}
                                  ayah={ayah}
                                  isCompact={viewMode === 'compact_flow'}
                                  isHighlighted={isHighlighted}
                                  isHifzMasked={isHifzMasked}
                                  isRevealed={Boolean(revealedHifzKeys[ayahKey])}
                                  hifzMaskMode={hifzMaskMode}
                                  fontSize={fontSize}
                                  inkColor={effectiveInkColor}
                                  mutedInk={mutedInk}
                                  paperSurface={paperSurface}
                                  borderCol={borderCol}
                                  accentSage={accentSage}
                                  accentGold={accentGold}
                                  thematicColoringEnabled={thematicColoringEnabled}
                                  tajweedEnabled={tajweedEnabled}
                                  tajweedPalette={tajweedPalette}
                                  tajweedUnderlines={tajweedUnderlines}
                                  isNight={isNight}
                                  skiaFontMgr={skiaFontMgr}
                                  onPress={handleCardPress}
                                  onTapTajweedHit={handleCardTajweedHit}
                                  onOpenTafsir={handleOpenTafsir}
                                  onLayoutY={handleAyahLayoutY}
                                />
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>

                <View>
                  {hasSajdahOnPage ? (
                    <Pressable
                      onPress={() => { const sAyah = pageAyahs.find((a) => a.sajda); if (sAyah) setSelectedAyah(sAyah); }}
                      style={{ backgroundColor: paperSurface, borderColor: accentGold }}
                      className="rounded-xl border px-3 py-2 mb-2.5 flex-row items-center justify-end gap-2"
                    >
                      <Text style={{ color: accentGold }} className="text-[11px] font-bold text-right">
                        تحتوي هذه الصفحة على موضع سجدة تلاوة (اضغط لعرض الآية)
                      </Text>
                      <Text style={{ color: accentGold }} className="text-sm">۩</Text>
                    </Pressable>
                  ) : null}

                  {!immersiveHidden && !hideWaqfFooter && pageWaqfMarks.length > 0 ? (
                    <View style={{ borderTopColor: borderCol }} className="mt-2 pt-2 border-t">
                      <Pressable onPress={() => setWaqfExpanded((v) => !v)} className="flex-row-reverse items-center justify-between py-1">
                        <Text style={{ color: mutedInk }} className="text-[11px] font-bold">علامات الوقف في الصفحة ({pageWaqfMarks.length})</Text>
                        <Text style={{ color: accentGold }} className="text-[10px] font-bold">{waqfExpanded ? 'إخفاء ▲' : 'عرض ▼'}</Text>
                      </Pressable>
                      {waqfExpanded ? (<><View className="flex-row-reverse flex-wrap gap-1.5 mt-1.5">
                        {pageWaqfMarks.map((mark) => {
                          const active = activePageWaqf?.id === mark.id;
                          return (
                            <Pressable
                              key={mark.id}
                              onPress={() => setActivePageWaqf(active ? null : mark)}
                              style={{ backgroundColor: active ? accentGold : paperSurface, borderColor: accentGold }}
                              className="rounded-xl border px-2.5 py-1"
                            >
                              <Text style={{ color: active ? '#FFFFFF' : accentGold }} className="text-[11px] font-bold">
                                {mark.symbol} • {mark.termAr}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      {activePageWaqf && waqfExpanded ? (
                        <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="mt-2 rounded-2xl border p-2.5">
                          <Text style={{ color: inkColor }} className="text-xs font-bold text-right mb-1">{activePageWaqf.rulingAr}</Text>
                          <Text style={{ color: accentSage }} className="text-[11px] font-semibold text-right leading-5">{activePageWaqf.interactiveTipAr}</Text>
                        </View>
                      ) : null}
                      </>) : null}
                    </View>
                  ) : null}
                  {!immersiveHidden && !hideWaqfFooter ? <Text style={{ color: mutedInk }} className="text-center text-[10px] font-semibold mt-2">اسحب للتنقل • {tajweedEnabled ? 'اضغط كلمة للتجويد أو آية للتفسير' : 'اضغط آية للتفسير'}</Text> : null}
                </View>
              </View>
            </ScrollView>
          </Animated.View>
        </GestureDetector>
      )}

      {inlineTajweedTip ? (
        <View style={{ backgroundColor: paperSurface, borderColor: getTajweedRuleColor(inlineTajweedTip.span.rule, tajweedPalette, isNight) }} className="mx-3 mb-2 rounded-2xl border p-3">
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

      {!immersiveHidden && (!hideQuickTools || !hidePlayerBar || !hideBottomNav) ? (
        <View style={{ borderTopColor: borderCol, backgroundColor: paperBg }} className="border-t px-3 pt-1.5 pb-2 gap-1.5">
          {!hideQuickTools ? <View style={{ borderColor: borderCol, backgroundColor: paperSurface }} className="flex-row-reverse items-center justify-between rounded-2xl border px-2.5 py-1.5 gap-1.5">
            <Pressable onPress={handleToggleTajweed} style={{ backgroundColor: tajweedEnabled ? accentGold : paperBg, borderColor: tajweedEnabled ? accentGold : borderCol }} className="rounded-xl border px-2 py-1"><Text style={{ color: tajweedEnabled ? '#FFF' : inkColor }} className="text-[11px] font-bold">التجويد</Text></Pressable>
            <Pressable onPress={handleCycleHifzMask} style={{ backgroundColor: isHifzMasked ? accentSage : paperBg, borderColor: isHifzMasked ? accentSage : borderCol }} className="rounded-xl border px-2.5 py-1">
              <Text style={{ color: isHifzMasked ? '#FFFFFF' : inkColor }} className="text-[11px] font-bold">التسميع</Text>
            </Pressable>
            <View style={{ backgroundColor: paperBg, borderColor: borderCol }} className="flex-row items-center rounded-xl border px-1.5 py-0.5 gap-1.5">
              <Pressable onPress={() => setFontSize(fontSize - 2)} className="px-1.5 py-0.5"><Text style={{ color: inkColor }} className="text-xs font-black">−</Text></Pressable>
              <Text style={{ color: inkColor }} className="text-[11px] font-black">{fontSize}</Text>
              <Pressable onPress={() => setFontSize(fontSize + 2)} className="px-1.5 py-0.5"><Text style={{ color: inkColor }} className="text-xs font-black">+</Text></Pressable>
            </View>
            <Pressable onPress={() => setViewMode(VIEW_MODE_CYCLE[viewMode])} style={{ backgroundColor: paperBg, borderColor: borderCol }} className="rounded-xl border px-2.5 py-1">
              <Text style={{ color: accentGold }} className="text-[11px] font-bold">العرض: {VIEW_MODE_LABELS[viewMode]}</Text>
            </Pressable>
            <Pressable onPress={() => setIsThemePickerOpen(true)} style={{ backgroundColor: paperBg, borderColor: borderCol }} className="rounded-xl border px-2.5 py-1">
              <Text style={{ color: inkColor }} className="text-[11px] font-bold">ألوان الصفحة</Text>
            </Pressable>
          </View> : null}
          {!hidePlayerBar ? <QuranPagePlayerBar
            ayahs={pageAyahs}
            selectedAyah={selectedAyah ?? focusedAyahRecord}
            paperSurface={paperSurface}
            inkColor={effectiveInkColor}
            mutedInk={mutedInk}
            accentSage={accentSage}
            accentGold={accentGold}
          /> : null}
          {!hideBottomNav ? <View style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }} className="items-center justify-between gap-2">
            <Pressable onPress={() => stepSection(-1)} style={{ backgroundColor: paperSurface }} className="flex-row items-center gap-1 rounded-xl px-3.5 py-2">
              <ChevronRight size={16} color={inkColor} />
              <Text style={{ color: inkColor }} className="text-xs font-bold">السابقة</Text>
            </Pressable>
            <Pressable onPress={handleMarkWirdDone} style={{ backgroundColor: isWirdDoneToday ? 'rgba(94, 140, 114, 0.16)' : accentSage }} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2">
              <CheckCircle2 size={14} color={isWirdDoneToday ? accentSage : '#FFFFFF'} />
              <Text style={{ color: isWirdDoneToday ? accentSage : '#FFFFFF' }} className="text-xs font-bold">
                {isWirdDoneToday ? 'تم توثيق وردك اليوم' : 'وثّق وردك اليومي'}
              </Text>
            </Pressable>
            <Pressable onPress={() => stepSection(1)} style={{ backgroundColor: paperSurface }} className="flex-row items-center gap-1 rounded-xl px-3.5 py-2">
              <Text style={{ color: inkColor }} className="text-xs font-bold">التالية</Text>
              <ChevronLeft size={16} color={inkColor} />
            </Pressable>
          </View> : null}
        </View>
      ) : null}

      <TafsirBottomSheet
        visible={Boolean(selectedAyah)}
        ayah={selectedAyah}
        isPageBookmarked={isBookmarked}
        initialTajweedSpan={selectedTajweedSpan}
        skiaFontMgr={skiaFontMgr}
        onToggleBookmark={() => toggleBookmarkPage(currentPage)}
        onStepAyah={(dir) => { void handleStepAyah(dir); }}
        onClose={() => { setSelectedAyah(null); setSelectedTajweedSpan(null); }}
      />

      <QuranNavigatorModal
        visible={navigatorOpen}
        currentPage={currentPage}
        bookmarks={bookmarks}
        initialTab={navigatorTab}
        onJumpToTarget={handleJumpToTarget}
        onClose={() => setNavigatorOpen(false)}
      />

      {guideOpen ? (
        <TajweedGuideModal visible onClose={() => setGuideOpen(false)} />
      ) : null}

      <QuranOptionsModal
        visible={optionsOpen} paperBg={paperBg} paperSurface={paperSurface} inkColor={effectiveInkColor} mutedInk={mutedInk}
        borderCol={borderCol} accentSage={accentSage} accentGold={accentGold} fontSize={fontSize}
        onChangeFontSize={setFontSize} tajweedEnabled={tajweedEnabled} onToggleTajweed={handleToggleTajweed}
        thematicEnabled={thematicColoringEnabled} onToggleThematic={toggleThematicColoring}
        thematicScheme={thematicScheme} onSelectThematicScheme={setThematicScheme} thematicIntensity={thematicIntensity} onSelectThematicIntensity={setThematicIntensity}
        isHifzMasked={isHifzMasked} onCycleHifzMask={handleCycleHifzMask}
        isolateSurah={isolateSurah} onToggleIsolateSurah={() => setIsolateSurah((v) => !v)}
        viewModeLabel={VIEW_MODE_LABELS[viewMode]} onCycleViewMode={() => setViewMode(VIEW_MODE_CYCLE[viewMode])}
        tajweedPalette={tajweedPalette} onSelectTajweedPalette={setTajweedPalette} tajweedUnderlines={tajweedUnderlines} onToggleTajweedUnderlines={toggleTajweedUnderlines} customInkColor={customInkColor} onSelectCustomInkColor={setCustomInkColor} isPaperDark={isNight} onSelectMushafTheme={setMushafTheme} onOpenTajweedGuide={() => setGuideOpen(true)} onOpenThemes={() => setIsThemePickerOpen(true)}
        onOpenWirdPlanner={() => setWirdModalOpen(true)} onOpenTajweedJourney={() => router.push('/tajweed' as never)}
        hideQuickTools={hideQuickTools} onToggleHideQuickTools={toggleHideQuickTools}
        hidePlayerBar={hidePlayerBar} onToggleHidePlayerBar={toggleHidePlayerBar}
        hideBottomNav={hideBottomNav} onToggleHideBottomNav={toggleHideBottomNav}
        hideWaqfFooter={hideWaqfFooter} onToggleHideWaqfFooter={toggleHideWaqfFooter}
        immersiveShowZoom={immersiveShowZoom} onToggleImmersiveShowZoom={toggleImmersiveShowZoom} immersiveShowAudio={immersiveShowAudio} onToggleImmersiveShowAudio={toggleImmersiveShowAudio} immersiveShowPageNav={immersiveShowPageNav} onToggleImmersiveShowPageNav={toggleImmersiveShowPageNav} onSetAllBarsHidden={setAllReaderBarsHidden} onEnterImmersive={() => { setOptionsOpen(false); setImmersiveHidden(true); }}
        onClose={() => setOptionsOpen(false)}
      />

      {wirdModalOpen ? (
        <QuranWirdSrsModal
          visible
          currentPage={currentPage}
          pageAyahs={pageAyahs}
          onJumpToPage={(page) => {
            setWirdModalOpen(false);
            handleJumpToTarget({ page, isolateSurah: false });
          }}
          onClose={() => setWirdModalOpen(false)}
        />
      ) : null}

      <QuranThemePickerModal
        visible={isThemePickerOpen}
        activeTheme={activeTheme}
        onSelectTheme={setMushafTheme}
        onClose={() => setIsThemePickerOpen(false)}
      />

      <Modal visible={mushafHelpOpen} transparent animationType="fade" onRequestClose={() => setMushafHelpOpen(false)}>
        <Pressable onPress={() => setMushafHelpOpen(false)} className="flex-1 bg-black/60 justify-center px-5">
          <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="rounded-3xl border p-4 gap-2.5">
            <View className="flex-row items-center justify-between"><Pressable onPress={() => setMushafHelpOpen(false)}><X size={17} color={inkColor} /></Pressable><Text style={{ color: inkColor }} className="text-sm font-black">دليل ألوان التلوين الموضوعي والتجويد</Text></View>
            <View className="gap-1.5">
              {THEMATIC_SCHEME_GUIDE.map((g) => (<View key={g.id} style={{ backgroundColor: paperBg, borderColor: borderCol }} className="rounded-xl border p-2.5 gap-0.5"><Text style={{ color: accentGold }} className="text-[11px] font-black text-right">{g.titleAr}</Text><Text style={{ color: mutedInk }} className="text-[10px] text-right leading-4">{g.scopeAr}</Text></View>))}
            </View>
            <View className="flex-row-reverse flex-wrap gap-1.5">
              {SIX_THEMATIC_AXES.map((cat) => { const meta = getQuranThemeMeta(cat, isNight); if (!meta) return null; return (<View key={cat} style={{ backgroundColor: meta.bgSoft, borderColor: meta.color }} className="rounded-lg border px-2 py-0.5"><Text style={{ color: meta.color }} className="text-[10px] font-bold">{meta.labelAr}</Text></View>); })}
            </View>
            <Text style={{ color: mutedInk }} className="text-[11px] text-right leading-5">• تنبيه التجويد: التلوين يعين المبتدئ على الأداء، ويُفضّل إطفاؤه لطلاب التحفيظ كي يعتاد الذهن استنباط الحكم.</Text>
          </Pressable>
        </Pressable>
      </Modal>
      <QuranEntranceVeil
        ready={hasLoadedOnce}
        surahName={headerSurah.name}
        pageNumber={currentPage}
        paperBg={paperBg}
        paperSurface={paperSurface}
        inkColor={effectiveInkColor}
        accentSage={accentSage}
        accentGold={accentGold}
        borderCol={borderCol}
      />
    </SafeAreaView>
  );
}
