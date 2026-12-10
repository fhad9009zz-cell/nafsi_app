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
  Minus,
  Navigation,
  Palette,
  Plus,
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { I18nManager, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuranEntranceVeil } from '@/components/quran/QuranEntranceVeil';
import { getMushafThemePreset, QuranThemePickerModal } from '@/components/quran/QuranMushafThemes';
import { QuranNavigatorModal, type QuranNavigationTarget } from '@/components/quran/QuranNavigatorModal';
import { QuranPagePlayerBar } from '@/components/quran/QuranPagePlayerBar';
import { TafsirBottomSheet } from '@/components/quran/TafsirBottomSheet';
import { QuranWirdSrsModal } from '@/components/quran/QuranWirdSrsModal';
import { TajweedGuideModal } from '@/components/quran/TajweedGuideModal';
import { TajweedJourneyModal } from '@/components/quran/TajweedJourneyModal';
import {
  TajweedSkiaText,
  useQuranSkiaFont,
  type SkiaAyahSegment,
  type TajweedTapHit,
} from '@/components/quran/TajweedSkiaText';
import { getTajweedRuleColor, getTajweedRuleMeta } from '@/data/tajweedGlossary';
import { detectWaqfMarksInText, getQuranThemeMeta, SIX_THEMATIC_AXES } from '@/data/waqfGlossary';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { checkAndAutoCompleteWirdOnPageAsync } from '@/lib/quranPlannerDb';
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

interface PageSurahSection {
  surah: number;
  ayahs: QuranAyahRecord[];
}

interface SurahPageGroup {
  page: number;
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

const HIFZ_MASK_CYCLE: Record<HifzMaskMode, HifzMaskMode> = {
  off: 'first_word',
  first_word: 'hidden',
  hidden: 'off',
};

function maskAyahForHifz(text: string, mode: HifzMaskMode): string {
  if (mode === 'hidden') return '• • • • • •';
  const words = text.trim().split(/\s+/);
  if (words.length <= 2) return `${words[0] ?? ''} • • •`;
  return `${words.slice(0, 2).join(' ')} • • •`;
}

interface AyahCardItemProps {
  ayah: QuranAyahRecord;
  isCompact: boolean;
  isHighlighted: boolean;
  isHifzMasked: boolean;
  isRevealed: boolean;
  hifzMaskMode: HifzMaskMode;
  fontSize: number;
  inkColor: string;
  mutedInk: string;
  paperSurface: string;
  borderCol: string;
  accentSage: string;
  accentGold: string;
  thematicColoringEnabled: boolean;
  tajweedEnabled: boolean;
  tajweedPalette: TajweedPaletteId;
  tajweedUnderlines: boolean;
  isNight: boolean;
  skiaFontMgr: ReturnType<typeof useQuranSkiaFont>;
  onPress: (ayah: QuranAyahRecord) => void;
  onTapTajweedHit: (ayah: QuranAyahRecord, hit: TajweedTapHit) => void;
  onOpenTafsir: (ayah: QuranAyahRecord) => void;
  onLayoutY?: (key: string, y: number) => void;
}

const AyahCardItem = memo(function AyahCardItem({
  ayah,
  isCompact,
  isHighlighted,
  isHifzMasked,
  isRevealed,
  hifzMaskMode,
  fontSize,
  inkColor,
  mutedInk,
  paperSurface,
  borderCol,
  accentSage,
  accentGold,
  thematicColoringEnabled,
  tajweedEnabled,
  tajweedPalette,
  tajweedUnderlines,
  isNight,
  skiaFontMgr,
  onPress,
  onTapTajweedHit,
  onOpenTafsir,
  onLayoutY,
}: AyahCardItemProps) {
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  const ayahKey = `${ayah.surah}:${ayah.ayah}`;
  const themeMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight) : null;
  const isMaskedNow = isHifzMasked && !isRevealed;
  const cardFont = isCompact ? Math.max(18, fontSize - 2) : fontSize;

  const seg: SkiaAyahSegment = {
    key: ayahKey,
    surah: ayah.surah,
    ayah: ayah.ayah,
    text: ayah.uthmaniText,
    ayahEndText: formatMadinahAyahEnd(ayah.ayah),
    isHighlighted: false,
    numberColor: themeMeta?.color ?? accentGold,
  };

  return (
    <Pressable
      onLayout={onLayoutY ? (e) => onLayoutY(ayahKey, e.nativeEvent.layout.y) : undefined}
      onPress={() => onPress(ayah)}
      style={{
        backgroundColor: isHighlighted
          ? 'rgba(184, 146, 74, 0.16)'
          : isMaskedNow
            ? paperSurface
            : themeMeta && !isCompact
              ? themeMeta.bgSoft
              : 'transparent',
        borderColor: isHighlighted ? accentGold : borderCol,
        borderRightColor: themeMeta ? themeMeta.color : borderCol,
        borderRightWidth: themeMeta ? 4 : 1,
      }}
      className={isCompact ? 'rounded-xl border px-3 py-2' : 'rounded-2xl border p-3.5'}
    >
      {isMaskedNow ? (
        <View className="flex-row items-center justify-between gap-2">
          <Text style={{ color: accentSage }} className="text-[10px] font-bold">اضغط للكشف</Text>
          <Text
            style={{
              color: mutedInk,
              fontFamily: 'UthmanicHafs',
              fontSize: cardFont,
              lineHeight: Math.round(cardFont * 1.8),
              writingDirection: 'rtl',
            }}
            className="flex-1 text-right"
          >
            {maskAyahForHifz(ayah.uthmaniText, hifzMaskMode)}{' '}
            <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs' }}>
              {formatMadinahAyahEnd(ayah.ayah)}
            </Text>
          </Text>
        </View>
      ) : tajweedEnabled ? (
        <TajweedSkiaText
          segments={[seg]}
          fontSize={cardFont}
          lineMultiplier={isCompact ? 1.75 : lineMult}
          inkColor={inkColor}
          ayahNumberColor={accentGold}
          paletteId={tajweedPalette}
          isNight={isNight}
          tajweedEnabled
          showUnderlines={tajweedUnderlines}
          textAlign="right"
          fontMgr={skiaFontMgr}
          onTapHit={(hit) => onTapTajweedHit(ayah, hit)}
        />
      ) : (
        <Text
          style={{
            color: inkColor,
            fontFamily: 'UthmanicHafs',
            fontSize: cardFont,
            lineHeight: Math.round(cardFont * (isCompact ? 1.75 : lineMult)),
            writingDirection: 'rtl',
          }}
          className="text-right"
        >
          {ayah.uthmaniText}{' '}
          <Text style={{ color: accentGold, fontFamily: 'UthmanicHafs' }}>
            {formatMadinahAyahEnd(ayah.ayah)}
          </Text>
        </Text>
      )}
      {!isCompact && (themeMeta || ayah.sajda || isHifzMasked) ? (
        <View className="flex-row-reverse flex-wrap items-center justify-between gap-2 mt-1.5">
          <View className="flex-row-reverse items-center gap-2">
            {themeMeta ? (
              <Text style={{ color: themeMeta.color }} className="text-[10px] font-bold">
                • {themeMeta.labelAr}
              </Text>
            ) : null}
            {ayah.sajda ? (
              <Text style={{ color: accentGold }} className="text-[10px] font-bold">
                ۩ موضع سجدة تلاوة
              </Text>
            ) : null}
          </View>
          {isHifzMasked && !isMaskedNow ? (
            <Pressable
              onPress={() => onOpenTafsir(ayah)}
              style={{ backgroundColor: paperSurface }}
              className="rounded-lg px-2 py-0.5"
            >
              <Text style={{ color: accentSage }} className="text-[10px] font-bold">
                تفسير / استماع
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
});

interface SurahMushafPageCardProps {
  group: SurahPageGroup;
  effectiveSize: number;
  frameBg: string;
  paperSurface: string;
  inkColor: string;
  mutedInk: string;
  borderCol: string;
  accentGold: string;
  isNight: boolean;
  thematicColoringEnabled: boolean;
  tajweedEnabled: boolean;
  tajweedPalette: TajweedPaletteId;
  tajweedUnderlines: boolean;
  skiaFontMgr: ReturnType<typeof useQuranSkiaFont>;
  focusedTarget: { surah: number; ayah: number } | null;
  selectedAyah: QuranAyahRecord | null;
  playingAyah: { surah: number; ayah: number } | null;
  onSelectAyah: (ayah: QuranAyahRecord) => void;
  onTapTajweedHit: (list: QuranAyahRecord[], hit: TajweedTapHit) => void;
}

const SurahMushafPageCard = memo(function SurahMushafPageCard({
  group,
  effectiveSize,
  frameBg,
  paperSurface,
  inkColor,
  mutedInk,
  borderCol,
  accentGold,
  isNight,
  thematicColoringEnabled,
  tajweedEnabled,
  tajweedPalette,
  tajweedUnderlines,
  skiaFontMgr,
  focusedTarget,
  selectedAyah,
  playingAyah,
  onSelectAyah,
  onTapTajweedHit,
}: SurahMushafPageCardProps) {
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  const sMeta = getSurahMeta(group.surah);
  const startsHere = group.ayahs[0]?.ayah === 1;
  const isFatihah = group.surah === 1;
  const fatihahBismillah = isFatihah ? group.ayahs[0] : null;
  const displayAyahs = isFatihah ? group.ayahs.slice(1) : group.ayahs;

  const segments: SkiaAyahSegment[] = useMemo(
    () =>
      displayAyahs.map((ayah) => {
        const isHighlighted =
          (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
          (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
          (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
        const themeMeta = thematicColoringEnabled
          ? getQuranThemeMeta(ayah.themeCategory, isNight)
          : null;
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
      }),
    [displayAyahs, focusedTarget, selectedAyah, playingAyah, thematicColoringEnabled, isNight, accentGold]
  );

  return (
    <View
      style={{ borderColor: accentGold, backgroundColor: frameBg }}
      className="rounded-3xl border px-4 py-4 mb-3"
    >
      {startsHere ? (
        <View className="mb-3 items-center">
          <View
            style={{ backgroundColor: paperSurface, borderColor: accentGold }}
            className="w-full rounded-2xl border py-3 px-4 items-center mb-2.5"
          >
            <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: 22 }}>
              {sMeta.name}
            </Text>
            <Text style={{ color: mutedInk }} className="text-[10px] mt-0.5">
              {sMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • {sMeta.ayahCount} آية
            </Text>
            {isFatihah && fatihahBismillah ? (
              <Pressable
                onPress={() => onSelectAyah(fatihahBismillah)}
                className="mt-2 pt-2 border-t border-sand/30 w-full items-center"
              >
                <Text
                  style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.min(30, effectiveSize + 1), lineHeight: 48 }}
                  className="text-center"
                >
                  {fatihahBismillah.uthmaniText} {formatMadinahAyahEnd(1)}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {!isFatihah && group.surah !== 9 ? (
            <Text
              style={{ color: accentGold, fontFamily: 'UthmanicHafs', fontSize: Math.min(28, effectiveSize + 1), lineHeight: 44 }}
              className="text-center"
            >
              بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
            </Text>
          ) : null}
        </View>
      ) : null}

      {tajweedEnabled ? (
        <TajweedSkiaText
          segments={segments}
          fontSize={effectiveSize}
          lineMultiplier={lineMult}
          inkColor={inkColor}
          ayahNumberColor={accentGold}
          paletteId={tajweedPalette}
          isNight={isNight}
          tajweedEnabled
          showUnderlines={tajweedUnderlines}
          textAlign={isFatihah ? 'center' : 'justify'}
          fontMgr={skiaFontMgr}
          onTapHit={(hit) => onTapTajweedHit(displayAyahs, hit)}
        />
      ) : (
        <Text
          style={{
            color: inkColor,
            fontFamily: 'UthmanicHafs',
            fontSize: effectiveSize,
            lineHeight: Math.round(effectiveSize * lineMult),
            writingDirection: 'rtl',
            textAlign: isFatihah ? 'center' : 'justify',
          }}
        >
          {displayAyahs.map((ayah) => {
            const isHighlighted =
              (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
              (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
              (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
            const themeMeta = thematicColoringEnabled
              ? getQuranThemeMeta(ayah.themeCategory, isNight)
              : null;
            return (
              <Text
                key={`${ayah.surah}:${ayah.ayah}`}
                onPress={() => onSelectAyah(ayah)}
                style={{
                  backgroundColor: isHighlighted
                    ? 'rgba(184, 146, 74, 0.24)'
                    : themeMeta?.bgSoft ?? undefined,
                }}
              >
                {ayah.uthmaniText}{' '}
                <Text
                  style={{
                    color: themeMeta?.color ?? accentGold,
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
      )}

      <View style={{ borderTopColor: borderCol }} className="mt-2.5 pt-2 border-t items-center">
        <Text style={{ color: mutedInk }} className="text-[10px] font-bold">
          صفحة {group.page}
        </Text>
      </View>
    </View>
  );
});

export default function QuranMushafScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ page?: string; surah?: string; ayah?: string; modal?: string; thematic?: string }>();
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
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const hasSeenTajweedNotice = useQuranStore((s) => s.hasSeenTajweedNotice);

  const setLastPosition = useQuranStore((s) => s.setLastPosition);
  const toggleBookmarkPage = useQuranStore((s) => s.toggleBookmarkPage);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const toggleThematicColoring = useQuranStore((s) => s.toggleThematicColoring);
  const acknowledgeTajweedNotice = useQuranStore((s) => s.acknowledgeTajweedNotice);

  const isAudioActive = useQuranAudioStore((s) => s.isActive);
  const playingAyah = useQuranAudioStore((s) => s.activeAyah);
  const hifzMaskMode = useQuranAudioStore((s) => s.hifzMaskMode);
  const setHifzMaskMode = useQuranAudioStore((s) => s.setHifzMaskMode);
  const quranReturnContext = useEncyclopediaStore((s) => s.quranReturnContext);
  const setQuranReturnContext = useEncyclopediaStore((s) => s.setQuranReturnContext);
  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const completedWindowsByDate = useNafsiStore((s) => s.completedWindowsByDate);

  const initialTargetPage = useMemo(() => {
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
    return lastPage || 1;
  }, [params.page, params.surah, params.ayah, lastPage]);

  const initialSurahNum = useMemo(() => {
    if (params.surah) {
      const sNum = parseInt(params.surah, 10);
      if (!Number.isNaN(sNum) && sNum >= 1 && sNum <= 114) return sNum;
    }
    return lastSurah || 1;
  }, [params.surah, lastSurah]);

  const [currentPage, setCurrentPage] = useState<number>(initialTargetPage);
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
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [thematicBarExpanded, setThematicBarExpanded] = useState(true);
  const [wirdDoneToast, setWirdDoneToast] = useState(false);

  const prevPlayingPageRef = useRef<number | null>(null);
  const focusedTargetRef = useRef(focusedTarget);
  focusedTargetRef.current = focusedTarget;
  const slideOffsetX = useSharedValue(0);

  useEffect(() => {
    if (params.modal === 'journey') setJourneyOpen(true);
    else if (params.modal === 'wird') setWirdModalOpen(true);
    if (params.thematic === '1' && !useQuranStore.getState().thematicColoringEnabled) {
      useQuranStore.getState().toggleThematicColoring();
    }
  }, [params.modal, params.thematic]);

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
      const nextP = Math.max(1, Math.min(604, currentPage + delta));
      if (nextP === currentPage) return false;
      if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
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
    if (!isWirdDoneToday) toggleWindowCompletion(todayKey, 'daily_wird', 'افتح وردك اليومي من القرآن الكريم');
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
    <SafeAreaView style={{ flex: 1, backgroundColor: paperBg }} edges={['top', 'bottom', 'left', 'right']}>
      {!immersiveHidden ? (
        <View style={{ borderBottomColor: borderCol, backgroundColor: paperBg }} className="flex-row items-center justify-between px-3.5 py-2.5 border-b">
          <View className="flex-row items-center gap-1.5">
            <Pressable onPress={() => router.back()} style={{ backgroundColor: paperSurface }} className="w-9 h-9 rounded-full items-center justify-center">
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
            <Pressable
              onPress={() => setGuideOpen(true)}
              style={{ backgroundColor: tajweedEnabled || thematicColoringEnabled ? 'rgba(94, 140, 114, 0.18)' : paperSurface }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <SlidersHorizontal size={15} color={tajweedEnabled || thematicColoringEnabled ? accentSage : mutedInk} />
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
        <Pressable
          onPress={() => setImmersiveHidden(false)}
          style={{ backgroundColor: paperSurface, borderColor: borderCol }}
          className="self-start ml-3 mt-2 rounded-full border px-3 py-1 flex-row items-center gap-1"
        >
          <Eye size={13} color={accentSage} />
          <Text style={{ color: mutedInk }} className="text-[10px] font-bold">إظهار الأدوات • ص {currentPage}</Text>
        </Pressable>
      )}

      {quranReturnContext ? (
        <Pressable
          onPress={() => {
            const target = quranReturnContext.sourceRoute;
            setQuranReturnContext(null);
            router.push(target as never);
          }}
          style={{ backgroundColor: accentGold }}
          className="mx-3.5 mt-2 rounded-2xl px-3.5 py-2 flex-row items-center justify-between"
        >
          <ArrowRight size={14} color="#101413" />
          <Text style={{ color: '#101413' }} className="text-xs font-bold">
            عودة إلى: {quranReturnContext.titleAr}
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
            الرجوع للآية المقروءة: {getSurahMeta(playingAyah.surah).name} • آية {playingAyah.ayah} (ص {playingAyah.page})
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
        <View style={{ backgroundColor: paperSurface, borderColor: borderCol }} className="mx-3.5 mt-2 rounded-2xl border px-3 py-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Pressable onPress={toggleThematicColoring} className="rounded-lg px-2 py-0.5 bg-black/10"><Text style={{ color: mutedInk }} className="text-[10px] font-bold">إيقاف</Text></Pressable>
              <Pressable onPress={() => setThematicBarExpanded((v) => !v)} className="flex-row items-center gap-0.5">
                {thematicBarExpanded ? <ChevronUp size={14} color={accentGold} /> : <ChevronDown size={14} color={accentGold} />}
                <Text style={{ color: accentGold }} className="text-[10px] font-bold">{thematicBarExpanded ? 'طي' : 'عرض المفتاح'}</Text>
              </Pressable>
            </View>
            <Text style={{ color: inkColor }} className="text-[11px] font-bold">التلوين الموضوعي السداسي (اضغط الآية للتفسير)</Text>
          </View>
          {thematicBarExpanded ? (
            <View className="flex-row-reverse flex-wrap gap-1.5 mt-2">
              {SIX_THEMATIC_AXES.map((cat) => {
                const meta = getQuranThemeMeta(cat, isNight);
                if (!meta) return null;
                return (
                  <View key={cat} style={{ backgroundColor: meta.bgSoft, borderColor: meta.color }} className="rounded-lg border px-2 py-0.5">
                    <Text style={{ color: meta.color }} className="text-[10px] font-bold">{meta.labelAr}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {useVirtualSurahMushaf ? (
        <View className="flex-1 px-3.5 pt-2">
          <FlashList
            data={surahPageGroups}
            keyExtractor={(g) => `pg-${g.page}`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => (
              <SurahMushafPageCard
                group={item}
                effectiveSize={fontSize}
                frameBg={activeTheme.frameBg}
                paperSurface={paperSurface}
                inkColor={inkColor}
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
                    inkColor={inkColor}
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
              contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
            >
              <View
                style={{
                  flexGrow: 1,
                  justifyContent: isOpeningFullFrame ? 'center' : 'space-between',
                  borderColor: accentGold,
                  backgroundColor: activeTheme.frameBg,
                }}
                className="rounded-3xl border px-4 py-5"
              >
                <View>
                  {sections.map((section) => {
                    const sMeta = getSurahMeta(section.surah);
                    const startsHere = section.ayahs[0]?.ayah === 1;
                    const isFatihah = section.surah === 1;
                    const fatihahBismillah = isFatihah ? section.ayahs[0] : null;
                    const displayAyahs = isFatihah ? section.ayahs.slice(1) : section.ayahs;
                    const effectiveSize = isOpeningFullFrame ? Math.min(30, fontSize + 3) : fontSize;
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
                        className="mb-5"
                      >
                        {startsHere ? (
                          <View className="mb-4 items-center">
                            <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="w-full rounded-2xl border py-3 px-4 items-center mb-3">
                              <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: isOpeningFullFrame ? 26 : 22 }}>{sMeta.name}</Text>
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
                              inkColor={inkColor}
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
                            <Text style={{ color: inkColor, fontFamily: 'UthmanicHafs', fontSize: effectiveSize, lineHeight: Math.round(effectiveSize * lineMult), writingDirection: 'rtl', textAlign: isFatihah ? 'center' : 'justify' }}>
                              {displayAyahs.map((ayah) => {
                                const isHighlighted =
                                  (focusedTarget?.surah === ayah.surah && focusedTarget?.ayah === ayah.ayah) ||
                                  (selectedAyah?.surah === ayah.surah && selectedAyah?.ayah === ayah.ayah) ||
                                  (playingAyah?.surah === ayah.surah && playingAyah?.ayah === ayah.ayah);
                                const themeMeta = thematicColoringEnabled ? getQuranThemeMeta(ayah.themeCategory, isNight) : null;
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
                                  inkColor={inkColor}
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

                  {pageWaqfMarks.length > 0 ? (
                    <View style={{ borderTopColor: borderCol }} className="mt-2 pt-3 border-t">
                      <Text style={{ color: mutedInk }} className="text-[11px] font-bold text-right mb-2">
                        علامات الوقف والسكت في الصفحة (اضغط للبيان):
                      </Text>
                      <View className="flex-row-reverse flex-wrap gap-1.5">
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
                      {activePageWaqf ? (
                        <View style={{ backgroundColor: paperSurface, borderColor: accentGold }} className="mt-2.5 rounded-2xl border p-3">
                          <Text style={{ color: inkColor }} className="text-xs font-bold text-right mb-1">{activePageWaqf.rulingAr}</Text>
                          <Text style={{ color: accentSage }} className="text-[11px] font-semibold text-right leading-5">{activePageWaqf.interactiveTipAr}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <Text style={{ color: mutedInk }} className="text-center text-[11px] font-semibold mt-3">
                    اسحب يميناً أو يساراً للتنقل • {tajweedEnabled ? 'اضغط كلمة ملونة لحكم التجويد أو الآية للتفسير' : 'اضغط أي آية للتفسير والوقف'}
                  </Text>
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

      {!immersiveHidden ? (
        <View style={{ borderTopColor: borderCol, backgroundColor: paperBg }} className="border-t px-3 py-2.5 gap-2">
          <QuranPagePlayerBar
            ayahs={pageAyahs}
            selectedAyah={selectedAyah ?? focusedAyahRecord}
            paperSurface={paperSurface}
            inkColor={inkColor}
            mutedInk={mutedInk}
            accentSage={accentSage}
            accentGold={accentGold}
          />

          <View className="flex-row-reverse items-center gap-1.5">
            <Pressable onPress={() => setJourneyOpen(true)} style={{ backgroundColor: paperSurface, borderColor: borderCol }} className="flex-1 rounded-xl border py-1.5 flex-row items-center justify-center gap-1">
              <Compass size={12} color={accentGold} />
              <Text style={{ color: inkColor }} className="text-[10px] font-bold">رحلة التجويد</Text>
            </Pressable>
            <Pressable onPress={() => setWirdModalOpen(true)} style={{ backgroundColor: paperSurface, borderColor: borderCol }} className="flex-1 rounded-xl border py-1.5 flex-row items-center justify-center gap-1">
              <Calendar size={12} color={accentSage} />
              <Text style={{ color: inkColor }} className="text-[10px] font-bold">الأوراد والحفظ</Text>
            </Pressable>
            <Pressable onPress={toggleThematicColoring} style={{ backgroundColor: thematicColoringEnabled ? 'rgba(184, 146, 74, 0.2)' : paperSurface, borderColor: thematicColoringEnabled ? accentGold : borderCol }} className="flex-1 rounded-xl border py-1.5 items-center justify-center">
              <Text style={{ color: thematicColoringEnabled ? accentGold : mutedInk }} className="text-[10px] font-bold">المحاور الموضوعية</Text>
            </Pressable>
          </View>

          <View className="flex-row items-center justify-between gap-1">
            <View className="flex-row items-center gap-1">
              <Pressable onPress={() => setFontSize(fontSize - 2)} style={{ backgroundColor: paperSurface }} className="w-8 h-8 rounded-xl items-center justify-center">
                <Minus size={14} color={inkColor} />
              </Pressable>
              <Pressable onPress={() => setFontSize(fontSize + 2)} style={{ backgroundColor: paperSurface }} className="w-8 h-8 rounded-xl items-center justify-center">
                <Plus size={14} color={inkColor} />
              </Pressable>
              <Pressable onPress={() => setIsThemePickerOpen(true)} style={{ backgroundColor: paperSurface, borderColor: borderCol }} className="flex-row items-center gap-1 rounded-xl border px-2 h-8 justify-center">
                <Palette size={14} color={accentGold} />
                <Text style={{ color: inkColor }} className="text-[10px] font-bold">النمط</Text>
              </Pressable>
            </View>

            <View className="flex-row items-center gap-1">
              <Pressable onPress={handleCycleHifzMask} style={{ backgroundColor: isHifzMasked ? 'rgba(94, 140, 114, 0.2)' : paperSurface }} className="rounded-xl px-2 py-1.5">
                <Text style={{ color: isHifzMasked ? accentSage : mutedInk }} className="text-[10px] font-bold">تسميع</Text>
              </Pressable>
              <Pressable onPress={() => setIsolateSurah((v) => !v)} style={{ backgroundColor: isolateSurah ? 'rgba(184, 146, 74, 0.2)' : paperSurface }} className="rounded-xl px-2 py-1.5">
                <Text style={{ color: isolateSurah ? accentGold : inkColor }} className="text-[10px] font-bold">{isolateSurah ? 'سورة' : 'مصحف'}</Text>
              </Pressable>
              <Pressable onPress={handleToggleTajweed} style={{ backgroundColor: tajweedEnabled ? 'rgba(94, 140, 114, 0.2)' : paperSurface }} className="flex-row items-center gap-1 rounded-xl px-2 py-1.5">
                <Sparkles size={11} color={tajweedEnabled ? accentSage : mutedInk} />
                <Text style={{ color: tajweedEnabled ? accentSage : mutedInk }} className="text-[10px] font-bold">تجويد</Text>
              </Pressable>
              <Pressable onPress={() => setViewMode(VIEW_MODE_CYCLE[viewMode])} style={{ backgroundColor: paperSurface }} className="flex-row items-center gap-1 rounded-xl px-2 py-1.5">
                <BookOpen size={11} color={accentGold} />
                <Text style={{ color: inkColor }} className="text-[10px] font-bold">{VIEW_MODE_LABELS[viewMode]}</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }} className="items-center justify-between gap-2">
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
          </View>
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

      {journeyOpen ? (
        <TajweedJourneyModal
          visible
          onJumpToAyah={(surah, ayah) => {
            setJourneyOpen(false);
            handleJumpToTarget({ page: getAyahPageNumber(surah, ayah), surah, ayah, isolateSurah: false });
          }}
          onClose={() => setJourneyOpen(false)}
        />
      ) : null}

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

      <QuranEntranceVeil
        ready={hasLoadedOnce}
        surahName={headerSurah.name}
        pageNumber={currentPage}
        paperBg={paperBg}
        paperSurface={paperSurface}
        inkColor={inkColor}
        accentSage={accentSage}
        accentGold={accentGold}
        borderCol={borderCol}
      />
    </SafeAreaView>
  );
}
