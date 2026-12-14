import { Award, BarChart3, CheckCircle2, Flame, Target, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { countCompletedPrayersInDay, usePrayerStreakStore } from '@/store/usePrayerStreakStore';

const EMPTY_WINDOWS: readonly string[] = [];

export function AchievementDashboardModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const [wird, setWird] = useState<WirdDailySummary | null>(null);
  useEffect(() => { if (visible) void getWirdDailySummaryAsync().then(setWird).catch(() => {}); }, [visible]);

  const todayKey = formatGregorianDateKey(new Date());
  const logsByDate = usePrayerStreakStore((s) => s.logsByDate);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const longestStreak = usePrayerStreakStore((s) => s.longestStreakDays);
  const completedWindows = useNafsiStore((s) => s.completedWindowsByDate[todayKey]) ?? EMPTY_WINDOWS;
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);
  const totalTasbeeh = useDhikrStore((s) => s.totalTasbeehCount);
  const qaRounds = useMajalisStatsStore((s) => s.totalRounds);
  const qaCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const qaTotal = useMajalisStatsStore((s) => s.totalQuestions);
  const todayQa = useMajalisStatsStore((s) => s.todayDateKey === todayKey ? s.todayQuestionsCount : 0);
  const badges = useMajalisStatsStore((s) => s.unlockedBadges?.length ?? 0);
  const dailyTasbeehGoal = useAppPrefsStore((s) => s.dailyTasbeehGoal || 100);
  const dailyQaGoal = useAppPrefsStore((s) => s.dailyQaGoal || 5);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);

  const todayPrayers = countCompletedPrayersInDay(logsByDate[todayKey]);
  const adhkarCompleted = Object.values(dailyDhikrCounts).filter((v) => v > 0).length;
  const wirdPct = wird ? (wird.isCompletedToday ? 100 : wird.progressPct) : 0;
  const qaPct = Math.min(100, Math.round((todayQa / Math.max(1, dailyQaGoal)) * 100));
  const prayerPct = Math.round((todayPrayers / 5) * 100);
  const overallPct = Math.round((prayerPct + wirdPct + Math.min(100, adhkarCompleted * 10) + qaPct) / 4);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    const k = formatGregorianDateKey(d);
    return { key: k, dayNum: d.getDate(), cnt: countCompletedPrayersInDay(logsByDate[k]) };
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 justify-end pt-10">
        <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[90%] rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable>
            <View className="flex-row-reverse items-center gap-2"><BarChart3 size={18} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-base font-black">لوحة متابعة الأهداف والإنجاز</Text></View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 38, gap: 12 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
              <View className="flex-row-reverse items-center justify-between">
                <View><Text style={{ color: theme.gold }} className="text-xs font-black text-right">مؤشر إنجازك اليومي الموحّد</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right">الصلوات • الأذكار • الورد • سؤال وجواب</Text></View>
                <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl px-3.5 py-2"><Text style={{ color: theme.sage }} className="text-lg font-black">{overallPct}%</Text></View>
              </View>
              <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2.5 w-full rounded-full overflow-hidden"><View style={{ width: `${overallPct}%`, backgroundColor: theme.sage }} className="h-full rounded-full" /></View>
              <View className="flex-row-reverse justify-around pt-1">
                <View className="items-center"><Flame size={15} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">{currentStreak} ي</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">تتابع حالي</Text></View>
                <View className="items-center"><CheckCircle2 size={15} color={theme.sage} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">{todayPrayers}/5</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">صلوات اليوم</Text></View>
                <View className="items-center"><Award size={15} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">{badges}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">أوسمة العلم</Text></View>
                <View className="items-center"><Target size={15} color={theme.sky} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">{totalTasbeeh}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">مجموع التسبيح</Text></View>
              </View>
            </View>

            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">الالتزام خلال آخر ٧ أيام (صلوات اليوم الخمس)</Text>
              <View className="flex-row-reverse items-end justify-between gap-2 pt-2" style={{ height: 92 }}>
                {last7Days.map((d) => (
                  <View key={d.key} className="flex-1 items-center gap-1">
                    <View style={{ backgroundColor: theme.surfaceElevated, height: 58 }} className="w-full rounded-xl justify-end overflow-hidden">
                      <View style={{ height: `${Math.round((d.cnt / 5) * 100)}%`, backgroundColor: d.cnt === 5 ? theme.sage : theme.gold }} className="w-full rounded-xl" />
                    </View>
                    <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">{d.dayNum}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">تخصيص أهدافك اليومية</Text>
              <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">هدف التسبيح اليومي:</Text><View className="flex-row-reverse gap-1.5">{([100, 300, 1000] as const).map((g) => <Pressable key={g} onPress={() => updatePrefs({ dailyTasbeehGoal: g })} style={{ backgroundColor: dailyTasbeehGoal === g ? theme.sage : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: dailyTasbeehGoal === g ? '#FFF' : theme.textPrimary }} className="text-[11px] font-black">{g}</Text></Pressable>)}</View></View>
              <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">هدف أسئلة العلم يومياً:</Text><View className="flex-row-reverse gap-1.5">{([5, 10, 15] as const).map((g) => <Pressable key={g} onPress={() => updatePrefs({ dailyQaGoal: g })} style={{ backgroundColor: dailyQaGoal === g ? theme.gold : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: dailyQaGoal === g ? theme.onGold : theme.textPrimary }} className="text-[11px] font-black">{g}</Text></Pressable>)}</View></View>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right pt-1">الأطول في الصلوات: {longestStreak} يوم • مهام اليوم المنجزة: {completedWindows.length} • إتقان سؤال وجواب: {qaTotal > 0 ? Math.round((qaCorrect / qaTotal) * 100) : 0}% ({qaRounds} جولات)</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
