import { useRouter } from 'expo-router';
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import type { PropheticStationSpec } from '@/components/nafsi/propheticDayData';
import type { EvaluatedStation, PropheticDayEvaluation } from '@/components/nafsi/propheticDayEval';
import type { NafsiThemePalette } from '@/constants/theme';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, usePrayerStreakStore, type DailyPrayerKey } from '@/store/usePrayerStreakStore';

interface Props {
  theme: NafsiThemePalette; dateKey: string; nextPrayerNameAr: string;
  evaluation: PropheticDayEvaluation; wirdSummary: WirdDailySummary | null;
  cardViewMode: 'task' | 'adhkar'; onChangeCardViewMode: (m: 'task' | 'adhkar') => void;
  onCompleteStation: (spec: PropheticStationSpec) => void; onShowEvidence: (p: EvidencePayload) => void;
  onOpenMap: (tab: 'map' | 'sunan' | 'emergency') => void;
}

export function NafsiTaskStageCard({
  theme, dateKey, nextPrayerNameAr, evaluation, wirdSummary, cardViewMode, onChangeCardViewMode,
  onCompleteStation, onShowEvidence, onOpenMap,
}: Props) {
  const router = useRouter();
  const { width: winW } = useWindowDimensions();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);
  const incrementDhikrProgress = useEncyclopediaStore((s) => s.incrementDhikrProgress);
  const completeDhikrImmediately = useEncyclopediaStore((s) => s.completeDhikrImmediately);
  const incrementTotalTasbeeh = useDhikrStore((s) => s.incrementTotalTasbeeh);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const togglePrayer = usePrayerStreakStore((s) => s.togglePrayerLogged);
  const pFajr = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.fajr));
  const pDhuhr = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.dhuhr));
  const pAsr = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.asr));
  const pMaghrib = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.maghrib));
  const pIsha = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.isha));
  const prayerDoneMap: Record<DailyPrayerKey, boolean> = { fajr: pFajr, dhuhr: pDhuhr, asr: pAsr, maghrib: pMaghrib, isha: pIsha };

  const active: EvaluatedStation | null = evaluation.activeStation;
  const opacity = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dhikrIdx, setDhikrIdx] = useState(0);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const stationAdhkar = useMemo(() => {
    const list = buildEncyclopediaSeedBundle().adhkarList;
    const period = active?.spec.dhikrPeriod ?? 'MORNING';
    const m = list.filter((d) => d.period === period);
    return (m.length > 0 ? m : list.filter((d) => d.period === 'MORNING')).slice(0, 10);
  }, [active?.spec.dhikrPeriod]);
  useEffect(() => { setDhikrIdx(0); }, [active?.spec.id]);

  const scrimBg = theme.isDark ? 'rgba(9, 17, 22, 0.78)' : 'rgba(252, 249, 242, 0.90)';
  const scrimBorder = theme.isDark ? 'rgba(222, 192, 116, 0.24)' : 'rgba(184, 146, 74, 0.28)';
  const cardWidth = Math.max(260, Math.min(480, (winW || 390) - 52));
  const triggerComplete = () => {
    if (!active) return;
    if (reduceMotion) { onCompleteStation(active.spec); return; }
    if (timerRef.current) return;
    opacity.value = withTiming(0, { duration: 220 });
    timerRef.current = setTimeout(() => { timerRef.current = null; onCompleteStation(active.spec); opacity.value = 1; }, 230);
  };
  const openAction = () => {
    if (!active) return;
    if (active.spec.id === 'quran_wird' && wirdSummary) {
      router.push({ pathname: '/quran', params: { page: String(wirdSummary.resumePage), wirdMin: String(wirdSummary.startPage), wirdMax: String(wirdSummary.targetEndPage) } });
      return;
    }
    router.push({ pathname: active.spec.route as never, ...(active.spec.routeParams ? { params: active.spec.routeParams } : {}) } as never);
  };

  return (
    <Animated.View style={[animStyle, { backgroundColor: scrimBg, borderColor: scrimBorder, borderRadius: 28 }]} className="border p-4 gap-2.5">
      <View className="flex-row-reverse items-center justify-between gap-2">
        <View className="flex-row-reverse items-center gap-1.5">
          <Sparkles size={12} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-[11px] font-black">تتابع الصلوات: {currentStreak} يوم</Text>
        </View>
        {wirdSummary ? (
          <Pressable onPress={() => router.push({ pathname: '/quran', params: { page: String(wirdSummary.resumePage), wirdMin: String(wirdSummary.startPage), wirdMax: String(wirdSummary.targetEndPage) } })} style={{ backgroundColor: wirdSummary.isCompletedToday ? theme.sageSoftBg : theme.goldSoftBg }} className="rounded-full px-2.5 py-0.5">
            <Text style={{ color: wirdSummary.isCompletedToday ? theme.sage : theme.gold }} className="text-[10px] font-black">{wirdSummary.isCompletedToday ? '✓ الورد أُنجز' : `الورد: باقي ${wirdSummary.remainingPages} ص`}</Text>
          </Pressable>
        ) : null}
      </View>

      <View className="flex-row-reverse items-center gap-1">
        {FIVE_PRAYER_KEYS.map((k) => {
          const done = prayerDoneMap[k]; const label = PRAYER_LABELS_AR[k]; const isCurrent = label === nextPrayerNameAr;
          return (
            <Pressable key={k} onPress={() => togglePrayer(dateKey, k, true)} style={{ backgroundColor: done ? theme.sage : isCurrent ? theme.goldSoftBg : theme.surfaceElevated, borderColor: done ? theme.sage : isCurrent ? theme.gold : 'transparent' }} className="flex-1 rounded-xl border py-1 items-center">
              <Text style={{ color: done ? '#FFF' : isCurrent ? theme.gold : theme.textSecondary }} className="text-[10px] font-black">{label} {done ? '✓' : ''}</Text>
            </Pressable>
          );
        })}
      </View>

      {evaluation.allDoneToday && !active ? (
        <View className="py-2 items-center gap-1.5">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black">تم يومك بحمد الله ✓</Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-center">أتممت صلواتك وأورادك؛ داوم على الذكر المطلق والاستغفار.</Text>
        </View>
      ) : active ? (
        <>
          <View className="flex-row-reverse items-center justify-between pt-1 border-t" style={{ borderTopColor: theme.border }}>
            <View className="flex-row-reverse items-center gap-1.5 flex-1">
              <Text style={{ color: theme.sage }} className="text-[11px] font-black">هدي وقتك الآن</Text>
              {evaluation.activeEndsInAr ? <View className="flex-row-reverse items-center gap-1"><Clock size={10} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">{evaluation.activeEndsInAr}</Text></View> : null}
            </View>
            <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row-reverse rounded-xl p-0.5 gap-0.5">
              {([{ id: 'task', label: 'العمل' }, { id: 'adhkar', label: 'أذكارها ⇄' }] as const).map((t) => (
                <Pressable key={t.id} onPress={() => onChangeCardViewMode(t.id)} style={{ backgroundColor: cardViewMode === t.id ? theme.sage : 'transparent' }} className="rounded-lg px-2 py-0.5">
                  <Text style={{ color: cardViewMode === t.id ? '#FFF' : theme.textMuted }} className="text-[10px] font-bold">{t.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          {cardViewMode === 'task' ? (
            <>
              <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">{active.spec.titleAr}</Text>
              <Text numberOfLines={3} style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{active.spec.actionAr}</Text>
              <View className="flex-row-reverse items-center justify-between gap-2 pt-0.5">
                <Pressable onPress={triggerComplete} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-2.5 flex-row-reverse items-center justify-center gap-1.5"><Check size={14} color="#FFF" /><Text className="text-white text-xs font-black">أتممتُها ✓</Text></Pressable>
                <Pressable onPress={openAction} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-2xl px-3.5 py-2.5 flex-row-reverse items-center gap-1"><BookOpen size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{active.spec.actionLabelAr}</Text></Pressable>
                <Pressable onPress={() => onShowEvidence({ titleAr: active.spec.titleAr, authenticText: active.spec.evidenceTextAr, whyEvidenceAr: active.spec.whyAr, sourceCitation: active.spec.sourceCitationAr, grade: active.spec.grade, disputeNote: active.spec.disputeNoteAr, howToStepsAr: active.spec.howToStepsAr })} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl px-3 py-2.5 flex-row-reverse items-center gap-1"><ShieldCheck size={13} color={theme.textSecondary} /><Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">{active.spec.howToStepsAr?.length ? 'الشرح والدليل' : 'الدليل'}</Text></Pressable>
              </View>
            </>
          ) : (
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between"><Pressable onPress={() => setDhikrIdx((i) => Math.max(0, i - 1))}><ChevronLeft size={16} color={theme.textMuted} /></Pressable><Text style={{ color: theme.gold }} className="text-[10px] font-black">اسحب أفقياً • {dhikrIdx + 1}/{stationAdhkar.length}</Text><Pressable onPress={() => setDhikrIdx((i) => Math.min(stationAdhkar.length - 1, i + 1))}><ChevronRight size={16} color={theme.textMuted} /></Pressable></View>
              <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setDhikrIdx(Math.max(0, Math.min(stationAdhkar.length - 1, Math.round(e.nativeEvent.contentOffset.x / cardWidth))))}>
                {stationAdhkar.map((d) => { const cur = dailyDhikrCounts[d.id] ?? 0; const done = cur >= d.repeatCount; return (
                  <View key={d.id} style={{ width: cardWidth }} className="pl-1 gap-1.5">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{d.title}</Text>
                    <Text numberOfLines={3} style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{d.textDiacritized}</Text>
                    <View className="flex-row-reverse gap-2"><Pressable onPress={() => { incrementDhikrProgress(d.id, d.repeatCount); incrementTotalTasbeeh(1); }} style={{ backgroundColor: done ? theme.sageSoftBg : theme.sage }} className="flex-1 rounded-xl py-1.5 items-center"><Text style={{ color: done ? theme.sage : '#FFF' }} className="text-[11px] font-black">{done ? `✓ اكتمل` : `اذكر (${cur}/${d.repeatCount})`}</Text></Pressable>{!done ? <Pressable onPress={() => { completeDhikrImmediately(d.id, d.repeatCount); incrementTotalTasbeeh(Math.max(1, d.repeatCount - cur)); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">إتمام</Text></Pressable> : null}</View>
                  </View>
                ); })}
              </ScrollView>
            </View>
          )}
          {evaluation.nextUpcoming ? (
            <Pressable onPress={() => onOpenMap('map')} className="pt-1 border-t flex-row-reverse items-center justify-between" style={{ borderTopColor: theme.border }}>
              <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">القادم: {evaluation.nextUpcoming.titleAr}</Text>
              <Text style={{ color: theme.gold }} className="text-[10px] font-black">{evaluation.nextUpcoming.startsInAr}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </Animated.View>
  );
}
