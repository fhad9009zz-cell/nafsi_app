import { Check, CheckCircle2, Sparkles } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { playHumanVoiceReminderAsync } from '@/lib/voiceReminder';
import { useFastingStore } from '@/store/useFastingStore';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import {
  countCompletedPrayersInDay,
  FIVE_PRAYER_KEYS,
  PRAYER_LABELS_AR,
  usePrayerStreakStore,
  type DailyPrayerKey,
} from '@/store/usePrayerStreakStore';

interface PrayerStreakBadgeProps {
  compact?: boolean;
  dateKey?: string;
  onPrayerToggled?: (prayer: DailyPrayerKey, logged: boolean) => void;
}

export function PrayerStreakBadge({ compact = false, dateKey, onPrayerToggled }: PrayerStreakBadgeProps) {
  const theme = useNafsiTheme();
  const activeKey = dateKey ?? formatGregorianDateKey(new Date());
  const dayLog = usePrayerStreakStore((s) => s.logsByDate[activeKey]);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const longestStreak = usePrayerStreakStore((s) => s.longestStreakDays);
  const togglePrayerLogged = usePrayerStreakStore((s) => s.togglePrayerLogged);
  const voiceEnabled = useAppPrefsStore((s) => s.voiceRemindersEnabled && s.preferredSoundEnabled);
  const excuseModeActive = useFastingStore((s) => s.excuseModeActive);
  const isExcuseLogged = Boolean(usePrayerStreakStore((s) => s.excuseDates[activeKey]));
  const setExcuseDay = usePrayerStreakStore((s) => s.setExcuseDay);
  useEffect(() => {
    if (excuseModeActive && !isExcuseLogged) setExcuseDay(activeKey, true);
  }, [excuseModeActive, isExcuseLogged, activeKey, setExcuseDay]);

  const completedCount = countCompletedPrayersInDay(dayLog);

  const handlePressPrayer = (prayer: DailyPrayerKey) => {
    const wasComplete = completedCount === 5;
    const res = togglePrayerLogged(activeKey, prayer, true);
    onPrayerToggled?.(prayer, res.logged);
    if (!wasComplete && res.isDayCompleteNow && voiceEnabled) {
      void playHumanVoiceReminderAsync('general_task',
        `بارك الله فيك، أتممت صلوات اليوم الخمس. تتابعك المتصل الآن ${res.currentStreakDays} يوماً.`,
        { enabled: true }
      );
    }
  };

  if (compact) {
    return (
      <View
        style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
        className="mx-4 mb-2 rounded-2xl border px-3 py-2 gap-1.5"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1">
            <Sparkles size={13} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[11px] font-black">
              تتابع الصلوات: {currentStreak} يوم
            </Text>
          </View>
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
            اليوم {completedCount}/5
          </Text>
        </View>
        <View className="flex-row-reverse items-center justify-between gap-1">
          {FIVE_PRAYER_KEYS.map((key) => {
            const done = Boolean(dayLog?.prayers?.[key]);
            return (
              <Pressable
                key={key}
                onPress={() => handlePressPrayer(key)}
                style={{
                  backgroundColor: done ? theme.sage : theme.surface,
                  borderColor: done ? theme.sage : theme.border,
                }}
                className="flex-1 rounded-xl border py-1 flex-row items-center justify-center gap-0.5 active:opacity-80"
              >
                {done ? <Check size={10} color="#FFF" /> : null}
                <Text style={{ color: done ? '#FFF' : theme.textSecondary }} className="text-[10px] font-bold">
                  {PRAYER_LABELS_AR[key]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-3.5 gap-2.5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <CheckCircle2 size={15} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">سجل الصلوات الخمس وتتابع المحافظة</Text>
        </View>
        <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2.5 py-0.5">
          <Text style={{ color: theme.gold }} className="text-[10px] font-black">
            الحالي {currentStreak} • الأطول {longestStreak}
          </Text>
        </View>
      </View>
      {excuseModeActive ? <Text style={{ color: theme.gold }} className="text-[10px] font-bold text-right">وضع العذر مفعّل: تتابعك محفوظ بأمان دون انقطاع</Text> : null}
      <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">فقه القضاء: من فاتته صلاة بنوم أو نسيان قضاها مرتبة، ويقدّم الحاضرة إذا ضاق وقتها (ابن باز).</Text>
      <View className="flex-row-reverse items-center justify-between gap-1.5">
        {FIVE_PRAYER_KEYS.map((key) => {
          const done = Boolean(dayLog?.prayers?.[key]);
          return (
            <Pressable
              key={key}
              onPress={() => handlePressPrayer(key)}
              style={{
                backgroundColor: done ? theme.sageSoftBg : theme.surfaceElevated,
                borderColor: done ? theme.sage : theme.border,
              }}
              className="flex-1 rounded-2xl border py-2 items-center gap-1 active:opacity-80"
            >
              <Text style={{ color: done ? theme.sage : theme.textSecondary }} className="text-[11px] font-bold">
                {PRAYER_LABELS_AR[key]}
              </Text>
              <Text style={{ color: done ? theme.sage : theme.textMuted }} className="text-[10px] font-black">
                {done ? '✓ أُدِّيت' : 'تسجيل'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
