import { Check, ChevronDown, ChevronUp, Palette } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { APP_THEME_LIST, useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { CardShapePreset, GraphicsQuality, StartupScreen } from '@/types/settings';

const QUALITIES: { id: GraphicsQuality; label: string }[] = [
  { id: 'high_3d', label: 'المشهد التفاعلي' }, { id: 'balanced', label: 'متوازن' }, { id: 'battery_saver', label: 'العرض الهادئ' },
];
const CARD_SHAPES: { id: CardShapePreset; label: string }[] = [
  { id: 'modern_soft', label: 'حواف ناعمة عصرية' }, { id: 'islamic_framed', label: 'إطار هندسي إسلامي' },
];
const STARTUPS: { id: StartupScreen; label: string }[] = [
  { id: 'nafsi_scene', label: 'مشهد «نفسي»' }, { id: 'quran', label: 'المصحف الشريف' },
];

export function ThemeAppearanceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const appThemeId = useAppPrefsStore((s) => s.appThemeId);
  const cardShapePreset = useAppPrefsStore((s) => s.cardShapePreset);
  const syncMushaf = useAppPrefsStore((s) => s.syncMushafWithAppTheme);
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const startupScreen = useAppPrefsStore((s) => s.startupScreen);
  const preferredSoundEnabled = useAppPrefsStore((s) => s.preferredSoundEnabled);
  const setAppThemeId = useAppPrefsStore((s) => s.setAppThemeId);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);
  const togglePreferredSound = useAppPrefsStore((s) => s.togglePreferredSound);
  const [showAdv, setShowAdv] = useState(false);

  return (
    <SettingsBottomSheet visible={visible} title="أنماط الألوان والمظهر" onClose={onClose}>
      <View className="flex-row items-center gap-2 mb-2.5">
        <Palette size={16} color={theme.gold} />
        <Text style={{ color: theme.textPrimary }} className="text-sm font-black">اختر نمط الألوان المتناسق</Text>
      </View>

      <Pressable onPress={() => setAppThemeId('auto_system')} style={{ backgroundColor: appThemeId === 'auto_system' ? theme.sageSoftBg : theme.surface, borderColor: appThemeId === 'auto_system' ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 mb-2.5 flex-row items-center justify-between">
        <View className="flex-1 pl-2">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">تلقائي حسب نظام الهاتف</Text>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5">يتبدل تلقائياً بين النهاري والليلي مع مزامنة المصحف</Text>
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

      <SettingToggleRow label="المؤثرات الصوتية الهادئة (دون موسيقى)" value={preferredSoundEnabled} onValueChange={togglePreferredSound} />
      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1.5">شكل البطاقات</Text>
      <View className="flex-row gap-2 mb-3">
        {CARD_SHAPES.map((cs) => (
          <Pressable key={cs.id} onPress={() => updatePrefs({ cardShapePreset: cs.id })} style={{ backgroundColor: cardShapePreset === cs.id ? theme.gold : theme.surface, borderColor: cardShapePreset === cs.id ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
            <Text style={{ color: cardShapePreset === cs.id ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{cs.label}</Text>
          </Pressable>
        ))}
      </View>

      <SettingToggleRow label="مزامنة لون المصحف تلقائياً مع النمط" value={syncMushaf} onValueChange={(v) => updatePrefs({ syncMushafWithAppTheme: v })} />

      <Pressable onPress={() => setShowAdv((v) => !v)} className="flex-row items-center justify-between py-3">
        <Text style={{ color: theme.textMuted }} className="text-xs font-bold">خيارات متقدمة (الأداء وشاشة البدء)</Text>
        {showAdv ? <ChevronUp size={16} color={theme.textMuted} /> : <ChevronDown size={16} color={theme.textMuted} />}
      </Pressable>

      {showAdv ? (
        <View className="gap-3 pt-1">
          <View className="flex-row gap-1.5">
            {QUALITIES.map((q) => (
              <Pressable key={q.id} onPress={() => updatePrefs({ graphicsQuality: q.id })} style={{ backgroundColor: graphicsQuality === q.id ? theme.goldSoftBg : theme.surface, borderColor: graphicsQuality === q.id ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
                <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">{q.label}</Text>
              </Pressable>
            ))}
          </View>
          <SettingToggleRow label="تقليل الحركة والتأثيرات" value={reduceMotion} onValueChange={(v) => updatePrefs({ reduceMotion: v })} />
          <View className="flex-row gap-2">
            {STARTUPS.map((opt) => (
              <Pressable key={opt.id} onPress={() => updatePrefs({ startupScreen: opt.id })} style={{ backgroundColor: startupScreen === opt.id ? theme.sage : theme.surface, borderColor: startupScreen === opt.id ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
                <Text style={{ color: startupScreen === opt.id ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold">{opt.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </SettingsBottomSheet>
  );
}
