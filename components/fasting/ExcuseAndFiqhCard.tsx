import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, Heart, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { FIQH_GUIDES_BANK } from '@/data/fiqhTravelAndItikaf';
import { useFastingStore } from '@/store/useFastingStore';

interface Props {
  todayKey: string;
  inRamadan: boolean;
}

export function ExcuseAndFiqhCard({ todayKey, inRamadan }: Props) {
  const theme = useNafsiTheme();
  const excuseModeActive = useFastingStore((s) => s.excuseModeActive);
  const excuseLoggedDates = useFastingStore((s) => s.excuseLoggedDates);
  const setExcuseModeActive = useFastingStore((s) => s.setExcuseModeActive);
  const recordExcuseRamadanFastDay = useFastingStore((s) => s.recordExcuseRamadanFastDay);
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const loggedToday = Boolean(excuseLoggedDates[todayKey]);

  const handleToggleExcuse = (next: boolean) => {
    setExcuseModeActive(next, todayKey);
    if (next && inRamadan && !loggedToday) {
      recordExcuseRamadanFastDay(todayKey);
      setNotice('تم تفعيل الوضع الصامت وتسجيل يوم قضاء في مفكرتك تلقائياً.');
    } else {
      setNotice(next ? 'تم تفعيل وضع العذر الشرعي الصامت وتبديل المهام للذكر والدعاء.' : 'تمت العودة لوضع الطهارة المعتاد.');
    }
  };

  const handleLogQadaExcuse = () => {
    const added = recordExcuseRamadanFastDay(todayKey);
    setNotice(added ? 'أُضيف يوم واحد إلى عداد القضاء تلقائياً ✓' : 'يوم اليوم مسجل مسبقاً في القضاء.');
  };

  return (
    <View className="gap-3">
      <View style={{ backgroundColor: theme.surface, borderColor: excuseModeActive ? theme.gold : theme.border }} className="rounded-3xl border p-4 gap-2.5">
        <View className="flex-row-reverse items-center justify-between gap-2">
          <View className="flex-row-reverse items-center gap-2 flex-1">
            <Heart size={16} color={theme.gold} />
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">وضع العذر الشرعي للنساء (صامت وخاص)</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">يوقف مهام الفريضة مؤقتاً ويركّز على الذكر والدعاء وحساب القضاء</Text>
            </View>
          </View>
          <Switch value={excuseModeActive} onValueChange={handleToggleExcuse} trackColor={{ false: theme.border, true: theme.gold }} thumbColor={excuseModeActive ? theme.sage : theme.textMuted} />
        </View>

        {excuseModeActive ? (
          <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 gap-2">
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
              العبادات المتاحة الآن: أذكار الصباح والمساء، التسبيح، الدعاء، قراءة التفسير، وسماع التلاوة أو المراجعة عن ظهر قلب.
            </Text>
            <Pressable
              disabled={loggedToday}
              onPress={handleLogQadaExcuse}
              style={{ backgroundColor: loggedToday ? theme.sageSoftBg : theme.gold }}
              className="rounded-xl py-2 flex-row-reverse items-center justify-center gap-1.5"
            >
              <CheckCircle2 size={14} color={loggedToday ? theme.sage : '#FFFFFF'} />
              <Text style={{ color: loggedToday ? theme.sage : '#FFFFFF' }} className="text-xs font-bold">
                {loggedToday ? 'تم تسجيل قضاء اليوم ✓' : 'سجّل إفطار اليوم في القضاء (+١)'}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {notice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{notice}</Text> : null}
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
        <View className="flex-row-reverse items-center gap-2 mb-1">
          <BookOpen size={16} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">الموسوعة الفقهية (رمضان، الاعتكاف، السفر، العذر)</Text>
        </View>
        {FIQH_GUIDES_BANK.map((g) => {
          const open = openGuideId === g.id;
          return (
            <View key={g.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border overflow-hidden">
              <Pressable onPress={() => setOpenGuideId(open ? null : g.id)} className="p-3 flex-row-reverse items-center justify-between gap-2">
                <Text style={{ color: theme.textPrimary }} className="flex-1 text-xs font-bold text-right">{g.titleAr}</Text>
                {open ? <ChevronUp size={15} color={theme.gold} /> : <ChevronDown size={15} color={theme.textMuted} />}
              </Pressable>
              {open ? (
                <View className="px-3 pb-3 gap-1.5">
                  <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{g.summaryAr}</Text>
                  {g.bulletsAr.map((b) => <Text key={b} style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">• {b}</Text>)}
                  {g.weakAlertAr ? <Text style={{ color: theme.coral }} className="text-[11px] font-bold text-right leading-5">{g.weakAlertAr}</Text> : null}
                  <View className="flex-row-reverse items-center gap-1 pt-1"><ShieldCheck size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">{g.sourceAr}</Text></View>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
