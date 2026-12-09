import * as Location from 'expo-location';
import { BatteryCharging, MapPin, ShieldAlert } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { PrayerOffsetsSection } from '@/components/settings/PrayerOffsetsSection';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import type { CalculationPresetKey } from '@/types/phase2';
import type { IqamahReminderMinutes, NafilahRemindersMap, PreReminderMinutes } from '@/types/settings';

const METHODS: { id: 'auto_city' | CalculationPresetKey; label: string }[] = [
  { id: 'UmmAlQura', label: 'أم القرى (المعتمد)' }, { id: 'auto_city', label: 'حسب المدينة' },
  { id: 'MuslimWorldLeague', label: 'رابطة العالم' }, { id: 'Egyptian', label: 'المصرية' },
];
const NAFILAH: { key: keyof NafilahRemindersMap; label: string }[] = [
  { key: 'morningAdhkar', label: 'أذكار الصباح' }, { key: 'duha', label: 'صلاة الضحى' },
  { key: 'eveningAdhkar', label: 'أذكار المساء' }, { key: 'sleepAdhkar', label: 'أذكار النوم والملك' },
  { key: 'lastThirdNight', label: 'الثلث الأخير من الليل' }, { key: 'witr', label: 'صلاة الوتر' },
  { key: 'fridayLastHour', label: 'ساعة الاستجابة الجمعة' },
];

export function PrayerSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const prefs = useAppPrefsStore();
  const readiness = useAndroidAlarmReadiness();
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const currentCity = getCityPresetById(selectedCityId);

  const syncAll = () => void rescheduleAdhanNotifications({
    cityId: useNafsiStore.getState().selectedCityId, muezzin: useAppPrefsStore.getState().muezzin,
    adhanEnabled: useAppPrefsStore.getState().adhanEnabled, preReminderEnabled: useAppPrefsStore.getState().preReminderEnabled,
  });

  const detectGpsOnce = async () => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') { setLocMsg('لم يُمنح إذن الموقع؛ اختر المدينة يدوياً أوفلاين.'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      prefs.updatePrefs({ locationMode: 'auto_once', customCoords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude, labelAr: 'إحداثيات GPS المحفوظة' } });
      setLocMsg(`حُفظت الإحداثيات محلياً (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}) دون تتبع خلفي.`);
      syncAll();
    } catch { setLocMsg('تعذر التقاط الموقع الآن؛ اختر المدينة يدوياً.'); }
  };

  return (
    <SettingsBottomSheet visible={visible} title="المواقيت والأذان والتنبيهات" onClose={onClose}>
      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-3">
        <View className="flex-row items-center justify-between mb-1.5">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">تحديد الموقع (أوفلاين أو GPS لمرة واحدة)</Text>
          <MapPin size={15} color={theme.sage} />
        </View>
        <Text style={{ color: theme.textSecondary }} className="text-xs text-right mb-2">
          الحالي: {prefs.locationMode === 'auto_once' && prefs.customCoords ? prefs.customCoords.labelAr : `${currentCity.nameAr} (${currentCity.countryAr})`}
        </Text>
        <View className="flex-row gap-2">
          <Pressable onPress={() => setCityModalOpen(true)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مدينة يدوية</Text></Pressable>
          <Pressable onPress={() => { void detectGpsOnce(); }} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: theme.onSage }} className="text-xs font-bold">GPS مرة واحدة</Text></Pressable>
        </View>
        {locMsg ? <Text style={{ color: theme.sage }} className="text-[11px] text-right mt-2">{locMsg}</Text> : null}
      </View>

      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1.5">طريقة الحساب ومذهب العصر</Text>
      <View className="flex-row flex-wrap gap-1.5 mb-2.5">
        {METHODS.map((m) => (
          <Pressable key={m.id} onPress={() => { prefs.updatePrefs({ calculationMethod: m.id }); syncAll(); }} style={{ backgroundColor: prefs.calculationMethod === m.id ? theme.gold : theme.surface, borderColor: prefs.calculationMethod === m.id ? theme.gold : theme.border }} className="rounded-xl border px-3 py-1.5">
            <Text style={{ color: prefs.calculationMethod === m.id ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row gap-2 mb-3">
        {(['shafi', 'hanafi'] as const).map((m) => (
          <Pressable key={m} onPress={() => { prefs.updatePrefs({ asrJuristic: m }); syncAll(); }} style={{ backgroundColor: prefs.asrJuristic === m ? theme.sage : theme.surface, borderColor: prefs.asrJuristic === m ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
            <Text style={{ color: prefs.asrJuristic === m ? theme.onSage : theme.textPrimary }} className="text-xs font-bold">{m === 'shafi' ? 'العصر: الجمهور (المعتمد)' : 'العصر: الحنفي'}</Text>
          </Pressable>
        ))}
      </View>

      <PrayerOffsetsSection onChanged={syncAll} />

      <View className="flex-row gap-1.5 mb-2">
        {([0, 5, 10, 15] as PreReminderMinutes[]).map((m) => (
          <Pressable key={m} onPress={() => { prefs.updatePrefs({ preReminderMinutes: m, preReminderEnabled: m > 0 }); syncAll(); }} style={{ backgroundColor: prefs.preReminderMinutes === m ? theme.sage : theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 items-center">
            <Text style={{ color: prefs.preReminderMinutes === m ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold">{m === 0 ? 'بلا قبلي' : `${m}د قبل`}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row gap-1.5 mb-3">
        {([0, 10, 15, 20] as IqamahReminderMinutes[]).map((m) => (
          <Pressable key={m} onPress={() => { prefs.updatePrefs({ iqamahReminderMinutes: m }); syncAll(); }} style={{ backgroundColor: prefs.iqamahReminderMinutes === m ? theme.gold : theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 items-center">
            <Text style={{ color: prefs.iqamahReminderMinutes === m ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{m === 0 ? 'بلا إقامة' : `${m}د إقامة`}</Text>
          </Pressable>
        ))}
      </View>

      <SettingToggleRow label="وضع الهدوء أثناء الصلاة (20 دقيقة)" value={prefs.quietDuringPrayer} onValueChange={(v) => prefs.updatePrefs({ quietDuringPrayer: v })} />
      {NAFILAH.map((it) => (
        <SettingToggleRow key={it.key} label={`تنبيه ${it.label}`} value={prefs.nafilahReminders[it.key]} onValueChange={() => { prefs.toggleNafilahReminder(it.key); syncAll(); }} />
      ))}

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3.5 mt-3 gap-2">
        <View className="flex-row items-center justify-between">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">أذونات الأذان وبطارية سامسونج One UI</Text>
          <BatteryCharging size={16} color={theme.gold} />
        </View>
        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">الإشعارات: {readiness.notificationsGranted ? 'مفعّلة ✓' : 'تحتاج إذن'} • المنبّه الدقيق: {readiness.exactAlarmGranted ? 'مفعّل ✓' : 'يحتاج إذن'}</Text>
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">One UI: الإعدادات ← العناية بالجهاز ← البطارية ← حدود الخلفية ← تطبيقات لا تدخل السكون أبداً ← «نفسي».</Text>
        <View className="flex-row gap-2">
          <Pressable onPress={() => { void readiness.requestAllReadiness(); }} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: theme.onSage }} className="text-[11px] font-bold">طلب أذونات الأذان</Text></Pressable>
          <Pressable onPress={() => { void readiness.openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">إعدادات البطارية</Text></Pressable>
        </View>
      </View>

      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 flex-row items-start gap-2">
        <ShieldAlert size={15} color={theme.sage} />
        <Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-5">فتوى ابن باز رحمه الله: أذان الجوال منبّه لدخول الوقت ولا يُغني الرجال عن إجابة المؤذن وحضور الجماعة في المسجد.</Text>
      </View>

      <CitySelectorModal visible={cityModalOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); prefs.updatePrefs({ locationMode: 'manual_city' }); setCityModalOpen(false); syncAll(); }} onClose={() => setCityModalOpen(false)} />
    </SettingsBottomSheet>
  );
}
