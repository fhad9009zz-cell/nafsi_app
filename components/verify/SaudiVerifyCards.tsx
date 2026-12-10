import { useRouter } from 'expo-router';
import { BookOpen, ExternalLink, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { buildLibrarySearchUrl, SAUDI_OFFICIAL_PORTALS, type SaudiVerifyEntry } from '@/data/saudiVerifyKb';
import { getEncyclopediaGradeMeta } from '@/lib/arabicNormalize';
import { getAyahPageNumber, getAyahRangeSync, getSurahMeta } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import type { DorarHadithResult } from '@/lib/verifyHybridEngine';

export function DorarResultCard({ item }: { item: DorarHadithResult }) {
  const theme = useNafsiTheme();
  const badge = getEncyclopediaGradeMeta(item.grade);
  return (
    <View style={{ backgroundColor: theme.surface, borderColor: badge.color }} className="rounded-3xl border p-4 mb-3 gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.shortLabelAr}</Text></View>
        <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تخريج الدرر السنية (مباشر)</Text>
      </View>
      <Text maxFontSizeMultiplier={1.3} style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right font-semibold">{item.matnAr}</Text>
      <Text maxFontSizeMultiplier={1.25} style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
        الراوي: {item.rawiAr} • المحدث: {item.muhaddithAr} • المصدر: {item.sourceAr} ({item.pageOrNumberAr}) • الحكم: {item.rulingAr}
      </Text>
    </View>
  );
}

export function SaudiKbEntryCard({ item, onOpenUrl }: { item: SaudiVerifyEntry; onOpenUrl: (url: string) => void }) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const badge = getEncyclopediaGradeMeta(item.grade);
  const ayahs = item.quranRef ? getAyahRangeSync(item.quranRef.surah, item.quranRef.ayah, item.quranRef.ayahEnd ?? item.quranRef.ayah) : [];
  const surahName = item.quranRef ? getSurahMeta(item.quranRef.surah).name : '';

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3 gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.shortLabelAr}</Text></View>
        <Text style={{ color: theme.sage }} className="text-[11px] font-bold">{item.subTopicAr}</Text>
      </View>
      <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{item.questionOrTitleAr}</Text>
      <Text style={{ color: theme.textSecondary }} className="text-xs leading-6 text-right">{item.summaryVerdictAr}</Text>
      <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right">{item.evidenceDetailsAr}</Text>
      {ayahs.length > 0 && item.quranRef ? (
        <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1.5">
          <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }} className="text-sm leading-7 text-right">{ayahs.map((a) => a.uthmaniText).join(' ')}</Text>
          <Pressable onPress={() => { const q = item.quranRef!; const p = prepareQuranJumpAndReturn({ ...q, page: getAyahPageNumber(q.surah, q.ayah) }, item.questionOrTitleAr, '/verify'); router.push({ pathname: '/quran', params: p }); }} className="flex-row-reverse items-center gap-1 self-start">
            <BookOpen size={12} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[11px] font-bold">افتح {surahName} في المصحف</Text>
          </Pressable>
        </View>
      ) : null}
      <View className="flex-row-reverse items-center justify-between gap-2 pt-2 border-t" style={{ borderTopColor: theme.border }}>
        <Text style={{ color: theme.textMuted }} className="text-[10px] text-right flex-1">{item.scholarRefAr}</Text>
        <Pressable onPress={() => onOpenUrl(item.officialUrl)} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"><ExternalLink size={11} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[10px] font-bold">المرجع الرسمي</Text></Pressable>
      </View>
    </View>
  );
}

export function DirectLibrarySearchList({ query, onOpenUrl }: { query: string; onOpenUrl: (url: string) => void }) {
  const theme = useNafsiTheme();
  const hasQ = query.trim().length >= 2;
  const portals = hasQ ? SAUDI_OFFICIAL_PORTALS.filter((x) => x.id !== 'kfqc') : SAUDI_OFFICIAL_PORTALS;

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 mb-3 gap-2.5">
      <View className="flex-row-reverse items-center gap-1.5">
        <Sparkles size={15} color={theme.gold} />
        <Text maxFontSizeMultiplier={1.25} style={{ color: theme.gold }} className="text-xs font-black flex-1 text-right">
          {hasQ ? `بحث مباشر في المكتبات السعودية عن: «${query.trim()}»` : 'بوابات المرجعية السعودية الرسمية'}
        </Text>
      </View>
      {portals.map((p) => (
        <Pressable key={p.id} onPress={() => onOpenUrl(buildLibrarySearchUrl(p.id, query))} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between gap-2">
          <ExternalLink size={14} color={theme.sage} />
          <View className="flex-1">
            <Text maxFontSizeMultiplier={1.25} style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{hasQ ? `ابحث في ${p.nameAr}` : p.nameAr}</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{p.descAr}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
