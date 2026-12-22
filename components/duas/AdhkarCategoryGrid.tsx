import { useRouter } from 'expo-router';
import { HandHeart } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import type { DhikrEntry } from '@/types/adhkar';

export interface AdhkarGroupDef {
  id: string; label: string; desc: string; match: (z: DhikrEntry) => boolean;
}

export const ADHKAR_GROUPS: readonly AdhkarGroupDef[] = [
  { id: 'morning', label: 'أذكار الصباح', desc: 'من الفجر حتى الضحى', match: (z) => z.period === 'MORNING' },
  { id: 'evening', label: 'أذكار المساء', desc: 'من العصر حتى أول الليل', match: (z) => z.period === 'EVENING' },
  { id: 'inside_prayer', label: 'أذكار داخل الصلاة', desc: 'الاستفتاح والركوع والسجود والتشهد والقنوت', match: (z) => z.period === 'INSIDE_PRAYER' },
  { id: 'post_prayer', label: 'أذكار دبر الصلاة', desc: 'عقب المكتوبات والوتر', match: (z) => z.period === 'POST_PRAYER' },
  { id: 'sleep', label: 'أذكار النوم', desc: 'السكينة والحفظ عند المنام', match: (z) => z.period === 'SLEEP' },
  { id: 'wakeup', label: 'أذكار الاستيقاظ', desc: 'عند القيام ليلاً ونهاراً', match: (z) => z.period === 'WAKEUP' },
  { id: 'mosque', label: 'الأذان والمسجد', desc: 'الأذان ودخول المسجد والخروج', match: (z) => z.period === 'ADHAN_MOSQUE' },
  {
    id: 'wudu',
    label: 'الوضوء والخلاء',
    desc: 'التسمية والذكر بعد الوضوء',
    match: (z) =>
      z.period === 'WUDU_FOOD_DRESS' &&
      z.id !== 'wfd_hassanta_khalaqi' &&
      (z.id.includes('wudu') || /(?:^|_)(?:al)?khala(?:a)?(?:_|\d|$)/.test(z.id)),
  },
  {
    id: 'food',
    label: 'الطعام والشراب',
    desc: 'التسمية والحمد ودعاء الضيف',
    match: (z) => z.period === 'WUDU_FOOD_DRESS' && (z.id.includes('food') || z.id.includes('feed_host')),
  },
  {
    id: 'dress_home',
    label: 'اللباس والمنزل والأسرة',
    desc: 'لبس الثوب والزينة والمرآة والمنزل والأهل والأولاد',
    match: (z) =>
      z.period === 'HOME_FAMILY' ||
      (z.period === 'WUDU_FOOD_DRESS' &&
        (z.id.includes('dress') ||
          z.id.includes('home') ||
          z.id === 'wfd_hassanta_khalaqi' ||
          z.id.includes('khalaqi'))),
  },
  { id: 'ruqyah_illness', label: 'الرقية وعيادة المريض', desc: 'الرقية النبوية ودعاء المريض والألم', match: (z) => z.period === 'RUQYAH_ILLNESS' },
  { id: 'travel', label: 'أذكار السفر', desc: 'الركوب ودخول القرية والرجوع', match: (z) => z.period === 'TRAVEL_MAJLIS' && (z.id.includes('travel') || z.id.includes('town')) },
  { id: 'majlis_karb', label: 'كفارة المجلس والكرب', desc: 'ختام المجلس وتفريج الكربات', match: (z) => z.period === 'TRAVEL_MAJLIS' && (z.id.includes('majlis') || z.id.includes('karb')) },
  { id: 'seasons', label: 'المطر والجمعة والفصول', desc: 'الريح والغيث والهلال والجمعة', match: (z) => z.period === 'SEASONS_DAYS' },
  { id: 'absolute', label: 'التسبيحات العظمى', desc: 'الباقيات الصالحات وغراس الجنة', match: (z) => z.period === 'ABSOLUTE' },
];

const CORE_DAILY_GROUP_IDS = new Set(['morning', 'evening', 'inside_prayer', 'post_prayer', 'sleep', 'wakeup', 'absolute']);
type GridFilterMode = 'core' | 'occasional' | 'all';

export function AdhkarCategoryGrid({ onSelectGroup }: { onSelectGroup: (id: string) => void }) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [filterMode, setFilterMode] = useState<GridFilterMode>('core');

  const coreGroups = useMemo(() => ADHKAR_GROUPS.filter((g) => CORE_DAILY_GROUP_IDS.has(g.id)), []);
  const occasionalGroups = useMemo(() => ADHKAR_GROUPS.filter((g) => !CORE_DAILY_GROUP_IDS.has(g.id)), []);

  const renderGridRows = (groups: readonly AdhkarGroupDef[]) => {
    const rows: (readonly AdhkarGroupDef[])[] = [];
    for (let i = 0; i < groups.length; i += 2) {
      rows.push(groups.slice(i, i + 2));
    }
    return rows.map((pair, rIdx) => (
      <View key={'row-' + rIdx} style={{ gap: 10 }} className="flex-row-reverse mb-2.5">
        {pair.map((grp) => {
          const cnt = ADHKAR_DAILY_ENTRIES.filter(grp.match).length;
          return (
            <Pressable
              key={grp.id}
              onPress={() => onSelectGroup(grp.id)}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="flex-1 rounded-2xl border p-3.5 gap-1 active:opacity-85"
            >
              <View className="flex-row items-center justify-between gap-1">
                <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{cnt} ذِكر</Text>
                <Text maxFontSizeMultiplier={1.25} style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{grp.label}</Text>
              </View>
              <Text maxFontSizeMultiplier={1.2} style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">{grp.desc}</Text>
            </Pressable>
          );
        })}
        {pair.length === 1 ? <View className="flex-1" /> : null}
      </View>
    ));
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}>
      <View className="gap-2.5 mb-3">
        <Pressable onPress={() => router.push('/tasbih')} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between">
          <View className="flex-row-reverse items-center gap-2"><HandHeart size={15} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">التسبيح بعقد الأنامل الـ 12 والمشاهد</Text></View>
          <Text style={{ color: theme.gold }} className="text-xs font-bold">↗</Text>
        </Pressable>

        <View className="flex-row-reverse gap-1.5">
          {([
            { id: 'core' as const, label: 'الأذكار اليومية (' + coreGroups.length + ')' },
            { id: 'occasional' as const, label: 'الأذكار العارضة والمناسبات (' + occasionalGroups.length + ')' },
            { id: 'all' as const, label: 'الكل' },
          ]).map((tab) => {
            const active = filterMode === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setFilterMode(tab.id)}
                style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border }}
                className="flex-1 rounded-2xl border py-2 px-2 items-center justify-center"
              >
                <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-black text-center">{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {filterMode === 'core' || filterMode === 'all' ? (
        <View className="mb-2">
          <Text style={{ color: theme.sage }} className="text-xs font-black text-right px-1 mb-2">الأذكار اليومية الثابتة (الصباح والمساء والصلاة والنوم):</Text>
          {renderGridRows(coreGroups)}
        </View>
      ) : null}

      {filterMode === 'occasional' || filterMode === 'all' ? (
        <View className="mb-2">
          <Text style={{ color: theme.gold }} className="text-xs font-black text-right px-1 mb-2">الأذكار العارضة والمناسبات اليومية (المسجد والمنزل والطعام والسفر):</Text>
          {renderGridRows(occasionalGroups)}
        </View>
      ) : null}
    </ScrollView>
  );
}