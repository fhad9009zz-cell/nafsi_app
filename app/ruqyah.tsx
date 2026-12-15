import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SihrFoundationsAndBidahSection } from '@/components/discovery/ModestyShieldSections';
import { RuqyahTrackerCard } from '@/components/discovery/RuqyahTrackerCard';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

type RuqyahTabId = 'ruqyah' | 'bidah';

const RUQYAH_TABS: { id: RuqyahTabId; label: string }[] = [
  { id: 'ruqyah', label: 'متتبع الرقية والسدر' },
  { id: 'bidah', label: 'السحر والتحصين والبدع' },
];

export default function RuqyahAndSihrScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [activeTab, setActiveTab] = useState<RuqyahTabId>('ruqyah');

  useEffect(() => {
    const t = params.tab;
    if (t === 'ruqyah' || t === 'bidah') setActiveTab(t);
  }, [params.tab]);

  const handleOpenInMushaf = (surah: number, ayah: number, page: number, label: string) => {
    const jump = prepareQuranJumpAndReturn({ surah, ayah, page }, label, '/ruqyah');
    router.push({ pathname: '/quran', params: jump });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
        <View className="flex-row items-center justify-center gap-2 flex-1">
          <ShieldCheck size={18} color={theme.coral} />
          <Text style={{ color: theme.textPrimary, lineHeight: 24 }} className="text-base font-black text-center">
            السحر والرقية الشرعية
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
        {RUQYAH_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={{
                backgroundColor: active ? theme.coral : theme.surface,
                borderColor: active ? theme.coral : theme.border,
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

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-3.5 mb-4">
          <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 font-medium">
            قسم مستقل للوقاية والتحصين بالرقية الشرعية المأثورة ووصفة السدر على منهج أهل السنة والجماعة، بعيداً عن الخرافات والبدع.
          </Text>
        </View>

        {activeTab === 'ruqyah' ? <RuqyahTrackerCard onOpenInMushaf={handleOpenInMushaf} /> : null}
        {activeTab === 'bidah' ? <SihrFoundationsAndBidahSection /> : null}
        <SectionLinksStrip
          titleAr="أقسام مرتبطة بالتحصين والوقاية"
          links={[
            { labelAr: 'أذكار التحصين اليومية', pathname: '/duas', params: { tab: 'adhkar' }, tone: 'gold' },
            { labelAr: 'مرصد التحذير', pathname: '/duas', params: { tab: 'radar' }, tone: 'coral' },
            { labelAr: 'آداب الرؤيا والإسعاف', pathname: '/dreams', params: { tab: 'emergency', emergency: '1' }, tone: 'violet' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'sage' },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}