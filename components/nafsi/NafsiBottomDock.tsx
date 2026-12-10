import { useRouter } from 'expo-router';
import { BookOpen, Check, CheckCircle2, ChevronDown, ChevronUp, Clock, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { getGradeBadgeStyle, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiWirdCard } from '@/components/nafsi/NafsiWirdCard';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import type { NafsiThemePalette } from '@/constants/theme';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import type { PropheticDaySnapshot, PropheticSunnahItem, PropheticWindowId, SmartActionWindow } from '@/types/phase2';

interface NafsiBottomDockProps {
  theme: NafsiThemePalette; snapshot: PropheticDaySnapshot; todaySunnah: PropheticSunnahItem;
  completedWindowIds: PropheticWindowId[]; isTodaySunnahDone: boolean; dockExpanded: boolean;
  wirdSummary: WirdDailySummary | null;
  onToggleDock: () => void; onToggleWindow: (win: SmartActionWindow) => void; onToggleSunnah: () => void;
  onResumeWird: () => void; onCompleteWird: () => void; onShowEvidence: (payload: EvidencePayload) => void;
}

export function NafsiBottomDock({
  theme, snapshot, todaySunnah, completedWindowIds, isTodaySunnahDone, dockExpanded,
  wirdSummary, onToggleDock, onToggleWindow, onToggleSunnah, onResumeWird, onCompleteWird, onShowEvidence,
}: NafsiBottomDockProps) {
  const router = useRouter();
  const { height: screenHeight } = useWindowDimensions();
  const visibleWindows = snapshot.activeWindows.filter((w) => w.id !== 'daily_wird');
  const pendingWindows = visibleWindows.filter((w) => !completedWindowIds.includes(w.id));
  const nextPending = pendingWindows[0] ?? null;
  const doneCount = (visibleWindows.length - pendingWindows.length) + (isTodaySunnahDone ? 1 : 0) + (wirdSummary?.isCompletedToday ? 1 : 0);
  const totalCount = visibleWindows.length + 1 + (wirdSummary ? 1 : 0);
  const glassBg = theme.isDark ? 'rgba(14, 19, 25, 0.90)' : 'rgba(251, 248, 241, 0.94)';
  const glassBorder = theme.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(184, 146, 74, 0.30)';
  const sunnahBadge = getGradeBadgeStyle(todaySunnah.grade);

  const openWindowTarget = (win: SmartActionWindow) => {
    if (win.actionParams) { router.push({ pathname: (win.actionRoute ?? '/quran') as never, params: win.actionParams } as never); return; }
    if (win.id === 'kahf_friday') { router.push({ pathname: '/quran', params: { surah: '18' } }); return; }
    if (win.id === 'sleep_wird') { router.push({ pathname: '/quran', params: { surah: '67' } }); return; }
    if (win.actionRoute === '/duas') { router.push({ pathname: '/duas', params: win.actionTab ? { tab: win.actionTab } : undefined }); return; }
    router.push((win.actionRoute ?? '/quran') as never);
  };

  return (
    <View pointerEvents="box-none" className="px-3.5 pb-3">
      <View style={{ backgroundColor: glassBg, borderColor: glassBorder, maxHeight: dockExpanded ? Math.round(screenHeight * 0.62) : undefined }} className="rounded-3xl border overflow-hidden">
        <Pressable onPress={onToggleDock} className="flex-row items-center justify-between px-4 py-3 active:opacity-80">
          <View className="flex-row items-center gap-1.5">
            {dockExpanded ? <ChevronDown size={18} color={theme.textPrimary} /> : <ChevronUp size={18} color={theme.textPrimary} />}
            <Text style={{ color: theme.sage }} className="text-xs font-black">
              {dockExpanded ? 'إخفاء القائمة' : !nextPending && isTodaySunnahDone && (!wirdSummary || wirdSummary.isCompletedToday) ? 'مهام وقتك مكتملة ✓' : 'مهام يومك الآن'}
            </Text>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2 py-0.5"><Text style={{ color: theme.sage }} className="text-[10px] font-black">{doneCount}/{totalCount}</Text></View>
          </View>
          <View className="flex-row items-center gap-1.5"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{snapshot.nextPrayerNameAr} • {snapshot.nextPrayerCountdownAr}</Text><Clock size={14} color={theme.gold} /></View>
        </Pressable>

        {!dockExpanded && snapshot.answerWindow ? (
          <View style={{ borderTopColor: theme.border, backgroundColor: theme.goldSoftBg }} className="flex-row items-center justify-between px-4 py-1.5 border-t gap-2">
            <Text style={{ color: theme.gold }} className="flex-1 text-[11px] font-bold text-right" numberOfLines={1}>{snapshot.answerWindow.titleAr} • {snapshot.answerWindow.countdownAr}</Text>
            <Pressable onPress={() => router.push({ pathname: '/duas', params: { tab: snapshot.answerWindow!.targetTab } })} style={{ backgroundColor: theme.gold }} className="rounded-lg px-2.5 py-1"><Text className="text-[10px] font-bold text-white">ادعُ الآن</Text></Pressable>
          </View>
        ) : null}

        {!dockExpanded && snapshot.prohibitedPrayerWindow ? (
          <View style={{ borderTopColor: theme.border, backgroundColor: theme.coralSoftBg }} className="flex-row items-center justify-between px-4 py-1.5 border-t gap-2">
            <Text style={{ color: theme.coral }} className="flex-1 text-[10px] font-bold text-right" numberOfLines={1}>{snapshot.prohibitedPrayerWindow.titleAr}</Text>
            <Pressable onPress={() => router.push('/tasbih')} style={{ backgroundColor: theme.surface }} className="rounded-lg px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[10px] font-bold">التسبيح</Text></Pressable>
          </View>
        ) : null}

        {!dockExpanded && wirdSummary && !wirdSummary.isCompletedToday ? (
          <NafsiWirdCard theme={theme} summary={wirdSummary} onResume={onResumeWird} onComplete={onCompleteWird} />
        ) : null}

        {!dockExpanded && nextPending ? (
          <View style={{ borderTopColor: theme.border }} className="px-4 py-2.5 border-t gap-2">
            <View><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right" numberOfLines={1}>{nextPending.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5" numberOfLines={1}>{nextPending.timeRangeLabel} • {nextPending.subtitleAr}</Text></View>
            <View className="flex-row-reverse items-center justify-between gap-1.5">
              <Pressable onPress={() => onToggleWindow(nextPending)} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3.5 py-1.5 flex-row-reverse items-center gap-1"><Check size={12} color="#FFF" /><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable>
              <Pressable onPress={() => openWindowTarget(nextPending)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{nextPending.actionLabelAr ?? 'افتح القسم'}</Text></Pressable>
              <Pressable onPress={() => onShowEvidence({ titleAr: nextPending.titleAr, authenticText: nextPending.hadithText, whyEvidenceAr: `${nextPending.subtitleAr}\n${nextPending.timeRangeLabel}`, sourceCitation: nextPending.sourceCitation, grade: nextPending.grade, disputeNote: nextPending.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5 flex-row-reverse items-center gap-1"><ShieldCheck size={11} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary }} className="text-[10px] font-semibold">الدليل</Text></Pressable>
            </View>
          </View>
        ) : !dockExpanded && !isTodaySunnahDone ? (
          <View style={{ borderTopColor: theme.border }} className="flex-row items-center justify-between px-4 py-2.5 border-t gap-2">
            <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right" numberOfLines={1}>سنة اليوم: {todaySunnah.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right" numberOfLines={1}>{todaySunnah.shortActionAr}</Text></View>
            <View className="flex-row items-center gap-1.5"><Pressable onPress={() => onShowEvidence({ titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText, whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation, grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: theme.textSecondary }} className="text-[10px] font-semibold">الدليل</Text></Pressable><Pressable onPress={onToggleSunnah} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5"><Text className="text-[11px] font-bold text-white">أتممت</Text></Pressable></View>
          </View>
        ) : null}

        {dockExpanded ? (
          <ScrollView style={{ borderTopColor: theme.border }} className="border-t" contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
            {wirdSummary ? <NafsiWirdCard theme={theme} summary={wirdSummary} onResume={onResumeWird} onComplete={onCompleteWird} /> : null}
            <View className="px-4 pt-3 gap-2.5">
              <View style={{ backgroundColor: theme.surface, borderColor: isTodaySunnahDone ? theme.sage : theme.gold }} className="rounded-2xl border p-3.5 gap-2">
                <View className="flex-row items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-bold">سنة اليوم</Text><View style={{ backgroundColor: sunnahBadge.bg }} className="rounded-full px-2 py-0.5"><Text style={{ color: sunnahBadge.color }} className="text-[10px] font-bold">{todaySunnah.categoryLabel}</Text></View></View>
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{todaySunnah.titleAr}</Text>
                <View className="flex-row gap-2"><Pressable onPress={onToggleSunnah} style={{ backgroundColor: isTodaySunnahDone ? theme.sageSoftBg : theme.sage }} className="flex-1 flex-row items-center justify-center gap-1 rounded-xl py-2"><CheckCircle2 size={14} color={isTodaySunnahDone ? theme.sage : '#FFF'} /><Text style={{ color: isTodaySunnahDone ? theme.sage : '#FFF' }} className="text-xs font-bold">{isTodaySunnahDone ? 'أتممت السنة ✓' : 'أتممت السنة'}</Text></Pressable><Pressable onPress={() => onShowEvidence({ titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText, whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation, grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote })} style={{ backgroundColor: theme.surfaceElevated }} className="flex-row items-center gap-1 rounded-xl px-3 py-2"><BookOpen size={13} color={theme.textPrimary} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الدليل</Text></Pressable></View>
              </View>
              {visibleWindows.map((win) => {
                const isDone = completedWindowIds.includes(win.id);
                return (
                  <View key={win.id} style={{ backgroundColor: theme.surface, borderColor: isDone ? theme.sage : theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between gap-2">
                    <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{win.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5">{win.timeRangeLabel}</Text></View>
                    <View className="flex-row items-center gap-1.5"><Pressable onPress={() => openWindowTarget(win)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{win.actionLabelAr ?? 'افتح'}</Text></Pressable><Pressable onPress={() => onToggleWindow(win)} style={{ backgroundColor: isDone ? theme.sage : theme.sageSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: isDone ? '#FFF' : theme.sage }} className="text-[11px] font-bold">{isDone ? 'تم ✓' : 'أتممت'}</Text></Pressable></View>
                  </View>
                );
              })}
              <PrayerStripCard snapshot={snapshot} />
            </View>
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
