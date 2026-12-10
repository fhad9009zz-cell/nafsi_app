import { BatteryCharging, BellRing, Clock, MapPin, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

interface Props { visible: boolean; onDone: () => void; }

export function StartupPermissionsModal({ visible, onDone }: Props) {
  const theme = useNafsiTheme();
  const { requestAllReadiness, openBatteryOptimizationSettings, exactAlarmGranted } = useAndroidAlarmReadiness();
  const [busy, setBusy] = useState(false);

  const handleEnableAll = async () => {
    setBusy(true);
    try {
      await detectAndApplyAutoLocationAsync({ requestIfDenied: true }).catch(() => {});
      await requestAllReadiness().catch(() => {});
      const prefs = useAppPrefsStore.getState();
      prefs.updatePrefs({ adhanEnabled: true, preReminderEnabled: true, startupPermissionsDone: true });
      await rescheduleAdhanNotifications({
        cityId: useNafsiStore.getState().selectedCityId,
        muezzin: prefs.muezzin,
        adhanEnabled: true,
        preReminderEnabled: true,
        promptIfNeeded: true,
      }).catch(() => {});
    } finally {
      setBusy(false);
      onDone();
    }
  };

  const handleSkip = () => {
    useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true });
    onDone();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleSkip}>
      <View className="flex-1 bg-black/65 justify-center px-5">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 gap-3.5">
          <View className="items-center gap-1.5">
            <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center"><ShieldCheck size={24} color={theme.gold} /></View>
            <Text style={{ color: theme.textPrimary }} className="text-base font-black text-center">تهيئة البداية والأذونات</Text>
            <Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-5">لتصلك مواقيت مدينتك والأذان وتنبيهات الأذكار والمهام في أوقاتها بدقة</Text>
          </View>

          <View className="gap-2">
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5">
              <MapPin size={17} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">الموقع التقريبي لمرة واحدة</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">لحساب المواقيت بدقة أو اختيار عسير ومدينتك</Text></View>
            </View>
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5">
              <BellRing size={17} color={theme.gold} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">إشعارات الأذان والمهام والأذكار</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">لتنبيهك بالأذان وأذكار الصباح والمساء والورد</Text></View>
            </View>
            {Platform.OS === 'android' ? (
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5">
                <Clock size={17} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">المنبّهات الدقيقة وأداء الخلفية</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{exactAlarmGranted ? 'المنبهات الدقيقة مفعّلة ✓' : 'يضمن عدم تأخر الأذان على أندرويد وسامسونج'}</Text></View>
              </View>
            ) : null}
          </View>

          <Pressable onPress={() => { void handleEnableAll(); }} disabled={busy} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 flex-row-reverse items-center justify-center gap-2">
            {busy ? <ActivityIndicator size="small" color="#FFF" /> : null}
            <Text className="text-white text-xs font-black">تفعيل الأذونات والبدء بالسكينة</Text>
          </Pressable>

          {Platform.OS === 'android' ? (
            <Pressable onPress={() => { void openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border py-2.5 flex-row-reverse items-center justify-center gap-1.5">
              <BatteryCharging size={14} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">استثناء البطارية لأجهزة سامسونج (اختياري)</Text>
            </Pressable>
          ) : null}

          <Pressable onPress={handleSkip} className="py-1.5 items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">تخطي والضبط لاحقاً</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}
