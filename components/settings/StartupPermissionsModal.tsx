import { useRouter } from 'expo-router';
import { BatteryCharging, BellRing, Clock, LogIn, MapPin, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useNafsiTheme } from '@/constants/theme';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { detectOemBatteryGuide } from '@/lib/oemBatteryGuide';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

interface Props { visible: boolean; onDone: () => void; }

export function StartupPermissionsModal({ visible, onDone }: Props) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const { requestAllReadiness, openBatteryOptimizationSettings, exactAlarmGranted, batteryOptimizationIgnored } = useAndroidAlarmReadiness();
  const oemGuide = React.useMemo(() => detectOemBatteryGuide(), []);
  const [step, setStep] = useState<'welcome' | 'permissions'>('welcome');
  const [busy, setBusy] = useState(false);

  const handleEnableAll = async () => {
    setBusy(true);
    try {
      await detectAndApplyAutoLocationAsync({ requestIfDenied: true }).catch(() => {});
      await requestAllReadiness().catch(() => {});
      const prefs = useAppPrefsStore.getState();
      prefs.updatePrefs({ adhanEnabled: true, preReminderEnabled: true, startupPermissionsDone: true });
      await rescheduleAdhanNotifications({
        cityId: useNafsiStore.getState().selectedCityId, muezzin: prefs.muezzin,
        adhanEnabled: true, preReminderEnabled: true, promptIfNeeded: true,
      }).catch(() => {});
    } finally { setBusy(false); onDone(); }
  };

  const handleSkip = () => { useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true }); onDone(); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleSkip}>
      <View className="flex-1 bg-black/70 justify-center px-5">
        <Animated.View entering={!reduceMotion ? FadeInDown.duration(360) : undefined} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 gap-3.5">
          {step === 'welcome' ? (
            <>
              <View className="items-center gap-2">
                <View style={{ backgroundColor: theme.sageSoftBg }} className="w-14 h-14 rounded-3xl items-center justify-center"><Sparkles size={28} color={theme.sage} /></View>
                <Text style={{ color: theme.textPrimary }} className="text-lg font-black text-center">أهلاً بك في «أفق التزكية»</Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-5">مصحف المدينة بالتفسير والتجويد، محاكي اليوم النبوي، وأذكار صحيحة — أوفلاين 100% وبلا إعلانات.</Text>
              </View>
              <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 gap-1">
                <Text style={{ color: theme.sage }} className="text-xs font-black text-right">ميثاق الخصوصية منذ اللحظة الأولى</Text>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">تعمل جميع العبادات والمصحف فوراً كزائر كريم دون تسجيل إلزامي، مع حظر الميكروفون والتتبع الإعلاني.</Text>
              </View>
              <Pressable onPress={() => setStep('permissions')} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 items-center"><Text className="text-white text-xs font-black">ابدأ كزائر واضبط المواقيت</Text></Pressable>
              <Pressable onPress={() => { handleSkip(); router.push('/auth'); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-2.5 flex-row-reverse items-center justify-center gap-1.5"><LogIn size={14} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تسجيل الدخول للمزامنة</Text></Pressable>
            </>
          ) : (
            <>
              <View className="items-center gap-1.5">
                <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center"><ShieldCheck size={24} color={theme.gold} /></View>
                <Text style={{ color: theme.textPrimary }} className="text-base font-black text-center">تهيئة المواقيت والأذان</Text>
              </View>
              <View className="gap-2">
                <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5"><MapPin size={16} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">الموقع التقريبي لمرة واحدة</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">لحساب المواقيت ورخص السفر تلقائياً</Text></View></View>
                <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5"><BellRing size={16} color={theme.gold} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">إشعارات الأذان واليوم النبوي</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">تنبيهات الصلاة والأذكار في أوقاتها</Text></View></View>
                {Platform.OS === 'android' ? <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row-reverse items-center gap-2.5"><Clock size={16} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">المنبهات الدقيقة والبطارية</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{exactAlarmGranted && batteryOptimizationIgnored ? 'مفعّلة والبطارية مستثناة ✓' : 'لعدم تأخر الأذان (' + oemGuide.brandTitleAr + ')'}</Text></View></View> : null}
              </View>
              <Pressable onPress={() => { void handleEnableAll(); }} disabled={busy} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 flex-row-reverse items-center justify-center gap-2">{busy ? <ActivityIndicator size="small" color="#FFF" /> : null}<Text className="text-white text-xs font-black">تفعيل والبدء بالسكينة</Text></Pressable>
              {Platform.OS === 'android' ? <Pressable onPress={() => { void openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border py-2 flex-row-reverse items-center justify-center gap-1.5"><BatteryCharging size={14} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{batteryOptimizationIgnored ? 'البطارية مستثناة ✓' : 'استثناء البطارية (' + oemGuide.brandTitleAr + ')'}</Text></Pressable> : null}
              <Pressable onPress={handleSkip} className="py-1 items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">تخطي والضبط لاحقاً</Text></Pressable>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}
