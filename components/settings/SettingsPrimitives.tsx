import { ChevronLeft, Settings2 } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export function SettingsHeader({ title, subtitle, onPressTheme }: { title: string; subtitle?: string; onPressTheme?: () => void }) {
  const theme = useNafsiTheme();
  return (
    <View className="flex-row items-center justify-between mb-5">
      <View className="flex-1 pl-3">
        <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">{title}</Text>
        {subtitle ? <Text style={{ color: theme.textSecondary }} className="text-xs text-right mt-1">{subtitle}</Text> : null}
      </View>
      {onPressTheme ? (
        <Pressable onPress={onPressTheme} accessibilityLabel="أنماط الألوان والإعدادات" style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="w-11 h-11 rounded-2xl border items-center justify-center">
          <Settings2 size={20} color={theme.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function SettingToggleRow({ label, hint, value, onValueChange }: { label: string; hint?: string; value: boolean; onValueChange: (val: boolean) => void }) {
  const theme = useNafsiTheme();
  return (
    <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between py-3 border-b">
      <View className="flex-1 pl-3">
        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{label}</Text>
        {hint ? <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5 leading-4">{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ false: theme.border, true: theme.sage }} thumbColor={value ? theme.gold : theme.textMuted} />
    </View>
  );
}

export function LtrTechBadge({ text, color }: { text: string; color?: string }) {
  const theme = useNafsiTheme();
  return (
    <View style={{ direction: 'ltr' }} className="self-start">
      <Text selectable numberOfLines={1} ellipsizeMode="middle" style={{ color: color ?? theme.sage }} className="text-[11px] font-mono">{text}</Text>
    </View>
  );
}

export function SettingsGatewayCard({ icon, title, summary, accentColor, softBg, onPress }: { icon: React.ReactNode; title: string; summary: string; accentColor: string; softBg: string; onPress: () => void }) {
  const theme = useNafsiTheme();
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3 flex-row items-center justify-between active:opacity-85">
      <View className="flex-row items-center flex-1 gap-3 pl-2">
        <View style={{ backgroundColor: softBg }} className="w-11 h-11 rounded-2xl items-center justify-center">{icon}</View>
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{title}</Text>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5" numberOfLines={2}>{summary}</Text>
        </View>
      </View>
      <View style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center">
        <ChevronLeft size={16} color={accentColor} />
      </View>
    </Pressable>
  );
}

export function SettingsBottomSheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const theme = useNafsiTheme();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/65">
        <View style={{ backgroundColor: theme.background, borderColor: theme.border }} className="max-h-[88%] rounded-t-3xl border-t px-5 pt-4 pb-6">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between pb-3 mb-3 border-b">
            <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right flex-1 pl-2">{title}</Text>
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5">
              <Text style={{ color: theme.gold }} className="text-xs font-bold">إغلاق</Text>
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}
