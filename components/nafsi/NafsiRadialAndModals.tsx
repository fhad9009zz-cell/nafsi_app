import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { BookOpen, Compass, Moon, SlidersHorizontal, Sparkles, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { NafsiThemePalette } from '@/constants/theme';
import type { PropheticDayEvaluation } from '@/components/nafsi/propheticDayEval';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import { useDhikrStore } from '@/store/useDhikrStore';
import { FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, usePrayerStreakStore, type DailyPrayerKey } from '@/store/usePrayerStreakStore';

export const RAWATIB_ITEMS = [
  { id: 'fajr_2', label: '٢ قبل الفجر', rakahs: 2 }, { id: 'dhuhr_4', label: '٤ قبل الظهر', rakahs: 4 },
  { id: 'dhuhr_2', label: '٢ بعد الظهر', rakahs: 2 }, { id: 'maghrib_2', label: '٢ بعد المغرب', rakahs: 2 },
  { id: 'isha_2', label: '٢ بعد العشاء', rakahs: 2 },
] as const;

const PHALANGES_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const FORMULAS = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'أستغفر الله'] as const;

interface Props {
  theme: NafsiThemePalette;
  dateKey: string;
  evaluation: PropheticDayEvaluation;
  wirdSummary: WirdDailySummary | null;
  rawatibIds: string[];
  onToggleRawatib: (id: string) => void;
  onOpenWirdPicker: () => void;
  onCompleteWird: () => void;
  onSwitchToAdhkar: () => void;
  onOpenDuaAnswer: () => void;
  onOpenMapTab: (tab: 'map' | 'sunan' | 'emergency') => void;
}

export function NafsiRadialAndModals({
  theme, dateKey, evaluation, wirdSummary, rawatibIds, onToggleRawatib,
  onOpenWirdPicker, onCompleteWird, onSwitchToAdhkar, onOpenDuaAnswer, onOpenMapTab,
}: Props) {
  const router = useRouter();
  const [radialOpen, setRadialOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [formulaIdx, setFormulaIdx] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const totalTasbeeh = useDhikrStore((s) => s.totalTasbeehCount);
  const incrementTotalTasbeeh = useDhikrStore((s) => s.incrementTotalTasbeeh);
  const togglePrayerLogged = usePrayerStreakStore((s) => s.togglePrayerLogged);
  const fardLog = usePrayerStreakStore((s) => s.logsByDate[dateKey]);

  const rawatibRakahs = RAWATIB_ITEMS.reduce((sum, x) => sum + (rawatibIds.includes(x.id) ? x.rakahs : 0), 0);
  const r = 20; const c = 2 * Math.PI * r;
  const dashOffset = c - (c * Math.max(0, Math.min(100, evaluation.progressPct))) / 100;
  const glassBg = theme.isDark ? 'rgba(11, 20, 18, 0.88)' : 'rgba(251, 248, 241, 0.94)';

  const handlePhalanxTap = () => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSessionCount((v) => v + 1);
    incrementTotalTasbeeh(1);
  };

  return (
    <>
      <View className="flex-row-reverse items-center justify-between gap-2.5 pt-2">
        <Pressable onPress={() => setRadialOpen(true)} style={{ backgroundColor: glassBg, borderColor: theme.gold }} className="flex-1 rounded-3xl border px-3.5 py-2 flex-row-reverse items-center gap-2.5">
          <View className="w-12 h-12 items-center justify-center">
            <Svg width={48} height={48}><Circle cx={24} cy={24} r={r} stroke={theme.border} strokeWidth={3.5} fill="none" /><Circle cx={24} cy={24} r={r} stroke={theme.gold} strokeWidth={3.5} fill="none" strokeDasharray={`${c}`} strokeDashoffset={dashOffset} strokeLinecap="round" transform="rotate(-90 24 24)" /></Svg>
            <Text style={{ color: theme.gold }} className="absolute text-[10px] font-black">{evaluation.progressPct}%</Text>
          </View>
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{wirdSummary ? `الورد ص ${wirdSummary.startPage}–${wirdSummary.targetEndPage}` : 'الورد والسنن'}</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">الرواتب {rawatibRakahs}/12 • {evaluation.missedQadaStations.length > 0 ? `قضاء ${evaluation.missedQadaStations.length}` : 'اضغط للعجلة'}</Text>
          </View>
        </Pressable>

        <Pressable onPress={() => setQuickOpen(true)} style={{ backgroundColor: theme.sage, borderColor: theme.gold }} className="rounded-3xl border px-4 py-3.5 flex-row-reverse items-center gap-1.5">
          <Compass size={16} color="#FFF" /><Text className="text-white text-xs font-black">وصول سريع</Text>
        </Pressable>
      </View>

      <Modal visible={radialOpen} transparent animationType="fade" onRequestClose={() => setRadialOpen(false)}>
        <View className="flex-1 bg-black/65 justify-center px-4 py-8">
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold, maxHeight: '88%' }} className="rounded-3xl border p-4 gap-3">
            <View className="flex-row items-center justify-between"><Pressable onPress={() => setRadialOpen(false)} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.textPrimary }} className="text-sm font-black">العجلة السريعة: الورد والرواتب والأنامل</Text></View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2">
                <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">١. الورد المتجدد ({wirdSummary?.presetTitleAr ?? 'وردك'})</Text><Pressable onPress={() => { setRadialOpen(false); onOpenWirdPicker(); }}><SlidersHorizontal size={14} color={theme.gold} /></Pressable></View>
                {wirdSummary ? <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">{wirdSummary.isCompletedToday ? `✓ أتممت ورد اليوم (المجموع ${wirdSummary.completedWirdsCount})` : `نطاق اليوم: ص ${wirdSummary.startPage}–${wirdSummary.targetEndPage} • متبقي ${wirdSummary.remainingPages} ص`}</Text> : null}
                <View className="flex-row-reverse gap-2">
                  <Pressable onPress={() => { setRadialOpen(false); router.push(wirdSummary ? { pathname: '/quran', params: { page: String(wirdSummary.resumePage), wirdMin: String(wirdSummary.startPage), wirdMax: String(wirdSummary.targetEndPage) } } : '/quran'); }} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: theme.onGold }} className="text-xs font-black">فتح المصحف</Text></Pressable>
                  {wirdSummary && !wirdSummary.isCompletedToday ? <Pressable onPress={onCompleteWird} style={{ backgroundColor: theme.sage }} className="rounded-xl px-4 py-2 items-center"><Text className="text-white text-xs font-black">تم اليوم</Text></Pressable> : null}
                </View>
              </View>

              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-2">
                <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">٢. السنن الرواتب ({rawatibRakahs}/12 ركعة) والفرائض</Text></View>
                <View className="flex-row-reverse flex-wrap gap-1.5">{RAWATIB_ITEMS.map((it) => { const on = rawatibIds.includes(it.id); return (<Pressable key={it.id} onPress={() => onToggleRawatib(it.id)} style={{ backgroundColor: on ? theme.sage : theme.surface, borderColor: on ? theme.sage : theme.border }} className="rounded-xl border px-2.5 py-1.5"><Text style={{ color: on ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">{it.label} {on ? '✓' : ''}</Text></Pressable>); })}</View>
                <View className="flex-row-reverse gap-1 pt-1">{FIVE_PRAYER_KEYS.map((k: DailyPrayerKey) => { const d = Boolean(fardLog?.prayers?.[k]); return (<Pressable key={k} onPress={() => togglePrayerLogged(dateKey, k, true)} style={{ backgroundColor: d ? theme.sageSoftBg : theme.surface, borderColor: d ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: d ? theme.sage : theme.textMuted }} className="text-[10px] font-bold">{PRAYER_LABELS_AR[k]} {d ? '✓' : ''}</Text></Pressable>); })}</View>
              </View>

              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }} className="rounded-2xl border p-3.5 gap-2">
                <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.sage }} className="text-xs font-black">٣. التسبيح الرقمي بعقد الأنامل الـ 12</Text><Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">الإجمالي: {totalTasbeeh}</Text></View>
                <View className="flex-row-reverse flex-wrap gap-1">{FORMULAS.map((f, idx) => <Pressable key={f} onPress={() => setFormulaIdx(idx)} style={{ backgroundColor: formulaIdx === idx ? theme.gold : theme.surface }} className="rounded-lg px-2.5 py-1"><Text style={{ color: formulaIdx === idx ? theme.onGold : theme.textPrimary }} className="text-[10px] font-bold">{f}</Text></Pressable>)}</View>
                <View className="flex-row-reverse flex-wrap justify-between gap-1.5 pt-1">{PHALANGES_12.map((n) => <Pressable key={n} onPress={handlePhalanxTap} style={{ backgroundColor: (sessionCount % 12 || 12) >= n && sessionCount > 0 ? theme.sageSoftBg : theme.surface, borderColor: theme.sage, width: '15%' }} className="rounded-xl border py-2 items-center"><Text style={{ color: theme.sage }} className="text-[10px] font-black">{n}</Text></Pressable>)}</View>
                <Pressable onPress={handlePhalanxTap} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 items-center"><Text className="text-white text-xs font-black">{FORMULAS[formulaIdx]} • {sessionCount}</Text></Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={quickOpen} transparent animationType="fade" onRequestClose={() => setQuickOpen(false)}>
        <Pressable onPress={() => setQuickOpen(false)} className="flex-1 bg-black/55 justify-end p-4 pb-8">
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
            <Text style={{ color: theme.gold }} className="text-xs font-black text-right mb-1">الوصول السريع — محاكاة اليوم النبوي</Text>
            <Pressable onPress={() => { setQuickOpen(false); onSwitchToAdhkar(); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">أذكار اللحظة (سحب أفقي)</Text><Sparkles size={15} color={theme.sage} /></Pressable>
            <Pressable onPress={() => { setQuickOpen(false); onOpenDuaAnswer(); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">دعاء مستجاب حسب حالتك الآن</Text><BookOpen size={15} color={theme.gold} /></Pressable>
            <Pressable onPress={() => { setQuickOpen(false); onOpenMapTab('map'); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">خريطة الـ 12 محطة ودرج القضاء ({evaluation.missedQadaStations.length})</Text><Compass size={15} color={theme.sage} /></Pressable>
            <Pressable onPress={() => { setQuickOpen(false); onOpenMapTab('sunan'); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الجدول الأسبوعي والسنن المهجورة والهلال</Text><SlidersHorizontal size={15} color={theme.gold} /></Pressable>
            <Pressable onPress={() => { setQuickOpen(false); onOpenMapTab('emergency'); }} style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.coral }} className="text-xs font-black">أفزعتني رؤيا (العلاج النبوي الفوري)</Text><Moon size={15} color={theme.coral} /></Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
