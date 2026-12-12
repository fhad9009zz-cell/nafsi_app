import { useRouter } from 'expo-router';
import { BookOpen, Check, CheckCircle2, ChevronDown, ChevronUp, Clock, ShieldCheck, Volume2 } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Reanimated, { LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getGradeBadgeStyle, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiWirdCard } from '@/components/nafsi/NafsiWirdCard';
import { PrayerStreakBadge } from '@/components/nafsi/PrayerStreakBadge';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import type { NafsiThemePalette } from '@/constants/theme';
import { formatTaskCountdownAr } from '@/lib/propheticTimeEngine';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import { playHumanVoiceReminderAsync } from '@/lib/voiceReminder';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { PropheticDaySnapshot, PropheticSunnahItem, PropheticWindowId, SmartActionWindow } from '@/types/phase2';


interface NafsiBottomDockProps {
  theme: NafsiThemePalette; snapshot: PropheticDaySnapshot; todaySunnah: PropheticSunnahItem;
  completedWindowIds: PropheticWindowId[]; isTodaySunnahDone: boolean; dockExpanded: boolean;
  wirdSummary: WirdDailySummary | null;
  onToggleDock: () => void; onToggleWindow: (win: SmartActionWindow) => void; onToggleSunnah: () => void;
  onResumeWird: () => void; onCompleteWird: () => void; onChangeWird: () => void; onPausedWird?: (summary: WirdDailySummary) => void; onShowEvidence: (payload: EvidencePayload) => void;
}

function FadingTaskRow({ children, onDone, reduceMotion }: { children: (triggerDone: () => void) => React.ReactNode; onDone: () => void; reduceMotion: boolean }) {
  const opacity = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
  const triggerDone = () => {
    if (reduceMotion) { onDone(); return; }
    if (timerRef.current) return;
    opacity.value = withTiming(0, { duration: 220 });
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onDone();
      opacity.value = 1;
    }, 225);
  };
  return <Reanimated.View layout={reduceMotion ? undefined : LinearTransition.duration(200)} style={animStyle}>{children(triggerDone)}</Reanimated.View>;
}

export function NafsiBottomDock({ theme, snapshot, todaySunnah, completedWindowIds, isTodaySunnahDone, dockExpanded, wirdSummary, onToggleDock, onToggleWindow, onToggleSunnah, onResumeWird, onCompleteWird, onChangeWird, onPausedWird, onShowEvidence }: NafsiBottomDockProps) {
  const router = useRouter();
  const { height: screenHeight } = useWindowDimensions();
  const [showCompleted, setShowCompleted] = useState(false);
  const visibleWindows = snapshot.activeWindows.filter((w) => w.id !== 'daily_wird');
  const pendingWindows = visibleWindows.filter((w) => !completedWindowIds.includes(w.id));
  const completedWindows = visibleWindows.filter((w) => completedWindowIds.includes(w.id));
  const nextPending = pendingWindows[0] ?? null;
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const nextCountdown = nextPending ? formatTaskCountdownAr(nextPending.expiresAtMs) : null;
  const doneCount = completedWindows.length + (isTodaySunnahDone ? 1 : 0) + (wirdSummary?.isCompletedToday ? 1 : 0);
  const totalCount = visibleWindows.length + 1 + (wirdSummary ? 1 : 0);
  const glassBg = theme.isDark ? 'rgba(14, 19, 25, 0.90)' : 'rgba(251, 248, 241, 0.94)';
  const glassBorder = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(184, 146, 74, 0.30)';
  const sunnahBadge = getGradeBadgeStyle(todaySunnah.grade);
  const openTarget = (win: SmartActionWindow) => {
    if (win.actionParams) { router.push({ pathname: (win.actionRoute ?? '/quran') as never, params: win.actionParams } as never); return; }
    if (win.id === 'kahf_friday') { router.push({ pathname: '/quran', params: { surah: '18' } }); return; }
    if (win.id === 'sleep_wird') { router.push({ pathname: '/quran', params: { surah: '67' } }); return; }
    if (win.actionRoute === '/duas') { router.push({ pathname: '/duas', params: win.actionTab ? { tab: win.actionTab } : undefined }); return; }
    router.push((win.actionRoute ?? '/quran') as never);
  };

  return (
    <View pointerEvents="box-none" className="px-3.5 pb-3">
      <View style={{ backgroundColor: glassBg, borderColor: glassBorder, maxHeight: dockExpanded ? Math.round(screenHeight * 0.64) : undefined }} className="rounded-3xl border overflow-hidden">
        <Pressable onPress={onToggleDock} className="flex-row items-center justify-between px-4 py-3 active:opacity-80">
          <View className="flex-row items-center gap-1.5">
            {dockExpanded ? <ChevronDown size={18} color={theme.textPrimary} /> : <ChevronUp size={18} color={theme.textPrimary} />}
            <Text style={{ color: theme.sage }} className="text-xs font-black">{dockExpanded ? 'إخفاء القائمة' : !nextPending && isTodaySunnahDone ? 'مهام وقتك مكتملة ✓' : `المهمة التالية (${pendingWindows.length + (isTodaySunnahDone ? 0 : 1)})`}</Text>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2 py-0.5"><Text style={{ color: theme.sage }} className="text-[10px] font-black">{doneCount}/{totalCount}</Text></View>
          </View>
          <View className="flex-row items-center gap-1.5"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{snapshot.nextPrayerNameAr} • {snapshot.nextPrayerCountdownAr}</Text><Clock size={14} color={theme.gold} /></View>
        </Pressable>
        {!dockExpanded ? <PrayerStreakBadge compact dateKey={snapshot.gregorianDateKey} /> : null}
        {!dockExpanded && wirdSummary ? <NafsiWirdCard theme={theme} summary={wirdSummary} onResume={onResumeWird} onComplete={onCompleteWird} onChangeWird={onChangeWird} onPaused={onPausedWird} /> : null}
        {!dockExpanded && nextPending ? (
          <FadingTaskRow key={nextPending.id} reduceMotion={reduceMotion} onDone={() => onToggleWindow(nextPending)}>{(triggerDone) => (
            <View style={{ borderTopColor: theme.border }} className="px-4 py-2.5 border-t gap-2">
              <View><View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right flex-1" numberOfLines={1}>{nextPending.titleAr}</Text>{nextCountdown ? <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2 py-0.5"><Text style={{ color: theme.gold }} className="text-[10px] font-black">{nextCountdown}</Text></View> : null}</View><Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5" numberOfLines={1}>{nextPending.timeRangeLabel} • {nextPending.subtitleAr}</Text></View>
              <View className="flex-row-reverse items-center justify-between gap-1.5">
                <Pressable onPress={triggerDone} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3.5 py-1.5 flex-row-reverse items-center gap-1"><Check size={12} color="#FFF" /><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable>
                <Pressable onPress={() => openTarget(nextPending)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{nextPending.actionLabelAr ?? 'افتح القسم'}</Text></Pressable>
                {nextPending.id === 'sleep_wird' ? <Pressable onPress={() => { void playHumanVoiceReminderAsync('sleep_wird', `${nextPending.titleAr}. ${nextPending.subtitleAr}`, { enabled: true }); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5 flex-row-reverse items-center gap-1"><Volume2 size={11} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-semibold">تذكير</Text></Pressable> : null}<Pressable onPress={() => onShowEvidence({ titleAr: nextPending.titleAr, authenticText: nextPending.hadithText, whyEvidenceAr: `${nextPending.subtitleAr}\n${nextPending.timeRangeLabel}`, sourceCitation: nextPending.sourceCitation, grade: nextPending.grade, disputeNote: nextPending.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5 flex-row-reverse items-center gap-1"><ShieldCheck size={11} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary }} className="text-[10px] font-semibold">الدليل</Text></Pressable>
              </View>
            </View>
          )}</FadingTaskRow>
        ) : !dockExpanded && !isTodaySunnahDone ? (
          <FadingTaskRow key="today-sunnah" reduceMotion={reduceMotion} onDone={onToggleSunnah}>{(triggerDone) => (
            <View style={{ borderTopColor: theme.border }} className="flex-row items-center justify-between px-4 py-2.5 border-t gap-2">
              <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right" numberOfLines={1}>سنة اليوم: {todaySunnah.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right" numberOfLines={1}>{todaySunnah.shortActionAr}</Text></View>
              <View className="flex-row items-center gap-1.5"><Pressable onPress={() => onShowEvidence({ titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText, whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation, grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: theme.textSecondary }} className="text-[10px] font-semibold">الدليل</Text></Pressable><Pressable onPress={triggerDone} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5"><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable></View>
            </View>
          )}</FadingTaskRow>
        ) : null}
        {dockExpanded ? (
          <ScrollView style={{ borderTopColor: theme.border }} className="border-t" contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
            {wirdSummary ? <NafsiWirdCard theme={theme} summary={wirdSummary} onResume={onResumeWird} onComplete={onCompleteWird} onChangeWird={onChangeWird} onPaused={onPausedWird} /> : null}
            <View className="px-4 pt-3 gap-2.5">
              {pendingWindows.map((win) => (
                <FadingTaskRow key={win.id} reduceMotion={reduceMotion} onDone={() => onToggleWindow(win)}>{(triggerDone) => (
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between gap-2">
                    <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{win.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5">{win.timeRangeLabel}{formatTaskCountdownAr(win.expiresAtMs) ? ` • ${formatTaskCountdownAr(win.expiresAtMs)}` : ''}</Text></View>
                    <View className="flex-row items-center gap-1.5"><Pressable onPress={() => openTarget(win)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{win.actionLabelAr ?? 'افتح'}</Text></Pressable><Pressable onPress={triggerDone} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">أتممت</Text></Pressable></View>
                  </View>
                )}</FadingTaskRow>
              ))}
              {!isTodaySunnahDone ? (
                <FadingTaskRow key="exp-sunnah" reduceMotion={reduceMotion} onDone={onToggleSunnah}>{(triggerDone) => (
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2">
                    <View className="flex-row items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-bold">سنة اليوم</Text><View style={{ backgroundColor: sunnahBadge.bg }} className="rounded-full px-2 py-0.5"><Text style={{ color: sunnahBadge.color }} className="text-[10px] font-bold">{todaySunnah.categoryLabel}</Text></View></View>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{todaySunnah.titleAr}</Text>
                    <View className="flex-row gap-2"><Pressable onPress={triggerDone} style={{ backgroundColor: theme.sage }} className="flex-1 flex-row items-center justify-center gap-1 rounded-xl py-2"><CheckCircle2 size={14} color="#FFF" /><Text className="text-xs font-bold text-white">أتممت السنة</Text></Pressable><Pressable onPress={() => onShowEvidence({ titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText, whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation, grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="flex-row items-center gap-1 rounded-xl px-3 py-2"><BookOpen size={13} color={theme.textPrimary} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الدليل</Text></Pressable></View>
                  </View>
                )}</FadingTaskRow>
              ) : null}
              {completedWindows.length > 0 ? (
                <Pressable onPress={() => setShowCompleted((v) => !v)} className="py-1.5 items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">{showCompleted ? 'إخفاء المنجز' : `عرض المهام المنجزة (${completedWindows.length})`}</Text></Pressable>
              ) : null}
              {showCompleted ? completedWindows.map((win) => (
                <Pressable key={win.id} onPress={() => onToggleWindow(win)} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-2.5 flex-row-reverse items-center justify-between opacity-75">
                  <Text style={{ color: theme.sage }} className="text-xs font-bold text-right flex-1">✓ {win.titleAr}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px]">تراجع</Text>
                </Pressable>
              )) : null}
              <PrayerStreakBadge dateKey={snapshot.gregorianDateKey} />
              <PrayerStripCard snapshot={snapshot} />
            </View>
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
