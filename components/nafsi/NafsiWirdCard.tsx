import { BookOpen, Check, Clock, SlidersHorizontal } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/theme';
import { pauseWirdProgressAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';

export function NafsiWirdCard({
  theme,
  summary,
  onResume,
  onComplete,
  onChangeWird,
}: {
  theme: NafsiThemePalette;
  summary: WirdDailySummary;
  onResume: () => void;
  onComplete: () => void;
  onChangeWird: () => void;
}) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [pausedNote, setPausedNote] = useState(summary.isPausedToday);
  useEffect(() => { setPausedNote(summary.isPausedToday); }, [summary.isPausedToday]);

  const pct = summary.progressPct ?? Math.min(100, Math.round((summary.readPagesToday / Math.max(1, summary.dailyPages)) * 100));

  if (summary.isCompletedToday) {
    return (
      <View style={{ borderTopColor: theme.border, backgroundColor: theme.sageSoftBg }} className="px-4 py-2 border-t flex-row-reverse items-center justify-between gap-2">
        <Text style={{ color: theme.sage }} className="text-[11px] font-black flex-1 text-right">✓ أتممت ورد اليوم • إجمالي الأوراد المنجزة: {summary.completedWirdsCount}</Text>
        <Pressable onPress={onChangeWird} style={{ backgroundColor: theme.surface }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"><SlidersHorizontal size={11} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">تغيير الورد</Text></Pressable>
      </View>
    );
  }

  const handleFadeComplete = () => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 240, useNativeDriver: true }).start(() => { onComplete(); fadeAnim.setValue(1); });
  };

  const handlePauseLater = () => {
    setPausedNote(true);
    void pauseWirdProgressAsync(summary.resumePage, pct).catch(() => {});
  };

  return (
    <Animated.View style={{ opacity: fadeAnim, borderTopColor: theme.border, backgroundColor: theme.goldSoftBg }} className="px-4 py-2.5 border-t gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Pressable onPress={onChangeWird} style={{ backgroundColor: theme.surface }} className="rounded-full px-2.5 py-0.5 flex-row-reverse items-center gap-1">
          <SlidersHorizontal size={10} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-black">تغيير الورد</Text>
        </Pressable>
        <View className="flex-row items-center gap-1.5 flex-1 justify-end"><Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right" numberOfLines={1}>{summary.presetTitleAr} • المنجز: {summary.completedWirdsCount}</Text><BookOpen size={14} color={theme.gold} /></View>
      </View>
      <View className="flex-row-reverse items-center justify-between">
        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right font-semibold">نطاق اليوم: ص {summary.startPage}–{summary.targetEndPage}</Text>
        <Text style={{ color: theme.gold }} className="text-[10px] font-black">المنجز {summary.readPagesToday} ص ({pct}%) • المتبقي {summary.remainingPages} ص</Text>
      </View>
      <View style={{ backgroundColor: theme.surface }} className="h-2 w-full rounded-full overflow-hidden"><View style={{ width: `${pct}%`, backgroundColor: theme.gold }} className="h-full rounded-full" /></View>
      {pausedNote ? <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">✓ حُفظ موضعك لإكماله لاحقاً عند ص {summary.resumePage}</Text> : null}
      <View className="flex-row-reverse items-center gap-1.5">
        <Pressable onPress={onResume} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-1.5 items-center justify-center"><Text style={{ color: theme.onGold }} className="text-[11px] font-black">{pausedNote ? `متابعة من ص ${summary.resumePage}` : `اقرأ وردك (ص ${summary.resumePage})`}</Text></Pressable>
        <Pressable onPress={handlePauseLater} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1"><Clock size={11} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">إكمال لاحقاً</Text></Pressable>
        <Pressable onPress={handleFadeComplete} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5 flex-row-reverse items-center gap-1"><Check size={12} color="#FFF" /><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable>
      </View>
    </Animated.View>
  );
}
