import { ArrowRight, BatteryCharging, Check, CheckCircle2, ChevronDown, ChevronUp, MapPin, ShieldAlert } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { PrayerOffsetsSection } from '@/components/settings/PrayerOffsetsSection';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById, OFFLINE_CITIES } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { MUEZZIN_CHANNEL_MAP, rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import type { MuezzinChoice } from '@/types/settings';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { detectOemBatteryGuide } from '@/lib/oemBatteryGuide';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import type { CalculationPresetKey, HighLatitudeRulePreset } from '@/types/phase2';
import type { NafilahRemindersMap } from '@/types/settings';

const METHODS: { id: 'auto_city' | CalculationPresetKey; label: string }[] = [
  { id: 'auto_city', label: 'تلقائي' }, { id: 'UmmAlQura', label: 'أم القرى' },
  { id: 'MuslimWorldLeague', label: 'رابطة العالم' }, { id: 'Egyptian', label: 'المصرية' },
  { id: 'NorthAmerica', label: 'أمريكا الشمالية (ISNA)' }, { id: 'Karachi', label: 'كراتشي' },
  { id: 'Dubai', label: 'دبي' }, { id: 'Kuwait', label: 'الكويت' },
  { id: 'Qatar', label: 'قطر' }, { id: 'Turkey', label: 'ديانت تركيا' },
  { id: 'Singapore', label: 'سنغافورة/جاكيم' }, { id: 'Tehran', label: 'طهران' },
  { id: 'MoonsightingCommittee', label: 'لجنة تحري الهلال' },
];
const HL_RULES: { id: HighLatitudeRulePreset; label: string }[] = [
  { id: 'auto', label: 'تلقائي' }, { id: 'MiddleOfTheNight', label: 'نصف الليل' },
  { id: 'SeventhOfTheNight', label: 'سبع الليل' }, { id: 'TwilightAngle', label: 'زاوية الشفق' },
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
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityLocBusy, setCityLocBusy] = useState(false);
  const [showAdv, setShowAdv] = useState(false);
  const [showBatteryHint, setShowBatteryHint] = useState(false);
  const [locStatus, setLocStatus] = useState<string | null>(null);
  const currentCity = getCityPresetById(selectedCityId);
  const oemGuide = useMemo(() => detectOemBatteryGuide(), []);

  useEffect(() => {
    if (!visible) setCityPickerOpen(false);
  }, [visible]);

  const syncAll = () => void rescheduleAdhanNotifications({
    cityId: useNafsiStore.getState().selectedCityId, muezzin: useAppPrefsStore.getState().muezzin,
    adhanEnabled: useAppPrefsStore.getState().adhanEnabled, preReminderEnabled: useAppPrefsStore.getState().preReminderEnabled,
  });

  const handleToggleAutoLoc = async (autoOn: boolean) => {
    if (!autoOn) { prefs.updatePrefs({ locationMode: 'manual_city' }); setCityPickerOpen(true); return; }
    const res = await detectAndApplyAutoLocationAsync({ requestIfDenied: true });
    if (res.ok) setLocStatus(`تحدد موقعك وطريقة الحساب تلقائياً (${res.labelAr}).`);
    else { setLocStatus('تعذر تحديد الموقع تلقائياً؛ اختر مدينتك يدوياً.'); setCityPickerOpen(true); }
  };

  const handleSheetClose = () => {
    setCityPickerOpen(false);
    onClose();
  };

  const isAuto = prefs.locationMode === 'auto_once';
  const allPermsReady = readiness.notificationsGranted && readiness.exactAlarmGranted && (Platform.OS !== 'android' || readiness.batteryOptimizationIgnored);

  return (
    <SettingsBottomSheet
      visible={visible}
      title={cityPickerOpen ? 'مدينة حساب المواقيت (بدون إنترنت)' : 'المواقيت والأذان والتنبيهات'}
      onClose={handleSheetClose}
    >
      {cityPickerOpen ? (
        <View className="gap-2.5">
          <Pressable
            onPress={() => setCityPickerOpen(false)}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="self-end rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5 mb-1"
          >
            <ArrowRight size={14} color={theme.textPrimary} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">العودة لإعدادات المواقيت</Text>
          </Pressable>

          <Pressable
            disabled={cityLocBusy}
            onPress={() => {
              void (async () => {
                setCityLocBusy(true);
                const res = await detectAndApplyAutoLocationAsync({ requestIfDenied: true });
                setCityLocBusy(false);
                if (res.ok) {
                  setSelectedCityId(res.cityId);
                  setLocStatus(`تحدد موقعك وطريقة الحساب تلقائياً (${res.labelAr}).`);
                  setCityPickerOpen(false);
                  syncAll();
                }
              })();
            }}
            style={{ backgroundColor: theme.sage }}
            className="rounded-2xl py-3 px-4 mb-1 flex-row items-center justify-center gap-2 active:opacity-85"
          >
            <MapPin size={16} color={theme.onSage} />
            <Text style={{ color: theme.onSage }} className="text-xs font-bold">
              {cityLocBusy ? 'جارٍ تحديد موقعك...' : 'تحديد موقعي وطريقة الحساب تلقائياً'}
            </Text>
          </Pressable>

          <View className="gap-2">
            {OFFLINE_CITIES.map((city) => {
              const isSelected = city.id === selectedCityId;
              return (
                <Pressable
                  key={city.id}
                  onPress={() => {
                    setSelectedCityId(city.id);
                    prefs.updatePrefs({ locationMode: 'manual_city', customCoords: null });
                    setCityPickerOpen(false);
                    syncAll();
                  }}
                  style={{
                    backgroundColor: isSelected ? theme.sageSoftBg : theme.surfaceElevated,
                    borderColor: isSelected ? theme.sage : theme.border,
                  }}
                  className="flex-row items-center justify-between rounded-2xl border px-4 py-3 active:opacity-80"
                >
                  <View className="w-6 items-start">
                    {isSelected ? <Check size={16} color={theme.sage} /> : null}
                  </View>
                  <View className="items-end">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">{city.nameAr}</Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px]">{city.countryAr}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <>
          <SettingToggleRow
            label="تحديد الموقع وطريقة الحساب تلقائياً"
            hint={isAuto ? `الحالي: ${prefs.customCoords?.labelAr ?? currentCity.nameAr} (حسب موقعك)` : `يدوي: ${currentCity.nameAr} (${currentCity.countryAr})`}
            value={isAuto}
            onValueChange={(v) => { void handleToggleAutoLoc(v); }}
          />
          <View className="flex-row items-center justify-between py-2">
            <Pressable onPress={() => setCityPickerOpen(true)} className="flex-row items-center gap-1.5">
              <MapPin size={13} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-xs font-bold">{isAuto ? 'تغيير المدينة يدوياً' : `المدينة: ${currentCity.nameAr} (تغيير)`}</Text>
            </Pressable>
            {isAuto ? (
              <Pressable onPress={() => { void handleToggleAutoLoc(true); }}><Text style={{ color: theme.gold }} className="text-xs font-bold">تحديث تلقائي</Text></Pressable>
            ) : null}
          </View>
          {locStatus ? <Text style={{ color: theme.sage }} className="text-[11px] text-right mb-1">{locStatus}</Text> : null}

          <SettingToggleRow label="تفعيل أذان الصلوات الخمس" hint="منبّه دخول الوقت بصوت المؤذن المختار" value={prefs.adhanEnabled} onValueChange={(v) => { prefs.setAdhanEnabled(v); syncAll(); }} />
          <View className="py-2 gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">صوت المؤذن</Text>
            <View className="flex-row-reverse flex-wrap gap-1.5">
              {(Object.keys(MUEZZIN_CHANNEL_MAP) as MuezzinChoice[]).map((id) => {
                const act = prefs.muezzin === id;
                return <Pressable key={id} onPress={() => { prefs.setMuezzin(id); syncAll(); }} style={{ backgroundColor: act ? theme.gold : theme.surfaceElevated, borderColor: act ? theme.gold : theme.border }} className="rounded-xl border px-2.5 py-1.5"><Text style={{ color: act ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{MUEZZIN_CHANNEL_MAP[id].labelAr.replace('أذان ', '')}</Text></Pressable>;
              })}
            </View>
          </View>
          <SettingToggleRow label="تذكير قبل الصلاة بـ 5 دقائق" value={prefs.preReminderMinutes > 0} onValueChange={(v) => { prefs.updatePrefs({ preReminderMinutes: v ? 5 : 0, preReminderEnabled: v }); syncAll(); }} />
          <SettingToggleRow label="تنبيه الإقامة (بعد الأذان بـ 15 دقيقة)" value={prefs.iqamahReminderMinutes > 0} onValueChange={(v) => { prefs.updatePrefs({ iqamahReminderMinutes: v ? 15 : 0 }); syncAll(); }} />
          <SettingToggleRow label="وضع الهدوء أثناء الصلاة (20 دقيقة)" value={prefs.quietDuringPrayer} onValueChange={(v) => prefs.updatePrefs({ quietDuringPrayer: v })} />

          {allPermsReady ? (
            <Pressable onPress={() => setShowBatteryHint((v) => !v)} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2"><CheckCircle2 size={15} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-bold">أذونات الأذان جاهزة ✓</Text></View>
              <Text style={{ color: theme.textMuted }} className="text-[11px]">{'إرشادات ' + oemGuide.brandTitleAr + ' ▾'}</Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3.5 mt-3 gap-2">
              <View className="flex-row items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">تفعيل جاهزية الأذان بالخلفية</Text><BatteryCharging size={15} color={theme.gold} /></View>
              <View className="flex-row gap-2">
                <Pressable onPress={() => { void readiness.requestAllReadiness(); }} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: theme.onSage }} className="text-[11px] font-bold">السماح بالأذان الدقيق</Text></Pressable>
                <Pressable onPress={() => { void readiness.openBatteryOptimizationSettings(); }} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">البطارية</Text></Pressable>
              </View>
            </View>
          )}
          {showBatteryHint ? <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-2 leading-5">{oemGuide.stepsAr.map((st, idx) => (idx + 1) + '. ' + st).join('\n')}</Text> : null}

          <Pressable onPress={() => setShowAdv((v) => !v)} className="flex-row items-center justify-between py-3 mt-1">
            <Text style={{ color: theme.textMuted }} className="text-xs font-bold">تنبيهات النوافل والمعايرة المتقدمة (±15د والمذهب)</Text>
            {showAdv ? <ChevronUp size={16} color={theme.textMuted} /> : <ChevronDown size={16} color={theme.textMuted} />}
          </Pressable>

          {showAdv ? (
            <View className="gap-2 pt-1">
              {NAFILAH.map((it) => <SettingToggleRow key={it.key} label={`تنبيه ${it.label}`} value={prefs.nafilahReminders[it.key]} onValueChange={() => { prefs.toggleNafilahReminder(it.key); syncAll(); }} />)}
              <View className="flex-row flex-wrap gap-1.5 mt-2">
                {METHODS.map((m) => (
                  <Pressable key={m.id} onPress={() => { prefs.updatePrefs({ calculationMethod: m.id }); syncAll(); }} style={{ backgroundColor: prefs.calculationMethod === m.id ? theme.gold : theme.surface, borderColor: prefs.calculationMethod === m.id ? theme.gold : theme.border }} className="rounded-xl border px-3 py-1.5">
                    <Text style={{ color: prefs.calculationMethod === m.id ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{m.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-row gap-2 my-1">
                {(['shafi', 'hanafi'] as const).map((m) => (
                  <Pressable key={m} onPress={() => { prefs.updatePrefs({ asrJuristic: m }); syncAll(); }} style={{ backgroundColor: prefs.asrJuristic === m ? theme.sage : theme.surface, borderColor: prefs.asrJuristic === m ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
                    <Text style={{ color: prefs.asrJuristic === m ? theme.onSage : theme.textPrimary }} className="text-xs font-bold">{m === 'shafi' ? 'العصر: الجمهور' : 'العصر: الحنفي'}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold text-right mt-1">قواعد خطوط العرض العليا (أوروبا وكندا):</Text>
              <View className="flex-row flex-wrap gap-1.5 mb-1">
                {HL_RULES.map((r) => (
                  <Pressable key={r.id} onPress={() => { prefs.updatePrefs({ highLatitudeRule: r.id }); syncAll(); }} style={{ backgroundColor: prefs.highLatitudeRule === r.id ? theme.sage : theme.surface, borderColor: prefs.highLatitudeRule === r.id ? theme.sage : theme.border }} className="rounded-xl border px-2.5 py-1.5">
                    <Text style={{ color: prefs.highLatitudeRule === r.id ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold">{r.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="py-2 gap-1.5">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">تصحيح التاريخ الهجري (أم القرى ±٢ يوم)</Text>
                <View className="flex-row-reverse gap-1.5">
                  {([-2, -1, 0, 1, 2] as const).map((d) => {
                    const act = prefs.hijriDayOffset === d;
                    return (
                      <Pressable key={d} onPress={() => { prefs.updatePrefs({ hijriDayOffset: d }); syncAll(); }} style={{ backgroundColor: act ? theme.sage : theme.surface, borderColor: act ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-1.5 items-center">
                        <Text style={{ color: act ? theme.onSage : theme.textPrimary }} className="text-xs font-bold">{d > 0 ? `+${d}` : d === 0 ? 'تلقائي' : String(d)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <PrayerOffsetsSection onChanged={syncAll} />
            </View>
          ) : null}

          <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 flex-row items-start gap-2">
            <ShieldAlert size={15} color={theme.sage} />
            <Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-5">فتوى ابن باز رحمه الله: أذان الجوال منبّه لدخول الوقت ولا يُغني الرجال عن إجابة المؤذن وحضور الجماعة في المسجد.</Text>
          </View>
        </>
      )}
    </SettingsBottomSheet>
  );
}