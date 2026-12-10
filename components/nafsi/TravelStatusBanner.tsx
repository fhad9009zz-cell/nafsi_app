import { Compass } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { evaluateTravelStatus, type TravelStayIntent } from '@/lib/travelFiqh';
import { useTravelStore } from '@/store/useTravelStore';

const INTENT_BTNS: { id: TravelStayIntent; label: string }[] = [
  { id: 'four_days_or_less', label: '٤ أيام فأقل (قصر)' },
  { id: 'undetermined_need', label: 'حاجة غير محددة' },
  { id: 'more_than_four_days', label: 'أكثر من ٤ أيام (إتمام)' },
];

export function TravelStatusBanner() {
  const theme = useNafsiTheme();
  const lastDistanceKm = useTravelStore((s) => s.lastDistanceKm);
  const stayIntent = useTravelStore((s) => s.stayIntent);
  const setStayIntent = useTravelStore((s) => s.setStayIntent);
  const evalRes = useMemo(() => evaluateTravelStatus(lastDistanceKm, stayIntent), [lastDistanceKm, stayIntent]);

  if (!evalRes.isTravelDistanceReached) return null;

  return (
    <View style={{ backgroundColor: theme.isDark ? 'rgba(14, 19, 25, 0.90)' : 'rgba(251, 248, 241, 0.94)', borderColor: theme.sky }} className="rounded-2xl border p-3 gap-2">
      <View className="flex-row-reverse items-center justify-between gap-2">
        <View className="flex-row-reverse items-center gap-1.5 flex-1">
          <Compass size={14} color={theme.sky} />
          <Text style={{ color: theme.sky }} className="text-xs font-black text-right">{evalRes.titleAr} ({lastDistanceKm} كم)</Text>
        </View>
      </View>
      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-4">{evalRes.summaryAr}</Text>
      <View className="flex-row-reverse flex-wrap gap-1.5">
        {INTENT_BTNS.map((b) => {
          const active = stayIntent === b.id;
          return (
            <Pressable
              key={b.id}
              onPress={() => setStayIntent(b.id)}
              style={{ backgroundColor: active ? theme.sky : theme.surfaceElevated, borderColor: active ? theme.sky : theme.border }}
              className="rounded-xl border px-2.5 py-1"
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[10px] font-bold">{b.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
