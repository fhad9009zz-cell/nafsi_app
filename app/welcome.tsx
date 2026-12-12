import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowLeft, BellRing, BookOpen, Clock, Compass, HelpCircle, LogIn, MapPin, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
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
  const { requestAllReadiness, exactAlarmGranted } = useAndroidAlarmReadiness();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const activeCity = getCityPresetById(selectedCityId);
  const cityLabel = locationMode === 'auto_once' && customCityLabel ? `${customCityLabel} (تلقائي)` : `${activeCity.nameAr} (${activeCity.countryAr})`;
  const tap = () => { if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

  const finishToHome = (routeAfter?: '/auth') => {
    useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true });
    if (routeAfter) router.replace(routeAfter);
    else router.replace('/(tabs)');
  };

  const handleRequestGps = async () => {
    tap(); setBusy(true); setLocNotice(null);
    try {
      const res = await detectAndApplyAutoLocationAsync({ requestIfDenied: true });
      if (res.ok) setLocNotice(`تم تحديد موقعك: ${res.labelAr} ✓`);
      else { setLocNotice('تم اختيار الوضع اليدوي — اختر مدينتك مباشرة دون أي تعطيل.'); setCityModalOpen(true); }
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

  return (
    <ErrorBoundary>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
        <View style={[StyleSheet.absoluteFill, { opacity: theme.isDark ? 0.34 : 0.2 }]} pointerEvents="none"><SkiaSafeBox width={winW || 390} height={winH || 800} phase="fajr_dawn" evolutionLevel={3} auraBoost={0.4} /></View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: Math.max(26, insets.bottom + 14), justifyContent: 'space-between' }} showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => finishToHome()} className="px-3 py-1.5 rounded-full" style={{ backgroundColor: theme.surfaceElevated }}><Text style={{ color: theme.textMuted }} className="text-xs font-bold">تخطي</Text></Pressable>
            <View className="flex-row gap-1.5">{[0, 1, 2].map((i) => <View key={i} style={{ width: step === i ? 24 : 8, backgroundColor: step === i ? theme.gold : theme.border }} className="h-2 rounded-full" />)}</View>
          </View>
          {step === 0 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(400) : undefined} className="items-center gap-4 my-6">
              <WelcomeEmblem color={theme.gold} bg={theme.sageSoftBg} reduceMotion={reduceMotion} />
              <Text style={{ color: theme.textPrimary }} className="text-3xl font-black text-center">مرحباً بك في أفق التزكية</Text>
              <Text style={{ color: theme.textSecondary }} className="text-sm text-center leading-7 px-2">رفيقك اليومي للقرآن الكريم بالتجويد والتفسير، ومحاكي اليوم النبوي، وقسم سؤال وجواب — بمصحف المدينة وفتاوى العلماء الموثقة.</Text>
              <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="w-full rounded-3xl border p-4 gap-1.5"><View className="flex-row-reverse items-center gap-2"><ShieldCheck size={16} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">أوفلاين 100% وبلا إعلانات ولا تتبع</Text></View><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">تعمل جميع العبادات والمصحف مباشرة كزائر كريم دون إجبار على التسجيل، مع حظر الميكروفون تماماً.</Text></View>
            </Animated.View>
          ) : step === 1 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(360) : undefined} className="gap-3 my-6">
              <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right mb-1">ماذا يقدّم لك التطبيق؟</Text>
              {[{ icon: <BookOpen size={20} color={theme.gold} />, title: 'المصحف المتقن والقراء الـ 16', desc: 'تلاوة آية بآية بلا انقطاع، التلوين الموضوعي، غريب القرآن، المتشابهات، ووضع ملء الشاشة المريح.' }, { icon: <Compass size={20} color={theme.sage} />, title: 'محاكي اليوم النبوي والفقه الذكي', desc: 'أذكار الـ 7 محطات، وضع المسافر التلقائي (80 كم)، ووضع العذر الشرعي الصامت، ودرع العفة.' }, { icon: <HelpCircle size={20} color={theme.sky} />, title: 'قسم سؤال وجواب', desc: 'اختبارات معرفية وتحديات شرعية في القرآن والفقه والعقيدة — أوفلاين بالكامل دون أي ميكروفون.' }].map((item) => (
                <View key={item.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 flex-row-reverse items-center gap-3"><View style={{ backgroundColor: theme.surfaceElevated }} className="w-12 h-12 rounded-2xl items-center justify-center">{item.icon}</View><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{item.title}</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">{item.desc}</Text></View></View>
              ))}
            </Animated.View>
          ) : (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(360) : undefined} className="gap-3 my-6">
              <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">اضبط مدينتك والمواقيت</Text>
              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2.5">
                <View className="flex-row-reverse items-center gap-3"><MapPin size={18} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">المدينة الحالية: {cityLabel}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">يُطلب الموقع أثناء الاستخدام فقط أو اختر مدينتك يدوياً فوراً</Text></View></View>
                <View className="flex-row-reverse gap-2">
                  <Pressable onPress={() => { void handleRequestGps(); }} disabled={busy} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">تحديد تلقائي (GPS)</Text></Pressable>
                  <Pressable onPress={() => setCityModalOpen(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">اختيار مدينة يدوياً</Text></Pressable>
                </View>
                {locNotice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{locNotice}</Text> : null}
              </View>
              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 flex-row-reverse items-center gap-3"><BellRing size={18} color={theme.gold} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">تنبيهات الأذان واليوم النبوي</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">أذان الصلوات والأذكار في وقتها (اختياري)</Text></View></View>
              {Platform.OS === 'android' ? <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 flex-row-reverse items-center gap-3"><Clock size={18} color={theme.sage} /><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">دقة منبه الأذان</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{exactAlarmGranted ? 'مفعّلة ✓' : 'تضمن إيقاظ النائم ودقة الأذان على أندرويد'}</Text></View></View> : null}
            </Animated.View>
          )}
          <Animated.View entering={!reduceMotion ? FadeInUp.duration(360) : undefined} className="gap-2.5">
            {step < 2 ? (
              <Pressable onPress={() => { tap(); setStep((s) => (s === 0 ? 1 : 2)); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-4 flex-row items-center justify-center gap-2"><ArrowLeft size={16} color="#FFFFFF" /><Text className="text-white text-sm font-black">{step === 0 ? 'تعرّف على المزايا' : 'التالي: ضبط المواقيت'}</Text></Pressable>
            ) : (
              <>
                <Pressable onPress={() => { void handleEnableAndStart(); }} disabled={busy} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-4 flex-row items-center justify-center gap-2">{busy ? <ActivityIndicator size="small" color="#FFF" /> : null}<Text className="text-white text-sm font-black">ابدأ الآن كزائر كريم</Text></Pressable>
                <Pressable onPress={() => finishToHome('/auth')} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border-2 py-3.5 flex-row-reverse items-center justify-center gap-2"><LogIn size={16} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-black">المتابعة بحساب جوجل (Google) والمزامنة</Text></Pressable>
              </>
            )}
          </Animated.View>
        </ScrollView>
        <CitySelectorModal visible={cityModalOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null }); setCityModalOpen(false); setLocNotice('تم ضبط المدينة المختارة بنجاح ✓'); }} onClose={() => setCityModalOpen(false)} />
      </SafeAreaView>
    </ErrorBoundary>
  );
}
