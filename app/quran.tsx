import { FlashList } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import * as NavigationBar from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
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
  Menu,
  Moon,
  Navigation,
  Pause,
  Play,
  Settings2,
  Sun,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  I18nManager,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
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
import {
  getMushafThemePreset,
  QuranThemePickerModal,
  resolveMushafInkColor,
} from '@/components/quran/QuranMushafThemes';
import {
  QuranNavigatorModal,
  type QuranNavigationTarget,
} from '@/components/quran/QuranNavigatorModal';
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
import { getQuranThemeMeta, SIX_THEMATIC_AXES } from '@/data/waqfGlossary';
import { useQuranKeepAwake } from '@/hooks/useQuranKeepAwake';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { getReciterMeta, QURAN_RECITERS } from '@/lib/quranAudioTimings';
import {
  getAyahNeighbor,
  getAyahPageNumber,
  getPageAyahs,
  getSurahAyahs,
  getSurahMeta,
} from '@/lib/quranDb';
import {
  checkAndAutoCompleteWirdOnPageAsync,
  completeTodayWirdManuallyAsync,
} from '@/lib/quranPlannerDb';
import {
  findThemeRangeForAyah,
  getPageThemesMapAsync,
  resolveThematicSlotBg,
  THEMATIC_SCHEME_GUIDE,
  type QuranThemeRange,
} from '@/lib/quranThemesDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { MAX_QURAN_FONT_SIZE, MIN_QURAN_FONT_SIZE, useQuranStore } from '@/store/useQuranStore';
import type { MushafViewMode, QuranReciterId } from '@/types/quran';
import type { HifzMaskMode } from '@/store/useQuranAudioStore';
import type {
  MushafThemeMode,
  QuranAyahRecord,
  TajweedPaletteId,
  TajweedSpan,
  ThematicColorScheme,
  ThematicIntensityMode,
} from '@/types/quran';

const DEBOUNCE_SAVE_MS = 800;
const MIN_MUSHAF_ZOOM = 1;
const MAX_MUSHAF_ZOOM = 3.2;
const MIN_PINCH_RUBBER_ZOOM = 0.88;
const MAX_PINCH_RUBBER_ZOOM = 3.5;

function clampWorklet(value: number, min: number, max: number) {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

const MemoAyahCardItem = React.memo(AyahCardItem);
const MemoSurahMushafPageCard = React.memo(SurahMushafPageCard);
const MemoTajweedSkiaText = React.memo(TajweedSkiaText);
const MemoQuranPagePlayerBar = React.memo(QuranPagePlayerBar);

function triggerSelectionHapticFast() {
  if (Platform.OS === 'web') return;
  queueMicrotask(() => {
    void Haptics.selectionAsync().catch(() => {});
  });
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface SmartContrastHints {
  paperSurface?: string;
  inkColor?: string;
  mutedInk?: string;
  borderCol?: string;
  accentGold?: string;
  accentSage?: string;
  isDark?: boolean;
}

export interface SmartContrastColors {
  isDark: boolean;
  bg: string;
  surfaceBg: string;
  textColor: string;
  mutedTextColor: string;
  surfaceInkColor: string;
  surfaceMutedInk: string;
  activeTextColor: string;
  activeBg: string;
  activeCardSurface: string;
  activeMutedInk: string;
  ayahNumberColor: string;
  borderColor: string;
  surfaceBorderColor: string;
  accentGoldColor: string;
  accentSageColor: string;
  onGoldText: '#FFFFFF' | '#101413';
  onSageText: '#FFFFFF' | '#101413';
}

function parseColorToRgb(color?: string | null): RgbColor | null {
  if (!color) return null;
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const clean = trimmed.slice(1);
    if (clean.length === 3 || clean.length === 4) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
      return { r, g, b };
    }
    if (clean.length === 6 || clean.length === 8) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
      return { r, g, b };
    }
    return null;
  }
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/i,
  );
  if (rgbMatch) {
    const r = Math.min(255, Math.max(0, Math.round(Number(rgbMatch[1]))));
    const g = Math.min(255, Math.max(0, Math.round(Number(rgbMatch[2]))));
    const b = Math.min(255, Math.max(0, Math.round(Number(rgbMatch[3]))));
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return { r, g, b };
  }
  return null;
}

function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function normalizeHexColor(color: string | undefined | null, fallback: string): string {
  const parsed = parseColorToRgb(color);
  if (parsed) return rgbToHex(parsed);
  const parsedFallback = parseColorToRgb(fallback);
  return parsedFallback ? rgbToHex(parsedFallback) : '#FDFBF7';
}

function mixHexColors(colorA: string, colorB: string, weightB: number): string {
  const a = parseColorToRgb(colorA) ?? { r: 253, g: 251, b: 247 };
  const b = parseColorToRgb(colorB) ?? { r: 15, g: 23, b: 42 };
  const w = Math.min(1, Math.max(0, weightB));
  return rgbToHex({
    r: a.r + (b.r - a.r) * w,
    g: a.g + (b.g - a.g) * w,
    b: a.b + (b.b - a.b) * w,
  });
}

function colorWithAlpha(color: string, alpha: number, fallbackHex = '#B8924A'): string {
  const rgb =
    parseColorToRgb(color) ?? parseColorToRgb(fallbackHex) ?? { r: 184, g: 146, b: 74 };
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${clampedAlpha})`;
}

function getRelativeLuminance(color: string): number {
  const rgb = parseColorToRgb(color);
  if (!rgb) return 0.9;
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function getPerceivedBrightness(color: string): number {
  const rgb = parseColorToRgb(color);
  if (!rgb) return 235;
  return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
}

function getContrastRatio(fg: string, bg: string): number {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function ensureReadableColor(
  candidate: string,
  bg: string,
  minRatio: number,
  targetLight: string,
  targetDark: string,
): string {
  const safeCandidate = normalizeHexColor(candidate, targetDark);
  const safeBg = normalizeHexColor(bg, '#FDFBF7');
  if (getContrastRatio(safeCandidate, safeBg) >= minRatio) {
    return safeCandidate;
  }
  const isBgDark = getRelativeLuminance(safeBg) < 0.18 || getPerceivedBrightness(safeBg) < 128;
  const primaryTarget = isBgDark ? targetLight : targetDark;
  const fallbackTarget = isBgDark ? targetDark : targetLight;

  if (getContrastRatio(primaryTarget, safeBg) >= minRatio) {
    let low = 0;
    let high = 1;
    let best = primaryTarget;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      const mixed = mixHexColors(safeCandidate, primaryTarget, mid);
      if (getContrastRatio(mixed, safeBg) >= minRatio) {
        best = mixed;
        high = mid;
      } else {
        low = mid;
      }
    }
    return best;
  }

  return getContrastRatio(primaryTarget, safeBg) >= getContrastRatio(fallbackTarget, safeBg)
    ? primaryTarget
    : fallbackTarget;
}

function getReadableTextOnAccent(
  hex: string,
  fallback: '#FFFFFF' | '#101413',
): '#FFFFFF' | '#101413' {
  const rgb = parseColorToRgb(hex);
  if (!rgb) return fallback;
  const whiteContrast = getContrastRatio('#FFFFFF', hex);
  const darkContrast = getContrastRatio('#101413', hex);
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#101413';
}

export function resolveSmartContrastColors(
  bg: string,
  hints?: SmartContrastHints,
): SmartContrastColors {
  const safeBg = normalizeHexColor(bg, '#FDFBF7');
  const bgRgb = parseColorToRgb(safeBg) ?? { r: 253, g: 251, b: 247 };
  const bgLum = getRelativeLuminance(safeBg);
  const bgBrightness = getPerceivedBrightness(safeBg);
  const isDark = bgLum < 0.18 || bgBrightness < 128;
  const isWarmBg = bgRgb.r - bgRgb.b >= 10;

  const preferredLightText = isWarmBg ? '#FEF3C7' : '#F8FAFC';
  const preferredDarkText = isWarmBg ? '#1C1917' : '#0F172A';
  let textColor: string;

  if (isDark) {
    const hintInk = hints?.inkColor ? normalizeHexColor(hints.inkColor, preferredLightText) : null;
    const hintLum = hintInk ? getRelativeLuminance(hintInk) : 0;
    const hintContrast = hintInk ? getContrastRatio(hintInk, safeBg) : 0;
    if (hintInk && hintLum >= 0.85 && hintContrast >= 11) {
      textColor = hintInk;
    } else {
      textColor = ensureReadableColor(preferredLightText, safeBg, 10, '#F8FAFC', '#0F172A');
    }
  } else {
    const hintInk = hints?.inkColor ? normalizeHexColor(hints.inkColor, preferredDarkText) : null;
    const hintLum = hintInk ? getRelativeLuminance(hintInk) : 1;
    const hintContrast = hintInk ? getContrastRatio(hintInk, safeBg) : 0;
    if (hintInk && hintLum <= 0.035 && hintContrast >= 11) {
      textColor = hintInk;
    } else {
      textColor = ensureReadableColor(preferredDarkText, safeBg, 10, '#F8FAFC', '#0F172A');
    }
  }

  const parsedSurface = parseColorToRgb(hints?.paperSurface);
  const surfaceBg = parsedSurface
    ? rgbToHex(parsedSurface)
    : isDark
      ? mixHexColors(safeBg, '#FFFFFF', 0.07)
      : mixHexColors(safeBg, '#000000', 0.03);
  const surfaceLum = getRelativeLuminance(surfaceBg);
  const surfaceBrightness = getPerceivedBrightness(surfaceBg);
  const isSurfaceDark = surfaceLum < 0.18 || surfaceBrightness < 128;

  const surfaceInkColor = ensureReadableColor(
    isSurfaceDark ? preferredLightText : preferredDarkText,
    surfaceBg,
    10,
    '#F8FAFC',
    '#0F172A',
  );

  const mutedBase = isDark ? '#CBD5E1' : '#475569';
  const mutedTextColor = ensureReadableColor(
    hints?.mutedInk ?? mutedBase,
    safeBg,
    5.5,
    '#E2E8F0',
    '#334155',
  );
  const surfaceMutedInk = ensureReadableColor(
    hints?.mutedInk ?? (isSurfaceDark ? '#CBD5E1' : '#475569'),
    surfaceBg,
    5.5,
    '#E2E8F0',
    '#334155',
  );

  const goldSeed = hints?.accentGold ?? (isDark ? '#FBBF24' : '#9A6B16');
  const ayahNumberColor = ensureReadableColor(
    goldSeed,
    safeBg,
    isDark ? 6.0 : 4.8,
    '#FDE68A',
    '#6B4408',
  );
  const accentGoldColor = ensureReadableColor(
    ensureReadableColor(goldSeed, safeBg, 4.6, '#FDE68A', '#6D4908'),
    surfaceBg,
    4.5,
    '#FDE68A',
    '#6D4908',
  );

  const sageSeed = hints?.accentSage ?? (isDark ? '#4ADE80' : '#2E6F51');
  const accentSageColor = ensureReadableColor(
    ensureReadableColor(sageSeed, safeBg, 4.5, '#86EFAC', '#1E563B'),
    surfaceBg,
    4.5,
    '#86EFAC',
    '#1E563B',
  );

  const highlightTint = isDark ? '#FBBF24' : '#B8924A';
  const highlightAlpha = isDark ? 0.22 : 0.21;
  const activeBg = colorWithAlpha(highlightTint, highlightAlpha);
  const activeCompositeBg = mixHexColors(safeBg, highlightTint, highlightAlpha);
  const activeCardSurface = mixHexColors(surfaceBg, highlightTint, isDark ? 0.2 : 0.18);

  const desiredActiveText = isDark ? (isWarmBg ? '#FFFFFF' : '#FEF08A') : '#451A03';
  const activeTextColor = ensureReadableColor(
    ensureReadableColor(desiredActiveText, activeCompositeBg, 7.2, '#FFFBEB', '#1C1917'),
    activeCardSurface,
    7.0,
    '#FFFBEB',
    '#1C1917',
  );
  const activeMutedInk = ensureReadableColor(
    mutedTextColor,
    activeCardSurface,
    5.0,
    '#FEF3C7',
    '#1C1917',
  );

  const pageFrameSeed =
    hints?.borderCol && getContrastRatio(hints.borderCol, safeBg) >= 2.6
      ? hints.borderCol
      : (hints?.accentGold ?? (isDark ? '#D4AF37' : '#B8924A'));
  const borderColor = ensureReadableColor(
    pageFrameSeed,
    safeBg,
    isDark ? 3.2 : 2.5,
    '#E5C77A',
    '#8A6628',
  );

  const subtleBorderFallback = mixHexColors(
    safeBg,
    isDark ? '#F8FAFC' : '#0F172A',
    isDark ? 0.18 : 0.14,
  );
  const surfaceBorderSeed = hints?.borderCol
    ? normalizeHexColor(hints.borderCol, subtleBorderFallback)
    : subtleBorderFallback;
  const surfaceBorderColor = ensureReadableColor(
    ensureReadableColor(surfaceBorderSeed, safeBg, 1.45, '#64748B', '#94A3B8'),
    surfaceBg,
    1.35,
    '#64748B',
    '#94A3B8',
  );

  const onGoldText = getReadableTextOnAccent(accentGoldColor, isDark ? '#101413' : '#FFFFFF');
  const onSageText = getReadableTextOnAccent(accentSageColor, '#FFFFFF');

  return {
    isDark,
    bg: safeBg,
    surfaceBg,
    textColor,
    mutedTextColor,
    surfaceInkColor,
    surfaceMutedInk,
    activeTextColor,
    activeBg,
    activeCardSurface,
    activeMutedInk,
    ayahNumberColor,
    borderColor,
    surfaceBorderColor,
    accentGoldColor,
    accentSageColor,
    onGoldText,
    onSageText,
  };
}

interface MushafSectionBlockProps {
  section: PageSurahSection;
  isOpeningFullFrame: boolean;
  immersiveHidden: boolean;
  fontSize: number;
  lineMult: number;
  viewMode: MushafViewMode;
  isHifzMasked: boolean;
  hifzMaskMode: HifzMaskMode;
  revealedHifzKeys: Record<string, boolean>;
  tajweedEnabled: boolean;
  tajweedPalette: TajweedPaletteId;
  tajweedUnderlines: boolean;
  thematicColoringEnabled: boolean;
  thematicScheme: ThematicColorScheme;
  thematicIntensity: ThematicIntensityMode;
  quranThemeRanges: QuranThemeRange[];
  isNight: boolean;
  paperBg: string;
  paperSurface: string;
  effectiveInkColor: string;
  mutedInk: string;
  borderCol: string;
  accentSage: string;
  accentGold: string;
  activeTextColor: string;
  activeBg: string;
  activeCardSurface: string;
  activeMutedInk: string;
  ayahNumberColor: string;
  pageBorderColor: string;
  surfaceInkColor: string;
  surfaceMutedInk: string;
  skiaFontMgr: ReturnType<typeof useQuranSkiaFont>;
  focusedKey: string | null;
  selectedKey: string | null;
  playingKey: string | null;
  onSectionLayoutY: (surah: number, y: number) => void;
  onSelectAyah: (ayah: QuranAyahRecord) => void;
  onTapAyahHit: (ayahList: QuranAyahRecord[], hit: TajweedTapHit) => void;
  onCardPress: (ayah: QuranAyahRecord) => void;
  onCardTajweedHit: (ayah: QuranAyahRecord, hit: TajweedTapHit) => void;
  onOpenTafsir: (ayah: QuranAyahRecord) => void;
  onAyahLayoutY: (key: string, y: number) => void;
}

const MushafSectionBlock = React.memo(function MushafSectionBlock({
  section,
  isOpeningFullFrame,
  immersiveHidden,
  fontSize,
  lineMult,
  viewMode,
  isHifzMasked,
  hifzMaskMode,
  revealedHifzKeys,
  tajweedEnabled,
  tajweedPalette,
  tajweedUnderlines,
  thematicColoringEnabled,
  thematicScheme,
  thematicIntensity,
  quranThemeRanges,
  isNight,
  paperBg,
  paperSurface,
  effectiveInkColor,
  mutedInk,
  borderCol,
  accentSage,
  accentGold,
  activeTextColor,
  activeBg,
  activeCardSurface,
  activeMutedInk,
  ayahNumberColor,
  pageBorderColor,
  surfaceInkColor,
  surfaceMutedInk,
  skiaFontMgr,
  focusedKey,
  selectedKey,
  playingKey,
  onSectionLayoutY,
  onSelectAyah,
  onTapAyahHit,
  onCardPress,
  onCardTajweedHit,
  onOpenTafsir,
  onAyahLayoutY,
}: MushafSectionBlockProps) {
  const sMeta = getSurahMeta(section.surah);
  const startsHere = section.ayahs[0]?.ayah === 1;
  const isFatihah = section.surah === 1;
  const fatihahBismillah = isFatihah ? section.ayahs[0] : null;
  const displayAyahs = useMemo(
    () => (isFatihah ? section.ayahs.slice(1) : section.ayahs),
    [isFatihah, section.ayahs],
  );

  const effectiveSize = isOpeningFullFrame
    ? Math.min(34, fontSize + (immersiveHidden ? 7 : 5))
    : fontSize;

  const surfaceAyahGoldColor = useMemo(
    () => ensureReadableColor(ayahNumberColor, paperSurface, 4.5, '#FDE68A', '#6B4408'),
    [ayahNumberColor, paperSurface],
  );

  const mushafSegments = useMemo<SkiaAyahSegment[]>(() => {
    if (viewMode !== 'mushaf_page' || isHifzMasked) return [];
    return displayAyahs.map((ayah) => {
      const key = `${ayah.surah}:${ayah.ayah}`;
      const isHighlighted = key === focusedKey || key === selectedKey || key === playingKey;
      const baseMeta = thematicColoringEnabled
        ? getQuranThemeMeta(ayah.themeCategory, isNight, thematicIntensity, paperBg)
        : null;
      const dbTheme =
        thematicColoringEnabled && thematicScheme !== 'general_axes'
          ? findThemeRangeForAyah(quranThemeRanges, ayah.surah, ayah.ayah)
          : null;
      const themeMeta =
        baseMeta && dbTheme
          ? {
              ...baseMeta,
              bgSoft: resolveThematicSlotBg(dbTheme.colorSlot, isNight, thematicIntensity, paperBg),
              labelAr: dbTheme.topicTitle,
            }
          : baseMeta;

      const resolvedThemeNumberColor = themeMeta?.color
        ? ensureReadableColor(themeMeta.color, paperBg, 4.5, ayahNumberColor, ayahNumberColor)
        : ayahNumberColor;

      return {
        key,
        surah: ayah.surah,
        ayah: ayah.ayah,
        text: ayah.uthmaniText,
        ayahEndText: formatMadinahAyahEnd(ayah.ayah),
        isHighlighted,
        numberColor: isHighlighted ? activeTextColor : resolvedThemeNumberColor,
        themeBgColor: isHighlighted ? activeBg : (themeMeta?.bgSoft ?? null),
      };
    });
  }, [
    viewMode,
    isHifzMasked,
    displayAyahs,
    focusedKey,
    selectedKey,
    playingKey,
    thematicColoringEnabled,
    thematicScheme,
    thematicIntensity,
    isNight,
    paperBg,
    quranThemeRanges,
    ayahNumberColor,
    activeTextColor,
    activeBg,
  ]);

  const handleSkiaTap = useCallback(
    (hit: TajweedTapHit) => {
      onTapAyahHit(displayAyahs, hit);
    },
    [onTapAyahHit, displayAyahs],
  );

  const nonTajweedItems = useMemo(() => {
    if (viewMode !== 'mushaf_page' || isHifzMasked || tajweedEnabled) return [];
    return displayAyahs.map((ayah) => {
      const key = `${ayah.surah}:${ayah.ayah}`;
      const isHighlighted = key === focusedKey || key === selectedKey || key === playingKey;
      const baseMeta = thematicColoringEnabled
        ? getQuranThemeMeta(ayah.themeCategory, isNight, thematicIntensity, paperBg)
        : null;
      const dbTheme =
        thematicColoringEnabled && thematicScheme !== 'general_axes'
          ? findThemeRangeForAyah(quranThemeRanges, ayah.surah, ayah.ayah)
          : null;
      const themeMeta =
        baseMeta && dbTheme
          ? {
              ...baseMeta,
              bgSoft: resolveThematicSlotBg(dbTheme.colorSlot, isNight, thematicIntensity, paperBg),
              labelAr: dbTheme.topicTitle,
            }
          : baseMeta;
      const numColor = themeMeta?.color
        ? ensureReadableColor(themeMeta.color, paperBg, 4.5, ayahNumberColor, ayahNumberColor)
        : ayahNumberColor;
      return {
        ayah,
        key,
        isHighlighted,
        numColor,
        bgSoft: themeMeta?.bgSoft,
      };
    });
  }, [
    viewMode,
    isHifzMasked,
    tajweedEnabled,
    displayAyahs,
    focusedKey,
    selectedKey,
    playingKey,
    thematicColoringEnabled,
    thematicScheme,
    thematicIntensity,
    isNight,
    paperBg,
    quranThemeRanges,
    ayahNumberColor,
  ]);

  return (
    <View
      onLayout={(e) => onSectionLayoutY(section.surah, e.nativeEvent.layout.y)}
      className="mb-3"
    >
      {startsHere ? (
        <View className="mb-2.5 items-center">
          <View
            style={{ backgroundColor: paperSurface, borderColor: pageBorderColor }}
            className="w-full rounded-2xl border py-2.5 px-4 items-center mb-2"
          >
            <Text
              style={{
                color: surfaceInkColor,
                fontFamily: 'UthmanicHafs',
                fontSize: isOpeningFullFrame ? 26 : 22,
              }}
            >
              {sMeta.name}
            </Text>
            <Text style={{ color: surfaceMutedInk }} className="text-[10px] mt-0.5">
              {sMeta.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • {sMeta.ayahCount} آية
            </Text>
            {isFatihah && fatihahBismillah ? (
              <Pressable
                onPress={() => onSelectAyah(fatihahBismillah)}
                style={{ borderTopColor: borderCol }}
                className="mt-2 pt-2 border-t w-full items-center"
              >
                <Text
                  style={{
                    color: surfaceAyahGoldColor,
                    fontFamily: 'UthmanicHafs',
                    fontSize: Math.min(30, effectiveSize + 1),
                    lineHeight: 46,
                  }}
                  className="text-center"
                >
                  {fatihahBismillah.uthmaniText} {formatMadinahAyahEnd(1)}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {!isFatihah && section.surah !== 9 ? (
            <Text
              style={{
                color: ayahNumberColor,
                fontFamily: 'UthmanicHafs',
                fontSize: Math.min(28, effectiveSize + 1),
                lineHeight: 42,
              }}
              className="text-center"
            >
              بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
            </Text>
          ) : null}
        </View>
      ) : null}

      {viewMode === 'mushaf_page' && !isHifzMasked ? (
        tajweedEnabled ? (
          <MemoTajweedSkiaText
            segments={mushafSegments}
            fontSize={effectiveSize}
            lineMultiplier={lineMult}
            inkColor={effectiveInkColor}
            ayahNumberColor={ayahNumberColor}
            paletteId={tajweedPalette}
            isNight={isNight}
            tajweedEnabled
            showUnderlines={tajweedUnderlines}
            textAlign={isFatihah ? 'center' : 'justify'}
            fontMgr={skiaFontMgr}
            onTapHit={handleSkiaTap}
          />
        ) : (
          <Text
            style={{
              color: effectiveInkColor,
              fontFamily: 'UthmanicHafs',
              fontSize: effectiveSize,
              lineHeight: Math.round(effectiveSize * lineMult),
              writingDirection: 'rtl',
              textAlign: isFatihah ? 'center' : 'justify',
            }}
          >
            {nonTajweedItems.map(({ ayah, key, isHighlighted, numColor, bgSoft }) => (
              <Text
                key={key}
                onPress={() => onSelectAyah(ayah)}
                style={{
                  color: isHighlighted ? activeTextColor : effectiveInkColor,
                  backgroundColor: isHighlighted ? activeBg : bgSoft,
                }}
              >
                {ayah.uthmaniText}{' '}
                <Text
                  style={{
                    color: isHighlighted ? activeTextColor : numColor,
                    fontFamily: 'UthmanicHafs',
                    fontSize: Math.max(18, effectiveSize),
                  }}
                >
                  {formatMadinahAyahEnd(ayah.ayah)}{' '}
                </Text>
              </Text>
            ))}
          </Text>
        )
      ) : (
        <View className={viewMode === 'compact_flow' ? 'gap-1.5' : 'gap-2.5'}>
          {displayAyahs.map((ayah) => {
            const ayahKey = `${ayah.surah}:${ayah.ayah}`;
            const isHighlighted =
              ayahKey === focusedKey || ayahKey === selectedKey || ayahKey === playingKey;
            return (
              <MemoAyahCardItem
                key={ayahKey}
                ayah={ayah}
                isCompact={viewMode === 'compact_flow'}
                isHighlighted={isHighlighted}
                isHifzMasked={isHifzMasked}
                isRevealed={Boolean(revealedHifzKeys[ayahKey])}
                hifzMaskMode={hifzMaskMode}
                fontSize={fontSize}
                inkColor={isHighlighted ? activeTextColor : effectiveInkColor}
                mutedInk={isHighlighted ? activeMutedInk : mutedInk}
                paperSurface={isHighlighted ? activeCardSurface : paperSurface}
                borderCol={isHighlighted ? pageBorderColor : borderCol}
                accentSage={accentSage}
                accentGold={isHighlighted ? activeTextColor : accentGold}
                thematicColoringEnabled={thematicColoringEnabled}
                tajweedEnabled={tajweedEnabled}
                tajweedPalette={tajweedPalette}
                tajweedUnderlines={tajweedUnderlines}
                isNight={isNight}
                skiaFontMgr={skiaFontMgr}
                onPress={onCardPress}
                onTapTajweedHit={onCardTajweedHit}
                onOpenTafsir={onOpenTafsir}
                onLayoutY={onAyahLayoutY}
              />
            );
          })}
        </View>
      )}
    </View>
  );
});

interface ReciterPickerModalProps {
  visible: boolean;
  activeReciterId: string;
  paperSurface: string;
  borderCol: string;
  inkColor: string;
  mutedInk: string;
  accentSage: string;
  onSageText: string;
  onSelectReciter: (reciterId: QuranReciterId) => void;
  onClose: () => void;
}

const ReciterPickerModal = React.memo(function ReciterPickerModal({
  visible,
  activeReciterId,
  paperSurface,
  borderCol,
  inkColor,
  mutedInk,
  accentSage,
  onSageText,
  onSelectReciter,
  onClose,
}: ReciterPickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} className="flex-1 bg-black/50 justify-center items-center px-6">
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: paperSurface,
            borderColor: borderCol,
            width: '100%',
            maxWidth: 480,
            alignSelf: 'center',
          }}
          className="rounded-3xl border p-4 gap-2"
        >
          <View className="flex-row items-center justify-between mb-1">
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={18} color={inkColor} />
            </Pressable>
            <Text style={{ color: inkColor }} className="text-sm font-black">
              اختر القارئ ({QURAN_RECITERS.length})
            </Text>
          </View>
          <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
            {QURAN_RECITERS.map((r) => {
              const selected = r.id === activeReciterId;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => onSelectReciter(r.id)}
                  style={{
                    backgroundColor: selected ? accentSage : 'transparent',
                  }}
                  className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5 mb-1"
                >
                  <Text
                    style={{ color: selected ? onSageText : mutedInk }}
                    className="text-[10px] font-semibold"
                  >
                    {r.badge}
                  </Text>
                  <Text
                    style={{ color: selected ? onSageText : inkColor }}
                    className="text-xs font-bold text-right"
                  >
                    {r.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

export default function QuranMushafScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    page?: string;
    surah?: string;
    ayah?: string;
    modal?: string;
    thematic?: string;
    wirdMin?: string;
    wirdMax?: string;
  }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ayahOffsetsRef = useRef<Map<string, number>>(new Map());
  const sectionOffsetsRef = useRef<Map<number, number>>(new Map());
  const lastAyahInteractionAtRef = useRef(0);
  const immersiveTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingZoomTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastZoomedTapAtRef = useRef(0);
  const lastZoomedResetAtRef = useRef(0);
  const isZoomedRef = useRef(false);
  const hasMountedZoomPageEffectRef = useRef(false);
  const fontSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reciterSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const positionSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingFontRef = useRef<number | null>(null);
  const pendingReciterRef = useRef<string | null>(null);
  const pendingPositionRef = useRef<{ page: number; surah: number; ayah: number } | null>(null);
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
  const storedReciterId = useQuranStore((s) => s.reciterId ?? 'MaherAlMuaiqly128kbps');
  const setStoredReciterId = useQuranStore((s) => s.setReciterId);

  const setLastPosition = useQuranStore((s) => s.setLastPosition);
  const toggleBookmarkPage = useQuranStore((s) => s.toggleBookmarkPage);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const toggleThematicColoring = useQuranStore((s) => s.toggleThematicColoring);
  const acknowledgeTajweedNotice = useQuranStore((s) => s.acknowledgeTajweedNotice);

  const [liveFontSize, setLiveFontSize] = useState<number>(fontSize);
  const [liveReciterId, setLiveReciterId] = useState<QuranReciterId>(storedReciterId);

  useEffect(() => {
    if (pendingFontRef.current === null) {
      setLiveFontSize(fontSize);
    }
  }, [fontSize]);

  useEffect(() => {
    if (pendingReciterRef.current === null) {
      setLiveReciterId(storedReciterId);
    }
  }, [storedReciterId]);

  const flushDebouncedSaves = useCallback(() => {
    if (fontSaveTimerRef.current) {
      clearTimeout(fontSaveTimerRef.current);
      fontSaveTimerRef.current = null;
    }
    if (pendingFontRef.current !== null) {
      const val = pendingFontRef.current;
      pendingFontRef.current = null;
      setFontSize(val);
    }

    if (reciterSaveTimerRef.current) {
      clearTimeout(reciterSaveTimerRef.current);
      reciterSaveTimerRef.current = null;
    }
    if (pendingReciterRef.current !== null) {
      const val = pendingReciterRef.current;
      pendingReciterRef.current = null;
      setStoredReciterId(val as QuranReciterId);
    }

    if (positionSaveTimerRef.current) {
      clearTimeout(positionSaveTimerRef.current);
      positionSaveTimerRef.current = null;
    }
    if (pendingPositionRef.current !== null) {
      const pos = pendingPositionRef.current;
      pendingPositionRef.current = null;
      setLastPosition(pos.page, pos.surah, pos.ayah);
    }
  }, [setFontSize, setLastPosition, setStoredReciterId]);

  const handleFontSizeInstant = useCallback(
    (nextSize: number) => {
      const clamped = Math.max(MIN_QURAN_FONT_SIZE, Math.min(MAX_QURAN_FONT_SIZE, nextSize));
      setLiveFontSize(clamped);
      pendingFontRef.current = clamped;
      if (fontSaveTimerRef.current) clearTimeout(fontSaveTimerRef.current);
      fontSaveTimerRef.current = setTimeout(() => {
        fontSaveTimerRef.current = null;
        if (pendingFontRef.current !== null) {
          const val = pendingFontRef.current;
          pendingFontRef.current = null;
          setFontSize(val);
        }
      }, DEBOUNCE_SAVE_MS);
    },
    [setFontSize],
  );

  const scheduleLastPositionSave = useCallback(
    (page: number, surah: number, ayah: number) => {
      pendingPositionRef.current = { page, surah, ayah };
      if (positionSaveTimerRef.current) clearTimeout(positionSaveTimerRef.current);
      positionSaveTimerRef.current = setTimeout(() => {
        positionSaveTimerRef.current = null;
        if (pendingPositionRef.current !== null) {
          const pos = pendingPositionRef.current;
          pendingPositionRef.current = null;
          setLastPosition(pos.page, pos.surah, pos.ayah);
        }
      }, DEBOUNCE_SAVE_MS);
    },
    [setLastPosition],
  );

  const isAudioActive = useQuranAudioStore((s) => s.isActive);
  const isAudioPlaying = useQuranAudioStore((s) => s.isPlaying);
  const playingAyah = useQuranAudioStore((s) => s.activeAyah);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const skipAyah = useQuranAudioStore((s) => s.skipAyah);
  const startContinuousFrom = useQuranAudioStore((s) => s.startContinuousFrom);
  const switchReciterLive = useQuranAudioStore((s) => s.switchReciterLive);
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

  const [currentPage, setCurrentPage] = useState<number>(
    () => explicitParamPage ?? (lastPage || 1),
  );
  const [isolateSurah, setIsolateSurah] = useState<boolean>(false);
  const [isolatedSurahNum, setIsolatedSurahNum] = useState<number>(initialSurahNum);
  const [pageAyahs, setPageAyahs] = useState<QuranAyahRecord[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyahRecord | null>(null);
  const [selectedTajweedSpan, setSelectedTajweedSpan] = useState<TajweedSpan | null>(null);
  const [inlineTajweedTip, setInlineTajweedTip] = useState<{
    ayah: QuranAyahRecord;
    span: TajweedSpan;
  } | null>(null);
  const [focusedTarget, setFocusedTarget] = useState<{ surah: number; ayah: number } | null>(null);
  const [revealedHifzKeys, setRevealedHifzKeys] = useState<Record<string, boolean>>({});
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [navigatorTab, setNavigatorTab] = useState<
    'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf'
  >('surahs');
  const [guideOpen, setGuideOpen] = useState(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [immersiveHidden, setImmersiveHidden] = useState(false);
  const [immersiveReciterOpen, setImmersiveReciterOpen] = useState(false);
  const [thematicPanelOpen, setThematicPanelOpen] = useState(false);
  const [showTajweedNoticeBanner, setShowTajweedNoticeBanner] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [mushafHelpOpen, setMushafHelpOpen] = useState(false);
  const [wirdDoneToast, setWirdDoneToast] = useState(false);
  const [quranThemeRanges, setQuranThemeRanges] = useState<QuranThemeRange[]>([]);
  const [wirdBounds, setWirdBounds] = useState<{ min: number; max: number } | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  const viewportWidth = useSharedValue(0);
  const viewportHeight = useSharedValue(0);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchFocalX = useSharedValue(0);
  const pinchFocalY = useSharedValue(0);
  const isPinching = useSharedValue(false);
  const zoomedFlag = useSharedValue(false);

  const cancelPendingZoomTap = useCallback(() => {
    if (pendingZoomTapTimerRef.current) {
      clearTimeout(pendingZoomTapTimerRef.current);
      pendingZoomTapTimerRef.current = null;
    }
  }, []);

  const syncZoomedState = useCallback((nextZoomed: boolean) => {
    isZoomedRef.current = nextZoomed;
    setIsZoomed(nextZoomed);
    if (!nextZoomed) {
      lastZoomedTapAtRef.current = 0;
    }
  }, []);

  const resetZoomTo1x = useCallback(
    (animated = true) => {
      cancelPendingZoomTap();
      lastZoomedTapAtRef.current = 0;
      lastZoomedResetAtRef.current = Date.now();
      cancelAnimation(scale);
      cancelAnimation(translateX);
      cancelAnimation(translateY);
      if (animated) {
        scale.value = withTiming(MIN_MUSHAF_ZOOM, { duration: 200 });
        translateX.value = withTiming(0, { duration: 200 });
        translateY.value = withTiming(0, { duration: 200 });
      } else {
        scale.value = MIN_MUSHAF_ZOOM;
        translateX.value = 0;
        translateY.value = 0;
      }
      savedScale.value = MIN_MUSHAF_ZOOM;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
      zoomedFlag.value = false;
      syncZoomedState(false);
    },
    [
      cancelPendingZoomTap,
      scale,
      translateX,
      translateY,
      savedScale,
      savedTranslateX,
      savedTranslateY,
      zoomedFlag,
      syncZoomedState,
    ],
  );

  const handleDoubleTapResetJS = useCallback(() => {
    cancelPendingZoomTap();
    lastZoomedTapAtRef.current = 0;
    lastZoomedResetAtRef.current = Date.now();
    syncZoomedState(false);
  }, [cancelPendingZoomTap, syncZoomedState]);

  const runWithZoomedTapGuard = useCallback(
    (action: () => void) => {
      const now = Date.now();
      if (now - lastZoomedResetAtRef.current < 320) return;
      if (!isZoomedRef.current) {
        action();
        return;
      }
      if (lastZoomedTapAtRef.current > 0 && now - lastZoomedTapAtRef.current < 270) {
        resetZoomTo1x(true);
        return;
      }
      lastZoomedTapAtRef.current = now;
      cancelPendingZoomTap();
      pendingZoomTapTimerRef.current = setTimeout(() => {
        pendingZoomTapTimerRef.current = null;
        lastZoomedTapAtRef.current = 0;
        action();
      }, 260);
    },
    [cancelPendingZoomTap, resetZoomTo1x],
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') flushDebouncedSaves();
    });
    return () => {
      sub.remove();
      flushDebouncedSaves();
      if (immersiveTapTimerRef.current) {
        clearTimeout(immersiveTapTimerRef.current);
        immersiveTapTimerRef.current = null;
      }
      if (pendingZoomTapTimerRef.current) {
        clearTimeout(pendingZoomTapTimerRef.current);
        pendingZoomTapTimerRef.current = null;
      }
    };
  }, [flushDebouncedSaves]);

  useEffect(() => {
    if (!wirdDoneToast) return;
    const timer = setTimeout(() => setWirdDoneToast(false), 4500);
    return () => clearTimeout(timer);
  }, [wirdDoneToast]);

  useEffect(() => {
    const a = params.wirdMin ? parseInt(params.wirdMin, 10) : NaN;
    const b = params.wirdMax ? parseInt(params.wirdMax, 10) : NaN;
    setWirdBounds(
      !Number.isNaN(a) && !Number.isNaN(b) && a >= 1 && b >= a && b <= 604
        ? { min: a, max: b }
        : null,
    );
  }, [params.wirdMin, params.wirdMax]);

  const prevPlayingPageRef = useRef<number | null>(null);
  const focusedTargetRef = useRef(focusedTarget);
  focusedTargetRef.current = focusedTarget;
  const wirdBoundsRef = useRef(wirdBounds);
  wirdBoundsRef.current = wirdBounds;
  const slideOffsetX = useSharedValue(0);

  const syncDailyWirdToNafsi = useCallback(() => {
    const today = formatGregorianDateKey(new Date());
    const alreadyDone = (
      useNafsiStore.getState().completedWindowsByDate[today] ?? []
    ).includes('daily_wird');
    if (!alreadyDone) {
      useNafsiStore
        .getState()
        .toggleWindowCompletion(today, 'daily_wird', 'افتح وردك اليومي من القرآن الكريم');
    }
  }, []);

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
    return () => {
      active = false;
    };
  }, [pageAyahs, thematicColoringEnabled, thematicScheme]);

  useEffect(() => {
    if (params.modal === 'journey') router.replace('/tajweed' as never);
    else if (params.modal === 'wird') setWirdModalOpen(true);
    if (params.thematic === '1') {
      if (!useQuranStore.getState().thematicColoringEnabled) {
        useQuranStore.getState().toggleThematicColoring();
      }
      setThematicPanelOpen(true);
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
    if (
      prevPage !== null &&
      prevPage !== playingAyah.page &&
      currentPage === prevPage &&
      !isolateSurah
    ) {
      setCurrentPage(playingAyah.page);
    }
  }, [isAudioActive, playingAyah, currentPage, isolateSurah]);

  const toggleImmersiveSmooth = useCallback((next?: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setImmersiveHidden((prev) => (typeof next === 'boolean' ? next : !prev));
  }, []);

  const markAyahInteraction = useCallback(() => {
    lastAyahInteractionAtRef.current = Date.now();
    if (immersiveTapTimerRef.current) {
      clearTimeout(immersiveTapTimerRef.current);
      immersiveTapTimerRef.current = null;
    }
  }, []);

  const handlePageBackgroundTap = useCallback(() => {
    if (Date.now() - lastAyahInteractionAtRef.current < 220) return;
    if (Date.now() - lastZoomedResetAtRef.current < 320) return;
    if (isZoomedRef.current) {
      runWithZoomedTapGuard(() => {
        if (Date.now() - lastAyahInteractionAtRef.current < 320) return;
        toggleImmersiveSmooth();
      });
      return;
    }
    if (immersiveTapTimerRef.current) {
      clearTimeout(immersiveTapTimerRef.current);
    }
    immersiveTapTimerRef.current = setTimeout(() => {
      immersiveTapTimerRef.current = null;
      if (Date.now() - lastAyahInteractionAtRef.current < 220) return;
      toggleImmersiveSmooth();
    }, 55);
  }, [toggleImmersiveSmooth, runWithZoomedTapGuard]);

  const stepSection = useCallback(
    (delta: 1 | -1): boolean => {
      setFocusedTarget(null);
      setInlineTajweedTip(null);
      if (isolateSurah) {
        const nextS = Math.max(1, Math.min(114, isolatedSurahNum + delta));
        if (nextS === isolatedSurahNum) return false;
        triggerSelectionHapticFast();
        setIsolatedSurahNum(nextS);
        return true;
      }
      const minP = wirdBounds ? wirdBounds.min : 1;
      const maxP = wirdBounds ? wirdBounds.max : 604;
      const nextP = Math.max(minP, Math.min(maxP, currentPage + delta));
      if (nextP === currentPage) return false;
      triggerSelectionHapticFast();
      setCurrentPage(nextP);
      return true;
    },
    [currentPage, isolateSurah, isolatedSurahNum, wirdBounds],
  );

  const pageSlideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideOffsetX.value }],
  }));

  const zoomAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  useEffect(() => {
    if (!hasMountedZoomPageEffectRef.current) {
      hasMountedZoomPageEffectRef.current = true;
      return;
    }
    if (zoomedFlag.value || scale.value !== 1 || translateX.value !== 0 || translateY.value !== 0) {
      resetZoomTo1x(false);
    }
  }, [
    currentPage,
    isolateSurah,
    isolatedSurahNum,
    resetZoomTo1x,
    scale,
    translateX,
    translateY,
    zoomedFlag,
  ]);

  useEffect(() => {
    let active = true;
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
        scheduleLastPositionSave(list[0].page, list[0].surah, list[0].ayah);
        if (!isolateSurah) {
          setIsolatedSurahNum(list[0].surah);
          const bounds = wirdBoundsRef.current;
          if (bounds && list[0].page >= bounds.max) {
            setWirdDoneToast(true);
            syncDailyWirdToNafsi();
            void completeTodayWirdManuallyAsync().catch(() => {});
          } else {
            void checkAndAutoCompleteWirdOnPageAsync(list[0].page).then((done) => {
              if (done && active) {
                setWirdDoneToast(true);
                syncDailyWirdToNafsi();
              }
            });
          }
        }
      }
      if (!focusedTargetRef.current) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    };
    void loadData();
    return () => {
      active = false;
    };
  }, [
    currentPage,
    isolateSurah,
    isolatedSurahNum,
    scheduleLastPositionSave,
    syncDailyWirdToNafsi,
  ]);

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
    }, 120);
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

  const hasSajdahOnPage = useMemo(() => pageAyahs.some((a) => a.sajda), [pageAyahs]);
  const activeTheme = getMushafThemePreset(mushafTheme);
  const pageBgRaw = activeTheme.frameBg || activeTheme.paperBg;

  const pageColors = useMemo(
    () =>
      resolveSmartContrastColors(pageBgRaw, {
        paperSurface: activeTheme.paperSurface,
        inkColor: activeTheme.inkColor,
        mutedInk: activeTheme.mutedInk,
        borderCol: activeTheme.borderCol,
        accentGold: activeTheme.accentGold,
        accentSage: activeTheme.accentSage,
        isDark: activeTheme.isDark,
      }),
    [pageBgRaw, activeTheme],
  );

  const barColors = useMemo(
    () =>
      resolveSmartContrastColors(activeTheme.paperBg, {
        paperSurface: activeTheme.paperSurface,
        inkColor: activeTheme.inkColor,
        mutedInk: activeTheme.mutedInk,
        borderCol: activeTheme.borderCol,
        accentGold: activeTheme.accentGold,
        accentSage: activeTheme.accentSage,
        isDark: activeTheme.isDark,
      }),
    [activeTheme],
  );

  // Enforce readable contrast even when user manually chooses customInkColor over dark/light paper
  const effectiveInkColor = useMemo(() => {
    if (!customInkColor || customInkColor === 'auto') {
      return pageColors.textColor;
    }
    const candidate = resolveMushafInkColor(customInkColor, pageColors.textColor);
    const readableOnPageBg = ensureReadableColor(
      candidate,
      pageColors.bg,
      6.0,
      '#F8FAFC',
      '#0F172A',
    );
    return ensureReadableColor(
      readableOnPageBg,
      pageColors.surfaceBg,
      6.0,
      '#F8FAFC',
      '#0F172A',
    );
  }, [customInkColor, pageColors.textColor, pageColors.bg, pageColors.surfaceBg]);

  const isNight = pageColors.isDark;
  const paperBg = barColors.bg;
  const paperSurface = barColors.surfaceBg;
  const inkColor = barColors.surfaceInkColor;
  const mutedInk = barColors.surfaceMutedInk;
  const borderCol = barColors.surfaceBorderColor;
  const accentSage = barColors.accentSageColor;
  const accentGold = barColors.accentGoldColor;
  const onGoldText = barColors.onGoldText;
  const onSageText = barColors.onSageText;

  const wirdDoneTintBg = useMemo(() => colorWithAlpha(accentSage, 0.16), [accentSage]);
  const wirdDoneTextColor = useMemo(
    () =>
      ensureReadableColor(
        accentSage,
        mixHexColors(paperBg, accentSage, 0.16),
        4.5,
        '#86EFAC',
        '#164E35',
      ),
    [accentSage, paperBg],
  );

  const quickCreamAndNight: { cream: MushafThemeMode; night: MushafThemeMode } = useMemo(
    () => ({
      cream: 'ivory_day',
      night: 'slate_night',
    }),
    [],
  );

  const handleToggleNightCream = useCallback(() => {
    const target = isNight ? quickCreamAndNight.cream : quickCreamAndNight.night;
    triggerSelectionHapticFast();
    setMushafTheme(target);
  }, [isNight, quickCreamAndNight, setMushafTheme]);

  const firstAyah = pageAyahs[0];
  const headerSurah = firstAyah ? getSurahMeta(firstAyah.surah) : getSurahMeta(initialSurahNum);
  const isBookmarked = bookmarks.includes(currentPage);
  const isOpeningFullFrame = !isolateSurah && (currentPage === 1 || currentPage === 2);
  const todayKey = formatGregorianDateKey(new Date());
  const isWirdDoneToday = (completedWindowsByDate[todayKey] ?? []).includes('daily_wird');
  const activeReciterMeta = useMemo(() => getReciterMeta(liveReciterId), [liveReciterId]);

  const focusedKey = focusedTarget ? `${focusedTarget.surah}:${focusedTarget.ayah}` : null;
  const selectedKey = selectedAyah ? `${selectedAyah.surah}:${selectedAyah.ayah}` : null;
  const playingKey = playingAyah ? `${playingAyah.surah}:${playingAyah.ayah}` : null;

  const handleJumpToTarget = useCallback((target: QuranNavigationTarget) => {
    setInlineTajweedTip(null);
    const wantsSurah = typeof target.isolateSurah === 'boolean' ? target.isolateSurah : false;
    if (target.surah && target.ayah) {
      const resolvedPage =
        target.page > 0 ? target.page : getAyahPageNumber(target.surah, target.ayah);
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

  const handleStepAyah = useCallback(
    async (direction: 1 | -1) => {
      if (!selectedAyah) return;
      const neighbor = await getAyahNeighbor(selectedAyah.surah, selectedAyah.ayah, direction);
      if (!neighbor) return;
      if (isolateSurah && neighbor.surah !== isolatedSurahNum) setIsolatedSurahNum(neighbor.surah);
      else if (!isolateSurah && neighbor.page !== currentPage) setCurrentPage(neighbor.page);
      setSelectedTajweedSpan(null);
      setSelectedAyah(neighbor);
    },
    [selectedAyah, isolateSurah, isolatedSurahNum, currentPage],
  );

  const handleToggleTajweed = useCallback(() => {
    if (!tajweedEnabled && !hasSeenTajweedNotice) {
      acknowledgeTajweedNotice();
      setShowTajweedNoticeBanner(true);
    }
    setInlineTajweedTip(null);
    toggleTajweed();
  }, [tajweedEnabled, hasSeenTajweedNotice, acknowledgeTajweedNotice, toggleTajweed]);

  const handleToggleThematicFromOptions = useCallback(() => {
    toggleThematicColoring();
  }, [toggleThematicColoring]);

  const handleSelectThematicSchemeFromOptions = useCallback(
    (scheme: ThematicColorScheme) => {
      setThematicScheme(scheme);
    },
    [setThematicScheme],
  );

  const handleSelectThematicIntensityFromOptions = useCallback(
    (level: ThematicIntensityMode) => {
      setThematicIntensity(level);
    },
    [setThematicIntensity],
  );

  const handleCycleHifzMask = useCallback(() => {
    setRevealedHifzKeys({});
    setHifzMaskMode(HIFZ_MASK_CYCLE[hifzMaskMode]);
  }, [hifzMaskMode, setHifzMaskMode]);

  const handleMarkWirdDone = useCallback(() => {
    if (!isWirdDoneToday) {
      if (Platform.OS !== 'web') {
        queueMicrotask(() => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        });
      }
      toggleWindowCompletion(todayKey, 'daily_wird', 'افتح وردك اليومي من القرآن الكريم');
      void completeTodayWirdManuallyAsync().catch(() => {});
      setWirdDoneToast(true);
    }
  }, [isWirdDoneToday, toggleWindowCompletion, todayKey]);

  const handleTapAyahHit = useCallback(
    (ayahList: QuranAyahRecord[], hit: TajweedTapHit) => {
      markAyahInteraction();
      const targetAyah = ayahList.find((a) => a.surah === hit.surah && a.ayah === hit.ayah);
      if (!targetAyah) return;
      runWithZoomedTapGuard(() => {
        if (hit.span) {
          setInlineTajweedTip({ ayah: targetAyah, span: hit.span });
          return;
        }
        setInlineTajweedTip(null);
        setSelectedTajweedSpan(null);
        setSelectedAyah(targetAyah);
      });
    },
    [markAyahInteraction, runWithZoomedTapGuard],
  );

  const isHifzMasked = hifzMaskMode !== 'off';

  const handleCardPress = useCallback(
    (ayah: QuranAyahRecord) => {
      markAyahInteraction();
      runWithZoomedTapGuard(() => {
        if (isHifzMasked) {
          const k = `${ayah.surah}:${ayah.ayah}`;
          setRevealedHifzKeys((prev) => ({ ...prev, [k]: !prev[k] }));
          return;
        }
        setSelectedTajweedSpan(null);
        setSelectedAyah(ayah);
      });
    },
    [isHifzMasked, markAyahInteraction, runWithZoomedTapGuard],
  );

  const handleCardTajweedHit = useCallback(
    (ayah: QuranAyahRecord, hit: TajweedTapHit) => {
      handleTapAyahHit([ayah], hit);
    },
    [handleTapAyahHit],
  );

  const handleOpenTafsir = useCallback(
    (ayah: QuranAyahRecord) => {
      markAyahInteraction();
      runWithZoomedTapGuard(() => {
        setSelectedTajweedSpan(null);
        setSelectedAyah(ayah);
      });
    },
    [markAyahInteraction, runWithZoomedTapGuard],
  );

  const handleSelectAyah = useCallback(
    (ayah: QuranAyahRecord) => {
      markAyahInteraction();
      runWithZoomedTapGuard(() => {
        setSelectedTajweedSpan(null);
        setSelectedAyah(ayah);
      });
    },
    [markAyahInteraction, runWithZoomedTapGuard],
  );

  const handleAyahLayoutY = useCallback((key: string, y: number) => {
    ayahOffsetsRef.current.set(key, y);
  }, []);

  const handleSectionLayoutY = useCallback((surah: number, y: number) => {
    sectionOffsetsRef.current.set(surah, y);
  }, []);

  const focusedAyahRecord = useMemo(() => {
    if (!focusedTarget) return null;
    return (
      pageAyahs.find((a) => a.surah === focusedTarget.surah && a.ayah === focusedTarget.ayah) ??
      null
    );
  }, [focusedTarget, pageAyahs]);

  const handleImmersivePlayPause = useCallback(() => {
    if (isAudioActive) {
      togglePlayPause();
      return;
    }
    const target = selectedAyah ?? focusedAyahRecord ?? pageAyahs[0];
    if (target) {
      startContinuousFrom(target, liveReciterId);
    }
  }, [
    isAudioActive,
    togglePlayPause,
    selectedAyah,
    focusedAyahRecord,
    pageAyahs,
    startContinuousFrom,
    liveReciterId,
  ]);

  const handleImmersiveStepAyah = useCallback(
    async (delta: -1 | 1) => {
      triggerSelectionHapticFast();
      if (isAudioActive) {
        skipAyah(delta);
        return;
      }
      const base = playingAyah ?? selectedAyah ?? focusedAyahRecord ?? pageAyahs[0];
      if (!base) return;
      const neighbor = await getAyahNeighbor(base.surah, base.ayah, delta);
      const target = neighbor ?? base;
      if (isolateSurah && target.surah !== isolatedSurahNum) {
        setIsolatedSurahNum(target.surah);
      } else if (!isolateSurah && target.page !== currentPage) {
        setCurrentPage(target.page);
      }
      setFocusedTarget({ surah: target.surah, ayah: target.ayah });
      startContinuousFrom(target, liveReciterId);
    },
    [
      isAudioActive,
      skipAyah,
      playingAyah,
      selectedAyah,
      focusedAyahRecord,
      pageAyahs,
      isolateSurah,
      isolatedSurahNum,
      currentPage,
      startContinuousFrom,
      liveReciterId,
    ],
  );

  const handleImmersiveOpenTafsir = useCallback(() => {
    const target = selectedAyah ?? focusedAyahRecord ?? pageAyahs[0];
    if (!target) return;
    setSelectedTajweedSpan(null);
    setSelectedAyah(target);
  }, [selectedAyah, focusedAyahRecord, pageAyahs]);

  const handleSelectReciterInstant = useCallback(
    (reciterId: QuranReciterId) => {
      setImmersiveReciterOpen(false);
      setLiveReciterId(reciterId);
      pendingReciterRef.current = reciterId;
      triggerSelectionHapticFast();

      queueMicrotask(() => {
        switchReciterLive(reciterId);
      });

      if (reciterSaveTimerRef.current) clearTimeout(reciterSaveTimerRef.current);
      reciterSaveTimerRef.current = setTimeout(() => {
        reciterSaveTimerRef.current = null;
        if (pendingReciterRef.current !== null) {
          const val = pendingReciterRef.current;
          pendingReciterRef.current = null;
          setStoredReciterId(val as QuranReciterId);
        }
      }, DEBOUNCE_SAVE_MS);
    },
    [setStoredReciterId, switchReciterLive],
  );

  const handleBackPress = useCallback(() => {
    flushDebouncedSaves();
    setQuranReturnContext(null);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [flushDebouncedSaves, router, setQuranReturnContext]);

  const showReturnToPlayingBtn = Boolean(
    isAudioActive &&
      playingAyah &&
      (playingAyah.page !== currentPage || (isolateSurah && playingAyah.surah !== isolatedSurahNum)),
  );

  const useVirtualSurahMushaf =
    isolateSurah && viewMode === 'mushaf_page' && !isHifzMasked && pageAyahs.length > 28;
  const useVirtualSurahCards = isolateSurah && !useVirtualSurahMushaf && pageAyahs.length > 28;
  const isThematicToolbarVisible = thematicColoringEnabled && thematicPanelOpen;

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onStart((e) => {
          'worklet';
          cancelAnimation(scale);
          cancelAnimation(translateX);
          cancelAnimation(translateY);
          isPinching.value = true;
          savedScale.value = scale.value;
          savedTranslateX.value = translateX.value;
          savedTranslateY.value = translateY.value;
          pinchFocalX.value = e.focalX - viewportWidth.value / 2;
          pinchFocalY.value = e.focalY - viewportHeight.value / 2;
        })
        .onUpdate((e) => {
          'worklet';
          const w = viewportWidth.value;
          const h = viewportHeight.value;
          if (w <= 0 || h <= 0) return;

          const nextScale = clampWorklet(
            savedScale.value * e.scale,
            MIN_PINCH_RUBBER_ZOOM,
            MAX_PINCH_RUBBER_ZOOM,
          );
          const ratio = savedScale.value > 0 ? nextScale / savedScale.value : 1;
          const curFocalX = e.focalX - w / 2;
          const curFocalY = e.focalY - h / 2;
          const rawTx = curFocalX - ratio * (pinchFocalX.value - savedTranslateX.value);
          const rawTy = curFocalY - ratio * (pinchFocalY.value - savedTranslateY.value);
          const maxTx = Math.max(0, ((nextScale - 1) * w) / 2);
          const maxTy = Math.max(0, ((nextScale - 1) * h) / 2);

          scale.value = nextScale;
          translateX.value = clampWorklet(rawTx, -maxTx, maxTx);
          translateY.value = clampWorklet(rawTy, -maxTy, maxTy);
        })
        .onFinalize(() => {
          'worklet';
          isPinching.value = false;
          const w = viewportWidth.value;
          const h = viewportHeight.value;
          if (scale.value <= 1.04) {
            scale.value = withTiming(MIN_MUSHAF_ZOOM, { duration: 180 });
            translateX.value = withTiming(0, { duration: 180 });
            translateY.value = withTiming(0, { duration: 180 });
            savedScale.value = MIN_MUSHAF_ZOOM;
            savedTranslateX.value = 0;
            savedTranslateY.value = 0;
            if (zoomedFlag.value) {
              zoomedFlag.value = false;
              runOnJS(syncZoomedState)(false);
            }
            return;
          }

          const finalScale = clampWorklet(scale.value, MIN_MUSHAF_ZOOM, MAX_MUSHAF_ZOOM);
          const maxTx = Math.max(0, ((finalScale - 1) * w) / 2);
          const maxTy = Math.max(0, ((finalScale - 1) * h) / 2);
          const finalTx = clampWorklet(translateX.value, -maxTx, maxTx);
          const finalTy = clampWorklet(translateY.value, -maxTy, maxTy);

          if (scale.value !== finalScale) {
            scale.value = withTiming(finalScale, { duration: 160 });
          }
          if (translateX.value !== finalTx) {
            translateX.value = withTiming(finalTx, { duration: 160 });
          }
          if (translateY.value !== finalTy) {
            translateY.value = withTiming(finalTy, { duration: 160 });
          }
          savedScale.value = finalScale;
          savedTranslateX.value = finalTx;
          savedTranslateY.value = finalTy;
          if (!zoomedFlag.value) {
            zoomedFlag.value = true;
            runOnJS(syncZoomedState)(true);
          }
        }),
    [
      scale,
      savedScale,
      translateX,
      translateY,
      savedTranslateX,
      savedTranslateY,
      pinchFocalX,
      pinchFocalY,
      viewportWidth,
      viewportHeight,
      isPinching,
      zoomedFlag,
      syncZoomedState,
    ],
  );

  const zoomPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(isZoomed)
        .maxPointers(1)
        .minDistance(8)
        .onBegin(() => {
          'worklet';
          cancelAnimation(translateX);
          cancelAnimation(translateY);
        })
        .onStart(() => {
          'worklet';
          panStartX.value = translateX.value;
          panStartY.value = translateY.value;
        })
        .onUpdate((e) => {
          'worklet';
          if (isPinching.value || scale.value <= 1.01) return;
          const maxTx = Math.max(0, ((scale.value - 1) * viewportWidth.value) / 2);
          const maxTy = Math.max(0, ((scale.value - 1) * viewportHeight.value) / 2);
          translateX.value = clampWorklet(panStartX.value + e.translationX, -maxTx, maxTx);
          translateY.value = clampWorklet(panStartY.value + e.translationY, -maxTy, maxTy);
        })
        .onEnd((e, success) => {
          'worklet';
          if (!success || isPinching.value || scale.value <= 1.01) return;
          const maxTx = Math.max(0, ((scale.value - 1) * viewportWidth.value) / 2);
          const maxTy = Math.max(0, ((scale.value - 1) * viewportHeight.value) / 2);
          if (maxTx > 1) {
            translateX.value = withDecay({
              velocity: e.velocityX,
              clamp: [-maxTx, maxTx],
              deceleration: 0.994,
            });
          }
          if (maxTy > 1) {
            translateY.value = withDecay({
              velocity: e.velocityY,
              clamp: [-maxTy, maxTy],
              deceleration: 0.994,
            });
          }
        }),
    [
      isZoomed,
      isPinching,
      scale,
      translateX,
      translateY,
      panStartX,
      panStartY,
      viewportWidth,
      viewportHeight,
    ],
  );

  const doubleTapGesture = useMemo(
    () =>
      Gesture.Tap()
        .enabled(isZoomed)
        .numberOfTaps(2)
        .maxDelay(260)
        .maxDistance(20)
        .onEnd((_e, success) => {
          'worklet';
          if (!success || scale.value <= 1.01) return;
          cancelAnimation(scale);
          cancelAnimation(translateX);
          cancelAnimation(translateY);
          scale.value = withTiming(MIN_MUSHAF_ZOOM, { duration: 200 });
          translateX.value = withTiming(0, { duration: 200 });
          translateY.value = withTiming(0, { duration: 200 });
          savedScale.value = MIN_MUSHAF_ZOOM;
          savedTranslateX.value = 0;
          savedTranslateY.value = 0;
          zoomedFlag.value = false;
          runOnJS(handleDoubleTapResetJS)();
        }),
    [
      isZoomed,
      scale,
      translateX,
      translateY,
      savedScale,
      savedTranslateX,
      savedTranslateY,
      zoomedFlag,
      handleDoubleTapResetJS,
    ],
  );

  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isZoomed && !useVirtualSurahMushaf && !useVirtualSurahCards)
        .maxPointers(1)
        .activeOffsetX([-26, 26])
        .failOffsetY([-18, 18])
        .onUpdate((e) => {
          'worklet';
          if (isPinching.value || scale.value > 1.02) return;
          slideOffsetX.value = Math.max(-64, Math.min(64, e.translationX * 0.35));
        })
        .onEnd((e, success) => {
          'worklet';
          slideOffsetX.value = withTiming(0, { duration: 150 });
          if (!success || isPinching.value || scale.value > 1.02) return;
          if (e.translationX > 48 || e.velocityX > 480) runOnJS(stepSection)(1);
          else if (e.translationX < -48 || e.velocityX < -480) runOnJS(stepSection)(-1);
        })
        .onFinalize(() => {
          'worklet';
          slideOffsetX.value = withTiming(0, { duration: 150 });
        }),
    [
      isZoomed,
      useVirtualSurahMushaf,
      useVirtualSurahCards,
      isPinching,
      scale,
      slideOffsetX,
      stepSection,
    ],
  );

  const mushafViewportGesture = useMemo(
    () => Gesture.Simultaneous(pinchGesture, zoomPanGesture, doubleTapGesture, swipeGesture),
    [pinchGesture, zoomPanGesture, doubleTapGesture, swipeGesture],
  );

  const renderSurahMushafGroup = useCallback(
    ({ item }: { item: SurahPageGroup }) => (
      <Pressable onPress={handlePageBackgroundTap}>
        <MemoSurahMushafPageCard
          group={item}
          effectiveSize={liveFontSize}
          frameBg={pageColors.bg}
          paperSurface={pageColors.surfaceBg}
          inkColor={effectiveInkColor}
          mutedInk={pageColors.mutedTextColor}
          borderCol={pageColors.borderColor}
          accentGold={pageColors.ayahNumberColor}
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
      </Pressable>
    ),
    [
      handlePageBackgroundTap,
      liveFontSize,
      pageColors,
      effectiveInkColor,
      isNight,
      thematicColoringEnabled,
      tajweedEnabled,
      tajweedPalette,
      tajweedUnderlines,
      skiaFontMgr,
      focusedTarget,
      selectedAyah,
      playingAyah,
      handleSelectAyah,
      handleTapAyahHit,
    ],
  );

  const renderVirtualCardItem = useCallback(
    ({ item }: { item: QuranAyahRecord }) => {
      const ayahKey = `${item.surah}:${item.ayah}`;
      const isHighlighted =
        ayahKey === focusedKey || ayahKey === selectedKey || ayahKey === playingKey;
      return (
        <Pressable onPress={handlePageBackgroundTap} className="pb-2.5">
          <MemoAyahCardItem
            ayah={item}
            isCompact={viewMode === 'compact_flow'}
            isHighlighted={isHighlighted}
            isHifzMasked={isHifzMasked}
            isRevealed={Boolean(revealedHifzKeys[ayahKey])}
            hifzMaskMode={hifzMaskMode}
            fontSize={liveFontSize}
            inkColor={isHighlighted ? pageColors.activeTextColor : effectiveInkColor}
            mutedInk={isHighlighted ? pageColors.activeMutedInk : pageColors.surfaceMutedInk}
            paperSurface={isHighlighted ? pageColors.activeCardSurface : pageColors.surfaceBg}
            borderCol={isHighlighted ? pageColors.borderColor : pageColors.surfaceBorderColor}
            accentSage={pageColors.accentSageColor}
            accentGold={isHighlighted ? pageColors.activeTextColor : pageColors.ayahNumberColor}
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
        </Pressable>
      );
    },
    [
      focusedKey,
      selectedKey,
      playingKey,
      handlePageBackgroundTap,
      viewMode,
      isHifzMasked,
      revealedHifzKeys,
      hifzMaskMode,
      liveFontSize,
      pageColors,
      effectiveInkColor,
      thematicColoringEnabled,
      tajweedEnabled,
      tajweedPalette,
      tajweedUnderlines,
      isNight,
      skiaFontMgr,
      handleCardPress,
      handleCardTajweedHit,
      handleOpenTafsir,
    ],
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: paperBg }}
      edges={immersiveHidden ? ['left', 'right'] : ['top', 'bottom', 'left', 'right']}
    >
      <StatusBar hidden={immersiveHidden} style={barColors.isDark ? 'light' : 'dark'} animated />

      {!immersiveHidden ? (
        <View
          style={{
            borderBottomColor: borderCol,
            backgroundColor: paperBg,
          }}
          className="px-3 py-1.5 border-b"
        >
          <View
            style={{
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
              flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
            }}
            className="items-center justify-between gap-2"
          >
            <Pressable
              onPress={handleBackPress}
              accessibilityRole="button"
              accessibilityLabel="الرجوع"
              style={{ backgroundColor: paperSurface, borderColor: borderCol }}
              className="w-9 h-9 rounded-full border items-center justify-center"
            >
              <ArrowRight size={17} color={inkColor} />
            </Pressable>

            <Pressable
              onPress={() => {
                setNavigatorTab('surahs');
                setNavigatorOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="اختيار السورة أو الصفحة من الفهرس"
              style={{ backgroundColor: paperSurface, borderColor: borderCol }}
              className="flex-1 rounded-2xl border px-3 py-1 items-center justify-center"
            >
              <Text numberOfLines={1} style={{ color: inkColor }} className="text-xs font-black">
                {headerSurah.name}
              </Text>
              <Text numberOfLines={1} style={{ color: mutedInk }} className="text-[10px]">
                {isolateSurah
                  ? `سورة مستقلة • ${headerSurah.ayahCount} آية`
                  : `صفحة ${currentPage} / 604 • الجزء ${firstAyah?.juz ?? 1}`}
              </Text>
            </Pressable>

            <View
              style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }}
              className="items-center gap-1.5"
            >
              <Pressable
                onPress={() => toggleImmersiveSmooth(true)}
                accessibilityRole="button"
                accessibilityLabel="تفعيل وضع القراءة الصافية"
                style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                className="w-9 h-9 rounded-full border items-center justify-center"
              >
                <EyeOff size={16} color={mutedInk} />
              </Pressable>

              <Pressable
                onPress={() => setOptionsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="إعدادات المصحف الموحدة"
                style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                className="w-9 h-9 rounded-full border items-center justify-center"
              >
                <Menu size={17} color={inkColor} />
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <>
          <View
            style={{ position: 'absolute', top: Math.max(8, insets.top + 4), left: 10, zIndex: 40 }}
            className="flex-row items-center gap-1.5"
          >
            <Pressable
              onPress={() => toggleImmersiveSmooth(false)}
              accessibilityRole="button"
              accessibilityLabel="إظهار أشرطة المصحف"
              style={{ backgroundColor: paperSurface, borderColor: borderCol, opacity: 0.94 }}
              className="rounded-full border px-3 py-1 flex-row items-center gap-1"
            >
              <Eye size={13} color={accentSage} />
              <Text style={{ color: mutedInk }} className="text-[10px] font-bold">
                إظهار • ص {currentPage}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setOptionsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="إعدادات المصحف"
              style={{ backgroundColor: paperSurface, borderColor: borderCol, opacity: 0.94 }}
              className="w-7 h-7 rounded-full border items-center justify-center"
            >
              <Settings2 size={13} color={accentGold} />
            </Pressable>
          </View>

          <ImmersiveQuickDockBar
            insetsBottom={insets.bottom}
            paperBg={paperBg}
            paperSurface={paperSurface}
            borderCol={borderCol}
            inkColor={inkColor}
            mutedInk={mutedInk}
            accentSage={accentSage}
            accentGold={accentGold}
            onSageText={onSageText}
            onGoldText={onGoldText}
            isNight={isNight}
            liveFontSize={liveFontSize}
            isAudioPlaying={isAudioPlaying}
            isAudioActive={isAudioActive}
            activeReciterLabel={activeReciterMeta.label}
            isWirdDoneToday={isWirdDoneToday}
            isHifzMasked={isHifzMasked}
            isBookmarked={isBookmarked}
            immersiveShowAudio={immersiveShowAudio}
            immersiveShowZoom={immersiveShowZoom}
            immersiveShowPageNav={immersiveShowPageNav}
            onStepAyah={(delta) => {
              void handleImmersiveStepAyah(delta);
            }}
            onPlayPause={handleImmersivePlayPause}
            onChangeFontSize={handleFontSizeInstant}
            onOpenThemes={() => setIsThemePickerOpen(true)}
            onOpenReciter={() => setImmersiveReciterOpen(true)}
            onOpenTafsir={handleImmersiveOpenTafsir}
            onCycleHifzMask={handleCycleHifzMask}
            onToggleBookmark={() => {
              triggerSelectionHapticFast();
              toggleBookmarkPage(currentPage);
            }}
            onMarkWirdDone={handleMarkWirdDone}
            onOpenSurahs={() => {
              setNavigatorTab('surahs');
              setNavigatorOpen(true);
            }}
            onToggleNightCream={handleToggleNightCream}
            onStepPage={stepSection}
          />
        </>
      )}

      {!immersiveHidden ? (
        <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          {wirdBounds ? (
            <View
              style={{
                backgroundColor:
                  currentPage >= wirdBounds.max || wirdDoneToast ? accentSage : paperSurface,
                borderColor: accentGold,
              }}
              className="mx-3.5 mt-1.5 rounded-2xl border px-3.5 py-1.5 flex-row-reverse items-center justify-between gap-2"
            >
              <Text
                style={{
                  color:
                    currentPage >= wirdBounds.max || wirdDoneToast ? onSageText : inkColor,
                }}
                className="text-[11px] font-bold flex-1 text-right"
              >
                {currentPage >= wirdBounds.max || wirdDoneToast
                  ? `ما شاء الله! أتممت وردك (ص ${wirdBounds.min}–${wirdBounds.max}) ✓`
                  : `وضع الورد اليومي فقط: ص ${wirdBounds.min} – ص ${wirdBounds.max}`}
              </Text>
              <Pressable
                onPress={handleBackPress}
                style={{ backgroundColor: accentGold }}
                className="rounded-xl px-2.5 py-1"
              >
                <Text style={{ color: onGoldText }} className="text-[10px] font-black">
                  عودة للرئيسية
                </Text>
              </Pressable>
            </View>
          ) : null}

          {quranReturnContext ? (
            <Pressable
              onPress={() => {
                const ctx = quranReturnContext;
                setQuranReturnContext(null);
                if (ctx.useRouterBack && router.canGoBack()) router.back();
                else router.replace(ctx.sourceRoute as never);
              }}
              style={{ backgroundColor: accentGold }}
              className="mx-3.5 mt-1.5 rounded-2xl px-3.5 py-1.5 flex-row items-center justify-between"
            >
              <ArrowRight size={14} color={onGoldText} />
              <Text style={{ color: onGoldText }} className="text-xs font-bold">
                استئناف القراءة من: {quranReturnContext.titleAr}
              </Text>
            </Pressable>
          ) : null}

          {showReturnToPlayingBtn && playingAyah ? (
            <Pressable
              onPress={handleJumpToPlayingAyah}
              style={{ backgroundColor: accentSage }}
              className="mx-3.5 mt-1.5 rounded-2xl px-3.5 py-1.5 flex-row items-center justify-between"
            >
              <Navigation size={14} color={onSageText} />
              <Text style={{ color: onSageText }} className="text-xs font-bold">
                استئناف التلاوة من: {getSurahMeta(playingAyah.surah).name} • آية{' '}
                {playingAyah.ayah} (ص {playingAyah.page})
              </Text>
            </Pressable>
          ) : null}

          {isHifzMasked ? (
            <View
              style={{ backgroundColor: paperSurface, borderColor: accentSage }}
              className="mx-3.5 mt-1.5 rounded-2xl border px-3 py-1.5 flex-row items-center justify-between gap-2"
            >
              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={() => setHifzMaskMode('off')}
                  className={`w-6 h-6 rounded-full items-center justify-center ${isNight ? 'bg-white/10' : 'bg-black/10'}`}
                >
                  <X size={12} color={inkColor} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    const allRevealed = pageAyahs.every(
                      (a) => revealedHifzKeys[`${a.surah}:${a.ayah}`],
                    );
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
                  <Text style={{ color: onSageText }} className="text-[10px] font-bold">
                    {pageAyahs.every((a) => revealedHifzKeys[`${a.surah}:${a.ayah}`])
                      ? 'إخفاء الكل'
                      : 'كشف الكل'}
                  </Text>
                </Pressable>
              </View>
              <Text style={{ color: accentSage }} className="flex-1 text-[11px] font-bold text-right">
                وضع التسميع ({hifzMaskMode === 'first_word' ? 'تلميح أول كلمتين' : 'إخفاء كامل'}) • المس أي آية لكشفها
              </Text>
            </View>
          ) : null}

          {focusedAyahRecord ? (
            <View
              style={{ backgroundColor: paperSurface, borderColor: accentGold }}
              className="mx-3.5 mt-1.5 rounded-2xl border px-3 py-1.5 flex-row items-center justify-between gap-2"
            >
              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={() => setFocusedTarget(null)}
                  className={`w-6 h-6 rounded-full items-center justify-center ${isNight ? 'bg-white/10' : 'bg-black/10'}`}
                >
                  <X size={12} color={inkColor} />
                </Pressable>
                <Pressable
                  onPress={() => handleOpenTafsir(focusedAyahRecord)}
                  style={{ backgroundColor: accentGold }}
                  className="rounded-xl px-2.5 py-1"
                >
                  <Text style={{ color: onGoldText }} className="text-[10px] font-bold">
                    التفسير
                  </Text>
                </Pressable>
              </View>
              <Text style={{ color: accentGold }} className="flex-1 text-[11px] font-bold text-right">
                تم الانتقال: {getSurahMeta(focusedAyahRecord.surah).name} • آية{' '}
                {focusedAyahRecord.ayah}
              </Text>
            </View>
          ) : null}

          {showTajweedNoticeBanner ? (
            <Pressable
              onPress={() => setShowTajweedNoticeBanner(false)}
              style={{ backgroundColor: paperSurface, borderColor: accentSage }}
              className="mx-3.5 mt-1.5 rounded-2xl border p-2.5"
            >
              <Text style={{ color: inkColor }} className="text-[11px] text-right leading-5 font-semibold">
                تنبيه تربوي: التلوين التجويدي يعين المبتدئ على الأداء، ويُفضّل إطفاؤه لطلاب التحفيظ كي يعتاد الذهن استنباط الحكم من الحرف. (اضغط للإخفاء)
              </Text>
            </Pressable>
          ) : null}

          {wirdDoneToast ? (
            <Pressable
              onPress={() => setWirdDoneToast(false)}
              style={{ backgroundColor: paperSurface, borderColor: accentSage }}
              className="mx-3.5 mt-1.5 rounded-2xl border px-3.5 py-1.5"
            >
              <Text style={{ color: accentSage }} className="text-[11px] font-bold text-right">
                ما شاء الله! اكتمل وردك اليومي وتمت مزامنته مع «نفسي» ✓
              </Text>
            </Pressable>
          ) : null}

          {isThematicToolbarVisible ? (
            <View className="mx-3.5 mt-1.5 gap-1.5">
              {!hasSeenThematicNotice ? (
                <View
                  style={{ backgroundColor: paperSurface, borderColor: accentGold }}
                  className="rounded-2xl border px-3 py-2 flex-row-reverse items-center justify-between gap-2"
                >
                  <Text style={{ color: inkColor }} className="flex-1 text-[10px] text-right leading-4">
                    التلوين الموضوعي يميّز مقاصد الآيات؛ اضغط على أي آية لتفسيرها أو على علامة «؟» لشرح الألوان.
                  </Text>
                  <Pressable
                    onPress={acknowledgeThematicNotice}
                    style={{ backgroundColor: accentGold }}
                    className="rounded-xl px-2.5 py-1"
                  >
                    <Text style={{ color: onGoldText }} className="text-[10px] font-black">
                      فهمت ✓
                    </Text>
                  </Pressable>
                </View>
              ) : null}
              <View className="flex-row-reverse items-center gap-1.5">
                {(
                  [
                    { id: 'general_axes', label: 'المحاور العامة' },
                    { id: 'aysar_tafasir', label: 'أيسر التفاسير' },
                    { id: 'thematic_mushaf', label: 'المصحف الموضوعي' },
                  ] as const
                ).map((sc) => (
                  <Pressable
                    key={sc.id}
                    onPress={() => setThematicScheme(sc.id)}
                    style={{
                      backgroundColor: thematicScheme === sc.id ? accentGold : paperSurface,
                      borderColor: thematicScheme === sc.id ? accentGold : borderCol,
                    }}
                    className="flex-1 rounded-xl border py-1.5 items-center"
                  >
                    <Text
                      style={{ color: thematicScheme === sc.id ? onGoldText : inkColor }}
                      className="text-[10px] font-bold"
                    >
                      {sc.label}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => setMushafHelpOpen(true)}
                  style={{ backgroundColor: paperSurface, borderColor: accentGold }}
                  className="w-8 h-8 rounded-xl border items-center justify-center"
                >
                  <HelpCircle size={14} color={accentGold} />
                </Pressable>
                <Pressable
                  onPress={() => setThematicPanelOpen(false)}
                  style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                  className="w-8 h-8 rounded-xl border items-center justify-center"
                >
                  <X size={13} color={mutedInk} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <GestureDetector gesture={mushafViewportGesture}>
        <View
          style={{ flex: 1, overflow: 'hidden' }}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            viewportWidth.value = width;
            viewportHeight.value = height;
          }}
        >
          <Animated.View style={[{ flex: 1, width: '100%' }, zoomAnimatedStyle]}>
            {useVirtualSurahMushaf ? (
              <View
                style={{ width: '100%', maxWidth: 740, alignSelf: 'center' }}
                className="flex-1 px-3 pt-1.5"
              >
                <FlashList
                  scrollEnabled={!isZoomed}
                  data={surahPageGroups}
                  keyExtractor={(g) => `pg-${g.page}`}
                  getItemType={() => 'surah_page'}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingTop: immersiveHidden ? Math.max(8, insets.top + 2) : 0,
                    paddingBottom: immersiveHidden ? Math.max(72, insets.bottom + 66) : 20,
                  }}
                  renderItem={renderSurahMushafGroup}
                />
              </View>
            ) : useVirtualSurahCards ? (
              <View
                style={{ width: '100%', maxWidth: 740, alignSelf: 'center' }}
                className="flex-1 px-3 pt-1.5"
              >
                <FlashList
                  scrollEnabled={!isZoomed}
                  data={pageAyahs}
                  keyExtractor={(a) => `${a.surah}:${a.ayah}`}
                  getItemType={() => 'ayah_card'}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingTop: immersiveHidden ? Math.max(8, insets.top + 2) : 0,
                    paddingBottom: immersiveHidden ? Math.max(72, insets.bottom + 66) : 20,
                  }}
                  renderItem={renderVirtualCardItem}
                />
              </View>
            ) : (
              <Animated.View style={[{ flex: 1 }, pageSlideStyle]}>
                <ScrollView
                  ref={scrollRef}
                  scrollEnabled={!isZoomed}
                  removeClippedSubviews={Platform.OS === 'android' && sections.length > 1}
                  contentContainerStyle={
                    immersiveHidden
                      ? {
                          flexGrow: 1,
                          paddingHorizontal: 6,
                          paddingTop: Math.max(8, insets.top + 2),
                          paddingBottom: Math.max(72, insets.bottom + 66),
                        }
                      : { flexGrow: 1, paddingHorizontal: 6, paddingTop: 4, paddingBottom: 6 }
                  }
                  showsVerticalScrollIndicator={false}
                >
                  <Pressable
                    onPress={handlePageBackgroundTap}
                    style={{
                      flexGrow: 1,
                      width: '100%',
                      maxWidth: 720,
                      alignSelf: 'center',
                      justifyContent: isOpeningFullFrame ? 'center' : 'space-between',
                      borderColor: pageColors.borderColor,
                      backgroundColor: pageColors.bg,
                    }}
                    className={
                      isOpeningFullFrame
                        ? 'rounded-3xl border-2 px-3 py-3'
                        : 'rounded-3xl border px-2.5 py-2'
                    }
                  >
                    <View>
                      {sections.map((section) => (
                        <MushafSectionBlock
                          key={`sec-${section.surah}`}
                          section={section}
                          isOpeningFullFrame={isOpeningFullFrame}
                          immersiveHidden={immersiveHidden}
                          fontSize={liveFontSize}
                          lineMult={lineMult}
                          viewMode={viewMode}
                          isHifzMasked={isHifzMasked}
                          hifzMaskMode={hifzMaskMode}
                          revealedHifzKeys={revealedHifzKeys}
                          tajweedEnabled={tajweedEnabled}
                          tajweedPalette={tajweedPalette}
                          tajweedUnderlines={tajweedUnderlines}
                          thematicColoringEnabled={thematicColoringEnabled}
                          thematicScheme={thematicScheme}
                          thematicIntensity={thematicIntensity}
                          quranThemeRanges={quranThemeRanges}
                          isNight={isNight}
                          paperBg={pageColors.bg}
                          paperSurface={pageColors.surfaceBg}
                          effectiveInkColor={effectiveInkColor}
                          mutedInk={pageColors.mutedTextColor}
                          borderCol={pageColors.surfaceBorderColor}
                          accentSage={pageColors.accentSageColor}
                          accentGold={pageColors.accentGoldColor}
                          activeTextColor={pageColors.activeTextColor}
                          activeBg={pageColors.activeBg}
                          activeCardSurface={pageColors.activeCardSurface}
                          activeMutedInk={pageColors.activeMutedInk}
                          ayahNumberColor={pageColors.ayahNumberColor}
                          pageBorderColor={pageColors.borderColor}
                          surfaceInkColor={pageColors.surfaceInkColor}
                          surfaceMutedInk={pageColors.surfaceMutedInk}
                          skiaFontMgr={skiaFontMgr}
                          focusedKey={focusedKey}
                          selectedKey={selectedKey}
                          playingKey={playingKey}
                          onSectionLayoutY={handleSectionLayoutY}
                          onSelectAyah={handleSelectAyah}
                          onTapAyahHit={handleTapAyahHit}
                          onCardPress={handleCardPress}
                          onCardTajweedHit={handleCardTajweedHit}
                          onOpenTafsir={handleOpenTafsir}
                          onAyahLayoutY={handleAyahLayoutY}
                        />
                      ))}
                    </View>

                    {hasSajdahOnPage ? (
                      <Pressable
                        onPress={() => {
                          markAyahInteraction();
                          const sAyah = pageAyahs.find((a) => a.sajda);
                          if (sAyah) setSelectedAyah(sAyah);
                        }}
                        style={{
                          backgroundColor: pageColors.surfaceBg,
                          borderColor: pageColors.borderColor,
                        }}
                        className="rounded-xl border px-3 py-1.5 mt-1 flex-row items-center justify-end gap-2"
                      >
                        <Text
                          style={{ color: pageColors.ayahNumberColor }}
                          className="text-[11px] font-bold text-right"
                        >
                          تحتوي هذه الصفحة على موضع سجدة تلاوة (اضغط لعرض الآية)
                        </Text>
                        <Text style={{ color: pageColors.ayahNumberColor }} className="text-sm">
                          ۩
                        </Text>
                      </Pressable>
                    ) : null}
                  </Pressable>
                </ScrollView>
              </Animated.View>
            )}
          </Animated.View>
        </View>
      </GestureDetector>

      {inlineTajweedTip ? (
        <View
          style={{
            backgroundColor: paperSurface,
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            borderColor: ensureReadableColor(
              getTajweedRuleColor(inlineTajweedTip.span.rule, tajweedPalette, isNight),
              paperSurface,
              3.5,
              '#FDE68A',
              '#6B4408',
            ),
          }}
          className="mx-3 mb-2 rounded-2xl border p-3"
        >
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-1.5">
              <Pressable
                onPress={() => setInlineTajweedTip(null)}
                className={`w-6 h-6 rounded-full items-center justify-center ${isNight ? 'bg-white/10' : 'bg-black/10'}`}
              >
                <X size={12} color={inkColor} />
              </Pressable>
              <Pressable
                onPress={() => {
                  setSelectedTajweedSpan(inlineTajweedTip.span);
                  setSelectedAyah(inlineTajweedTip.ayah);
                  setInlineTajweedTip(null);
                }}
                style={{ backgroundColor: accentSage }}
                className="rounded-xl px-2.5 py-1"
              >
                <Text style={{ color: onSageText }} className="text-[10px] font-bold">
                  تفسير الآية
                </Text>
              </Pressable>
            </View>
            <Text
              style={{
                color: ensureReadableColor(
                  getTajweedRuleColor(inlineTajweedTip.span.rule, tajweedPalette, isNight),
                  paperSurface,
                  4.5,
                  '#FDE68A',
                  '#1E293B',
                ),
              }}
              className="text-xs font-bold"
            >
              «{inlineTajweedTip.span.wordText}» —{' '}
              {getTajweedRuleMeta(inlineTajweedTip.span.rule).titleAr} (
              {getTajweedRuleMeta(inlineTajweedTip.span.rule).countsAr})
            </Text>
          </View>
          <Text style={{ color: mutedInk }} className="text-[11px] text-right leading-5">
            {getTajweedRuleMeta(inlineTajweedTip.span.rule).reasonAr}
          </Text>
        </View>
      ) : null}

      {!immersiveHidden && (!hidePlayerBar || !hideBottomNav) ? (
        <View
          style={{ borderTopColor: borderCol, backgroundColor: paperBg }}
          className="border-t px-3 pt-1.5 pb-1.5"
        >
          <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }} className="gap-1.5">
            {!hidePlayerBar ? (
              <MemoQuranPagePlayerBar
                ayahs={pageAyahs}
                selectedAyah={selectedAyah ?? focusedAyahRecord}
                paperSurface={paperSurface}
                inkColor={inkColor}
                mutedInk={mutedInk}
                accentSage={accentSage}
                accentGold={accentGold}
              />
            ) : null}

            {!hideBottomNav ? (
              <View className="gap-1.5">
                {/* الصف الأول: تكبير وتصغير الخط + الأنماط والألوان + توثيق الورد اليومي */}
                <View
                  style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }}
                  className="items-center justify-between gap-1.5"
                >
                  <View
                    style={{ borderColor: borderCol, backgroundColor: paperSurface }}
                    className="flex-row items-center rounded-xl border h-8 px-1.5 gap-1.5"
                  >
                    <Pressable
                      onPress={() => handleFontSizeInstant(liveFontSize + 2)}
                      accessibilityRole="button"
                      accessibilityLabel="تكبير الخط"
                      className="px-1.5 py-0.5"
                    >
                      <Text style={{ color: inkColor }} className="text-xs font-black">
                        +
                      </Text>
                    </Pressable>
                    <Text
                      style={{ color: accentGold }}
                      className="text-[11px] font-black min-w-[20px] text-center"
                    >
                      {liveFontSize}
                    </Text>
                    <Pressable
                      onPress={() => handleFontSizeInstant(liveFontSize - 2)}
                      accessibilityRole="button"
                      accessibilityLabel="تصغير الخط"
                      className="px-1.5 py-0.5"
                    >
                      <Text style={{ color: inkColor }} className="text-xs font-black">
                        −
                      </Text>
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => setIsThemePickerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="أنماط وألوان المصحف"
                    style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                    className="h-8 flex-row-reverse items-center gap-1 rounded-xl border px-2.5"
                  >
                    {isNight ? (
                      <Sun size={13} color={accentGold} />
                    ) : (
                      <Moon size={13} color={accentGold} />
                    )}
                    <Text style={{ color: inkColor }} className="text-[11px] font-bold">
                      الأنماط
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleMarkWirdDone}
                    accessibilityRole="button"
                    accessibilityLabel="وثق وردك اليومي"
                    style={{
                      backgroundColor: isWirdDoneToday ? wirdDoneTintBg : accentSage,
                      borderColor: isWirdDoneToday ? accentSage : 'transparent',
                    }}
                    className="flex-1 h-8 flex-row-reverse items-center justify-center gap-1 rounded-xl border px-2"
                  >
                    <CheckCircle2
                      size={13}
                      color={isWirdDoneToday ? wirdDoneTextColor : onSageText}
                    />
                    <Text
                      numberOfLines={1}
                      style={{ color: isWirdDoneToday ? wirdDoneTextColor : onSageText }}
                      className="text-[11px] font-bold"
                    >
                      {isWirdDoneToday ? 'تم توثيق وردك ✓' : 'وثّق وردك اليومي'}
                    </Text>
                  </Pressable>
                </View>

                {/* الصف الثاني: التنقل بين الصفحات (السابقة / مؤشر الصفحة / التالية) */}
                <View
                  style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }}
                  className="items-center justify-between gap-2"
                >
                  <Pressable
                    onPress={() => stepSection(-1)}
                    style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                    className="flex-row items-center gap-1 rounded-xl border px-3 py-1.5"
                  >
                    <ChevronRight size={15} color={inkColor} />
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      السابقة
                    </Text>
                  </Pressable>

                  <View
                    style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                    className="flex-1 rounded-xl border py-1.5 px-2 items-center justify-center"
                  >
                    <Text numberOfLines={1} style={{ color: mutedInk }} className="text-[11px] font-bold">
                      {isolateSurah ? headerSurah.name : `صفحة ${currentPage} / 604`}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => stepSection(1)}
                    style={{ backgroundColor: paperSurface, borderColor: borderCol }}
                    className="flex-row items-center gap-1 rounded-xl border px-3 py-1.5"
                  >
                    <Text style={{ color: inkColor }} className="text-xs font-bold">
                      التالية
                    </Text>
                    <ChevronLeft size={15} color={inkColor} />
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      <ReciterPickerModal
        visible={immersiveReciterOpen}
        activeReciterId={activeReciterMeta.id}
        paperSurface={paperSurface}
        borderCol={borderCol}
        inkColor={inkColor}
        mutedInk={mutedInk}
        accentSage={accentSage}
        onSageText={onSageText}
        onSelectReciter={handleSelectReciterInstant}
        onClose={() => setImmersiveReciterOpen(false)}
      />

      <TafsirBottomSheet
        visible={Boolean(selectedAyah)}
        ayah={selectedAyah}
        isPageBookmarked={isBookmarked}
        initialTajweedSpan={selectedTajweedSpan}
        skiaFontMgr={skiaFontMgr}
        onToggleBookmark={() => toggleBookmarkPage(currentPage)}
        onStepAyah={(dir) => {
          void handleStepAyah(dir);
        }}
        onClose={() => {
          setSelectedAyah(null);
          setSelectedTajweedSpan(null);
        }}
      />

      <QuranNavigatorModal
        visible={navigatorOpen}
        currentPage={currentPage}
        bookmarks={bookmarks}
        initialTab={navigatorTab}
        onJumpToTarget={handleJumpToTarget}
        onClose={() => setNavigatorOpen(false)}
      />

      {guideOpen ? <TajweedGuideModal visible onClose={() => setGuideOpen(false)} /> : null}

      <QuranOptionsModal
        visible={optionsOpen}
        paperBg={paperBg}
        paperSurface={paperSurface}
        inkColor={inkColor}
        mutedInk={mutedInk}
        borderCol={borderCol}
        accentSage={accentSage}
        accentGold={accentGold}
        fontSize={liveFontSize}
        onChangeFontSize={handleFontSizeInstant}
        tajweedEnabled={tajweedEnabled}
        onToggleTajweed={handleToggleTajweed}
        thematicEnabled={thematicColoringEnabled}
        onToggleThematic={handleToggleThematicFromOptions}
        thematicScheme={thematicScheme}
        onSelectThematicScheme={handleSelectThematicSchemeFromOptions}
        thematicIntensity={thematicIntensity}
        onSelectThematicIntensity={handleSelectThematicIntensityFromOptions}
        isHifzMasked={isHifzMasked}
        onCycleHifzMask={handleCycleHifzMask}
        isolateSurah={isolateSurah}
        onToggleIsolateSurah={() => setIsolateSurah((v) => !v)}
        viewModeLabel={VIEW_MODE_LABELS[viewMode]}
        onCycleViewMode={() => setViewMode(VIEW_MODE_CYCLE[viewMode])}
        tajweedPalette={tajweedPalette}
        onSelectTajweedPalette={setTajweedPalette}
        tajweedUnderlines={tajweedUnderlines}
        onToggleTajweedUnderlines={toggleTajweedUnderlines}
        customInkColor={customInkColor}
        onSelectCustomInkColor={setCustomInkColor}
        isPaperDark={isNight}
        onSelectMushafTheme={(t) => { setMushafTheme(t); setCustomInkColor('auto'); }}
        onOpenTajweedGuide={() => setGuideOpen(true)}
        onOpenThemes={() => setIsThemePickerOpen(true)}
        onOpenWirdPlanner={() => setWirdModalOpen(true)}
        onOpenTajweedJourney={() => router.push('/tajweed' as never)}
        hideQuickTools={hideQuickTools}
        onToggleHideQuickTools={toggleHideQuickTools}
        hidePlayerBar={hidePlayerBar}
        onToggleHidePlayerBar={toggleHidePlayerBar}
        hideBottomNav={hideBottomNav}
        onToggleHideBottomNav={toggleHideBottomNav}
        hideWaqfFooter={hideWaqfFooter}
        onToggleHideWaqfFooter={toggleHideWaqfFooter}
        immersiveShowZoom={immersiveShowZoom}
        onToggleImmersiveShowZoom={toggleImmersiveShowZoom}
        immersiveShowAudio={immersiveShowAudio}
        onToggleImmersiveShowAudio={toggleImmersiveShowAudio}
        immersiveShowPageNav={immersiveShowPageNav}
        onToggleImmersiveShowPageNav={toggleImmersiveShowPageNav}
        onSetAllBarsHidden={setAllReaderBarsHidden}
        onEnterImmersive={() => {
          setOptionsOpen(false);
          toggleImmersiveSmooth(true);
        }}
        sampleAyahText={pageAyahs[0]?.uthmaniText}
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
        onSelectTheme={(t) => { setMushafTheme(t); setCustomInkColor('auto'); }}
        onClose={() => setIsThemePickerOpen(false)}
      />

      <Modal
        visible={mushafHelpOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMushafHelpOpen(false)}
      >
        <Pressable
          onPress={() => setMushafHelpOpen(false)}
          className="flex-1 bg-black/60 justify-center items-center px-5"
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: paperSurface,
              borderColor: accentGold,
              width: '100%',
              maxWidth: 540,
              alignSelf: 'center',
            }}
            className="rounded-3xl border p-4 gap-2.5"
          >
            <View className="flex-row items-center justify-between">
              <Pressable onPress={() => setMushafHelpOpen(false)}>
                <X size={17} color={inkColor} />
              </Pressable>
              <Text style={{ color: inkColor }} className="text-sm font-black">
                دليل ألوان التلوين الموضوعي والتجويد
              </Text>
            </View>
            <View className="gap-1.5">
              {THEMATIC_SCHEME_GUIDE.map((g) => (
                <View
                  key={g.id}
                  style={{ backgroundColor: paperBg, borderColor: borderCol }}
                  className="rounded-xl border p-2.5 gap-0.5"
                >
                  <Text style={{ color: accentGold }} className="text-[11px] font-black text-right">
                    {g.titleAr}
                  </Text>
                  <Text style={{ color: mutedInk }} className="text-[10px] text-right leading-4">
                    {g.scopeAr}
                  </Text>
                </View>
              ))}
            </View>
            <View className="flex-row-reverse flex-wrap gap-1.5">
              {SIX_THEMATIC_AXES.map((cat) => {
                const meta = getQuranThemeMeta(cat, isNight);
                if (!meta) return null;
                return (
                  <View
                    key={cat}
                    style={{ backgroundColor: meta.bgSoft, borderColor: meta.color }}
                    className="rounded-lg border px-2 py-0.5"
                  >
                    <Text style={{ color: meta.color }} className="text-[10px] font-bold">
                      {meta.labelAr}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={{ color: mutedInk }} className="text-[11px] text-right leading-5">
              • تنبيه التجويد: التلوين يعين المبتدئ على الأداء، ويُفضّل إطفاؤه لطلاب التحفيظ كي يعتاد الذهن استنباط الحكم.
            </Text>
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
        borderCol={pageColors.borderColor}
      />
    </SafeAreaView>
  );
}

interface ImmersiveQuickDockBarProps {
  insetsBottom: number;
  paperBg: string;
  paperSurface: string;
  borderCol: string;
  inkColor: string;
  mutedInk: string;
  accentSage: string;
  accentGold: string;
  onSageText: string;
  onGoldText: string;
  isNight: boolean;
  liveFontSize: number;
  isAudioPlaying: boolean;
  isAudioActive: boolean;
  activeReciterLabel: string;
  isWirdDoneToday: boolean;
  isHifzMasked: boolean;
  isBookmarked: boolean;
  immersiveShowAudio: boolean;
  immersiveShowZoom: boolean;
  immersiveShowPageNav: boolean;
  onStepAyah: (delta: 1 | -1) => void;
  onPlayPause: () => void;
  onChangeFontSize: (next: number) => void;
  onOpenThemes: () => void;
  onOpenReciter: () => void;
  onOpenTafsir: () => void;
  onCycleHifzMask: () => void;
  onToggleBookmark: () => void;
  onMarkWirdDone: () => void;
  onOpenSurahs: () => void;
  onToggleNightCream: () => void;
  onStepPage: (delta: 1 | -1) => void;
}

function ImmersiveQuickDockBar({
  insetsBottom,
  paperBg,
  paperSurface,
  borderCol,
  inkColor,
  mutedInk,
  accentSage,
  accentGold,
  onSageText,
  onGoldText,
  isNight,
  liveFontSize,
  isAudioPlaying,
  isAudioActive,
  activeReciterLabel,
  isWirdDoneToday,
  isHifzMasked,
  isBookmarked,
  immersiveShowAudio,
  immersiveShowZoom,
  immersiveShowPageNav,
  onStepAyah,
  onPlayPause,
  onChangeFontSize,
  onOpenThemes,
  onOpenReciter,
  onOpenTafsir,
  onCycleHifzMask,
  onToggleBookmark,
  onMarkWirdDone,
  onOpenSurahs,
  onToggleNightCream,
  onStepPage,
}: ImmersiveQuickDockBarProps) {
  const [quickDockOpen, setQuickDockOpen] = useState(false);

  const dockWirdDoneBg = colorWithAlpha(accentSage, 0.16);
  const dockWirdDoneText = ensureReadableColor(
    accentSage,
    mixHexColors(paperSurface, accentSage, 0.16),
    4.5,
    '#86EFAC',
    '#164E35',
  );
  const dockBookmarkBg = colorWithAlpha(accentGold, 0.18);
  const dockBookmarkText = ensureReadableColor(
    accentGold,
    mixHexColors(paperSurface, accentGold, 0.18),
    4.5,
    '#FDE68A',
    '#6B4408',
  );

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: Math.max(10, insetsBottom + 6),
        left: 10,
        right: 10,
        zIndex: 40,
        alignItems: 'center',
      }}
    >
      {quickDockOpen ? (
        <View
          style={{
            backgroundColor: paperSurface,
            borderColor: borderCol,
            opacity: 0.98,
            width: '100%',
            maxWidth: 640,
          }}
          className="rounded-3xl border p-3 mb-2 gap-2.5"
        >
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => setQuickDockOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="إغلاق لوحة الاختصارات السريعة"
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="w-7 h-7 rounded-full border items-center justify-center"
            >
              <X size={13} color={inkColor} />
            </Pressable>
            <Text style={{ color: inkColor }} className="text-xs font-black">
              لوحة الاختصارات السريعة
            </Text>
          </View>

          <View className="flex-row-reverse flex-wrap gap-1.5">
            <Pressable
              onPress={() => {
                setQuickDockOpen(false);
                onOpenThemes();
              }}
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              {isNight ? (
                <Sun size={13} color={accentGold} />
              ) : (
                <Moon size={13} color={accentGold} />
              )}
              <Text style={{ color: inkColor }} className="text-[11px] font-bold">
                الأنماط والألوان
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setQuickDockOpen(false);
                onOpenReciter();
              }}
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <Volume2 size={13} color={accentGold} />
              <Text numberOfLines={1} style={{ color: inkColor }} className="text-[11px] font-bold">
                {activeReciterLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setQuickDockOpen(false);
                onOpenTafsir();
              }}
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <BookOpen size={13} color={accentGold} />
              <Text style={{ color: inkColor }} className="text-[11px] font-bold">
                التفسير
              </Text>
            </Pressable>

            <Pressable
              onPress={onCycleHifzMask}
              style={{
                backgroundColor: isHifzMasked ? accentSage : paperBg,
                borderColor: isHifzMasked ? accentSage : borderCol,
              }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <CheckCircle2 size={13} color={isHifzMasked ? onSageText : accentSage} />
              <Text
                style={{ color: isHifzMasked ? onSageText : inkColor }}
                className="text-[11px] font-bold"
              >
                {isHifzMasked ? 'التسميع الذكي ✓' : 'التسميع الذكي'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onToggleBookmark}
              style={{
                backgroundColor: isBookmarked ? dockBookmarkBg : paperBg,
                borderColor: isBookmarked ? accentGold : borderCol,
              }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <Bookmark size={13} color={isBookmarked ? dockBookmarkText : mutedInk} />
              <Text
                style={{ color: isBookmarked ? dockBookmarkText : inkColor }}
                className="text-[11px] font-bold"
              >
                {isBookmarked ? 'علامة ✓' : 'حفظ علامة'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onMarkWirdDone}
              style={{
                backgroundColor: isWirdDoneToday ? dockWirdDoneBg : paperBg,
                borderColor: isWirdDoneToday ? accentSage : borderCol,
              }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <CheckCircle2 size={13} color={isWirdDoneToday ? dockWirdDoneText : accentSage} />
              <Text
                style={{ color: isWirdDoneToday ? dockWirdDoneText : inkColor }}
                className="text-[11px] font-bold"
              >
                {isWirdDoneToday ? 'تم الورد ✓' : 'توثيق الورد'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setQuickDockOpen(false);
                onOpenSurahs();
              }}
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              <List size={13} color={accentSage} />
              <Text style={{ color: inkColor }} className="text-[11px] font-bold">
                فهرس السور
              </Text>
            </Pressable>

            <Pressable
              onPress={onToggleNightCream}
              style={{ backgroundColor: paperBg, borderColor: borderCol }}
              className="rounded-xl border px-3 py-2 flex-row-reverse items-center gap-1.5"
            >
              {isNight ? (
                <Sun size={13} color={accentGold} />
              ) : (
                <Moon size={13} color={accentGold} />
              )}
              <Text style={{ color: inkColor }} className="text-[11px] font-bold">
                {isNight ? 'كريمي' : 'ليلي'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View
        style={{
          backgroundColor: paperSurface,
          borderColor: borderCol,
          opacity: 0.96,
          maxWidth: '100%',
        }}
        className="rounded-2xl border py-1.5 px-2"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse',
            alignItems: 'center',
            gap: 6,
          }}
        >
          {immersiveShowAudio ? (
            <View
              style={{ flexDirection: I18nManager.isRTL ? 'row' : 'row-reverse' }}
              className="items-center gap-1"
            >
              <Pressable
                onPress={() => onStepAyah(-1)}
                accessibilityRole="button"
                accessibilityLabel="الآية السابقة"
                style={{ backgroundColor: paperBg, borderColor: borderCol }}
                className="w-8 h-8 rounded-xl border items-center justify-center"
              >
                <ChevronRight size={14} color={inkColor} />
              </Pressable>

              <Pressable
                onPress={onPlayPause}
                accessibilityRole="button"
                accessibilityLabel={isAudioPlaying ? 'إيقاف التلاوة مؤقتاً' : 'تشغيل التلاوة'}
                style={{
                  backgroundColor: isAudioPlaying || isAudioActive ? accentSage : paperBg,
                  borderColor: isAudioPlaying || isAudioActive ? accentSage : borderCol,
                }}
                className="h-8 rounded-xl border px-2.5 flex-row-reverse items-center gap-1"
              >
                {isAudioPlaying ? (
                  <Pause size={13} color={onSageText} />
                ) : (
                  <Play size={13} color={isAudioActive ? onSageText : accentSage} />
                )}
                <Text
                  style={{ color: isAudioPlaying || isAudioActive ? onSageText : inkColor }}
                  className="text-[10px] font-bold"
                >
                  {isAudioPlaying ? 'إيقاف' : 'تلاوة'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onStepAyah(1)}
                accessibilityRole="button"
                accessibilityLabel="الآية التالية"
                style={{ backgroundColor: paperBg, borderColor: borderCol }}
                className="w-8 h-8 rounded-xl border items-center justify-center"
              >
                <ChevronLeft size={14} color={inkColor} />
              </Pressable>
            </View>
          ) : null}

          {immersiveShowZoom ? (
            <View
              style={{ borderColor: borderCol, backgroundColor: paperBg }}
              className="flex-row items-center rounded-xl border h-8 px-1.5 gap-1.5"
            >
              <Pressable
                onPress={() => onChangeFontSize(liveFontSize + 2)}
                accessibilityRole="button"
                accessibilityLabel="تكبير الخط"
                className="px-1.5"
              >
                <Text style={{ color: inkColor }} className="text-xs font-black">
                  +
                </Text>
              </Pressable>
              <Text style={{ color: accentGold }} className="text-[10px] font-black">
                {liveFontSize}
              </Text>
              <Pressable
                onPress={() => onChangeFontSize(liveFontSize - 2)}
                accessibilityRole="button"
                accessibilityLabel="تصغير الخط"
                className="px-1.5"
              >
                <Text style={{ color: inkColor }} className="text-xs font-black">
                  −
                </Text>
              </Pressable>
            </View>
          ) : null}

          {immersiveShowPageNav ? (
            <View className="flex-row-reverse items-center gap-1">
              <Pressable
                onPress={() => onStepPage(-1)}
                style={{ backgroundColor: paperBg, borderColor: borderCol }}
                className="h-8 rounded-xl border px-2 items-center justify-center"
              >
                <Text style={{ color: inkColor }} className="text-[10px] font-bold">
                  ص سابقة
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onStepPage(1)}
                style={{ backgroundColor: paperBg, borderColor: borderCol }}
                className="h-8 rounded-xl border px-2 items-center justify-center"
              >
                <Text style={{ color: inkColor }} className="text-[10px] font-bold">
                  ص تالية
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable
            onPress={() => setQuickDockOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={quickDockOpen ? 'إغلاق لوحة الاختصارات' : 'فتح لوحة الاختصارات'}
            style={{
              backgroundColor: quickDockOpen ? accentGold : paperBg,
              borderColor: quickDockOpen ? accentGold : borderCol,
            }}
            className="h-8 rounded-xl border px-2.5 flex-row-reverse items-center justify-center gap-1"
          >
            {quickDockOpen ? (
              <X size={13} color={onGoldText} />
            ) : (
              <Text style={{ color: accentGold }} className="text-sm font-black">
                +
              </Text>
            )}
            {!immersiveShowAudio && !immersiveShowZoom && !immersiveShowPageNav ? (
              <Text
                style={{ color: quickDockOpen ? onGoldText : inkColor }}
                className="text-[10px] font-bold"
              >
                {quickDockOpen ? 'إغلاق' : 'اختصارات'}
              </Text>
            ) : null}
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}
