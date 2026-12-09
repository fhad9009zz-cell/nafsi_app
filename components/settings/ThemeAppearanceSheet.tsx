import { Check, Palette } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { APP_THEME_LIST, useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { GraphicsQuality, StartupScreen } from '@/types/settings';

const QUALITIES: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'high_3d', label: 'عالية (3D + Skia)', desc: 'أقصى تفاصيل بصرية لأجهزة الفئة العليا' },
  { id: 'balanced', label: 'متوازنة', desc: 'مشهد 3D خفيف واستجابة سلسة' },
  { id: 'battery_saver', label: 'توفير البطارية', desc: 'استعراض Skia مبسط قليل الاستهلاك' },
];
const STARTUPS: { id: StartupScreen; label: string }[] = [
  { id: 'nafsi_scene', label: 'مشهد «نفسي» واليوم النبوي' },
  { id: 'quran', label: 'المصحف الشريف مباشرة' },
];

export function ThemeAppearanceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const appThemeId = useAppPrefsStore((s) => s.appThemeId);
  const syncMushaf = useAppPrefsStore((s) => s.syncMushafWithAppTheme);
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const startupScreen = useAppPrefsStore((s) => s.startupScreen);
  const preferredSoundEnabled = useAppPrefsStore((s) => s.preferredSoundEnabled);
  const setAppThemeId = useAppPrefsStore((s) => s.setAppThemeId);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);
  const togglePreferredSound = useAppPrefsStore((s) => s.togglePreferredSound);

  return (
    <SettingsBottomSheet visible={visible} title="أنماط الألوان والواجهة والأداء" onClose={onClose}>
      <View className="flex-row items-center gap-2 mb-2">
        <Palette size={16} color={theme.gold} />
        <Text style={{ color: theme.textPrimary }} className="text-sm font-black">نمط ألوان التطبيق المتناسق</Text>
      </View>

      <Pressable
        onPress={() => setAppThemeId('auto_system')}
        style={{ backgroundColor: appThemeId === 'auto_system' ? theme.sageSoftBg : theme.surface, borderColor: appThemeId === 'auto_system' ? theme.sage : theme.border }}
        className="rounded-2xl border p-3.5 mb-2.5 flex-row items-center justify-between"
      >
        <View className="flex-1 pl-2">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">تلقائي حسب نظام الجهاز</Text>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5">عاجي وزيتوني نهاراً • ليلي هادئ ليلاً</Text>
        </View>
        {appThemeId === 'auto_system' ? <Check size={18} color={theme.sage} /> : null}
      </Pressable>

      <View className="gap-2 mb-3">
        {APP_THEME_LIST.map((preset) => {
          const active = appThemeId === preset.id;
          return (
            <Pressable key={preset.id} onPress={() => setAppThemeId(preset.id)} style={{ backgroundColor: preset.surface, borderColor: active ? preset.gold : preset.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
              <View className="flex-1 pl-3">
                <Text style={{ color: preset.textPrimary }} className="text-xs font-black text-right">{preset.labelAr}</Text>
                <Text style={{ color: preset.textSecondary }} className="text-[11px] text-right mt-0.5">{preset.descAr}</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View style={{ backgroundColor: preset.background, borderColor: preset.border }} className="w-5 h-5 rounded-full border" />
                <View style={{ backgroundColor: preset.sage }} className="w-5 h-5 rounded-full" />
                <View style={{ backgroundColor: preset.gold }} className="w-5 h-5 rounded-full" />
                {active ? <Check size={16} color={preset.gold} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <SettingToggleRow label="مزامنة ثيم المصحف تلقائياً مع نمط الواجهة" hint="يضبط لون ورق المصحف بما يوافق النمط المختار دون تعارض." value={syncMushaf} onValueChange={(v) => updatePrefs({ syncMushafWithAppTheme: v })} />

      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mt-4 mb-2">جودة المشهد البصري (Three.js وSkia)</Text>
      <View className="gap-2 mb-3">
        {QUALITIES.map((q) => {
          const active = graphicsQuality === q.id;
          return (
            <Pressable key={q.id} onPress={() => updatePrefs({ graphicsQuality: q.id })} style={{ backgroundColor: active ? theme.goldSoftBg : theme.surface, borderColor: active ? theme.gold : theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
              <View className="flex-1 pl-2">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{q.label}</Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">{q.desc}</Text>
              </View>
              {active ? <Check size={16} color={theme.gold} /> : null}
            </Pressable>
          );
        })}
      </View>

      <SettingToggleRow label="تقليل الحركة والتأثيرات" value={reduceMotion} onValueChange={(v) => updatePrefs({ reduceMotion: v })} />
      <SettingToggleRow label="المؤثرات الصوتية الهادئة (دون موسيقى)" value={preferredSoundEnabled} onValueChange={togglePreferredSound} />

      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mt-4 mb-2">شاشة الانطلاق الافتراضية</Text>
      <View className="flex-row gap-2">
        {STARTUPS.map((opt) => {
          const active = startupScreen === opt.id;
          return (
            <Pressable key={opt.id} onPress={() => updatePrefs({ startupScreen: opt.id })} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border }} className="flex-1 rounded-2xl border py-2.5 px-2 items-center">
              <Text style={{ color: active ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold text-center">{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SettingsBottomSheet>
  );
}
