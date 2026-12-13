import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowLeft, BatteryCharging, BellRing, BookOpen, CheckCircle2, Clock, Compass, HelpCircle, MapPin, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { SkiaSafeBox } from '@/components/stage/SkiaSafeBox';
import { WelcomeEmblem } from '@/components/stage/WelcomeEmblem';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { detectOemBatteryGuide } from '@/lib/oemBatteryGuide';
import { QURAN_RECITERS } from '@/lib/quranAudioTimings';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

export default function WelcomeScreen() {
  const theme = useNafsiTheme();
  const { width: winW, height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const customCityLabel = useAppPrefsStore((s) => s.customCoords?.labelAr ?? '');
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const {
    notificationsGranted, exactAlarmGranted, batteryOptimizationIgnored, alarmKitAuthorized,
    requestAllReadiness, requestNotificationsOnly, requestExactAlarmOnly, openBatteryOptimizationSettings,
  } = useAndroidAlarmReadiness();
  const oemGuide = useMemo(() => detectOemBatteryGuide(), []);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const activeCity = getCityPresetById(selectedCityId);
  const cityLabel = locationMode === 'auto_once' && customCityLabel ? `${customCityLabel} (تلقائي)` : `${activeCity.nameAr} (${activeCity.countryAr})`;
  const tap = () => { if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const finishToHome = () => { useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true }); router.replace('/(tabs)'); };

  const handleRequestGps = async () => {
    tap(); setBusy(true); setLocNotice(null);
    try {
      const res = await detectAndApplyAutoLocationAsync({ requestIfDenied: true });
      if (res.ok) setLocNotice(`تم تحديد موقعك: ${res.labelAr} ✓`);
      else { setLocNotice('تم التبديل للوضع اليدوي — اختر مدينتك من القائمة مباشرة.'); setCityModalOpen(true); }
    } finally { setBusy(false); }
  };

  const handleEnableAndStart = async () => {
    tap(); setBusy(true);
    try {
      await requestAllReadiness().catch(() => {});
      const prefs = useAppPrefsStore.getState();
      prefs.updatePrefs({ adhanEnabled: true, preReminderEnabled: true, startupPermissionsDone: true });
      await rescheduleAdhanNotifications({ cityId: useNafsiStore.getState().selectedCityId, muezzin: prefs.muezzin, adhanEnabled: true, preReminderEnabled: true, promptIfNeeded: true }).catch(() => {});
    } finally { setBusy(false); finishToHome(); }
  };

  const exactReady = Platform.OS === 'ios' ? alarmKitAuthorized : exactAlarmGranted;
  return (
    <ErrorBoundary>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
        <View style={[StyleSheet.absoluteFill, { opacity: theme.isDark ? 0.34 : 0.2 }]} pointerEvents="none"><SkiaSafeBox width={winW || 390} height={winH || 800} phase="fajr_dawn" evolutionLevel={3} auraBoost={0.4} /></View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: Math.max(26, insets.bottom + 14), justifyContent: 'space-between' }} showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center justify-between">
            <Pressable onPress={finishToHome} className="px-3.5 py-1.5 rounded-full" style={{ backgroundColor: theme.surfaceElevated }}><Text style={{ color: theme.textMuted }} className="text-xs font-bold">تخطي</Text></Pressable>
            <View className="flex-row gap-1.5">{[0, 1, 2].map((i) => <View key={i} style={{ width: step === i ? 26 : 8, backgroundColor: step === i ? theme.gold : theme.border }} className="h-2 rounded-full" />)}</View>
          </View>
          {step === 0 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(380) : undefined} className="items-center gap-4 my-5">
              <WelcomeEmblem color={theme.gold} bg={theme.sageSoftBg} reduceMotion={reduceMotion} />
              <Text style={{ color: theme.textPrimary }} className="text-3xl font-black text-center">أفق التزكية</Text>
              <Text style={{ color: theme.textSecondary }} className="text-sm text-center leading-7 px-2">رفيقك اليومي للقرآن الكريم بالتجويد والتفسير، ومحاكي اليوم النبوي، وسؤال وجواب — بمصحف المدينة والفتاوى الموثقة.</Text>
              <View className="flex-row-reverse flex-wrap justify-center gap-2">
                {['١٠٠٪ محلي', '٠ إعلانات', 'بلا تسجيل', 'ميكروفون محظور'].map((b) => (
                  <View key={b} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-full border px-3 py-1"><Text style={{ color: theme.gold }} className="text-[11px] font-black">{b}</Text></View>
                ))}
              </View>
              <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="w-full rounded-3xl border p-4 gap-1.5">
                <View className="flex-row-reverse items-center gap-2"><ShieldCheck size={16} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">خصوصيتك وأمانة عبادتك</Text></View>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">تعمل جميع العبادات والمصحف محلياً 100% على جهازك بلا حسابات ولا بريد ولا إعلانات، مع إمكانية النسخ الاحتياطي المشفر AES-256.</Text>
              </View>
            </Animated.View>
          ) : step === 1 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(360) : undefined} className="gap-3 my-5">
              <View className="flex-row-reverse items-center gap-2 mb-1"><Sparkles size={18} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">ماذا يقدّم لك التطبيق؟</Text></View>
              {[
                { icon: <BookOpen size={20} color={theme.gold} />, title: `المصحف المتقن والقراء الـ ${QURAN_RECITERS.length}`, desc: 'تلاوة متواصلة بالخلفية، ملء الشاشة وإخفاءات مريحة، التلوين الموضوعي، غريب القرآن، والتجويد العملي بـ 12 محطة.' },
                { icon: <Compass size={20} color={theme.sage} />, title: 'محاكي اليوم النبوي والأذان', desc: 'أذكار موثقة، شاشة أذان تفاعلية، رخص المسافر والعذر، تتابع الصلوات الخمس، ودرع العفة والوقاية.' },
                { icon: <HelpCircle size={20} color={theme.sky} />, title: 'سؤال وجواب 2026 الأوفلاين', desc: '51 سؤالاً ذكياً وألغازاً رمزية بمصادر سعودية موثوقة — أوفلاين بالكامل وبلا ذوات أرواح.' },
              ].map((item) => (
                <View key={item.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 flex-row-reverse items-center gap-3">
                  <View style={{ backgroundColor: theme.surfaceElevated }} className="w-12 h-12 rounded-2xl items-center justify-center">{item.icon}</View>
                  <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{item.title}</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">{item.desc}</Text></View>
                </View>
              ))}
            </Animated.View>
          ) : (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(360) : undefined} className="gap-2.5 my-4">
              <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">اضبط المواقيت والأذونات</Text>
              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2">
                <View className="flex-row-reverse items-center gap-2.5"><MapPin size={17} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">المدينة: {cityLabel}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">الموقع التقريبي اختياري لمرة واحدة فقط</Text></View></View>
                <View className="flex-row-reverse gap-2">
                  <Pressable onPress={() => { void handleRequestGps(); }} disabled={busy} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">تحديد تلقائي (GPS)</Text></Pressable>
                  <Pressable onPress={() => setCityModalOpen(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">اختيار مدينة يدوياً</Text></Pressable>
                </View>
                {locNotice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{locNotice}</Text> : null}
              </View>
              <Pressable onPress={() => { tap(); void requestNotificationsOnly(); }} style={{ backgroundColor: notificationsGranted ? theme.sageSoftBg : theme.surface, borderColor: notificationsGranted ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 flex-row-reverse items-center justify-between gap-2.5">
                <View className="flex-row-reverse items-center gap-2.5 flex-1"><BellRing size={17} color={theme.gold} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">إذن التنبيهات والأذان</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">لصدوح الأذان وأذكار الصباح والمساء</Text></View></View>
                <View className="flex-row items-center gap-1">{notificationsGranted ? <CheckCircle2 size={14} color={theme.sage} /> : null}<Text style={{ color: notificationsGranted ? theme.sage : theme.gold }} className="text-[11px] font-black">{notificationsGranted ? 'مفعّل ✓' : 'تفعيل'}</Text></View>
              </Pressable>
              <Pressable onPress={() => { tap(); void requestExactAlarmOnly(); }} style={{ backgroundColor: exactReady ? theme.sageSoftBg : theme.surface, borderColor: exactReady ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 flex-row-reverse items-center justify-between gap-2.5">
                <View className="flex-row-reverse items-center gap-2.5 flex-1"><Clock size={17} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{Platform.OS === 'ios' ? 'إذن منبّه AlarmKit' : 'دقة منبه الأذان'}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">يمنع تأخر الأذان عند قفل الشاشة</Text></View></View>
                <Text style={{ color: exactReady ? theme.sage : theme.gold }} className="text-[11px] font-black">{exactReady ? 'جاهز ✓' : 'ضبط'}</Text>
              </Pressable>
              {Platform.OS === 'android' ? (
                <Pressable onPress={() => { tap(); void openBatteryOptimizationSettings(); }} style={{ backgroundColor: batteryOptimizationIgnored ? theme.sageSoftBg : theme.surface, borderColor: batteryOptimizationIgnored ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 flex-row-reverse items-center justify-between gap-2.5">
                  <View className="flex-row-reverse items-center gap-2.5 flex-1"><BatteryCharging size={17} color={theme.gold} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">استثناء البطارية ({oemGuide.brandTitleAr})</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">لعدم إيقاف المنبه تلقائياً في الخلفية</Text></View></View>
                  <Text style={{ color: batteryOptimizationIgnored ? theme.sage : theme.gold }} className="text-[11px] font-black">{batteryOptimizationIgnored ? 'مستثناة ✓' : 'فتح'}</Text>
                </Pressable>
              ) : null}
            </Animated.View>
          )}
          <Animated.View entering={!reduceMotion ? FadeInUp.duration(360) : undefined} className="gap-2">
            {step < 2 ? (
              <Pressable onPress={() => { tap(); setStep((s) => (s === 0 ? 1 : 2)); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-4 flex-row items-center justify-center gap-2"><ArrowLeft size={16} color="#FFFFFF" /><Text className="text-white text-sm font-black">{step === 0 ? 'تعرّف على المزايا' : 'التالي: ضبط المواقيت والأذونات'}</Text></Pressable>
            ) : (
              <>
                <Pressable onPress={() => { void handleEnableAndStart(); }} disabled={busy} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-4 flex-row items-center justify-center gap-2">{busy ? <ActivityIndicator size="small" color="#FFF" /> : null}<Text className="text-white text-sm font-black">تفعيل الكل والبدء بإذن الله</Text></Pressable>
                <Pressable onPress={finishToHome} className="py-1.5 items-center"><Text style={{ color: theme.textMuted }} className="text-xs font-bold">الدخول الآن بالوضع اليدوي بدون أذونات إضافية</Text></Pressable>
              </>
            )}
          </Animated.View>
        </ScrollView>
        <CitySelectorModal visible={cityModalOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null }); setCityModalOpen(false); setLocNotice('تم ضبط المدينة المختارة بنجاح ✓'); }} onClose={() => setCityModalOpen(false)} />
      </SafeAreaView>
    </ErrorBoundary>
  );
}
