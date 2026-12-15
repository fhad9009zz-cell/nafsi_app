import { useRouter } from 'expo-router';
import { ArrowRight, Calendar, Check, CheckCircle2, Minus, Plus, ShieldCheck } from 'lucide-react-native';
import moment from 'moment-hijri';
import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExcuseAndFiqhCard } from '@/components/fasting/ExcuseAndFiqhCard';
import { useNafsiTheme } from '@/constants/theme';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { useFastingStore } from '@/store/useFastingStore';
import { shiftPrayerDateKey, usePrayerStreakStore } from '@/store/usePrayerStreakStore';

const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;
const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'] as const;

export default function FastingPlannerScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const { qadaOwedCount, qadaCompletedCount, fastedDates, excuseModeActive, excuseStartDateKey, adjustQadaOwed, logQadaDayFasted, toggleSunnahFastDay } = useFastingStore();
  const excuseDates = usePrayerStreakStore((s) => s.excuseDates);
  const setExcuseDay = usePrayerStreakStore((s) => s.setExcuseDay);
  const recomputePrayerStreak = usePrayerStreakStore((s) => s.recomputePrayerStreak);
  const todayKey = formatGregorianDateKey(new Date());

  const prevExcuseActiveRef = useRef(excuseModeActive);
  const lastExcuseStartRef = useRef<string | null>(excuseStartDateKey);

  useEffect(() => {
    let changed = false;
    if (excuseModeActive) {
      const startKey = excuseStartDateKey ?? lastExcuseStartRef.current ?? todayKey;
      lastExcuseStartRef.current = startKey;
      let cursor = startKey;
      for (let i = 0; i < 20 && cursor <= todayKey; i += 1) {
        if (!excuseDates[cursor]) {
          setExcuseDay(cursor, true);
          changed = true;
        }
        cursor = shiftPrayerDateKey(cursor, 1);
      }
      if (!excuseDates[todayKey]) {
        setExcuseDay(todayKey, true);
        changed = true;
      }
      if (changed) recomputePrayerStreak(todayKey);
    } else if (prevExcuseActiveRef.current) {
      const startKey = lastExcuseStartRef.current;
      if (startKey) {
        let cursor = startKey;
        for (let i = 0; i < 20 && cursor < todayKey; i += 1) {
          if (!excuseDates[cursor]) {
            setExcuseDay(cursor, true);
            changed = true;
          }
          cursor = shiftPrayerDateKey(cursor, 1);
        }
      }
      if (excuseDates[todayKey]) {
        setExcuseDay(todayKey, false);
        changed = true;
      }
      lastExcuseStartRef.current = null;
      if (changed) recomputePrayerStreak(todayKey);
    }
    prevExcuseActiveRef.current = excuseModeActive;
  }, [excuseModeActive, excuseStartDateKey, todayKey, excuseDates, setExcuseDay, recomputePrayerStreak]);

  const ramadanInfo = useMemo(() => {
    const now = moment();
    const mIdx = now.iMonth();
    const yr = mIdx > 8 ? now.iYear() + 1 : now.iYear();
    if (mIdx === 8) return { inRamadan: true, dayNum: now.iDate(), daysLeft: 0, year: yr };
    const start = moment(`${yr}/9/1`, 'iYYYY/iM/iD').startOf('day');
    const daysLeft = Math.max(0, start.diff(moment().startOf('day'), 'days'));
    return { inRamadan: false, dayNum: 0, daysLeft, year: yr };
  }, []);

  const upcomingDays = useMemo(() => {
    const out: { key: string; title: string; hijriLabel: string; tag: string }[] = [];
    for (let i = 0; i < 30 && out.length < 8; i++) {
      const d = new Date(Date.now() + i * 86_400_000);
      const m = moment(d);
      const wd = d.getDay();
      const hd = m.iDate();
      const isWhite = hd === 13 || hd === 14 || hd === 15;
      const isMonThu = wd === 1 || wd === 4;
      if (!isWhite && !isMonThu) continue;
      const key = formatGregorianDateKey(d);
      const tag = isWhite ? 'الأيام البيض' : wd === 1 ? 'سنة الإثنين' : 'سنة الخميس';
      out.push({ key, title: i === 0 ? `اليوم (${WEEKDAYS[wd]})` : WEEKDAYS[wd], hijriLabel: `${hd} ${HIJRI_MONTHS[m.iMonth()]} ${m.iYear()} هـ`, tag });
    }
    return out;
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)/explore'); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
        <View className="items-end"><Text style={{ color: theme.textPrimary }} className="text-base font-black">مفكرة الصيام والقضاء ورمضان</Text><Text style={{ color: theme.sage }} className="text-[11px] font-bold">ضبط الفرض والقضاء وصيام السنة</Text></View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-3xl border p-4 items-center gap-1.5">
          <Calendar size={22} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-black">{ramadanInfo.inRamadan ? `مبارك عليكم شهر رمضان ${ramadanInfo.year} هـ` : `العد التنازلي لشهر رمضان ${ramadanInfo.year} هـ`}</Text>
          <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">{ramadanInfo.inRamadan ? `اليوم ${ramadanInfo.dayNum} من رمضان` : `متبقي ${ramadanInfo.daysLeft} يوماً`}</Text>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-center">«اللهم بارك لنا في رجب وشعبان وبلغنا رمضان»</Text>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-3 py-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">قضيت: {qadaCompletedCount} يوم</Text></View>
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black">أيام القضاء المتبقية عليك</Text>
          </View>
          <View className="flex-row items-center justify-center gap-5 py-1">
            <Pressable onPress={() => adjustQadaOwed(-1)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="w-11 h-11 rounded-2xl border items-center justify-center"><Minus size={18} color={theme.textPrimary} /></Pressable>
            <View className="items-center"><Text style={{ color: qadaOwedCount > 0 ? theme.gold : theme.sage }} className="text-3xl font-black">{qadaOwedCount}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">أيام متبقية</Text></View>
            <Pressable onPress={() => adjustQadaOwed(1)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="w-11 h-11 rounded-2xl border items-center justify-center"><Plus size={18} color={theme.textPrimary} /></Pressable>
          </View>
          {qadaOwedCount > 0 ? (
            <Pressable onPress={() => logQadaDayFasted(todayKey)} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-2.5 flex-row-reverse items-center justify-center gap-1.5">
              <Check size={15} color="#FFF" /><Text className="text-white text-xs font-black">صمتُ يوماً من القضاء اليوم (إنقاص 1)</Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl py-2 px-3 flex-row-reverse items-center justify-center gap-1.5">
              <CheckCircle2 size={14} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-bold">لا توجد أيام قضاء مسجلة عليك حالياً</Text>
            </View>
          )}
          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 flex-row-reverse items-start gap-2">
            <ShieldCheck size={15} color={theme.sage} />
            <Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-5">فتاوى ابن باز وابن عثيمين: يجب المبادرة بقضاء ما فات من رمضان قبل دخول رمضان التالي وتقديم الفرض على التطوع المطلق، ويجوز القضاء متتابعاً أو متفرقاً.</Text>
          </View>
        </View>

        <ExcuseAndFiqhCard todayKey={todayKey} inRamadan={ramadanInfo.inRamadan} />

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">أقرب أيام صيام السنة القادمة</Text>
          {upcomingDays.map((item) => {
            const done = fastedDates[item.key] === 'sunnah';
            return (
              <Pressable key={item.key} onPress={() => toggleSunnahFastDay(item.key)} style={{ backgroundColor: done ? theme.sageSoftBg : theme.surfaceElevated, borderColor: done ? theme.sage : theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between">
                <View className="items-end"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{item.title} • {item.tag}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">{item.hijriLabel}</Text></View>
                <View style={{ backgroundColor: done ? theme.sage : theme.surface }} className="rounded-xl px-3 py-1.5"><Text style={{ color: done ? '#FFF' : theme.sage }} className="text-[11px] font-bold">{done ? 'صمتُه ✓' : 'تعليم كصائم'}</Text></View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}