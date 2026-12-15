import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertTriangle, ArrowRight, BookOpen, ShieldAlert, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getGradeBadgeStyle } from '@/components/nafsi/EvidenceModal';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import {
  DEPICTION_BAN_RULINGS, ISRAILIYYAT_THREE_RULES, MUHAMMAD_PROPHETIC_PRIVILEGES,
  OFFLINE_HADITH_BOOKS_MAP, PROPHETS_PURIFICATION_TABLE, PROPHETS_QURAN_TIMELINE,
  ULUL_AZM_SUMMARY_AR,
} from '@/data/prophetsEncyclopediaData';
import { getSurahMeta } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

type ProphetsTabId = 'timeline' | 'muhammad' | 'purification' | 'books';

const PROPHETS_TABS: { id: ProphetsTabId; label: string }[] = [
  { id: 'timeline', label: 'الأنبياء والرسل (25)' },
  { id: 'muhammad', label: 'النبي ﷺ وتحريم التجسيد' },
  { id: 'purification', label: 'الإسرائيليات والتنقية' },
  { id: 'books', label: 'المتون والشروح المعتمدة' },
];

export default function ProphetsAndHadithScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<ProphetsTabId>('timeline');

  useEffect(() => {
    const t = params.tab;
    if (t === 'timeline' || t === 'muhammad' || t === 'purification' || t === 'books') {
      setActiveTab(t);
    }
  }, [params.tab]);

  const handleOpenInMushaf = (surah: number, ayah: number, label: string) => {
    const page = getSurahMeta(surah).startPage;
    const jump = prepareQuranJumpAndReturn({ surah, ayah, page }, label, '/prophets');
    router.push({ pathname: '/quran', params: jump });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
        <View className="flex-row items-center justify-center gap-2 flex-1">
          <Sparkles size={18} color={theme.sky} />
          <Text style={{ color: theme.textPrimary, lineHeight: 24 }} className="text-base font-black text-center">
            الأنبياء والمتون الموثوقة
          </Text>
        </View>
        <View className="w-9 h-9" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, borderBottomWidth: 1, borderBottomColor: theme.border }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' }}
      >
        {PROPHETS_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={{
                backgroundColor: active ? theme.sky : theme.surface,
                borderColor: active ? theme.sky : theme.border,
                minHeight: 40,
              }}
              className="rounded-full border px-4 py-2 justify-center items-center"
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, lineHeight: 20 }} className="text-xs font-bold">
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 12 }} showsVerticalScrollIndicator={false}>
        {activeTab === 'timeline' ? (
          <View className="gap-3">
            <View style={{ backgroundColor: 'rgba(78, 128, 152, 0.14)', borderColor: theme.sky }} className="rounded-2xl border p-3.5">
              <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 font-medium">{ULUL_AZM_SUMMARY_AR}</Text>
            </View>
            {PROPHETS_QURAN_TIMELINE.map((p) => {
              const badge = getGradeBadgeStyle(p.grade);
              return (
                <View key={p.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">{p.nameAr}</Text>
                    <View style={{ backgroundColor: badge.bg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                      <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.labelAr}</Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.sky }} className="text-[11px] font-bold text-right">{p.eraOrder}</Text>
                  <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{p.summaryAr}</Text>
                  <View className="flex-row items-center justify-between gap-2 pt-1">
                    <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right flex-1">{p.evidenceAr}</Text>
                    {p.quranRef ? (
                      <Pressable onPress={() => handleOpenInMushaf(p.quranRef!.surah, p.quranRef!.ayah, p.quranRef!.labelAr)} style={{ backgroundColor: theme.sageSoftBg }} className="flex-row items-center gap-1 rounded-xl px-3 py-1.5 shrink-0">
                        <BookOpen size={12} color={theme.sage} />
                        <Text style={{ color: theme.sage }} className="text-[10px] font-bold">في المصحف</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {activeTab === 'muhammad' ? (
          <View className="gap-3">
            {MUHAMMAD_PROPHETIC_PRIVILEGES.map((item) => {
              const badge = getGradeBadgeStyle(item.grade);
              return (
                <View key={item.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">{item.titleAr}</Text>
                    <View style={{ backgroundColor: badge.bg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                      <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.labelAr}</Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{item.detailAr}</Text>
                </View>
              );
            })}
            <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-2.5">
              <View className="flex-row items-center gap-2">
                <ShieldAlert size={16} color={theme.coral} />
                <Text style={{ color: theme.coral }} className="text-xs font-black text-right flex-1">تحريم تجسيد الأنبياء والصحابة</Text>
              </View>
              {DEPICTION_BAN_RULINGS.map((b) => (
                <View key={b.id} style={{ backgroundColor: theme.surface }} className="rounded-2xl p-3 gap-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{b.titleAr}</Text>
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{b.bodyAr}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">{b.sourceAr}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {activeTab === 'purification' ? (
          <View className="gap-3">
            <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
              <View className="flex-row items-center gap-2">
                <AlertTriangle size={16} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-xs font-black text-right flex-1">الميزان الشرعي في مرويات أهل الكتاب (الإسرائيليات — فتاوى ابن باز)</Text>
              </View>
              {ISRAILIYYAT_THREE_RULES.map((r) => (
                <View key={r.id} style={{ backgroundColor: theme.surface }} className="rounded-2xl p-3 gap-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{r.titleAr}</Text>
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{r.verdictAr}</Text>
                </View>
              ))}
            </View>
            {PROPHETS_PURIFICATION_TABLE.map((row) => {
              const badge = getGradeBadgeStyle(row.grade);
              return (
                <View key={row.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{row.topicAr}</Text>
                    <View style={{ backgroundColor: badge.bg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                      <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.labelAr}</Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{row.narrationAr}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">{row.verdictAr}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {activeTab === 'books' ? (
          <View className="gap-3">
            {OFFLINE_HADITH_BOOKS_MAP.map((bk) => (
              <View key={bk.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{bk.titleAr}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{bk.roleAr}</Text>
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">الشروح المعتمدة: {bk.recommendedSharhAr}</Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">{bk.methodNoteAr}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <SectionLinksStrip
          titleAr="شبكة الربط بالأقسام المرتبطة"
          links={[
            { labelAr: 'أدعية الأنبياء 16', pathname: '/duas', params: { tab: 'duas', q: 'عليه السلام' }, tone: 'gold' },
            { labelAr: 'مرصد التحذير', pathname: '/duas', params: { tab: 'radar' }, tone: 'coral' },
            { labelAr: 'رؤية النبي ﷺ في المنام', pathname: '/dreams', params: { tab: 'scholars' }, tone: 'violet' },
            { labelAr: 'فتح المصحف الشريف', pathname: '/quran', tone: 'sage' },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}