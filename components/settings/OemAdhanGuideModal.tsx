import { Bell, CheckCircle2, Settings, ShieldAlert, Smartphone, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { detectOemBatteryGuide } from '@/lib/oemBatteryGuide';

interface Props { visible: boolean; onClose: () => void; }

export function OemAdhanGuideModal({ visible, onClose }: Props) {
  const theme = useNafsiTheme();
  const guide = useMemo(() => detectOemBatteryGuide(), []);
  const { notificationsGranted, exactAlarmGranted, requestAllReadiness, openBatteryOptimizationSettings, refreshReadiness } = useAndroidAlarmReadiness();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/55 justify-end pt-12">
        <View style={{ backgroundColor: theme.surface, borderTopColor: theme.border }} className="flex-1 rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-4 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <View className="flex-row items-center gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-base font-black">تأكد من وصول الأذان</Text>
              <Bell size={18} color={theme.gold} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-1.5">
              <View className="flex-row items-center justify-end gap-2">
                <Text style={{ color: theme.gold }} className="text-sm font-black">{guide.brandTitleAr}</Text>
                <Smartphone size={16} color={theme.gold} />
              </View>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{guide.restrictionCauseAr}</Text>
              {guide.huaweiNoGmsNoteAr ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mt-1">{guide.huaweiNoGmsNoteAr}</Text> : null}
            </View>

            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-4 gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">حالة الأذونات على جهازك</Text>
              <View className="flex-row items-center justify-between">
                <Text style={{ color: notificationsGranted ? theme.sage : theme.coral }} className="text-xs font-bold">{notificationsGranted ? 'مفعّل ✓' : 'يحتاج تفعيلاً'}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs">إذن التنبيهات</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text style={{ color: exactAlarmGranted ? theme.sage : theme.coral }} className="text-xs font-bold">{exactAlarmGranted ? 'مفعّل ✓' : 'يحتاج تفعيلاً'}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs">المنبهات الدقيقة للأذان</Text>
              </View>
              {(!notificationsGranted || !exactAlarmGranted) ? (
                <Pressable onPress={() => { void requestAllReadiness().then(() => refreshReadiness()); }} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 mt-1 flex-row items-center justify-center gap-1.5">
                  <ShieldAlert size={14} color="#FFF" /><Text className="text-white text-xs font-bold">تفعيل الأذونات المطلوبة الآن</Text>
                </Pressable>
              ) : (
                <View className="flex-row items-center justify-end gap-1.5 mt-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">الأذونات الأساسية جاهزة</Text><CheckCircle2 size={14} color={theme.sage} /></View>
              )}
            </View>

            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-4 gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1">خطوات إبقاء الأذان نشطاً لهاتفك:</Text>
              {guide.stepsAr.map((st, idx) => (
                <Text key={st} style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  {idx + 1}. {st}
                </Text>
              ))}
              <Pressable onPress={() => { void openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.gold }} className="rounded-xl py-2.5 mt-2 flex-row items-center justify-center gap-1.5">
                <Settings size={14} color="#FFF" /><Text className="text-white text-xs font-bold">فتح إعدادات البطارية في الهاتف</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
