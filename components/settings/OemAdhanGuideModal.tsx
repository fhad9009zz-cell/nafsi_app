import { Bell, CheckCircle2, Play, Settings, ShieldAlert, Smartphone, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { triggerTestAdhanNotification } from '@/lib/adhanNotifications';
import { detectOemBatteryGuide } from '@/lib/oemBatteryGuide';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

interface Props { visible: boolean; onClose: () => void; }

function DiagRow({ label, ok, statusText, onFix }: { label: string; ok: boolean; statusText: string; onFix?: () => void }) {
  const theme = useNafsiTheme();
  return (
    <View className="flex-row items-center justify-between gap-2 py-1">
      <View className="flex-row items-center gap-2">
        {!ok && onFix ? (
          <Pressable onPress={onFix} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-lg border px-2 py-0.5">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">إصلاح</Text>
          </Pressable>
        ) : null}
        <Text style={{ color: ok ? theme.sage : theme.coral }} className="text-xs font-bold">{statusText}</Text>
      </View>
      <Text style={{ color: theme.textSecondary }} className="text-xs text-right">{label}</Text>
    </View>
  );
}

export function OemAdhanGuideModal({ visible, onClose }: Props) {
  const theme = useNafsiTheme();
  const muezzin = useAppPrefsStore((s) => s.muezzin);
  const guide = useMemo(() => detectOemBatteryGuide(), []);
  const r = useAndroidAlarmReadiness();
  const [testNotice, setTestNotice] = useState<string | null>(null);
  const alarmVolOk = r.alarmVolume > 0 && r.dndFilter <= 1;
  const exactOrKitOk = Platform.OS === 'ios' ? (!r.alarmKitSupported || r.alarmKitAuthorized) : r.exactAlarmGranted;

  const handleTestNow = async () => {
    const ok = await triggerTestAdhanNotification(muezzin);
    setTestNotice(ok ? 'سيصدح الأذان التجريبي بعد 5 ثوانٍ — جرّب إيقافه بسحب الإشعار أو خفض الصوت.' : 'يرجى تفعيل إذن التنبيهات أولاً.');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/55 justify-end pt-12">
        <View style={{ backgroundColor: theme.surface, borderTopColor: theme.border }} className="flex-1 rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-4 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <View className="flex-row items-center gap-2"><Text style={{ color: theme.textPrimary }} className="text-base font-black">تشخيص جاهزية الأذان</Text><Bell size={18} color={theme.gold} /></View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-1.5">
              <View className="flex-row items-center justify-end gap-2"><Text style={{ color: theme.gold }} className="text-sm font-black">{guide.brandTitleAr}</Text><Smartphone size={16} color={theme.gold} /></View>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{guide.restrictionCauseAr}</Text>
              {guide.huaweiNoGmsNoteAr ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mt-1">{guide.huaweiNoGmsNoteAr}</Text> : null}
            </View>
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-4 gap-1.5">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1">الفحص الآلي لـ 4 عناصر في جهازك</Text>
              <DiagRow label="1. إذن التنبيهات" ok={r.notificationsGranted} statusText={r.notificationsGranted ? 'مفعّل ✓' : 'مغلق'} onFix={() => { void r.requestAllReadiness(); }} />
              <DiagRow label={Platform.OS === 'ios' ? '2. إذن منبّه الأذان الدقيق' : '2. إذن المنبّه الدقيق'} ok={exactOrKitOk} statusText={exactOrKitOk ? 'جاهز ✓' : 'يحتاج تفعيلاً'} onFix={() => { void r.requestAllReadiness(); }} />
              {Platform.OS === 'android' ? <DiagRow label="إذن الأذان ملء الشاشة" ok={r.fullScreenIntentGranted} statusText={r.fullScreenIntentGranted ? 'مفعّل ✓' : 'مغلق'} onFix={() => { void r.openFullScreenIntentSettings(); }} /> : null}
              {Platform.OS === 'android' ? <DiagRow label="3. استثناء توفير البطارية" ok={r.batteryOptimizationIgnored} statusText={r.batteryOptimizationIgnored ? 'غير مقيّد ✓' : 'مقيّد'} onFix={() => { void r.openBatteryOptimizationSettings(); }} /> : null}
              <DiagRow label="4. صوت المنبّه وعدم الإزعاج" ok={alarmVolOk} statusText={r.alarmVolume === 0 ? 'صوت المنبّه صامت!' : r.dndFilter > 1 ? 'عدم الإزعاج مفعّل' : `جاهز (${r.alarmVolume}/${r.alarmMaxVolume}) ✓`} />
              {(!r.notificationsGranted || !exactOrKitOk) ? (
                <Pressable onPress={() => { void r.requestAllReadiness(); }} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 mt-2 flex-row items-center justify-center gap-1.5">
                  <ShieldAlert size={14} color="#FFF" /><Text className="text-white text-xs font-bold">تفعيل الأذونات المطلوبة الآن</Text>
                </Pressable>
              ) : (
                <View className="flex-row items-center justify-end gap-1.5 mt-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">تم اجتياز فحص الأذونات الأساسي</Text><CheckCircle2 size={14} color={theme.sage} /></View>
              )}
            </View>
            <Pressable onPress={() => { void handleTestNow(); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 flex-row items-center justify-center gap-2">
              <Play size={15} color="#FFF" /><Text className="text-white text-xs font-black">اختبار الأذان الآن (بعد 5 ثوانٍ)</Text>
            </Pressable>
            {testNotice ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">{testNotice}</Text> : null}
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-4 gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1">خطوات إبقاء الأذان نشطاً لهاتفك:</Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                لضمان عمل الأذان في وقته عند إغلاق الشاشة، أوقف قيود البطارية واسمح للتطبيق بالتشغيل التلقائي في الخلفية:
              </Text>
              {guide.stepsAr.map((st, idx) => <Text key={st} style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{idx + 1}. {st}</Text>)}
              <Pressable onPress={() => { void r.openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.gold }} className="rounded-xl py-2.5 mt-2 flex-row items-center justify-center gap-1.5">
                <Settings size={14} color={theme.onGold ?? '#FFFFFF'} /><Text style={{ color: theme.onGold ?? '#FFFFFF' }} className="text-xs font-bold">فتح إعدادات البطارية في الهاتف</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}