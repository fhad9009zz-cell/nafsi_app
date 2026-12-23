import React, { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  TajweedSkiaText,
  useQuranSkiaFont,
  type SkiaAyahSegment,
  type TajweedTapHit,
} from '@/components/quran/TajweedSkiaText';
import { getQuranThemeMeta } from '@/data/waqfGlossary';
import { getSurahMeta } from '@/lib/quranDb';
import {
  findThemeRangeForAyah,
  getPageThemesMapAsync,
  resolveThematicSlotBg,
  THEMATIC_PASTEL_SLOTS,
  type QuranThemeRange,
} from '@/lib/quranThemesDb';
import { getMushafThemePreset } from '@/components/quran/QuranMushafThemes';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { HifzMaskMode } from '@/store/useQuranAudioStore';
import type {
  MushafViewMode,
  QuranAyahRecord,
  TajweedPaletteId,
  ThematicColorScheme,
  ThematicIntensityMode,
} from '@/types/quran';

export interface PageSurahSection {
  surah: number;
  ayahs: QuranAyahRecord[];
}

export interface SurahPageGroup {
  page: number;
  surah: number;
  ayahs: QuranAyahRecord[];
}

const EMPTY_THEME_RANGES: QuranThemeRange[] = [];
const surahThemeRangesCache = new Map<string, QuranThemeRange[]>();
const surahThemeRangesInflight = new Map<string, Promise<QuranThemeRange[]>>();

async function loadSurahThemeRangesCached(
  surahId: number,
  scheme: Exclude<ThematicColorScheme, 'general_axes'>
): Promise<QuranThemeRange[]> {
  const cacheKey = `${scheme}:${surahId}`;
  const cached = surahThemeRangesCache.get(cacheKey);
  if (cached) return cached;

  const inflight = surahThemeRangesInflight.get(cacheKey);
  if (inflight) return inflight;

  const req = getPageThemesMapAsync([surahId], scheme)
    .then((rows) => {
      if (surahThemeRangesCache.size >= 40) {
        const oldestKey = surahThemeRangesCache.keys().next().value;
        if (oldestKey) surahThemeRangesCache.delete(oldestKey);
      }
      surahThemeRangesCache.set(cacheKey, rows);
      return rows;
    })
    .catch(() => EMPTY_THEME_RANGES)
    .finally(() => {
      surahThemeRangesInflight.delete(cacheKey);
    });

  surahThemeRangesInflight.set(cacheKey, req);
  return req;
}

function useSurahThemeRanges(
  surah: number,
  thematicColoringEnabled: boolean,
  thematicScheme: ThematicColorScheme,
  propRanges?: readonly QuranThemeRange[]
): readonly QuranThemeRange[] {
  const [loadedRanges, setLoadedRanges] = useState<QuranThemeRange[]>(() => {
    if (propRanges || !thematicColoringEnabled || thematicScheme === 'general_axes') {
      return EMPTY_THEME_RANGES;
    }
    return surahThemeRangesCache.get(`${thematicScheme}:${surah}`) ?? EMPTY_THEME_RANGES;
  });

  useEffect(() => {
    if (propRanges || !thematicColoringEnabled || thematicScheme === 'general_axes') {
      setLoadedRanges(EMPTY_THEME_RANGES);
      return;
    }

    const cacheKey = `${thematicScheme}:${surah}`;
    const cached = surahThemeRangesCache.get(cacheKey);
    if (cached) {
      setLoadedRanges(cached);
      return;
    }

    let active = true;
    setLoadedRanges(EMPTY_THEME_RANGES);
    void loadSurahThemeRangesCached(surah, thematicScheme).then((rows) => {
      if (active) setLoadedRanges(rows);
    });

    return () => {
      active = false;
    };
  }, [propRanges, thematicColoringEnabled, thematicScheme, surah]);

  return useMemo(() => {
    if (propRanges) return propRanges;
    if (!thematicColoringEnabled || thematicScheme === 'general_axes') {
      return EMPTY_THEME_RANGES;
    }
    const cached = surahThemeRangesCache.get(`${thematicScheme}:${surah}`);
    if (cached) return cached;
    if (
      loadedRanges.length > 0 &&
      loadedRanges[0].surahId === surah &&
      loadedRanges[0].schemeType === thematicScheme
    ) {
      return loadedRanges;
    }
    return EMPTY_THEME_RANGES;
  }, [propRanges, thematicColoringEnabled, thematicScheme, surah, loadedRanges]);
}

function resolveAyahThemeMeta(
  ayah: QuranAyahRecord,
  thematicColoringEnabled: boolean,
  thematicScheme: ThematicColorScheme,
  thematicIntensity: ThematicIntensityMode,
  isNight: boolean,
  paperBg: string,
  themeRanges: readonly QuranThemeRange[]
) {
  if (!thematicColoringEnabled) return null;
  const baseMeta = getQuranThemeMeta(ayah.themeCategory, isNight, thematicIntensity, paperBg);
  if (thematicScheme === 'general_axes') return baseMeta;
  const dbTheme = findThemeRangeForAyah(themeRanges, ayah.surah, ayah.ayah);
  if (!dbTheme) return baseMeta;
  const bgSoft = resolveThematicSlotBg(dbTheme.colorSlot, isNight, thematicIntensity, paperBg);
  if (baseMeta) {
    return {
      ...baseMeta,
      bgSoft,
      labelAr: dbTheme.topicTitle,
    };
  }
  return {
    color: THEMATIC_PASTEL_SLOTS[dbTheme.colorSlot]?.labelHex ?? '#5E8C72',
    bgSoft,
    labelAr: dbTheme.topicTitle,
  };
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
export function formatMadinahAyahEnd(num: number): string {
  return String(num).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export const VIEW_MODE_CYCLE: Record<MushafViewMode, MushafViewMode> = {
  mushaf_page: 'verse_cards',
  verse_cards: 'compact_flow',
  compact_flow: 'mushaf_page',
};

export const VIEW_MODE_LABELS: Record<MushafViewMode, string> = {
  mushaf_page: 'صفحة',
  verse_cards: 'آيات',
  compact_flow: 'مدمجة',
};

export const HIFZ_MASK_CYCLE: Record<HifzMaskMode, HifzMaskMode> = {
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
  quranThemeRanges?: readonly QuranThemeRange[];
  onPress: (ayah: QuranAyahRecord) => void;
  onTapTajweedHit: (ayah: QuranAyahRecord, hit: TajweedTapHit) => void;
  onOpenTafsir: (ayah: QuranAyahRecord) => void;
  onLayoutY?: (key: string, y: number) => void;
}

export const AyahCardItem = memo(function AyahCardItem({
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
  quranThemeRanges: propThemeRanges,
  onPress,
  onTapTajweedHit,
  onOpenTafsir,
  onLayoutY,
}: AyahCardItemProps) {
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  const tScheme = useQuranStore((s) => s.thematicScheme);
  const tInt = useQuranStore((s) => s.thematicIntensity);
  const themePreset = getMushafThemePreset(useQuranStore((s) => s.mushafTheme));
  const pBg = themePreset.frameBg || themePreset.paperBg;
  const activeThemeRanges = useSurahThemeRanges(
    ayah.surah,
    thematicColoringEnabled,
    tScheme,
    propThemeRanges
  );
  const ayahKey = `${ayah.surah}:${ayah.ayah}`;
  const themeMeta = resolveAyahThemeMeta(
    ayah,
    thematicColoringEnabled,
    tScheme,
    tInt,
    isNight,
    pBg,
    activeThemeRanges
  );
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
  quranThemeRanges?: readonly QuranThemeRange[];
  focusedTarget: { surah: number; ayah: number } | null;
  selectedAyah: QuranAyahRecord | null;
  playingAyah: { surah: number; ayah: number } | null;
  onSelectAyah: (ayah: QuranAyahRecord) => void;
  onTapTajweedHit: (list: QuranAyahRecord[], hit: TajweedTapHit) => void;
}

export const SurahMushafPageCard = memo(function SurahMushafPageCard({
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
  quranThemeRanges: propThemeRanges,
  focusedTarget,
  selectedAyah,
  playingAyah,
  onSelectAyah,
  onTapTajweedHit,
}: SurahMushafPageCardProps) {
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  const tScheme = useQuranStore((s) => s.thematicScheme);
  const tInt = useQuranStore((s) => s.thematicIntensity);
  const themePreset = getMushafThemePreset(useQuranStore((s) => s.mushafTheme));
  const pBg = frameBg || themePreset.frameBg || themePreset.paperBg;
  const activeThemeRanges = useSurahThemeRanges(
    group.surah,
    thematicColoringEnabled,
    tScheme,
    propThemeRanges
  );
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
        const themeMeta = resolveAyahThemeMeta(
          ayah,
          thematicColoringEnabled,
          tScheme,
          tInt,
          isNight,
          pBg,
          activeThemeRanges
        );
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
    [
      displayAyahs,
      focusedTarget,
      selectedAyah,
      playingAyah,
      thematicColoringEnabled,
      tScheme,
      tInt,
      isNight,
      pBg,
      activeThemeRanges,
      accentGold,
    ]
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
            const themeMeta = resolveAyahThemeMeta(
              ayah,
              thematicColoringEnabled,
              tScheme,
              tInt,
              isNight,
              pBg,
              activeThemeRanges
            );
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
