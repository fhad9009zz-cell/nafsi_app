import { useRouter } from 'expo-router';
import { Bell, BookOpen, Database, Headphones, Palette, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackupAccountSheet } from '@/components/settings/BackupAccountSheet';
import { PrayerSettingsSheet } from '@/components/settings/PrayerSettingsSheet';
import { ProfileAdhanCard } from '@/components/settings/ProfileAdhanCard';
import { ProfileIdentityCard } from '@/components/settings/ProfileIdentityCard';
import { QuranSettingsSheet } from '@/components/settings/QuranSettingsSheet';
import { LtrTechBadge, SettingsGatewayCard, SettingsHeader } from '@/components/settings/SettingsPrimitives';
import { TazkiyahPrivacySheet } from '@/components/settings/TazkiyahPrivacySheet';
import { ThemeAppearanceSheet } from '@/components/settings/ThemeAppearanceSheet';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';

type ActiveSheet = 'prayer' | 'quran' | 'tazkiyah' | 'backup' | 'theme' | null;

export default function ProfileTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const lastPage = useQuranStore((s) => s.lastPage);
  const fontSize = useQuranStore((s) => s.fontSize);
  const tafsirSource = useQuranStore((s) => s.tafsirSource);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const discreetHideCounters = useAppPrefsStore((s) => s.discreetHideCounters);
  const biometricLockEnabled = useAppPrefsStore((s) => s.biometricLockEnabled);
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const cityName = getCityPresetById(selectedCityId).nameAr;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <SettingsHeader title="أنا وإعداداتي" subtitle="مركز تحكم معياري • أوفلاين بالكامل • RTL" onPressTheme={() => setActiveSheet('theme')} />
        <ProfileIdentityCard />
        <ProfileAdhanCard onOpenAdvanced={() => setActiveSheet('prayer')} />

        <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right mb-3">الأنظمة المعيارية الخمسة والأنماط</Text>

        <SettingsGatewayCard icon={<Bell size={20} color={theme.gold} />} title="المواقيت والأذان والنوافل" summary={`المدينة: ${cityName} • تعديل الدقائق والمذهب وسامسونج One UI`} accentColor={theme.gold} softBg={theme.goldSoftBg} onPress={() => setActiveSheet('prayer')} />
        <SettingsGatewayCard icon={<BookOpen size={20} color={theme.sage} />} title="المصحف والقراءة والتفاسير الخمسة" summary={`الخط ${fontSize}px • التفسير: ${tafsirSource} • الشاشة والورد اليومي`} accentColor={theme.sage} softBg={theme.sageSoftBg} onPress={() => setActiveSheet('quran')} />
        <SettingsGatewayCard icon={<ShieldCheck size={20} color={theme.sky} />} title="التزكية والأنامل والخصوصية النفسية" summary={`البصمة: ${biometricLockEnabled ? 'مفعّلة' : 'مطفأة'} • إخفاء الأرقام • الأنامل الـ 12`} accentColor={theme.sky} softBg={theme.sageSoftBg} onPress={() => setActiveSheet('tazkiyah')} />
        <SettingsGatewayCard icon={<Database size={20} color={theme.sage} />} title="النسخ الاحتياطي المحلي ($0) وحذف الحساب" summary="تصدير/استيراد JSON محلي • فحص SQLite • حذف الحساب" accentColor={theme.sage} softBg={theme.sageSoftBg} onPress={() => setActiveSheet('backup')} />
        <SettingsGatewayCard icon={<Palette size={20} color={theme.gold} />} title="أنماط الألوان والواجهة والأداء" summary={`النمط النشط: ${theme.labelAr} • جودة المشهد: ${graphicsQuality}`} accentColor={theme.gold} softBg={theme.goldSoftBg} onPress={() => setActiveSheet('theme')} />

        <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 mt-1 mb-4 gap-1.5">
          <LtrTechBadge text="KFGQPC UthmanicHafs V2.2 • SQLite Offline" color={theme.sage} />
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">
            {discreetHideCounters ? 'الأرقام مخفية بوضع الخصوصية السريع' : `آخر صفحة مقروءة: ${lastPage} • مجموع التسبيح: ${totalTasbeehCount}`}
          </Text>
        </View>

        <Pressable onPress={() => router.push('/support')} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 flex-row items-center justify-between active:opacity-85">
          <View className="flex-row items-center flex-1 gap-3 pl-2">
            <View style={{ backgroundColor: theme.goldSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center"><Headphones size={20} color={theme.gold} /></View>
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">الدعم والرسائل والتواصل</Text>
              <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5">تواصل مباشرة أو تابع الردود (nafsicloud1@gmail.com)</Text>
            </View>
          </View>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-2xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-xs font-bold">فتح ↗</Text></View>
        </Pressable>
      </ScrollView>

      <PrayerSettingsSheet visible={activeSheet === 'prayer'} onClose={() => setActiveSheet(null)} />
      <QuranSettingsSheet visible={activeSheet === 'quran'} onClose={() => setActiveSheet(null)} />
      <TazkiyahPrivacySheet visible={activeSheet === 'tazkiyah'} onClose={() => setActiveSheet(null)} />
      <BackupAccountSheet visible={activeSheet === 'backup'} onClose={() => setActiveSheet(null)} />
      <ThemeAppearanceSheet visible={activeSheet === 'theme'} onClose={() => setActiveSheet(null)} />
    </SafeAreaView>
  );
}
