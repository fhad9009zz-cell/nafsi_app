import { CheckCircle2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ShieldQuranCard } from '@/components/discovery/ShieldQuranCard';
import { useNafsiTheme } from '@/constants/theme';
import {
  DISCOVERY_MODESTY_FIQH_RULES,
  DISCOVERY_MODESTY_QURAN_ANCHORS,
  DISCOVERY_MODESTY_SUNNAH,
} from '@/data/discoveryShieldData';

const GAZE_QURAN_IDS = new Set([
  'mod_q_noor_30',
  'mod_q_yusuf_23',
  'mod_q_qasas_25',
]);

const GAZE_SUNNAH_IDS = new Set([
  'sun_fadl_ibn_abbas',
  'sun_ali_gaze',
  'sun_fence_fitnah',
]);

const GAZE_FIQH_IDS = new Set(['fiqh_man_rules']);

interface GazeShieldSectionProps {
  onOpenInMushaf: (surah: number, ayah: number, page: number, label: string) => void;
}

export function GazeShieldSection({ onOpenInMushaf }: GazeShieldSectionProps) {
  const theme = useNafsiTheme();
  const [subTab, setSubTab] = useState<'quran' | 'sunnah' | 'fiqh'>('quran');

  const quranAnchors = useMemo(
    () => DISCOVERY_MODESTY_QURAN_ANCHORS.filter((a) => GAZE_QURAN_IDS.has(a.id)),
    []
  );
  const sunnahItems = useMemo(
    () => DISCOVERY_MODESTY_SUNNAH.filter((s) => GAZE_SUNNAH_IDS.has(s.id)),
    []
  );
  const fiqhRules = useMemo(
    () => DISCOVERY_MODESTY_FIQH_RULES.filter((r) => GAZE_FIQH_IDS.has(r.id)),
    []
  );

  const tabs: { id: typeof subTab; label: string }[] = [
    { id: 'quran', label: 'آيات غض البصر والعفة' },
    { id: 'sunnah', label: 'السنة والسلف' },
    { id: 'fiqh', label: 'ضوابط العفة والخلوة' },
  ];

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        {tabs.map((t) => {
          const active = subTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
                minHeight: 38,
              }}
              className="rounded-xl border px-3 py-2 items-center justify-center"
            >
              <Text
                style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                className="text-[11px] font-bold leading-4"
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {subTab === 'quran' ? (
        <View className="gap-3">
          {quranAnchors.map((anchor) => (
            <ShieldQuranCard
              key={anchor.id}
              anchor={anchor}
              onOpenInMushaf={onOpenInMushaf}
            />
          ))}
        </View>
      ) : null}

      {subTab === 'sunnah' ? (
        <View className="gap-3">
          {sunnahItems.map((item) => (
            <View
              key={item.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-black text-right flex-1"
                >
                  {item.titleAr}
                </Text>
                <View
                  style={{ backgroundColor: theme.sageSoftBg }}
                  className="rounded-xl px-2.5 py-1 shrink-0 justify-center"
                >
                  <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                    صحيح ثابت
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                {item.contextAr}
              </Text>
              <View
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs text-right leading-6 font-medium"
                >
                  {item.textAr}
                </Text>
              </View>
              {item.lessonsAr.map((lesson, idx) => (
                <View key={idx} className="flex-row items-start gap-2">
                  <View className="pt-0.5">
                    <CheckCircle2 size={14} color={theme.sage} />
                  </View>
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="flex-1 text-xs text-right leading-5"
                  >
                    {lesson}
                  </Text>
                </View>
              ))}
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                {item.sourceRefAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {subTab === 'fiqh' ? (
        <View className="gap-3">
          {fiqhRules.map((rule) => (
            <View
              key={rule.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <Text style={{ color: theme.gold }} className="text-sm font-black text-right">
                {rule.domainAr}
              </Text>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold text-right leading-5"
              >
                {rule.verdictAr}
              </Text>
              <View
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-xs text-right leading-5"
                >
                  {rule.detailsAr}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                المرجع: {rule.refAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
