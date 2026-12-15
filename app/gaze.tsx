import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChastityFocusShieldCard } from '@/components/discovery/ChastityFocusShieldCard';
import { HeartShieldVisual } from '@/components/discovery/HeartShieldVisual';
import { GazeShieldSection } from '@/components/discovery/GazeShieldSection';
import { GentleDialogueSection } from '@/components/discovery/ModestyShieldSections';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import { MODESTY_LEFT_FOR_ALLAH_BANK } from '@/data/duasAndAdhkarData';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';

type GazeTabId = 'covenant' | 'verses' | 'dialogue';

const GAZE_TABS: { id: GazeTabId; label: string }[] = [
  { id: 'covenant', label: 'تركتُه لله والعوض' },
  { id: 'verses', label: 'آيات وسنن غض البصر' },
  { id: 'dialogue', label: 'حوار هادئ' },
];

export default function GazeProtectionScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();

  const leftForAllahCount = useDhikrStore((s) => s.leftForAllahCount);
  const lastLeftForAllahDate = useDhikrStore((s) => s.lastLeftForAllahDate);
  const recordLeftForAllahVictory = useDhikrStore(
    (s) => s.recordLeftForAllahVictory
  );
  const recordMuhasabahReset = useNafsiStore((s) => s.recordMuhasabahReset);

  const [activeTab, setActiveTab] = useState<GazeTabId>('covenant');
  const [justRecorded, setJustRecorded] = useState(false);

  useEffect(() => {
    const t = params.tab;
    if (t === 'covenant' || t === 'verses' || t === 'dialogue') {
      setActiveTab(t);
    }
  }, [params.tab]);

  const handleRecordVictory = () => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }
    recordLeftForAllahVictory(formatGregorianDateKey(new Date()));
    recordMuhasabahReset();
    setJustRecorded(true);
  };

  const handleOpenInMushaf = (
    surah: number,
    ayah: number,
    page: number,
    label: string
  ) => {
    const jump = prepareQuranJumpAndReturn(
      { surah, ayah, page },
      label,
      '/gaze'
    );
    router.push({ pathname: '/quran', params: jump });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View
        style={{ borderBottomColor: theme.border }}
        className="flex-row items-center justify-between px-4 py-3.5 border-b"
      >
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>

        <View className="flex-row items-center justify-center gap-2 flex-1">
          <Eye size={18} color={theme.sage} />
          <Text
            style={{ color: theme.textPrimary, lineHeight: 24 }}
            className="text-base font-black text-center"
          >
            غض البصر وحفظ الجوارح
          </Text>
        </View>

        <View className="w-9 h-9" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{
          flexGrow: 0,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 10,
          gap: 8,
          alignItems: 'center',
        }}
      >
        {GAZE_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
                minHeight: 40,
              }}
              className="rounded-full border px-4 py-2 justify-center items-center"
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : theme.textPrimary,
                  lineHeight: 20,
                }}
                className="text-xs font-bold"
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'covenant' ? (
          <View>
            <View
              style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
              className="rounded-3xl border p-5 mb-5 items-center"
            >
              <View
                style={{ backgroundColor: theme.sageSoftBg }}
                className="w-14 h-14 rounded-2xl items-center justify-center mb-3"
              >
                <HeartHandshake size={28} color={theme.sage} />
              </View>

              <Text
                style={{ color: theme.textPrimary }}
                className="text-lg font-black text-center mb-1.5"
              >
                «إنك لن تدع شيئاً لله عز وجل إلا بدلك الله به ما هو خير لك منه»
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs text-center leading-5 mb-4"
              >
                إذا واجهت فتنةً في بصرك أو لسانك أو خلوتك الآن، توقف لحظةً
                واحتسب تركها خالصاً لوجه الله.
              </Text>

              <Pressable
                onPress={handleRecordVictory}
                style={{ backgroundColor: theme.sage }}
                className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 px-4 mb-3 active:opacity-85"
              >
                <CheckCircle2 size={18} color="#FFFFFF" />
                <Text className="text-white text-sm font-bold">
                  تركتُه لله الآن (توثيق الثبات)
                </Text>
              </Pressable>

              {justRecorded ? (
                <View
                  style={{ backgroundColor: theme.goldSoftBg }}
                  className="w-full rounded-2xl p-3 mb-2"
                >
                  <Text
                    style={{ color: theme.gold }}
                    className="text-xs font-bold text-center leading-5"
                  >
                    ثبتك الله وأبدلك نوراً وحلاوةً في قلبك! وتطورت بوصلة نفسك
                    اللوامة.
                  </Text>
                </View>
              ) : null}

              <Text
                style={{ color: theme.textMuted }}
                className="text-xs font-bold"
              >
                مرات الثبات الموثقة: {leftForAllahCount}
                {lastLeftForAllahDate ? ` • آخرها ${lastLeftForAllahDate}` : ''}
              </Text>
            </View>

            <HeartShieldVisual victoriesCount={leftForAllahCount} />
            <ChastityFocusShieldCard />
            <View className="flex-row gap-2.5 mb-5">
              <Pressable
                onPress={() => router.push('/tasbih')}
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="flex-1 rounded-2xl border p-3.5 items-center justify-center"
              >
                <Sparkles size={18} color={theme.gold} />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold mt-1.5 text-center"
                >
                  التسبيح بالأنامل
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('dialogue')}
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="flex-1 rounded-2xl border p-3.5 items-center justify-center"
              >
                <HeartHandshake size={18} color={theme.sage} />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold mt-1.5 text-center"
                >
                  حوار هادئ
                </Text>
              </Pressable>
            </View>

            <View className="gap-3">
              {MODESTY_LEFT_FOR_ALLAH_BANK.map((card) => (
                <View
                  key={card.id}
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  className="rounded-3xl border p-4"
                >
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-base font-bold text-right mb-1"
                  >
                    {card.titleAr}
                  </Text>
                  <Text
                    style={{ color: theme.gold }}
                    className="text-[11px] font-semibold text-right mb-2"
                  >
                    الموقف: {card.temptationContextAr}
                  </Text>
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs text-right leading-6 mb-2"
                  >
                    {card.promiseVerseOrHadithAr}
                  </Text>
                  <View
                    style={{ backgroundColor: theme.surfaceElevated }}
                    className="rounded-2xl p-3 mb-1.5"
                  >
                    <Text
                      style={{ color: theme.sage }}
                      className="text-xs font-bold text-right leading-5"
                    >
                      الخطوة العملية: {card.actionStepAr}
                    </Text>
                  </View>
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-[10px] text-right"
                  >
                    {card.sourceCitation}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {activeTab === 'verses' ? (
          <GazeShieldSection onOpenInMushaf={handleOpenInMushaf} />
        ) : null}

        {activeTab === 'dialogue' ? <GentleDialogueSection /> : null}
        <SectionLinksStrip
          titleAr="أقسام مرتبطة بالعفة والثبات"
          links={[
            { labelAr: 'الحجاب والستر', pathname: '/modesty', params: { tab: 'quran' }, tone: 'gold' },
            { labelAr: 'أدعية الثبات والعفة', pathname: '/duas', params: { tab: 'duas' }, tone: 'sage' },
            { labelAr: 'التسبيح بالأنامل', pathname: '/tasbih', tone: 'sky' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'sage' },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}