import { BookOpen, Check } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/theme';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';

interface NafsiWirdCardProps {
  theme: NafsiThemePalette;
  summary: WirdDailySummary;
  onResume: () => void;
  onComplete: () => void;
}

export function NafsiWirdCard({ theme, summary, onResume, onComplete }: NafsiWirdCardProps) {
  const pct = Math.min(100, Math.round((summary.readPagesToday / Math.max(1, summary.dailyPages)) * 100));
  const khatmahPct = Math.min(100, Math.round((summary.resumePage / 604) * 100));

  return (
    <View style={{ borderTopColor: theme.border, backgroundColor: theme.goldSoftBg }} className="px-4 py-2.5 border-t gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <View style={{ backgroundColor: theme.surface }} className="rounded-full px-2.5 py-0.5">
          <Text maxFontSizeMultiplier={1.25} style={{ color: summary.isCompletedToday ? theme.sage : theme.gold }} className="text-[10px] font-black">
            {summary.isCompletedToday ? `أتممت ورد اليوم ✓ (${khatmahPct}%)` : `متبقي ${summary.remainingPages} ص • المصحف ${khatmahPct}%`}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 flex-1 justify-end">
          <Text maxFontSizeMultiplier={1.3} style={{ color: theme.textPrimary }} className="text-xs font-black text-right" numberOfLines={1}>
            وردك اليومي • {summary.presetTitleAr}
          </Text>
          <BookOpen size={14} color={theme.gold} />
        </View>
      </View>

      <Text maxFontSizeMultiplier={1.25} style={{ color: theme.textSecondary }} className="text-[11px] text-right font-semibold">
        {summary.isCompletedToday
          ? `ما شاء الله! وصلت ص ${summary.resumePage}/604 • يبدأ وردك التالي من ص ${summary.startPage}`
          : `اليوم: ص ${summary.startPage}–${summary.targetEndPage} (${summary.readPagesToday}/${summary.dailyPages}) • وصلت إلى ص ${summary.resumePage}`}
      </Text>

      <View style={{ backgroundColor: theme.surface }} className="h-1.5 w-full rounded-full overflow-hidden">
        <View style={{ width: `${summary.isCompletedToday ? 100 : pct}%`, backgroundColor: summary.isCompletedToday ? theme.sage : theme.gold }} className="h-full rounded-full" />
      </View>

      <View className="flex-row-reverse items-center gap-2">
        <Pressable onPress={onResume} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-1.5 items-center justify-center">
          <Text maxFontSizeMultiplier={1.25} style={{ color: theme.onGold }} className="text-[11px] font-black">
            {summary.isCompletedToday ? `واصل القراءة (ص ${summary.resumePage})` : `أكمل الورد (ص ${summary.resumePage})`}
          </Text>
        </Pressable>
        {!summary.isCompletedToday ? (
          <Pressable onPress={onComplete} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3.5 py-1.5 flex-row-reverse items-center gap-1">
            <Check size={12} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={1.25} className="text-[11px] font-bold text-white">أتممت اليوم</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
