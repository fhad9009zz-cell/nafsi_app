import { useRouter } from 'expo-router';
import { Bell, BookOpen, Sparkles, ChevronLeft, Database, Headphones, Palette, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AchievementDashboardModal } from '@/components/nafsi/AchievementDashboardModal';
import { BackupAccountSheet } from '@/components/settings/BackupAccountSheet';
import { PrayerSettingsSheet } from '@/components/settings/PrayerSettingsSheet';
import { ProfileAdhanCard } from '@/components/settings/ProfileAdhanCard';
import { ProfileIdentityCard } from '@/components/settings/ProfileIdentityCard';
import { QuranSettingsSheet } from '@/components/settings/QuranSettingsSheet';
import { SettingsHeader } from '@/components/settings/SettingsPrimitives';
import { TazkiyahPrivacySheet } from '@/components/settings/TazkiyahPrivacySheet';
import { ThemeAppearanceSheet } from '@/components/settings/ThemeAppearanceSheet';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { SelectedTafsirSource } from '@/types/quran';

type ActiveSheet = 'prayer' | 'quran' | 'tazkiyah' | 'backup' | 'theme' | null;
const TAFSIR_LABELS: Record<SelectedTafsirSource, string> = {
  muyassar: 'الميسر', saadi: 'السعدي', ibn_kathir: 'ابن كثير', baghawi: 'البغوي', tabari: 'الطبري',
};

function SettingsRow({ icon, softBg, title, valueText, accent, isLast, onPress }: {
  icon: React.ReactNode; softBg: string; title: string; valueText: string; accent: string; isLast?: boolean; onPress: () => void;
}) {
  const theme = useNafsiTheme();
  return (
    <Pressable onPress={onPress} style={!isLast ? { borderBottomColor: theme.border, borderBottomWidth: 1 } : undefined} className="flex-row items-center justify-between px-4 py-3.5 active:opacity-75">
      <View className="flex-row items-center gap-3 flex-1 pl-2">
        <View style={{ backgroundColor: softBg }} className="w-9 h-9 rounded-xl items-center justify-center">{icon}</View>
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">{title}</Text>
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5" numberOfLines={1}>{valueText}</Text>
        </View>
      </View>
      <ChevronLeft size={16} color={accent} />
    </Pressable>
  );
}

export default function ProfileTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [dashOpen, setDashOpen] = useState(false);
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const lastPage = useQuranStore((s) => s.lastPage);
  const fontSize = useQuranStore((s) => s.fontSize);
  const tafsirSource = useQuranStore((s) => s.tafsirSource);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const discreetHideCounters = useAppPrefsStore((s) => s.discreetHideCounters);
  const biometricLockEnabled = useAppPrefsStore((s) => s.biometricLockEnabled);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const cityLabel = locationMode === 'auto_once' ? `${customCoords?.labelAr ?? getCityPresetById(selectedCityId).nameAr} (تلقائي)` : getCityPresetById(selectedCityId).nameAr;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 38 }}>
        <SettingsHeader title="أنا وإعداداتي" subtitle="إعدادات ميسّرة • محفوظة محلياً دون إنترنت" onPressTheme={() => setActiveSheet('theme')} />
        <ProfileIdentityCard />
        <ProfileAdhanCard onOpenAdvanced={() => setActiveSheet('prayer')} />

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border overflow-hidden mb-3.5">
          <SettingsRow icon={<Sparkles size={17} color={theme.gold} />} softBg={theme.goldSoftBg} accent={theme.gold} title="لوحة متابعة الأهداف والإنجاز" valueText="التقارير الأسبوعية، أهداف التسبيح والعلم" onPress={() => setDashOpen(true)} />
          <SettingsRow icon={<Palette size={17} color={theme.gold} />} softBg={theme.goldSoftBg} accent={theme.gold} title="أنماط الألوان والمظهر" valueText={theme.labelAr} onPress={() => setActiveSheet('theme')} />
          <SettingsRow icon={<Bell size={17} color={theme.sage} />} softBg={theme.sageSoftBg} accent={theme.sage} title="المواقيت والأذان التلقائي" valueText={cityLabel} onPress={() => setActiveSheet('prayer')} />
          <SettingsRow icon={<BookOpen size={17} color={theme.sage} />} softBg={theme.sageSoftBg} accent={theme.sage} title="المصحف والتفاسير الخمسة" valueText={`${fontSize}px • ${TAFSIR_LABELS[tafsirSource]}`} onPress={() => setActiveSheet('quran')} />
          <SettingsRow icon={<ShieldCheck size={17} color={theme.sky} />} softBg={theme.sageSoftBg} accent={theme.sky} title="التزكية والخصوصية والبصمة" valueText={biometricLockEnabled ? 'محمي بالبصمة' : 'اهتزاز الأنامل والسرية'} onPress={() => setActiveSheet('tazkiyah')} />
          <SettingsRow icon={<Database size={17} color={theme.gold} />} softBg={theme.goldSoftBg} accent={theme.gold} title="النسخ الاحتياطي ونقل البيانات" valueText="تصدير واستيراد النسخة • فحص سلامة المصحف" onPress={() => setActiveSheet('backup')} />
          <SettingsRow icon={<Sparkles size={17} color={theme.sage} />} softBg={theme.sageSoftBg} accent={theme.sage} title="واجهة الترحيب وجولة البداية" valueText="عرض شاشة البداية والأذونات التدرجية" onPress={() => router.push('/welcome' as never)} />
          <SettingsRow icon={<Headphones size={17} color={theme.gold} />} softBg={theme.goldSoftBg} accent={theme.gold} title="خدمة العملاء والمساندة" valueText="nafsicloud1@gmail.com" onPress={() => router.push('/support')} />
          <SettingsRow icon={<ShieldCheck size={17} color={theme.sage} />} softBg={theme.sageSoftBg} accent={theme.sage} title="سياسة الخصوصية والأذونات" valueText="بياناتك محلية بالكامل • بلا إعلانات" onPress={() => router.push('/privacy' as never)} />
          <SettingsRow icon={<BookOpen size={17} color={theme.gold} />} softBg={theme.goldSoftBg} accent={theme.gold} title="الحقوق والتراخيص والمصادر" valueText="خط مصحف المدينة، EveryAyah، والمصدر المفتوح" isLast onPress={() => router.push('/licenses' as never)} />
        </View>

        <Text style={{ color: theme.textMuted }} className="text-[11px] text-center">
          {discreetHideCounters ? 'مصحف المدينة المعتمد • الأرقام مخفية للخصوصية' : `مصحف المدينة المعتمد • آخر صفحة ${lastPage} • مجموع التسبيح ${totalTasbeehCount}`}
        </Text>
      </ScrollView>

      <PrayerSettingsSheet visible={activeSheet === 'prayer'} onClose={() => setActiveSheet(null)} />
      <QuranSettingsSheet visible={activeSheet === 'quran'} onClose={() => setActiveSheet(null)} />
      <TazkiyahPrivacySheet visible={activeSheet === 'tazkiyah'} onClose={() => setActiveSheet(null)} />
      <BackupAccountSheet visible={activeSheet === 'backup'} onClose={() => setActiveSheet(null)} />
      <AchievementDashboardModal visible={dashOpen} onClose={() => setDashOpen(false)} />
      <ThemeAppearanceSheet visible={activeSheet === 'theme'} onClose={() => setActiveSheet(null)} />
    </SafeAreaView>
  );
}
