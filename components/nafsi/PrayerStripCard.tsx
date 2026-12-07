import { Clock } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { formatTimeAr } from '@/lib/propheticTimeEngine';
import type { PropheticDaySnapshot } from '@/types/phase2';

interface PrayerStripCardProps {
  snapshot: PropheticDaySnapshot;
}

export function PrayerStripCard({ snapshot }: PrayerStripCardProps) {
  const theme = useNafsiTheme();
  const { prayerTimes } = snapshot;

  const items = [
    { label: 'الفجر', time: prayerTimes.fajr },
    { label: 'الظهر', time: prayerTimes.dhuhr },
    { label: 'العصر', time: prayerTimes.asr },
    { label: 'المغرب', time: prayerTimes.maghrib },
    { label: 'العشاء', time: prayerTimes.isha },
  ] as const;

  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
      }}
      className="rounded-3xl border p-4 mb-5"
    >
      <View className="flex-row items-center justify-between mb-3">
        <Text
          style={{ color: theme.sage }}
          className="text-xs font-bold"
        >
          {snapshot.nextPrayerNameAr} • {snapshot.nextPrayerCountdownAr}
        </Text>

        <View className="flex-row items-center gap-1.5">
          <Text
            style={{ color: theme.textPrimary }}
            className="text-xs font-bold"
          >
            مواقيت اليوم
          </Text>
          <Clock size={14} color={theme.gold} />
        </View>
      </View>

      <View className="flex-row-reverse items-center justify-between gap-1.5">
        {items.map((item) => {
          const isNext = item.label === snapshot.nextPrayerNameAr;
          return (
            <View
              key={item.label}
              style={{
                backgroundColor: isNext
                  ? theme.sageSoftBg
                  : theme.surfaceElevated,
                borderColor: isNext ? theme.sage : 'transparent',
              }}
              className="flex-1 rounded-2xl border py-2 px-1 items-center"
            >
              <Text
                style={{
                  color: isNext ? theme.sage : theme.textSecondary,
                }}
                className="text-[11px] font-bold mb-0.5"
              >
                {item.label}
              </Text>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-[10px] font-semibold"
              >
                {formatTimeAr(item.time).replace(' ص', '').replace(' م', '')}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
