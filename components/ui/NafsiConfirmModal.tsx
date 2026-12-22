import { AlertTriangle, CheckCircle2, Download, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export interface ConfirmThemeColors {
  surface: string; surfaceElevated: string; border: string;
  textPrimary: string; textSecondary: string;
  sage: string; gold: string; coral: string;
  sageSoftBg: string; goldSoftBg: string; coralSoftBg: string;
  onGold?: string;
}

export function NafsiConfirmModal({
  visible, title, message, confirmLabel = 'تأكيد', cancelLabel = 'إلغاء',
  tone = 'gold', iconKind = 'download', colors, onConfirm, onCancel,
}: {
  visible: boolean; title: string; message: string; confirmLabel?: string; cancelLabel?: string;
  tone?: 'sage' | 'gold' | 'coral'; iconKind?: 'download' | 'trash' | 'warn' | 'check';
  colors?: ConfirmThemeColors; onConfirm: () => void; onCancel: () => void;
}) {
  const appTheme = useNafsiTheme();
  const c = colors ?? appTheme;
  const accent = tone === 'coral' ? c.coral : tone === 'sage' ? c.sage : c.gold;
  const softBg = tone === 'coral' ? c.coralSoftBg : tone === 'sage' ? c.sageSoftBg : c.goldSoftBg;
  const confirmText = tone === 'gold' ? (c.onGold ?? appTheme.onGold ?? '#FFFFFF') : '#FFFFFF';
  const Icon = iconKind === 'trash' ? Trash2 : iconKind === 'warn' ? AlertTriangle : iconKind === 'check' ? CheckCircle2 : Download;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable onPress={onCancel} className="flex-1 bg-black/55 justify-center px-6">
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: c.surface, borderColor: accent }} className="rounded-3xl border p-5 gap-3.5 shadow-xl">
          <View className="items-center gap-2">
            <View style={{ backgroundColor: softBg, borderColor: accent }} className="w-12 h-12 rounded-2xl border items-center justify-center">
              <Icon size={22} color={accent} />
            </View>
            <Text style={{ color: c.textPrimary }} className="text-base font-black text-center">{title}</Text>
          </View>
          <Text style={{ color: c.textSecondary }} className="text-xs text-center leading-6">{message}</Text>
          <View className="flex-row-reverse gap-2.5 pt-1">
            <Pressable onPress={onConfirm} style={{ backgroundColor: accent }} className="flex-1 rounded-2xl py-3 items-center active:opacity-85">
              <Text style={{ color: confirmText }} className="text-xs font-black">{confirmLabel}</Text>
            </Pressable>
            <Pressable onPress={onCancel} style={{ backgroundColor: c.surfaceElevated, borderColor: c.border }} className="flex-1 rounded-2xl border py-3 items-center active:opacity-85">
              <Text style={{ color: c.textPrimary }} className="text-xs font-bold">{cancelLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}