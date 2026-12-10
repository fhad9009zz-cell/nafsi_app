import * as Haptics from 'expo-haptics';
import {
  BookOpen,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { RuqyahModeSwitchCard } from '@/components/discovery/RuqyahModeSwitchCard';
import { useNafsiTheme } from '@/constants/theme';
import {
  DISCOVERY_MEDICAL_NOTICE_AR,
  DISCOVERY_RUQYAH_PRESCRIPTION,
  DISCOVERY_SIHR_PROTOCOL,
} from '@/data/discoveryShieldData';
import { getLocalQuranPassage } from '@/lib/discoveryQuranBridge';

interface RuqyahTrackerCardProps {
  onOpenInMushaf: (surah: number, ayah: number, page: number, label: string) => void;
}

export function RuqyahTrackerCard({ onOpenInMushaf }: RuqyahTrackerCardProps) {
  const theme = useNafsiTheme();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [sidrChecks, setSidrChecks] = useState<Record<number, boolean>>({});

  const sidrRecipe = useMemo(
    () => DISCOVERY_SIHR_PROTOCOL.find((p) => p.id === 'proto_sidr_recipe'),
    []
  );

  const totalSteps = DISCOVERY_RUQYAH_PRESCRIPTION.length;
  const completedSteps = DISCOVERY_RUQYAH_PRESCRIPTION.filter(
    (item) => (counts[item.id] ?? 0) >= item.repeatCount
  ).length;
  const pct = Math.round((completedSteps / Math.max(1, totalSteps)) * 100);

  const handleTapItem = (id: string, target: number) => {
    const cur = counts[id] ?? 0;
    if (cur >= target) return;
    const next = cur + 1;
    if (Platform.OS !== 'web') {
      if (next >= target) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    }
    setCounts((prev) => ({ ...prev, [id]: next }));
  };

  const handleResetAll = () => {
    setCounts({});
    setSidrChecks({});
  };

  return (
    <View className="gap-3">
      <RuqyahModeSwitchCard />
      <View
        style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }}
        className="rounded-2xl border p-3.5"
      >
        <Text
          style={{ color: theme.coral }}
          className="text-xs font-bold text-right leading-5"
        >
          {DISCOVERY_MEDICAL_NOTICE_AR}
        </Text>
      </View>

      {sidrRecipe ? (
        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
          className="rounded-3xl border p-4 gap-2"
        >
          <View className="flex-row-reverse items-center justify-between">
            <View className="flex-row-reverse items-center gap-1.5">
              <Sparkles size={15} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-xs font-black">
                {sidrRecipe.titleAr}
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="rounded-xl px-2.5 py-0.5"
            >
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                {sidrRecipe.badgeAr}
              </Text>
            </View>
          </View>

          {sidrRecipe.stepsAr.map((step, idx) => {
            const checked = Boolean(sidrChecks[idx]);
            return (
              <Pressable
                key={idx}
                onPress={() =>
                  setSidrChecks((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                style={{
                  backgroundColor: checked ? theme.sageSoftBg : theme.surfaceElevated,
                }}
                className="rounded-2xl p-2.5 flex-row-reverse items-start gap-2"
              >
                <CheckCircle2
                  size={16}
                  color={checked ? theme.sage : theme.textMuted}
                />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="flex-1 text-xs text-right leading-5"
                >
                  {step}
                </Text>
              </Pressable>
            );
          })}
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
            {sidrRecipe.sourceRefAr}
          </Text>
        </View>
      ) : null}

      <View
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        className="rounded-3xl border p-4 gap-2"
      >
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={handleResetAll}
            style={{ backgroundColor: theme.surfaceElevated }}
            className="flex-row items-center gap-1 rounded-xl px-2.5 py-1.5"
          >
            <RotateCcw size={13} color={theme.textPrimary} />
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">
              إعادة الورد
            </Text>
          </Pressable>
          <View className="flex-row-reverse items-center gap-1.5">
            <ShieldCheck size={16} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black">
              متتبع الرقية الشرعية ({completedSteps}/{totalSteps})
            </Text>
          </View>
        </View>

        <View
          style={{ backgroundColor: theme.surfaceElevated }}
          className="h-2 w-full rounded-full overflow-hidden"
        >
          <View
            style={{ width: `${pct}%`, backgroundColor: theme.sage }}
            className="h-full rounded-full"
          />
        </View>
        <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
          عداد رقمي مباشر (بلا سبحة خرز) — اضغط على كل ورد لإحصاء التكرار المطلوب
        </Text>
      </View>

      {DISCOVERY_RUQYAH_PRESCRIPTION.map((item) => {
        const cur = counts[item.id] ?? 0;
        const done = cur >= item.repeatCount;
        const isExpanded = Boolean(expandedMap[item.id]);
        const qPassage = item.quranRef
          ? getLocalQuranPassage(
              item.quranRef.surah,
              item.quranRef.ayah,
              item.quranRef.ayahEnd
            )
          : null;

        return (
          <View
            key={item.id}
            style={{
              backgroundColor: theme.surface,
              borderColor: done ? theme.sage : theme.border,
            }}
            className="rounded-3xl border p-4 gap-2"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Pressable
                onPress={() => handleTapItem(item.id, item.repeatCount)}
                style={{
                  backgroundColor: done ? theme.sage : theme.goldSoftBg,
                  borderColor: done ? theme.sage : theme.gold,
                }}
                className="rounded-2xl border px-3.5 py-1.5 flex-row items-center gap-1.5"
              >
                {done ? <CheckCircle2 size={14} color="#FFFFFF" /> : null}
                <Text
                  style={{ color: done ? '#FFFFFF' : theme.gold }}
                  className="text-xs font-black"
                >
                  {cur} / {item.repeatCount}
                </Text>
              </Pressable>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-black text-right flex-1"
              >
                {item.titleAr}
              </Text>
            </View>

            {qPassage ? (
              <View className="gap-1.5">
                <Pressable
                  onPress={() =>
                    setExpandedMap((prev) => ({
                      ...prev,
                      [item.id]: !prev[item.id],
                    }))
                  }
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="rounded-2xl p-3"
                >
                  <Text
                    numberOfLines={isExpanded ? undefined : 3}
                    style={{
                      color: theme.textPrimary,
                      fontFamily: 'UthmanicHafs',
                      fontSize: 18,
                      lineHeight: 32,
                      writingDirection: 'rtl',
                    }}
                    className="text-right"
                  >
                    {qPassage.uthmaniJoined}
                  </Text>
                  <Text
                    style={{ color: theme.sage }}
                    className="text-[10px] font-bold text-left mt-1"
                  >
                    {isExpanded ? 'إخفاء الباقي' : 'اضغط لقراءة النص كاملاً / التوسيع'}
                  </Text>
                </Pressable>

                <View className="flex-row-reverse items-center justify-between">
                  <Text style={{ color: theme.textMuted }} className="text-[10px] flex-1 text-right">
                    {item.usageNoteAr}
                  </Text>
                  <Pressable
                    onPress={() =>
                      onOpenInMushaf(
                        qPassage.surah,
                        qPassage.startAyah,
                        qPassage.page,
                        item.titleAr
                      )
                    }
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"
                  >
                    <BookOpen size={11} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                      ص {qPassage.page}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => handleTapItem(item.id, item.repeatCount)}
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3 gap-1"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold text-right leading-6"
                >
                  {item.duaTextAr}
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                  {item.usageNoteAr}
                </Text>
              </Pressable>
            )}

            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
              المصدر: {item.sourceRefAr}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
