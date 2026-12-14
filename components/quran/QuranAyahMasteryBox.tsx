import { AlertTriangle, BookOpen, Tag } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import { extractGharibForAyah, findMutashabihForAyah } from '@/data/quranMasteryBank';
import { findThemeRangeForAyah, getPageThemesMapAsync, type QuranThemeRange } from '@/lib/quranThemesDb';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord } from '@/types/quran';

export function QuranAyahMasteryBox({ ayah }: { ayah: QuranAyahRecord }) {
  const theme = useNafsiTheme();
  const thematicScheme = useQuranStore((s) => s.thematicScheme);
  const [themeRanges, setThemeRanges] = useState<QuranThemeRange[]>([]);

  const gharibList = useMemo(() => extractGharibForAyah(ayah.cleanText), [ayah.cleanText]);
  const mutashabihList = useMemo(() => findMutashabihForAyah(ayah.surah, ayah.ayah), [ayah.surah, ayah.ayah]);

  useEffect(() => {
    if (thematicScheme === 'general_axes') {
      setThemeRanges([]);
      return;
    }
    let active = true;
    void getPageThemesMapAsync([ayah.surah], thematicScheme).then((rows) => {
      if (active) setThemeRanges(rows);
    });
    return () => { active = false; };
  }, [ayah.surah, thematicScheme]);

  const activeDbTheme = thematicScheme !== 'general_axes'
    ? findThemeRangeForAyah(themeRanges, ayah.surah, ayah.ayah)
    : null;

  if (!activeDbTheme && gharibList.length === 0 && mutashabihList.length === 0) return null;

  return (
    <View className="gap-2.5 mb-3.5">
      {activeDbTheme ? (
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 gap-1">
          <View className="flex-row-reverse items-center gap-1.5">
            <Tag size={13} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-black">
              {thematicScheme === 'aysar_tafasir' ? 'موضوع أيسر التفاسير' : 'المصحف الموضوعي'}
            </Text>
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{activeDbTheme.topicTitle}</Text>
        </View>
      ) : null}

      {gharibList.length > 0 ? (
        <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 gap-1.5">
          <View className="flex-row-reverse items-center gap-1.5">
            <BookOpen size={13} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-black">كشاف غريب القرآن في هذه الآية</Text>
          </View>
          {gharibList.map((g) => (
            <Text key={g.word} style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
              • <Text className="font-black">{g.word}</Text> ({g.rootHint}): {g.meaningAr}
            </Text>
          ))}
        </View>
      ) : null}

      {mutashabihList.map((m) => (
        <View key={m.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3 gap-1">
          <View className="flex-row-reverse items-center gap-1.5">
            <AlertTriangle size={13} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-black">تنبيه المتشابهات للحفاظ</Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{m.distinctionTipAr}</Text>
        </View>
      ))}
    </View>
  );
}
