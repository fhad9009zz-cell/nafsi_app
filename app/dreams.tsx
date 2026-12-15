import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Moon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DreamProtocolSection } from '@/components/discovery/DreamProtocolSection';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

type DreamsTabId = 'emergency' | 'types' | 'scholars';

const DREAMS_TABS: { id: DreamsTabId; label: string }[] = [
  { id: 'emergency', label: 'إسعاف الحلم (6 خطوات)' },
  { id: 'types', label: 'التقسيم الثلاثي للرؤى' },
  { id: 'scholars', label: 'الفتاوى والشواهد' },
];

export default function DreamsAndNightmaresScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; emergency?: string }>();

  const [activeTab, setActiveTab] = useState<DreamsTabId>('emergency');

  useEffect(() => {
    const t = params.tab;
    if (t === 'emergency' || t === 'types' || t === 'scholars') {
      setActiveTab(t);
    } else if (params.emergency === '1') {
      setActiveTab('emergency');
    }
  }, [params.tab, params.emergency]);

  const handleOpenInMushaf = (surah: number, ayah: number, page: number, label: string) => {
    const jump = prepareQuranJumpAndReturn({ surah, ayah, page }, label, '/dreams');
    router.push({ pathname: '/quran', params: jump });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
        <View className="flex-row items-center justify-center gap-2 flex-1">
          <Moon size={18} color={theme.violet} />
          <Text style={{ color: theme.textPrimary, lineHeight: 24 }} className="text-base font-black text-center">
            آداب الرؤيا والحلم والإسعاف الليلي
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
        {DREAMS_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={{
                backgroundColor: active ? theme.violet : theme.surface,
                borderColor: active ? theme.violet : theme.border,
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
        <View style={{ backgroundColor: 'rgba(126, 107, 158, 0.14)', borderColor: theme.violet }} className="rounded-2xl border p-3.5 mb-4">
          <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 font-medium">
            قسم مستقل دون إنترنت لآداب الرؤيا والحلم والتحصين الليلي على منهج السلف، دون أي مفسّر آلي أو قاموس رموز أو خلط بالسحر والرقية.
          </Text>
        </View>

        <DreamProtocolSection
          onOpenInMushaf={handleOpenInMushaf}
          autoOpenEmergency={params.emergency === '1' || activeTab === 'emergency'}
          activeSection={activeTab}
        />
        <SectionLinksStrip
          titleAr="أقسام مرتبطة بالتحصين الليلي"
          links={[
            { labelAr: 'الأنبياء والمتون', pathname: '/prophets', params: { tab: 'timeline' }, tone: 'sky' },
            { labelAr: 'أذكار النوم والاستيقاظ', pathname: '/duas', params: { tab: 'adhkar' }, tone: 'gold' },
            { labelAr: 'السحر والرقية', pathname: '/ruqyah', params: { tab: 'ruqyah' }, tone: 'coral' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'sage' },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}