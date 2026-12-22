import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Download,
  EyeOff,
  HelpCircle,
  Minus,
  Moon,
  Palette,
  Plus,
  Repeat,
  Settings2,
  Sparkles,
  Sun,
  Type,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  HIFZ_MASK_CYCLE,
  VIEW_MODE_CYCLE,
  VIEW_MODE_LABELS,
} from '@/components/quran/QuranMushafCards';
import {
  CUSTOM_INK_COLOR_OPTIONS,
  getMushafThemePreset,
} from '@/components/quran/QuranMushafThemes';
import { QuranOfflineDownloadModal } from '@/components/quran/QuranOfflineDownloadModal';
import { getReciterMeta, QURAN_RECITERS } from '@/lib/quranAudioTimings';
import { THEMATIC_SCHEME_GUIDE } from '@/lib/quranThemesDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { MAX_QURAN_FONT_SIZE, MIN_QURAN_FONT_SIZE, useQuranStore } from '@/store/useQuranStore';
import type {
  CustomInkColorId,
  MushafThemeMode,
  SelectedTafsirSource,
  TajweedPaletteId,
  ThematicColorScheme,
  ThematicIntensityMode,
} from '@/types/quran';

export interface QuranOptionsModalProps {
  visible: boolean;
  paperBg: string;
  paperSurface: string;
  inkColor: string;
  mutedInk: string;
  borderCol: string;
  accentSage: string;
  accentGold: string;
  fontSize: number;
  onChangeFontSize: (next: number) => void;
  tajweedEnabled: boolean;
  onToggleTajweed: () => void;
  tajweedPalette: TajweedPaletteId;
  onSelectTajweedPalette: (p: TajweedPaletteId) => void;
  tajweedUnderlines: boolean;
  onToggleTajweedUnderlines: () => void;
  customInkColor: CustomInkColorId;
  onSelectCustomInkColor: (c: CustomInkColorId) => void;
  isPaperDark: boolean;
  onSelectMushafTheme: (m: MushafThemeMode) => void;
  thematicEnabled: boolean;
  onToggleThematic: () => void;
  thematicScheme?: ThematicColorScheme;
  onSelectThematicScheme?: (scheme: ThematicColorScheme) => void;
  thematicIntensity?: ThematicIntensityMode;
  onSelectThematicIntensity?: (m: ThematicIntensityMode) => void;
  isHifzMasked: boolean;
  onCycleHifzMask: () => void;
  isolateSurah: boolean;
  onToggleIsolateSurah: () => void;
  viewModeLabel: string;
  onCycleViewMode: () => void;
  onOpenTajweedGuide: () => void;
  onOpenThemes: () => void;
  onOpenWirdPlanner: () => void;
  onOpenTajweedJourney: () => void;
  onClose: () => void;
  // Kept for compatibility with caller in app/quran.tsx
  hideQuickTools?: boolean;
  onToggleHideQuickTools?: () => void;
  hidePlayerBar: boolean;
  onToggleHidePlayerBar: () => void;
  hideBottomNav: boolean;
  onToggleHideBottomNav: () => void;
  // Kept for compatibility with caller in app/quran.tsx
  hideWaqfFooter?: boolean;
  onToggleHideWaqfFooter?: () => void;
  immersiveShowZoom: boolean;
  onToggleImmersiveShowZoom: () => void;
  immersiveShowAudio: boolean;
  onToggleImmersiveShowAudio: () => void;
  immersiveShowPageNav: boolean;
  onToggleImmersiveShowPageNav: () => void;
  onSetAllBarsHidden: (h: boolean) => void;
  onEnterImmersive: () => void;
  sampleAyahText?: string;
  onOpenOfflineDownloads?: () => void;
}

type ViewModeKey = ReturnType<typeof useQuranStore.getState>['viewMode'];
type HifzModeKey = ReturnType<typeof useQuranAudioStore.getState>['hifzMaskMode'];
type QuickTone = 'cream' | 'white' | 'pink' | 'night';
type SectionId = 1 | 2 | 3 | 4;

const DEFAULT_QURAN_FONT_SIZE = 25;
const IOS_MODAL_TRANSITION_DELAY_MS = 340;

const TAFSIR_SOURCES: readonly { id: SelectedTafsirSource; label: string; desc: string }[] = [
  { id: 'muyassar', label: 'التفسير الميسر', desc: 'بيان موجز ميسر لمعاني الآيات' },
  { id: 'saadi', label: 'تفسير السعدي', desc: 'تيسير الكريم الرحمن بأسلوب تربوي واضح' },
  { id: 'ibn_kathir', label: 'تفسير ابن كثير', desc: 'تفسير القرآن العظيم بالمأثور' },
  { id: 'baghawi', label: 'تفسير البغوي', desc: 'معالم التنزيل في التفسير والآثار' },
  { id: 'tabari', label: 'تفسير الطبري', desc: 'جامع البيان عن تأويل آي القرآن' },
];

const TAJWEED_PALETTES: readonly { id: TajweedPaletteId; label: string }[] = [
  { id: 'calm_nafsi', label: 'ألوان هادئة' },
  { id: 'open_arabic', label: 'ألوان واضحة' },
  { id: 'easy_quran', label: 'مصحف التجويد' },
];

const THEMATIC_INTENSITIES: readonly { id: ThematicIntensityMode; label: string }[] = [
  { id: 'auto', label: 'تلقائي' },
  { id: 'soft', label: 'خفيف' },
  { id: 'medium', label: 'متوسط' },
  { id: 'strong', label: 'واضح' },
  { id: 'deep', label: 'غامق' },
];

const REPEAT_CHOICES: readonly { val: number; label: string }[] = [
  { val: 1, label: 'مرة' },
  { val: 3, label: '3×' },
  { val: 5, label: '5×' },
  { val: 7, label: '7×' },
  { val: 0, label: '∞' },
];

const SECTION_PILLS: readonly { id: SectionId; label: string }[] = [
  { id: 1, label: '١ الخط والورق' },
  { id: 2, label: '٢ التلاوة والحفظ' },
  { id: 3, label: '٣ التفسير والتجويد' },
  { id: 4, label: '٤ الشاشة والعين' },
];

const DEFAULT_PREVIEW_AYAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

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

function getHifzModeLabel(mode: HifzModeKey): string {
  const raw = String(mode);
  if (raw === 'off') return 'إظهار كامل';
  if (raw === 'first_word') return 'أول كلمتين';
  return 'إخفاء كامل';
}

function getViewModeShortDesc(mode: ViewModeKey): string {
  const raw = String(mode);
  if (raw === 'mushaf_page') return 'تخطيط صفحة المصحف المتصلة';
  if (raw === 'compact_flow') return 'بطاقات مضغوطة ومتسلسلة';
  return 'بطاقات مستقلة لكل آية';
}

function SectionCard({
  index,
  title,
  subtitle,
  icon,
  accent,
  surface,
  border,
  ink,
  muted,
  onLayoutY,
  children,
}: {
  index: SectionId;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
  surface: string;
  border: string;
  ink: string;
  muted: string;
  onLayoutY: (id: SectionId, y: number) => void;
  children: React.ReactNode;
}) {
  return (
    <View
      onLayout={(e) => onLayoutY(index, e.nativeEvent.layout.y)}
      style={{ backgroundColor: surface, borderColor: border }}
      className="rounded-3xl border p-4 gap-3"
    >
      <View className="flex-row-reverse items-center gap-2.5">
        <View
          style={{ backgroundColor: `${accent}20`, borderColor: `${accent}40` }}
          className="w-9 h-9 rounded-2xl border items-center justify-center"
        >
          {icon}
        </View>
        <View className="flex-1 items-end">
          <Text style={{ color: ink }} className="text-sm font-black text-right">
            {title}
          </Text>
          <Text style={{ color: muted }} className="text-[11px] text-right mt-0.5">
            {subtitle}
          </Text>
        </View>
      </View>
      <View className="gap-2.5">{children}</View>
    </View>
  );
}

function OptionSwitchRow({
  label,
  hint,
  value,
  onChange,
  bg,
  border,
  ink,
  muted,
  accent,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: () => void;
  bg: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
}) {
  return (
    <View
      style={{ backgroundColor: bg, borderColor: border }}
      className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between gap-3"
    >
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: border, true: accent }}
        thumbColor={value ? '#FFFFFF' : undefined}
      />
      <View className="flex-1 items-end">
        <Text style={{ color: ink }} className="text-xs font-bold text-right">
          {label}
        </Text>
        <Text style={{ color: muted }} className="text-[11px] text-right leading-4 mt-0.5">
          {hint}
        </Text>
      </View>
    </View>
  );
}

export function QuranOptionsModal(p: QuranOptionsModalProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionOffsetsRef = useRef<Partial<Record<SectionId, number>>>({});
  const deferredOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const viewMode = useQuranStore((s) => s.viewMode);
  const setViewMode = useQuranStore((s) => s.setViewMode);
  const mushafTheme = useQuranStore((s) => s.mushafTheme);
  const tafsirSource = useQuranStore((s) => s.tafsirSource);
  const setTafsirSource = useQuranStore((s) => s.setTafsirSource);
  const storeThematicScheme = useQuranStore((s) => s.thematicScheme);
  const setStoreThematicScheme = useQuranStore((s) => s.setThematicScheme);
  const storeThematicIntensity = useQuranStore((s) => s.thematicIntensity);
  const setStoreThematicIntensity = useQuranStore((s) => s.setThematicIntensity);
  const storedReciterId = useQuranStore((s) => s.reciterId ?? 'MaherAlMuaiqly128kbps');
  const setStoredReciterId = useQuranStore((s) => s.setReciterId);

  const hifzMaskMode = useQuranAudioStore((s) => s.hifzMaskMode);
  const setHifzMaskMode = useQuranAudioStore((s) => s.setHifzMaskMode);
  const gapStyle = useQuranAudioStore((s) => s.gapStyle);
  const setGapStyle = useQuranAudioStore((s) => s.setGapStyle);
  const repeatTarget = useQuranAudioStore((s) => s.repeatTarget);
  const setRepeatTarget = useQuranAudioStore((s) => s.setRepeatTarget);
  const switchReciterLive = useQuranAudioStore((s) => s.switchReciterLive);

  const [activeSectionPill, setActiveSectionPill] = useState<SectionId>(1);
  const [reciterListOpen, setReciterListOpen] = useState(false);
  const [hifzTestRevealed, setHifzTestRevealed] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [hideForOffline, setHideForOffline] = useState(false);

  const clearPendingDeferredOpen = () => {
    if (deferredOpenTimerRef.current !== null) {
      clearTimeout(deferredOpenTimerRef.current);
      deferredOpenTimerRef.current = null;
    }
  };

  useEffect(() => {
    setHifzTestRevealed(false);
  }, [hifzMaskMode, p.visible]);

  useEffect(() => {
    if (!p.visible && !offlineOpen) {
      clearPendingDeferredOpen();
      setHideForOffline(false);
    }
  }, [p.visible, offlineOpen]);

  useEffect(() => {
    return () => {
      if (deferredOpenTimerRef.current !== null) {
        clearTimeout(deferredOpenTimerRef.current);
        deferredOpenTimerRef.current = null;
      }
    };
  }, []);

  const modalDelayMs = Platform.OS === 'ios' ? IOS_MODAL_TRANSITION_DELAY_MS : 20;

  const closeAndOpenAfterDelay = (openNext: () => void) => {
    clearPendingDeferredOpen();
    p.onClose();
    deferredOpenTimerRef.current = setTimeout(() => {
      deferredOpenTimerRef.current = null;
      openNext();
    }, modalDelayMs);
  };

  const onGoldText = getReadableTextOnAccent(p.accentGold, p.isPaperDark ? '#101413' : '#FFFFFF');
  const onSageText = getReadableTextOnAccent(p.accentSage, '#FFFFFF');

  const activeThematicScheme = p.thematicScheme ?? storeThematicScheme;
  const selectThematicScheme = p.onSelectThematicScheme ?? setStoreThematicScheme;
  const activeThematicIntensity = p.thematicIntensity ?? storeThematicIntensity;
  const selectThematicIntensity = p.onSelectThematicIntensity ?? setStoreThematicIntensity;

  const viewModeKeys = useMemo(
    () => Object.keys(VIEW_MODE_CYCLE) as ViewModeKey[],
    []
  );

  const hifzModeKeys = useMemo(
    () => Object.keys(HIFZ_MASK_CYCLE) as HifzModeKey[],
    []
  );

  const themeTargets = useMemo(
    () => ({
      cream: {
        id: 'ivory_day' as MushafThemeMode,
        preset: getMushafThemePreset('ivory_day'),
      },
      white: {
        id: 'white_black' as MushafThemeMode,
        preset: getMushafThemePreset('white_black'),
      },
      pink: {
        id: 'pink_blossom' as MushafThemeMode,
        preset: getMushafThemePreset('pink_blossom'),
      },
      night: {
        id: 'slate_night' as MushafThemeMode,
        preset: getMushafThemePreset('slate_night'),
      },
    }),
    []
  );

  const activeQuickTone: QuickTone = useMemo(() => {
    if (p.isPaperDark) return 'night';
    if (mushafTheme === 'pink_blossom') return 'pink';
    if (mushafTheme === 'white_black' || mushafTheme === 'white_blue') return 'white';
    return 'cream';
  }, [p.isPaperDark, mushafTheme]);

  const handleSelectQuickTone = (tone: QuickTone) => {
    p.onSelectMushafTheme(themeTargets[tone].id);
  };

  const handleJumpToSection = (id: SectionId) => {
    setActiveSectionPill(id);
    const y = sectionOffsetsRef.current[id];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 6), animated: true });
    }
  };

  const handleLayoutSection = (id: SectionId, y: number) => {
    sectionOffsetsRef.current[id] = y;
  };

  const handleToggleHifzSwitch = () => {
    if (!p.isHifzMasked) {
      p.onCycleHifzMask();
    } else {
      setHifzMaskMode('off' as HifzModeKey);
    }
  };

  const handleSelectHifzLevel = (mode: HifzModeKey) => {
    setHifzTestRevealed(false);
    setHifzMaskMode(mode);
  };

  const handleOpenOffline = () => {
    if (p.onOpenOfflineDownloads) {
      const openDownloads = p.onOpenOfflineDownloads;
      closeAndOpenAfterDelay(openDownloads);
      return;
    }
    clearPendingDeferredOpen();
    setHideForOffline(true);
    deferredOpenTimerRef.current = setTimeout(() => {
      deferredOpenTimerRef.current = null;
      setOfflineOpen(true);
    }, modalDelayMs);
  };

  const handleCloseOffline = () => {
    clearPendingDeferredOpen();
    setOfflineOpen(false);
    deferredOpenTimerRef.current = setTimeout(() => {
      deferredOpenTimerRef.current = null;
      setHideForOffline(false);
    }, modalDelayMs);
  };

  const previewPhrase = useMemo(() => {
    const cleaned = p.sampleAyahText?.trim();
    return cleaned && cleaned.length > 0 ? cleaned : DEFAULT_PREVIEW_AYAH;
  }, [p.sampleAyahText]);

  const hifzCardRenderedText = useMemo(() => {
    if (hifzTestRevealed || String(hifzMaskMode) === 'off') {
      return previewPhrase;
    }
    const words = previewPhrase.split(/\s+/).filter(Boolean);
    if (String(hifzMaskMode) === 'first_word') {
      if (words.length <= 2) return previewPhrase;
      return `${words.slice(0, 2).join(' ')} ${words
        .slice(2)
        .map(() => '•••')
        .join(' ')}`;
    }
    return words.map(() => '•••').join(' ');
  }, [previewPhrase, hifzMaskMode, hifzTestRevealed]);

  const activeReciter = getReciterMeta(storedReciterId);
  const clampedPreviewFontSize = Math.max(14, Math.min(38, p.fontSize));
  const atMinFont = p.fontSize <= MIN_QURAN_FONT_SIZE;
  const atMaxFont = p.fontSize >= MAX_QURAN_FONT_SIZE;
  const isDefaultFont = p.fontSize === DEFAULT_QURAN_FONT_SIZE;

  return (
    <>
      <Modal
        visible={p.visible && !hideForOffline && !offlineOpen}
        transparent
        animationType="slide"
        onRequestClose={p.onClose}
      >
        <View className="flex-1 bg-black/55 justify-end items-center pt-12">
          <Pressable onPress={p.onClose} style={StyleSheet.absoluteFill} />
          <View
            style={{
              backgroundColor: p.paperBg,
              borderTopColor: p.borderCol,
              borderColor: p.borderCol,
              width: '100%',
              maxWidth: 640,
              alignSelf: 'center',
            }}
            className="rounded-t-[28px] border-t border-x max-h-[90%] overflow-hidden"
          >
            {/* مقبض السحب العلوي */}
            <View className="items-center pt-2.5 pb-1">
              <View
                style={{ backgroundColor: p.borderCol }}
                className="w-10 h-1 rounded-full"
              />
            </View>

            {/* الترويسة */}
            <View
              style={{ borderBottomColor: p.borderCol }}
              className="flex-row items-center justify-between px-5 pb-3 pt-1 border-b"
            >
              <Pressable
                onPress={p.onClose}
                accessibilityRole="button"
                accessibilityLabel="إغلاق الإعدادات"
                style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                className="w-9 h-9 rounded-full border items-center justify-center"
              >
                <X size={17} color={p.inkColor} />
              </Pressable>

              <View className="items-end flex-1 mr-3">
                <Text style={{ color: p.inkColor }} className="text-base font-black text-right">
                  إعدادات المصحف الموحدة
                </Text>
                <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                  مرتبة حسب أولوية القراءة اليومية: الخط والورق، التلاوة والحفظ، التفسير والتجويد، الشاشة
                </Text>
              </View>
            </View>

            {/* شريط التنقل السريع بين الأقسام الأربعة */}
            <View
              style={{ borderBottomColor: p.borderCol, backgroundColor: p.paperSurface }}
              className="flex-row-reverse items-center gap-1.5 px-3.5 py-2 border-b"
            >
              {SECTION_PILLS.map((sec) => {
                const selected = activeSectionPill === sec.id;
                return (
                  <Pressable
                    key={sec.id}
                    onPress={() => handleJumpToSection(sec.id)}
                    style={{
                      backgroundColor: selected ? p.accentGold : p.paperBg,
                      borderColor: selected ? p.accentGold : p.borderCol,
                    }}
                    className="flex-1 rounded-xl border py-1.5 px-1 items-center"
                  >
                    <Text
                      numberOfLines={1}
                      style={{ color: selected ? onGoldText : p.mutedInk }}
                      className="text-[10px] font-bold"
                    >
                      {sec.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              ref={scrollRef}
              contentContainerStyle={{ padding: 14, paddingBottom: 34, gap: 14 }}
              showsVerticalScrollIndicator={false}
            >
              {/* ============================================================
                  القسم ١ — الأولوية القصوى: الخط، ورق المصحف، الحبر، ونمط العرض
                 ============================================================ */}
              <SectionCard
                index={1}
                title="١. الخط وورق المصحف"
                subtitle="التحكم السريع بحجم الخط، نمط ولون الورق، الحبر المخصص، وتخطيط العرض"
                icon={<Type size={18} color={p.accentGold} />}
                accent={p.accentGold}
                surface={p.paperSurface}
                border={p.borderCol}
                ink={p.inkColor}
                muted={p.mutedInk}
                onLayoutY={handleLayoutSection}
              >
                {/* حجم الخط + تكبير / تصغير / إعادة ضبط + معاينة فورية */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-1.5">
                      <Pressable
                        onPress={() => p.onChangeFontSize(p.fontSize - 2)}
                        disabled={atMinFont}
                        accessibilityRole="button"
                        accessibilityLabel="تصغير خط المصحف"
                        style={{
                          backgroundColor: p.paperSurface,
                          borderColor: p.borderCol,
                          opacity: atMinFont ? 0.45 : 1,
                        }}
                        className="w-9 h-9 rounded-xl border items-center justify-center"
                      >
                        <Minus size={15} color={p.inkColor} />
                      </Pressable>
                      <View
                        style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                        className="min-w-[42px] h-9 rounded-xl border items-center justify-center px-2"
                      >
                        <Text style={{ color: p.accentGold }} className="text-xs font-black">
                          {p.fontSize}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => p.onChangeFontSize(p.fontSize + 2)}
                        disabled={atMaxFont}
                        accessibilityRole="button"
                        accessibilityLabel="تكبير خط المصحف"
                        style={{
                          backgroundColor: p.paperSurface,
                          borderColor: p.borderCol,
                          opacity: atMaxFont ? 0.45 : 1,
                        }}
                        className="w-9 h-9 rounded-xl border items-center justify-center"
                      >
                        <Plus size={15} color={p.inkColor} />
                      </Pressable>
                      <Pressable
                        onPress={() => p.onChangeFontSize(DEFAULT_QURAN_FONT_SIZE)}
                        disabled={isDefaultFont}
                        accessibilityRole="button"
                        accessibilityLabel="إعادة ضبط حجم الخط"
                        style={{
                          backgroundColor: p.paperSurface,
                          borderColor: p.borderCol,
                          opacity: isDefaultFont ? 0.45 : 1,
                        }}
                        className="h-9 rounded-xl border px-2.5 items-center justify-center"
                      >
                        <Text style={{ color: p.accentSage }} className="text-[10px] font-bold">
                          إعادة ضبط
                        </Text>
                      </Pressable>
                    </View>

                    <View className="flex-1 items-end">
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                        حجم الخط ({MIN_QURAN_FONT_SIZE}–{MAX_QURAN_FONT_SIZE})
                      </Text>
                      <Text style={{ color: p.mutedInk }} className="text-[10px] text-right mt-0.5">
                        معاينة مباشرة للنص
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                    className="rounded-xl border px-3 py-2.5 items-center justify-center"
                  >
                    <Text
                      numberOfLines={2}
                      style={{
                        color: p.inkColor,
                        fontFamily: 'UthmanicHafs',
                        fontSize: clampedPreviewFontSize,
                        lineHeight: Math.round(clampedPreviewFontSize * 1.65),
                      }}
                      className="text-center"
                    >
                      {previewPhrase}
                    </Text>
                  </View>
                </View>

                {/* نمط ولون ورق المصحف */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                      نمط ولون ورق المصحف
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      اختر مظهر الورق الأنسب لإضاءة الغرفة أو تصفح كل الأنماط
                    </Text>
                  </View>

                  <View className="flex-row-reverse items-center gap-1.5">
                    {(
                      [
                        {
                          id: 'cream' as const,
                          label: 'كريمي',
                          swatch: themeTargets.cream.preset.paperBg,
                          icon: <Sun size={12} color="#8B6E38" />,
                        },
                        {
                          id: 'white' as const,
                          label: 'أبيض',
                          swatch: themeTargets.white.preset.paperBg,
                          icon: <Sun size={12} color="#64748B" />,
                        },
                        {
                          id: 'pink' as const,
                          label: 'وردي ناعم',
                          swatch: themeTargets.pink.preset.paperBg,
                          icon: <Sun size={12} color="#A84A69" />,
                        },
                        {
                          id: 'night' as const,
                          label: 'ليلي',
                          swatch: themeTargets.night.preset.paperBg,
                          icon: <Moon size={12} color="#E2E8F0" />,
                        },
                      ] as const
                    ).map((bgOpt) => {
                      const active = activeQuickTone === bgOpt.id;
                      return (
                        <Pressable
                          key={bgOpt.id}
                          onPress={() => handleSelectQuickTone(bgOpt.id)}
                          style={{
                            backgroundColor: active ? `${p.accentGold}1A` : p.paperSurface,
                            borderColor: active ? p.accentGold : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-2 px-1 items-center gap-1"
                        >
                          <View
                            style={{
                              backgroundColor: bgOpt.swatch,
                              borderColor: active ? p.accentGold : p.borderCol,
                            }}
                            className="w-6 h-6 rounded-full border items-center justify-center"
                          >
                            {bgOpt.icon}
                          </View>
                          <Text
                            numberOfLines={1}
                            style={{ color: active ? p.accentGold : p.inkColor }}
                            className="text-[10px] font-bold"
                          >
                            {bgOpt.label}
                          </Text>
                        </Pressable>
                      );
                    })}

                    <Pressable
                      onPress={() => closeAndOpenAfterDelay(p.onOpenThemes)}
                      style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                      className="rounded-xl border py-2 px-2.5 items-center gap-1"
                    >
                      <View
                        style={{ backgroundColor: `${p.accentSage}1A` }}
                        className="w-6 h-6 rounded-full items-center justify-center"
                      >
                        <Palette size={12} color={p.accentSage} />
                      </View>
                      <Text style={{ color: p.accentSage }} className="text-[10px] font-bold">
                        المزيد
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* لون الحبر المخصص */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2"
                >
                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                      لون الحبر المخصص
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      اختر درجة لون الخط بحرية لتتباين بوضوح مع أي خلفية
                    </Text>
                  </View>
                  <View className="flex-row-reverse flex-wrap gap-1.5">
                    {CUSTOM_INK_COLOR_OPTIONS.map((c) => {
                      const act = p.customInkColor === c.id;
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => p.onSelectCustomInkColor(c.id)}
                          style={{
                            borderColor: act ? p.accentGold : p.borderCol,
                            backgroundColor: act ? `${p.accentGold}1A` : p.paperSurface,
                          }}
                          className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1.5"
                        >
                          <View
                            style={{ backgroundColor: c.swatch, borderColor: p.borderCol }}
                            className="w-3.5 h-3.5 rounded-full border"
                          />
                          <Text
                            style={{ color: act ? p.accentGold : p.inkColor }}
                            className="text-[11px] font-bold"
                          >
                            {c.labelAr}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* نمط عرض صفحة المصحف */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="flex-row items-center justify-between">
                    <Pressable
                      onPress={p.onCycleViewMode}
                      style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                      className="rounded-lg border px-2 py-1 flex-row-reverse items-center gap-1"
                    >
                      <BookOpen size={11} color={p.accentGold} />
                      <Text style={{ color: p.accentGold }} className="text-[10px] font-bold">
                        {p.viewModeLabel}
                      </Text>
                    </Pressable>
                    <View className="items-end flex-1 mr-2">
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                        نمط عرض المصحف
                      </Text>
                      <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                        بدّل بين صفحة المصحف المتصلة أو عرض الآيات في بطاقات
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    {viewModeKeys.map((modeKey) => {
                      const active = viewMode === modeKey;
                      const label = VIEW_MODE_LABELS[modeKey] ?? String(modeKey);
                      return (
                        <Pressable
                          key={String(modeKey)}
                          onPress={() => setViewMode(modeKey)}
                          style={{
                            backgroundColor: active ? p.accentSage : p.paperSurface,
                            borderColor: active ? p.accentSage : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-2 px-2 items-center justify-center"
                        >
                          <Text
                            numberOfLines={1}
                            style={{ color: active ? onSageText : p.inkColor }}
                            className="text-[11px] font-bold text-center"
                          >
                            {label}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={{ color: active ? '#E2F2E9' : p.mutedInk }}
                            className="text-[9px] text-center mt-0.5"
                          >
                            {getViewModeShortDesc(modeKey)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </SectionCard>

              {/* ============================================================
                  القسم ٢ — ثانياً: التلاوة والقارئ ووضع التسميع والحفظ
                 ============================================================ */}
              <SectionCard
                index={2}
                title="٢. التلاوة والقارئ والحفظ"
                subtitle="اختيار القارئ، وضع التشغيل والتكرار، وضع التسميع، وخطة الورد"
                icon={<Volume2 size={18} color={p.accentSage} />}
                accent={p.accentSage}
                surface={p.paperSurface}
                border={p.borderCol}
                ink={p.inkColor}
                muted={p.mutedInk}
                onLayoutY={handleLayoutSection}
              >
                {/* اختيار القارئ */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2"
                >
                  <Pressable
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setReciterListOpen((v) => !v);
                    }}
                    className="flex-row items-center justify-between gap-2"
                  >
                    <View className="flex-row items-center gap-1.5">
                      {reciterListOpen ? (
                        <ChevronUp size={15} color={p.mutedInk} />
                      ) : (
                        <ChevronDown size={15} color={p.mutedInk} />
                      )}
                      <View
                        style={{ backgroundColor: `${p.accentSage}1E` }}
                        className="rounded-lg px-2 py-1"
                      >
                        <Text style={{ color: p.accentSage }} className="text-[10px] font-bold">
                          {activeReciter.label}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-1 items-end">
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                        اختيار القارئ
                      </Text>
                      <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                        اضغط لاختيار صوت القارئ المفضل من {QURAN_RECITERS.length} قارئاً
                      </Text>
                    </View>
                  </Pressable>

                  {reciterListOpen ? (
                    <View
                      style={{ borderTopColor: p.borderCol }}
                      className="pt-2 border-t gap-1"
                    >
                      {QURAN_RECITERS.map((r) => {
                        const selected = r.id === activeReciter.id;
                        return (
                          <Pressable
                            key={r.id}
                            onPress={() => {
                              setStoredReciterId(r.id);
                              switchReciterLive(r.id);
                              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                              setReciterListOpen(false);
                            }}
                            style={{
                              backgroundColor: selected ? p.accentSage : p.paperSurface,
                              borderColor: selected ? p.accentSage : p.borderCol,
                            }}
                            className="flex-row items-center justify-between rounded-xl border px-3 py-2"
                          >
                            <Text
                              style={{ color: selected ? '#E2F2E9' : p.mutedInk }}
                              className="text-[10px] font-semibold"
                            >
                              {r.badge}
                            </Text>
                            <View className="flex-row-reverse items-center gap-1.5">
                              {selected ? <Check size={12} color={onSageText} /> : null}
                              <Text
                                style={{ color: selected ? onSageText : p.inkColor }}
                                className="text-xs font-bold text-right"
                              >
                                {r.label}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>

                {/* وضع التشغيل والتكرار */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                      وضع التشغيل والوقفة بين الآيات
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      اختر التلاوة المتواصلة أو التوقف ثانية بعد كل آية للترديد خلف القارئ
                    </Text>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    <Pressable
                      onPress={() => setGapStyle('gapless')}
                      style={{
                        backgroundColor: gapStyle === 'gapless' ? p.accentSage : p.paperSurface,
                        borderColor: gapStyle === 'gapless' ? p.accentSage : p.borderCol,
                      }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text
                        style={{ color: gapStyle === 'gapless' ? onSageText : p.inkColor }}
                        className="text-[11px] font-bold"
                      >
                        متصل بلا توقف
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setGapStyle('pause_after_ayah')}
                      style={{
                        backgroundColor:
                          gapStyle === 'pause_after_ayah' ? p.accentGold : p.paperSurface,
                        borderColor:
                          gapStyle === 'pause_after_ayah' ? p.accentGold : p.borderCol,
                      }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text
                        style={{
                          color: gapStyle === 'pause_after_ayah' ? onGoldText : p.inkColor,
                        }}
                        className="text-[11px] font-bold"
                      >
                        وقفة للترديد (1ث)
                      </Text>
                    </Pressable>
                  </View>

                  <View className="items-end pt-0.5">
                    <View className="flex-row-reverse items-center gap-1">
                      <Repeat size={12} color={p.accentGold} />
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                        نمط التكرار التلقائي
                      </Text>
                    </View>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      عدد مرات تكرار الآية أو المقطع عند تشغيل حلقة الحفظ والتكرار
                    </Text>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    {REPEAT_CHOICES.map((c) => {
                      const active = repeatTarget === c.val;
                      return (
                        <Pressable
                          key={c.val}
                          onPress={() => setRepeatTarget(c.val)}
                          style={{
                            backgroundColor: active ? p.accentGold : p.paperSurface,
                            borderColor: active ? p.accentGold : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-2 items-center"
                        >
                          <Text
                            style={{ color: active ? onGoldText : p.inkColor }}
                            className="text-xs font-bold"
                          >
                            {c.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* التحميل للاستماع بدون إنترنت */}
                <Pressable
                  onPress={handleOpenOffline}
                  style={{ backgroundColor: p.paperBg, borderColor: p.accentSage }}
                  className="rounded-2xl border px-3.5 py-3 flex-row items-center justify-between gap-2"
                >
                  <ChevronLeft size={16} color={p.accentSage} />
                  <View className="flex-1 items-end">
                    <View className="flex-row-reverse items-center gap-1.5">
                      <Download size={14} color={p.accentSage} />
                      <Text style={{ color: p.accentSage }} className="text-xs font-black">
                        التحميل للاستماع بدون إنترنت
                      </Text>
                    </View>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      نزّل تلاوات السور والصفحات مسبقاً لتعمل في أي وقت دون اتصال
                    </Text>
                  </View>
                </Pressable>

                {/* وضع التسميع والحفظ */}
                <OptionSwitchRow
                  label="تفعيل وضع التسميع الذكي لإخفاء الكلمات"
                  hint="يُخفي نص الآيات على الصفحة لتسمّع غيباً وتكشف أي آية بلمسة"
                  value={p.isHifzMasked}
                  onChange={handleToggleHifzSwitch}
                  bg={p.paperBg}
                  border={p.borderCol}
                  ink={p.inkColor}
                  muted={p.mutedInk}
                  accent={p.accentSage}
                />

                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2"
                >
                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                      مستوى إخفاء الكلمات
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      اختر إظهار أول كلمتين للتذكير أم إخفاء الآية بالكامل
                    </Text>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    {hifzModeKeys.map((modeKey) => {
                      const active = hifzMaskMode === modeKey;
                      return (
                        <Pressable
                          key={String(modeKey)}
                          onPress={() => handleSelectHifzLevel(modeKey)}
                          style={{
                            backgroundColor: active ? p.accentSage : p.paperSurface,
                            borderColor: active ? p.accentSage : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-2 px-1.5 items-center"
                        >
                          <Text
                            numberOfLines={1}
                            style={{ color: active ? onSageText : p.inkColor }}
                            className="text-[11px] font-bold"
                          >
                            {getHifzModeLabel(modeKey)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Pressable
                  onPress={() => setHifzTestRevealed((v) => !v)}
                  style={{
                    backgroundColor: p.paperBg,
                    borderColor: p.isHifzMasked ? p.accentSage : p.borderCol,
                  }}
                  className="rounded-2xl border p-3.5 gap-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View
                      style={{
                        backgroundColor: hifzTestRevealed
                          ? `${p.accentGold}22`
                          : `${p.accentSage}1E`,
                      }}
                      className="rounded-lg px-2 py-0.5"
                    >
                      <Text
                        style={{ color: hifzTestRevealed ? p.accentGold : p.accentSage }}
                        className="text-[10px] font-bold"
                      >
                        {String(hifzMaskMode) === 'off'
                          ? 'وضع الإظهار'
                          : hifzTestRevealed
                            ? 'تم الكشف — اضغط للإخفاء'
                            : 'مخفي — اضغط للكشف'}
                      </Text>
                    </View>
                    <View className="flex-row-reverse items-center gap-1.5">
                      <CheckCircle2 size={13} color={p.accentGold} />
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold">
                        بطاقة اختبار الحفظ
                      </Text>
                    </View>
                  </View>

                  <Text style={{ color: p.mutedInk }} className="text-[11px] text-right">
                    جرّب التسميع مباشرة: اضغط على البطاقة لاختبار كشف الكلمات
                  </Text>

                  <View
                    style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                    className="rounded-xl border px-3 py-2.5 items-center justify-center"
                  >
                    <Text
                      style={{
                        color: p.inkColor,
                        fontFamily: 'UthmanicHafs',
                        fontSize: Math.min(24, clampedPreviewFontSize),
                        lineHeight: 38,
                      }}
                      className="text-center"
                    >
                      {hifzCardRenderedText}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => closeAndOpenAfterDelay(p.onOpenWirdPlanner)}
                  style={{ backgroundColor: p.paperBg, borderColor: p.accentGold }}
                  className="rounded-2xl border px-3.5 py-3 flex-row items-center justify-between gap-2"
                >
                  <ChevronLeft size={16} color={p.accentGold} />
                  <View className="flex-1 items-end">
                    <View className="flex-row-reverse items-center gap-1.5">
                      <Calendar size={14} color={p.accentGold} />
                      <Text style={{ color: p.accentGold }} className="text-xs font-black">
                        خطة الورد اليومي والمراجعة المتباعدة (SRS)
                      </Text>
                    </View>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      نظّم صفحات وردك اليومي وجدولة مراجعة المحفوظ تلقائياً
                    </Text>
                  </View>
                </Pressable>
              </SectionCard>

              {/* ============================================================
                  القسم ٣ — ثالثاً: التفسير والوسائل المعينة
                 ============================================================ */}
              <SectionCard
                index={3}
                title="٣. التفسير والوسائل المعينة"
                subtitle="اختيار كتاب التفسير، ألوان التجويد، التلوين الموضوعي، وعزل السورة"
                icon={<Sparkles size={18} color={p.accentGold} />}
                accent={p.accentGold}
                surface={p.paperSurface}
                border={p.borderCol}
                ink={p.inkColor}
                muted={p.mutedInk}
                onLayoutY={handleLayoutSection}
              >
                {/* اختيار كتاب التفسير */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2"
                >
                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                      اختيار كتاب التفسير
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      يُعرض تفسير الآية من الكتاب المحدد عند الضغط على أي آية
                    </Text>
                  </View>

                  <View className="gap-1.5">
                    {TAFSIR_SOURCES.map((src) => {
                      const active = tafsirSource === src.id;
                      return (
                        <Pressable
                          key={src.id}
                          onPress={() => setTafsirSource(src.id)}
                          style={{
                            borderColor: active ? p.accentGold : p.borderCol,
                            backgroundColor: active ? `${p.accentGold}1A` : p.paperSurface,
                          }}
                          className="rounded-xl border px-3 py-2 flex-row items-center justify-between gap-2"
                        >
                          <View className="flex-row items-center gap-1">
                            {active ? <Check size={13} color={p.accentGold} /> : null}
                            <Text
                              style={{ color: active ? p.accentGold : p.mutedInk }}
                              className="text-[10px] font-bold"
                            >
                              {active ? 'مختار' : 'اختيار'}
                            </Text>
                          </View>
                          <View className="flex-1 items-end">
                            <Text
                              style={{ color: active ? p.accentGold : p.inkColor }}
                              className="text-xs font-bold text-right"
                            >
                              {src.label}
                            </Text>
                            <Text
                              style={{ color: p.mutedInk }}
                              className="text-[10px] text-right mt-0.5"
                            >
                              {src.desc}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* ألوان التجويد */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <OptionSwitchRow
                    label="تلوين أحكام التجويد (المد والغنة والقلقلة)"
                    hint="يلوّن مواضع الأحكام بالألوان ويعرض شرح الحكم عند لمس الكلمة"
                    value={p.tajweedEnabled}
                    onChange={p.onToggleTajweed}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentSage}
                  />

                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-[11px] font-bold text-right">
                      لوحة ألوان التجويد
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[10px] text-right mt-0.5">
                      اختر درجة وضوح الألوان (المس أي لوحة لتفعيل التجويد بها)
                    </Text>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    {TAJWEED_PALETTES.map((pal) => {
                      const active = p.tajweedPalette === pal.id;
                      return (
                        <Pressable
                          key={pal.id}
                          onPress={() => {
                            p.onSelectTajweedPalette(pal.id);
                            if (!p.tajweedEnabled) p.onToggleTajweed();
                          }}
                          style={{
                            backgroundColor: active ? p.accentSage : p.paperSurface,
                            borderColor: active ? p.accentSage : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-2 items-center"
                        >
                          <Text
                            numberOfLines={1}
                            style={{ color: active ? onSageText : p.inkColor }}
                            className="text-[10px] font-bold"
                          >
                            {pal.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <OptionSwitchRow
                    label="خطوط مساعدة تحت أحكام التجويد"
                    hint="تسطير خفيف أسفل الكلمات لتنبيهك لموضع الحكم أثناء القراءة"
                    value={p.tajweedUnderlines}
                    onChange={p.onToggleTajweedUnderlines}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentGold}
                  />

                  <View className="flex-row-reverse gap-2 pt-0.5">
                    <Pressable
                      onPress={() => closeAndOpenAfterDelay(p.onOpenTajweedGuide)}
                      style={{ backgroundColor: p.paperSurface, borderColor: p.accentGold }}
                      className="flex-1 rounded-xl border py-2 px-2 flex-row-reverse items-center justify-center gap-1.5"
                    >
                      <HelpCircle size={13} color={p.accentGold} />
                      <Text style={{ color: p.accentGold }} className="text-[11px] font-bold">
                        دليل الألوان
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => closeAndOpenAfterDelay(p.onOpenTajweedJourney)}
                      style={{ backgroundColor: p.accentSage }}
                      className="flex-[1.3] rounded-xl py-2 px-2 flex-row-reverse items-center justify-center gap-1.5"
                    >
                      <Compass size={13} color={onSageText} />
                      <Text style={{ color: onSageText }} className="text-[11px] font-bold">
                        رحلة القارئ المتقن
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* التلوين الموضوعي */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <OptionSwitchRow
                    label="شريط المصحف الموضوعي وأيسر التفاسير"
                    hint="يظلل الآيات حسب مقاصدها وموضوعاتها لتيسير الفهم والتدبر"
                    value={p.thematicEnabled}
                    onChange={p.onToggleThematic}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentGold}
                  />

                  <View className="items-end">
                    <Text style={{ color: p.inkColor }} className="text-[11px] font-bold text-right">
                      منهج التلوين الموضوعي
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[10px] text-right mt-0.5">
                      اختر أسلوب تقسيم الموضوعات؛ والضغط على أي آية يفتح تفسيرها
                    </Text>
                  </View>

                  <View className="gap-1.5">
                    {THEMATIC_SCHEME_GUIDE.map((g) => {
                      const isSelected = activeThematicScheme === g.id;
                      return (
                        <Pressable
                          key={g.id}
                          onPress={() => {
                            selectThematicScheme(g.id as ThematicColorScheme);
                            if (!p.thematicEnabled) p.onToggleThematic();
                          }}
                          style={{
                            borderColor: isSelected ? p.accentGold : p.borderCol,
                            backgroundColor: isSelected
                              ? `${p.accentGold}1A`
                              : p.paperSurface,
                          }}
                          className="rounded-xl border p-2.5 gap-0.5"
                        >
                          <View className="flex-row-reverse items-center justify-between gap-2">
                            <Text
                              style={{ color: isSelected ? p.accentGold : p.inkColor }}
                              className="text-xs font-black text-right"
                            >
                              {g.titleAr}
                            </Text>
                            <View className="flex-row items-center gap-1">
                              {isSelected ? <Check size={12} color={p.accentGold} /> : null}
                              <Text
                                style={{ color: isSelected ? p.accentGold : p.mutedInk }}
                                className="text-[10px] font-bold"
                              >
                                {isSelected ? 'مُفعّل' : 'تفعيل'}
                              </Text>
                            </View>
                          </View>
                          <Text
                            style={{ color: p.mutedInk }}
                            className="text-[10px] text-right leading-4"
                          >
                            {g.scopeAr}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View className="items-end pt-0.5">
                    <Text style={{ color: p.inkColor }} className="text-[11px] font-bold text-right">
                      درجة وضوح التظليل الموضوعي
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[10px] text-right mt-0.5">
                      تحكم في خفة أو عمق الألوان خلف السطور القرآنية
                    </Text>
                  </View>

                  <View className="flex-row-reverse gap-1.5">
                    {THEMATIC_INTENSITIES.map((lv) => {
                      const act = activeThematicIntensity === lv.id;
                      return (
                        <Pressable
                          key={lv.id}
                          onPress={() => {
                            selectThematicIntensity(lv.id);
                            if (!p.thematicEnabled) p.onToggleThematic();
                          }}
                          style={{
                            backgroundColor: act ? p.accentGold : p.paperSurface,
                            borderColor: act ? p.accentGold : p.borderCol,
                          }}
                          className="flex-1 rounded-xl border py-1.5 items-center"
                        >
                          <Text
                            numberOfLines={1}
                            style={{ color: act ? onGoldText : p.inkColor }}
                            className="text-[10px] font-black"
                          >
                            {lv.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* عزل السورة */}
                <OptionSwitchRow
                  label="عزل السورة (عرض السورة كاملة بمفردها)"
                  hint="تقرأ آيات السورة الحالية متصلة دون التقيد بحدود الصفحات"
                  value={p.isolateSurah}
                  onChange={p.onToggleIsolateSurah}
                  bg={p.paperBg}
                  border={p.borderCol}
                  ink={p.inkColor}
                  muted={p.mutedInk}
                  accent={p.accentGold}
                />
              </SectionCard>

              {/* ============================================================
                  القسم ٤ — رابعاً: تخصيص الشاشة ووضع العين (القراءة الغامرة)
                 ============================================================ */}
              <SectionCard
                index={4}
                title="٤. تخصيص الشاشة ووضع العين"
                subtitle="إظهار وإخفاء أشرطة الوضع العادي وضبط أزرار القراءة الغامرة"
                icon={<Settings2 size={18} color={p.accentSage} />}
                accent={p.accentSage}
                surface={p.paperSurface}
                border={p.borderCol}
                ink={p.inkColor}
                muted={p.mutedInk}
                onLayoutY={handleLayoutSection}
              >
                {/* تفعيل وضع العين (القراءة الغامرة) */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Pressable
                      onPress={p.onEnterImmersive}
                      style={{ backgroundColor: p.accentGold }}
                      className="rounded-xl px-3.5 py-2 flex-row-reverse items-center gap-1.5"
                    >
                      <EyeOff size={13} color={onGoldText} />
                      <Text style={{ color: onGoldText }} className="text-[11px] font-black">
                        تشغيل وضع العين
                      </Text>
                    </Pressable>

                    <View className="flex-1 items-end">
                      <Text style={{ color: p.inkColor }} className="text-xs font-bold text-right">
                        وضع العين (القراءة الصافية الغامرة)
                      </Text>
                      <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                        يُخفي كل القوائم لتقرأ المصحف بتركيز تام وصفاء كامل
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={{ color: p.accentGold }}
                    className="text-[11px] font-bold text-right pt-0.5"
                  >
                    أزرار اختيارية داخل وضع العين:
                  </Text>
                  <OptionSwitchRow
                    label="إظهار أزرار حجم الخط (− / +)"
                    hint="إبقاء أزرار التكبير والتصغير ظاهرة أثناء وضع القراءة الصافية"
                    value={p.immersiveShowZoom}
                    onChange={p.onToggleImmersiveShowZoom}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentSage}
                  />
                  <OptionSwitchRow
                    label="إظهار أزرار التلاوة وتقليب الآيات"
                    hint="تشغيل التلاوة والانتقال للآية السابقة أو التالية داخل وضع العين"
                    value={p.immersiveShowAudio}
                    onChange={p.onToggleImmersiveShowAudio}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentGold}
                  />
                  <OptionSwitchRow
                    label="إظهار أزرار تقليب الصفحات"
                    hint="التنقل باللمس بين الصفحات بجانب السحب يميناً ويساراً"
                    value={p.immersiveShowPageNav}
                    onChange={p.onToggleImmersiveShowPageNav}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentSage}
                  />
                </View>

                {/* تخصيص الأشرطة في الوضع العادي */}
                <View
                  style={{ backgroundColor: p.paperBg, borderColor: p.borderCol }}
                  className="rounded-2xl border p-3.5 gap-2.5"
                >
                  <View className="items-end">
                    <Text style={{ color: p.accentSage }} className="text-xs font-bold text-right">
                      تخصيص الأشرطة في الوضع العادي
                    </Text>
                    <Text style={{ color: p.mutedInk }} className="text-[11px] text-right mt-0.5">
                      تحكم بإخفاء أو إظهار أي شريط من شاشة المصحف العادية
                    </Text>
                  </View>

                  <OptionSwitchRow
                    label="إخفاء شريط التلاوة السفلي"
                    hint="للقراءة الصامتة دون إظهار مشغّل التلاوة"
                    value={p.hidePlayerBar}
                    onChange={p.onToggleHidePlayerBar}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentSage}
                  />
                  <OptionSwitchRow
                    label="إخفاء أزرار التنقل السفلية"
                    hint="الاكتفاء بالسحب يميناً ويساراً لتقليب الصفحات"
                    value={p.hideBottomNav}
                    onChange={p.onToggleHideBottomNav}
                    bg={p.paperSurface}
                    border={p.borderCol}
                    ink={p.inkColor}
                    muted={p.mutedInk}
                    accent={p.accentSage}
                  />

                  <View className="flex-row-reverse gap-2 pt-0.5">
                    <Pressable
                      onPress={() => p.onSetAllBarsHidden(true)}
                      style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text style={{ color: p.inkColor }} className="text-[11px] font-bold">
                        إخفاء كل الأشرطة
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => p.onSetAllBarsHidden(false)}
                      style={{ backgroundColor: p.paperSurface, borderColor: p.borderCol }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text style={{ color: p.accentSage }} className="text-[11px] font-bold">
                        إظهار كل الأشرطة
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </SectionCard>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <QuranOfflineDownloadModal
        visible={offlineOpen}
        onClose={handleCloseOffline}
      />
    </>
  );
}