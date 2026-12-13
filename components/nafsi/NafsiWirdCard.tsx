import { BookOpen, Check, Clock, SlidersHorizontal } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { NafsiThemePalette } from '@/constants/theme';
import { pauseWirdProgressAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';

export function NafsiWirdCard({
  theme, summary, onResume, onComplete, onChangeWird, onPaused, hideWhenCompleted = false, compact = false,
}: {
  theme: NafsiThemePalette; summary: WirdDailySummary; onResume: () => void;
  onComplete: () => void; onChangeWird: () => void; onPaused?: (next: WirdDailySummary) => void;
  hideWhenCompleted?: boolean; compact?: boolean;
}) {
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const fadeOpacity = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pausedNote, setPausedNote] = useState(summary.isPausedToday);
  useEffect(() => { setPausedNote(summary.isPausedToday); }, [summary.isPausedToday]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const animStyle = useAnimatedStyle(() => ({ opacity: fadeOpacity.value }));
  const pct = summary.progressPct ?? Math.min(100, Math.round((summary.readPagesToday / Math.max(1, summary.dailyPages)) * 100));

  if (summary.isCompletedToday) {
    if (hideWhenCompleted) return null;
    return (
      <View style={{ borderTopColor: theme.border, backgroundColor: theme.sageSoftBg }} className="px-4 py-2 border-t flex-row-reverse items-center justify-between gap-2">
        <Text style={{ color: theme.sage }} className="text-[11px] font-black flex-1 text-right">✓ أتممت ورد اليوم • إجمالي الأوراد: {summary.completedWirdsCount}</Text>
        <Pressable onPress={onChangeWird} style={{ backgroundColor: theme.surface }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"><SlidersHorizontal size={11} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">تغيير</Text></Pressable>
      </View>
    );
  }

  const handleFadeComplete = () => {
    if (reduceMotion) { onComplete(); return; }
    if (timerRef.current) return;
    fadeOpacity.value = withTiming(0, { duration: 220 });
    timerRef.current = setTimeout(() => { timerRef.current = null; onComplete(); fadeOpacity.value = 1; }, 230);
  };
  const handlePauseLater = () => {
    setPausedNote(true);
    const q = useQuranStore.getState();
    void pauseWirdProgressAsync(summary.resumePage, pct, q.lastPage === summary.resumePage ? q.lastSurah : undefined, q.lastPage === summary.resumePage ? q.lastAyah : undefined).then((next) => onPaused?.(next)).catch(() => {});
  };

  if (compact) {
    return (
      <Reanimated.View style={[animStyle, { backgroundColor: theme.isDark ? 'rgba(14, 19, 25, 0.88)' : 'rgba(255, 255, 255, 0.90)', borderColor: theme.gold }]} className="rounded-3xl border px-3.5 py-2.5 gap-1.5">
        <View className="flex-row-reverse items-center justify-between gap-2">
          <View className="flex-row-reverse items-center gap-1.5 flex-1"><BookOpen size={13} color={theme.gold} /><Text numberOfLines={1} style={{ color: theme.textPrimary }} className="text-[11px] font-black text-right flex-1">{summary.presetTitleAr} (ص {summary.startPage}–{summary.targetEndPage}) • متبقي {summary.remainingPages} ص</Text></View>
          <Pressable onPress={onChangeWird} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2 py-0.5"><SlidersHorizontal size={11} color={theme.gold} /></Pressable>
        </View>
        <View style={{ backgroundColor: theme.surfaceElevated }} className="h-1.5 w-full rounded-full overflow-hidden"><View style={{ width: pct + '%', backgroundColor: theme.gold }} className="h-full rounded-full" /></View>
        <View className="flex-row-reverse items-center gap-1.5">
          <Pressable onPress={onResume} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-1.5 items-center"><Text style={{ color: theme.onGold }} className="text-[11px] font-black">{pausedNote ? `متابعة ص ${summary.resumePage}` : `اقرأ وردك (ص ${summary.resumePage})`}</Text></Pressable>
          <Pressable onPress={handlePauseLater} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">لاحقاً</Text></Pressable>
          <Pressable onPress={handleFadeComplete} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5 flex-row-reverse items-center gap-1"><Check size={11} color="#FFF" /><Text className="text-white text-[10px] font-black">أتممت</Text></Pressable>
        </View>
      </Reanimated.View>
    );
  }

  return (
    <Reanimated.View style={[animStyle, { borderTopColor: theme.border, backgroundColor: theme.goldSoftBg }]} className="px-4 py-2.5 border-t gap-2">
      <View className="flex-row items-center justify-between gap-2">
        <Pressable onPress={onChangeWird} style={{ backgroundColor: theme.surface }} className="rounded-full px-2.5 py-0.5 flex-row-reverse items-center gap-1"><SlidersHorizontal size={10} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-black">تغيير الورد</Text></Pressable>
        <View className="flex-row items-center gap-1.5 flex-1 justify-end"><Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right" numberOfLines={1}>{summary.presetTitleAr} • المنجز: {summary.completedWirdsCount}</Text><BookOpen size={14} color={theme.gold} /></View>
      </View>
      <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right font-semibold">نطاق اليوم: ص {summary.startPage}–{summary.targetEndPage}</Text><Text style={{ color: theme.gold }} className="text-[10px] font-black">المنجز {summary.readPagesToday} ص ({pct}%) • المتبقي {summary.remainingPages} ص</Text></View>
      <View style={{ backgroundColor: theme.surface }} className="h-2 w-full rounded-full overflow-hidden"><View style={{ width: pct + '%', backgroundColor: theme.gold }} className="h-full rounded-full" /></View>
      {pausedNote ? <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">✓ حُفظ موضعك عند ص {summary.resumePage}</Text> : null}
      <View className="flex-row-reverse items-center gap-1.5">
        <Pressable onPress={onResume} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-1.5 items-center justify-center"><Text style={{ color: theme.onGold }} className="text-[11px] font-black">{pausedNote ? 'متابعة من ص ' + summary.resumePage : 'اقرأ وردك (ص ' + summary.resumePage + ')'}</Text></Pressable>
        <Pressable onPress={handlePauseLater} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1"><Clock size={11} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">إكمال لاحقاً</Text></Pressable>
        <Pressable onPress={handleFadeComplete} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5 flex-row-reverse items-center gap-1"><Check size={12} color="#FFF" /><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable>
      </View>
    </Reanimated.View>
  );
}
