import { Check, Compass, Moon, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { getPeriodLabelAr } from '@/components/nafsi/NafsiPopupsAndHub';
import type { PropheticStationSpec } from '@/components/nafsi/propheticDayData';
import type { PropheticDayEvaluation } from '@/components/nafsi/propheticDayEval';
import type { NafsiThemePalette } from '@/constants/theme';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { PRAYER_LABELS_AR, type DailyPrayerKey } from '@/store/usePrayerStreakStore';
import type { DhikrPeriod } from '@/types/adhkar';

function DisappearingPill({ label, glassBg, borderCol, textCol, reduceMotion, onDone }: {
  label: string; glassBg: string; borderCol: string; textCol: string; reduceMotion: boolean; onDone: () => void;
}) {
  const op = useSharedValue(1); const sc = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const anim = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ scale: sc.value }] }));
  const tap = () => {
    if (reduceMotion) { onDone(); return; }
    if (timer.current) return;
    op.value = withTiming(0, { duration: 220 }); sc.value = withTiming(0.75, { duration: 220 });
    timer.current = setTimeout(() => { timer.current = null; onDone(); }, 230);
  };
  return (
    <Animated.View style={anim}>
      <Pressable onPress={tap} style={{ backgroundColor: glassBg, borderColor: borderCol }} className="rounded-full border px-3 py-1.5 flex-row-reverse items-center gap-1">
        <Check size={11} color={borderCol} /><Text style={{ color: textCol }} className="text-[11px] font-black">صليت {label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function CircularOrb({ label, sub, pct, color, glassBg, textCol, onPress }: {
  label: string; sub: string; pct: number; color: string; glassBg: string; textCol: string; onPress: () => void;
}) {
  const r = 29; const c = 2 * Math.PI * r;
  const off = c - (c * Math.max(0, Math.min(100, pct))) / 100;
  return (
    <Pressable onPress={onPress} className="items-center gap-1.5 flex-1">
      <View style={{ backgroundColor: glassBg }} className="w-16 h-16 rounded-full items-center justify-center">
        <Svg width={64} height={64} style={{ position: 'absolute' }}>
          <Circle cx={32} cy={32} r={r} stroke="rgba(255,255,255,0.14)" strokeWidth={2.5} fill="none" />
          <Circle cx={32} cy={32} r={r} stroke={color} strokeWidth={2.8} fill="none" strokeDasharray={`${c}`} strokeDashoffset={off} strokeLinecap="round" transform="rotate(-90 32 32)" />
        </Svg>
        <Text style={{ color }} className="text-[11px] font-black">{sub}</Text>
      </View>
      <Text numberOfLines={1} style={{ color: textCol }} className="text-[11px] font-bold text-center">{label}</Text>
    </Pressable>
  );
}

export interface LivePopupSpec { id: string; badgeAr: string; titleAr: string; bodyAr: string; countdownAr?: string | null; accent: string; evidence: EvidencePayload; onComplete: () => void; }

export function NafsiLiquidStageUI({
  theme, skyText, duePrayers, popup, evaluation, currentPeriod, adhkarDone, adhkarTotal, wirdSummary, isNight,
  onCompletePrayer, onOpenAdhkar, onOpenWird, onOpenMasterHub, onOpenEmergency, onShowEvidence,
}: {
  theme: NafsiThemePalette; skyText: string; duePrayers: DailyPrayerKey[]; popup: LivePopupSpec | null;
  evaluation: PropheticDayEvaluation; currentPeriod: DhikrPeriod; adhkarDone: number; adhkarTotal: number;
  wirdSummary: WirdDailySummary | null; isNight: boolean;
  onCompletePrayer: (k: DailyPrayerKey) => void; onOpenAdhkar: () => void; onOpenWird: () => void;
  onOpenMasterHub: () => void; onOpenEmergency: () => void; onShowEvidence: (p: EvidencePayload) => void;
}) {
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const glassBg = theme.isDark ? 'rgba(11, 20, 24, 0.72)' : 'rgba(255, 252, 246, 0.86)';
  const op = useSharedValue(1); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { op.value = 1; }, [popup?.id, op]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const popAnim = useAnimatedStyle(() => ({ opacity: op.value }));

  const dismissPopup = () => {
    if (!popup) return;
    if (reduceMotion) { popup.onComplete(); return; }
    if (timer.current) return;
    op.value = withTiming(0, { duration: 220 });
    timer.current = setTimeout(() => { timer.current = null; popup.onComplete(); op.value = 1; }, 230);
  };

  const adhkarPct = adhkarTotal > 0 ? Math.round((adhkarDone / adhkarTotal) * 100) : 0;
  const wirdPct = wirdSummary ? (wirdSummary.isCompletedToday ? 100 : (wirdSummary.progressPct ?? Math.round((wirdSummary.readPagesToday / Math.max(1, wirdSummary.dailyPages)) * 100))) : 0;
  const wirdSub = wirdSummary ? (wirdSummary.isCompletedToday ? '✓ تم' : `${wirdSummary.remainingPages}ص`) : 'الورد';

  return (
    <View className="gap-3.5" pointerEvents="box-none">
      {duePrayers.length > 0 ? (
        <View className="flex-row-reverse flex-wrap justify-center gap-1.5">
          {duePrayers.map((k) => <DisappearingPill key={k} label={PRAYER_LABELS_AR[k]} glassBg={glassBg} borderCol={theme.gold} textCol={skyText} reduceMotion={reduceMotion} onDone={() => onCompletePrayer(k)} />)}
        </View>
      ) : null}

      {popup ? (
        <Animated.View style={[popAnim, { backgroundColor: glassBg, borderColor: popup.accent, borderRadius: 28 }]} className="border p-4 gap-2.5">
          <View className="flex-row-reverse items-center justify-between gap-2">
            <View className="flex-row-reverse items-center gap-2">
              <Svg width={22} height={22} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={10} stroke={popup.accent} strokeWidth={1.5} fill="none" /><Path d="M12 5 L14 10 L19 12 L14 14 L12 19 L10 14 L5 12 L10 10 Z" fill={popup.accent} /></Svg>
              <Text style={{ color: popup.accent }} className="text-[11px] font-black">{popup.badgeAr}</Text>
            </View>
            {popup.countdownAr ? <Text style={{ color: theme.gold }} className="text-[10px] font-bold">{popup.countdownAr}</Text> : null}
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">{popup.titleAr}</Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{popup.bodyAr}</Text>
          <View className="flex-row-reverse items-center gap-2 pt-0.5">
            <Pressable onPress={dismissPopup} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-full py-2 flex-row-reverse items-center justify-center gap-1"><Check size={14} color="#FFF" /><Text className="text-white text-xs font-black">تم ✓</Text></Pressable>
            <Pressable onPress={() => onShowEvidence(popup.evidence)} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-full px-3.5 py-2 flex-row-reverse items-center gap-1"><ShieldCheck size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">الدليل</Text></Pressable>
          </View>
        </Animated.View>
      ) : evaluation.nextUpcoming ? (
        <View style={{ backgroundColor: glassBg }} className="self-center rounded-full px-4 py-1.5 flex-row-reverse items-center gap-1.5">
          <Sparkles size={11} color={theme.gold} /><Text style={{ color: skyText }} className="text-[11px] font-bold">وقتك صافٍ • القادم: {evaluation.nextUpcoming.titleAr} ({evaluation.nextUpcoming.startsInAr})</Text>
        </View>
      ) : null}

      <View className="flex-row-reverse items-start justify-around pt-1">
        <CircularOrb label={getPeriodLabelAr(currentPeriod)} sub={`${adhkarDone}/${adhkarTotal}`} pct={adhkarPct} color={theme.sage} glassBg={glassBg} textCol={skyText} onPress={onOpenAdhkar} />
        <CircularOrb label="الورد القرآني" sub={wirdSub} pct={wirdPct} color={theme.gold} glassBg={glassBg} textCol={skyText} onPress={onOpenWird} />
        <CircularOrb label="الشبكة الأم" sub="الكل" pct={evaluation.progressPct} color={theme.sky} glassBg={glassBg} textCol={skyText} onPress={onOpenMasterHub} />
      </View>

      {isNight ? (
        <Pressable onPress={onOpenEmergency} style={{ backgroundColor: 'rgba(194,109,91,0.18)', borderColor: theme.coral }} className="self-center rounded-full border px-3.5 py-1 flex-row-reverse items-center gap-1.5">
          <Moon size={12} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-[10px] font-black">أفزعتني رؤيا (طوارئ فورية)</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
