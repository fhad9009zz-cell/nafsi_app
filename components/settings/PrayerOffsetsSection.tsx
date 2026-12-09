import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { ManualPrayerOffsets } from '@/types/settings';

const PRAYERS: { key: keyof ManualPrayerOffsets; label: string }[] = [
  { key: 'fajr', label: 'الفجر' }, { key: 'dhuhr', label: 'الظهر' }, { key: 'asr', label: 'العصر' }, { key: 'maghrib', label: 'المغرب' }, { key: 'isha', label: 'العشاء' },
];

export function PrayerOffsetsSection({ onChanged }: { onChanged: () => void }) {
  const theme = useNafsiTheme();
  const offsets = useAppPrefsStore((s) => s.manualMinuteOffsets);
  const setOffset = useAppPrefsStore((s) => s.setManualPrayerOffset);
  const step = (key: keyof ManualPrayerOffsets, delta: number) => { setOffset(key, offsets[key] + delta); onChanged(); };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-3">
      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1">المعايرة اليدوية للدقائق (±15 دقيقة)</Text>
      {PRAYERS.map((item) => {
        const val = offsets[item.key];
        return (
          <View key={item.key} style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between py-2 border-b">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{item.label}</Text>
            <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
              <Pressable onPress={() => step(item.key, -1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
              <Text style={{ color: val === 0 ? theme.textSecondary : theme.gold }} className="w-12 text-center text-xs font-mono font-bold">{val > 0 ? `+${val}m` : `${val}m`}</Text>
              <Pressable onPress={() => step(item.key, 1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}
