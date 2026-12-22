import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  MapPin,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { SkiaSafeBox } from '@/components/stage/SkiaSafeBox';
import { WelcomeEmblem } from '@/components/stage/WelcomeEmblem';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import {
  ensureAdhanPermissionsAndChannel,
  MUEZZIN_CHANNEL_MAP,
  rescheduleAdhanNotifications,
} from '@/lib/adhanNotifications';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { computePropheticDaySnapshot } from '@/lib/propheticTimeEngine';
import { type MuezzinChoice, useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { usePrayerStreakStore } from '@/store/usePrayerStreakStore';

const PILLAR_TILES = [
  { icon: BookOpen, t: 'مصحف المدينة', d: '14 نمطاً وتلاوة متصلة' },
  { icon: Clock, t: 'أذان ومواقيت', d: 'دقة الوقت والقضاء' },
  { icon: ShieldCheck, t: 'محلي 100%', d: 'بلا حساب ولا إعلانات' },
] as const;

const FEATURE_GRID = [
  { icon: BookOpen, t: 'المصحف والتدبر', d: 'تفسير، تجويد، وحفظ مريح بتخصيص كامل للألوان.' },
  { icon: BellRing, t: 'أذان ذكي منضبط', d: 'ينبّهك لوقت الصلاة مع بطاقة فائدة تفاعلية.' },
  { icon: Sparkles, t: 'أذكار وتسبيح', d: 'أذكار محققة وتمرين التسبيح بعقد الأنامل الـ 12.' },
  { icon: HelpCircle, t: 'ميدان المعرفة', d: 'أسئلة رصينة في العقيدة والقرآن بمراجع سعودية.' },
] as const;

const MUEZZIN_CHOICES: readonly MuezzinChoice[] = [
  'makkah',
  'madinah',
  'dosari',
  'zahrani',
  'raad',
  'marwan',
  'alafasy',
  'chime',
] as const;

const DAILY_WIRD_PRESETS = [
  { pages: 2, label: 'صفحتان', hint: 'بداية يسيرة' },
  { pages: 4, label: '4 صفحات', hint: 'ورد متوازن' },
  { pages: 10, label: '10 صفحات', hint: 'نصف جزء' },
  { pages: 20, label: '20 صفحة', hint: 'جزء كامل' },
] as const;

function formatPagesLabel(pages: number): string {
  if (pages === 2) return 'صفحتان / يوم';
  if (pages >= 3 && pages <= 10) return `${pages} صفحات / يوم`;
  return `${pages} صفحة / يوم`;
}

export default function WelcomeScreen() {
  const theme = useNafsiTheme();
  const { width: winW, height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; review?: string }>();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';

  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const customCityLabel = useAppPrefsStore((s) => s.customCoords?.labelAr ?? '');
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const muezzin = useAppPrefsStore((s) => s.muezzin);
  const setMuezzin = useAppPrefsStore((s) => s.setMuezzin);
  const dailyWirdTargetPages = useAppPrefsStore((s) => s.dailyWirdTargetPages);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);

  const livePhase = useMemo(
    () => computePropheticDaySnapshot(selectedCityId, new Date()).atmospherePhase,
    [selectedCityId],
  );

  const r = useAndroidAlarmReadiness();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);
  const [notifGrantedLive, setNotifGrantedLive] = useState<boolean>(r.notificationsGranted);
  const wasGrantedRef = useRef<boolean>(r.notificationsGranted);
  const openedForReviewRef = useRef<boolean>(
    Boolean(
      params?.from === 'profile' ||
        params?.review === '1' ||
        useAppPrefsStore.getState().startupPermissionsDone ||
        router.canGoBack(),
    ),
  );

  const activeCity = getCityPresetById(selectedCityId);
  const cityLabel =
    locationMode === 'auto_once' && customCityLabel
      ? customCityLabel
      : `${activeCity.nameAr} (${activeCity.countryAr})`;

  const muezzinList = useMemo<readonly MuezzinChoice[]>(() => {
    if (MUEZZIN_CHOICES.includes(muezzin)) return MUEZZIN_CHOICES;
    return [muezzin, ...MUEZZIN_CHOICES];
  }, [muezzin]);

  const activeMuezzinLabel = MUEZZIN_CHANNEL_MAP[muezzin]?.labelAr ?? muezzin;
  const adhanActive = notifGrantedLive && adhanEnabled;

  const tap = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const lockInstallTimestamp = () => {
    const p = useAppPrefsStore.getState();
    const now = new Date();
    const s = computePropheticDaySnapshot(useNafsiStore.getState().selectedCityId, now, {
      customCoords: p.locationMode === 'auto_once' ? p.customCoords : null,
      calculationMethod: p.calculationMethod,
      asrJuristic: p.asrJuristic,
      highLatitudeRule: p.highLatitudeRule,
      manualMinuteOffsets: p.manualMinuteOffsets,
      hijriDayOffset: p.hijriDayOffset,
    });
    const pt = s.prayerTimes;
    usePrayerStreakStore.getState().ensureTrackingStarted(s.gregorianDateKey, now.getTime(), {
      fajr: pt.sunrise.getTime(),
      dhuhr: pt.asr.getTime(),
      asr: pt.maghrib.getTime(),
      maghrib: pt.isha.getTime(),
      isha: pt.fajr.getTime() + 86_400_000,
    });
  };

  const finishToHome = () => {
    lockInstallTimestamp();
    useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true });
    if (openedForReviewRef.current && router.canGoBack()) {
      router.back();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  };

  useEffect(() => {
    setNotifGrantedLive(r.notificationsGranted);
    if (r.notificationsGranted) {
      wasGrantedRef.current = true;
    }
  }, [r.notificationsGranted]);

  useEffect(() => {
    if (step !== 2) return;
    let mounted = true;

    const syncNotificationState = async () => {
      const currentMuezzin = useAppPrefsStore.getState().muezzin;
      const granted =
        Platform.OS === 'web'
          ? false
          : await ensureAdhanPermissionsAndChannel(currentMuezzin, false).catch(
              () => r.notificationsGranted,
            );
      if (!mounted) return;
      setNotifGrantedLive(granted);

      if (!granted) {
        wasGrantedRef.current = false;
        useAppPrefsStore.getState().updatePrefs({
          adhanEnabled: false,
          preReminderEnabled: false,
        });
      } else if (!wasGrantedRef.current) {
        wasGrantedRef.current = true;
        useAppPrefsStore.getState().updatePrefs({
          adhanEnabled: true,
          preReminderEnabled: true,
        });
      }
    };

    void syncNotificationState();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        setTimeout(() => {
          void r.refreshReadiness();
          void syncNotificationState();
        }, 300);
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [step]);

  const handleRequestCityAuto = async () => {
    tap();
    setBusy(true);
    setLocNotice(null);
    try {
      const res = await detectAndApplyAutoLocationAsync({ requestIfDenied: true });
      if (res.ok) {
        setLocNotice(`تم اعتماد مدينتك: ${res.labelAr} ✓`);
      } else {
        setLocNotice('اختر مدينتك يدوياً لحساب المواقيت بدقة.');
        setCityModalOpen(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleNotificationCardPress = async () => {
    if (busy) return;
    tap();
    setNotifNotice(null);

    if (notifGrantedLive) {
      const nextEnabled = !adhanEnabled;
      updatePrefs({
        adhanEnabled: nextEnabled,
        preReminderEnabled: nextEnabled,
      });
      setNotifNotice(
        nextEnabled
          ? 'تم تفعيل تنبيهات الأذان بصوت المؤذن المختار ✓'
          : 'تم إيقاف تنبيهات الأذان مؤقتاً (يمكنك تفعيله متى شئت).',
      );
      return;
    }

    if (Platform.OS === 'web') {
      updatePrefs({ adhanEnabled: false, preReminderEnabled: false });
      setNotifNotice('تنبيهات الأذان غير متاحة على نسخة المتصفح.');
      return;
    }

    setBusy(true);
    try {
      await r.requestNotificationsOnly();
      const granted = await ensureAdhanPermissionsAndChannel(muezzin, true).catch(() => false);
      await r.refreshReadiness();
      wasGrantedRef.current = granted;
      setNotifGrantedLive(granted);
      updatePrefs({
        adhanEnabled: granted,
        preReminderEnabled: granted,
      });
      setNotifNotice(
        granted
          ? 'تم منح إذن التنبيهات وتفعيل الأذان بنجاح ✓'
          : 'لم يُمنح إذن التنبيهات؛ سيبقى الأذان متوقفاً حتى تفعيله من إعدادات الجهاز.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSkipToHome = async () => {
    if (busy) return;
    tap();
    setBusy(true);
    try {
      const prefs = useAppPrefsStore.getState();
      const granted =
        Platform.OS === 'web'
          ? false
          : await ensureAdhanPermissionsAndChannel(prefs.muezzin, false).catch(
              () => r.notificationsGranted,
            );
      const effectiveAdhan = granted && prefs.adhanEnabled;
      prefs.updatePrefs({
        adhanEnabled: effectiveAdhan,
        preReminderEnabled: effectiveAdhan,
        startupPermissionsDone: true,
      });
      if (effectiveAdhan) {
        await rescheduleAdhanNotifications({
          cityId: useNafsiStore.getState().selectedCityId,
          muezzin: prefs.muezzin,
          adhanEnabled: true,
          preReminderEnabled: true,
          promptIfNeeded: false,
        }).catch(() => {});
      }
    } finally {
      setBusy(false);
      finishToHome();
    }
  };

  const handleFinishAndSchedule = async () => {
    if (busy) return;
    tap();
    setBusy(true);
    try {
      const granted =
        Platform.OS === 'web'
          ? false
          : await ensureAdhanPermissionsAndChannel(muezzin, false).catch(() => notifGrantedLive);
      const effectiveAdhan = granted && adhanEnabled;

      updatePrefs({
        muezzin,
        dailyWirdTargetPages,
        adhanEnabled: effectiveAdhan,
        preReminderEnabled: effectiveAdhan,
        startupPermissionsDone: true,
      });

      await rescheduleAdhanNotifications({
        cityId: useNafsiStore.getState().selectedCityId,
        muezzin,
        adhanEnabled: effectiveAdhan,
        preReminderEnabled: effectiveAdhan,
        promptIfNeeded: false,
      }).catch(() => {});
    } finally {
      setBusy(false);
      finishToHome();
    }
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
        <View style={[StyleSheet.absoluteFill, { opacity: theme.isDark ? 0.36 : 0.24 }]} pointerEvents="none">
          <SkiaSafeBox width={winW || 390} height={winH || 800} phase={livePhase} evolutionLevel={3} auraBoost={0.48} />
        </View>

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: Math.max(24, insets.bottom + 12),
            justifyContent: 'space-between',
            width: '100%',
            maxWidth: 680,
            alignSelf: 'center',
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
            <View className="flex-row gap-1.5">
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{ width: step === i ? 28 : 8, backgroundColor: step === i ? theme.gold : theme.border }}
                  className="h-2 rounded-full"
                />
              ))}
            </View>
            <Pressable
              onPress={() => { void handleSkipToHome(); }}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-full active:opacity-80"
              style={{ backgroundColor: theme.surfaceElevated }}
            >
              <Text style={{ color: theme.textMuted }} className="text-xs font-bold">
                {openedForReviewRef.current ? 'إغلاق' : 'تخطي'}
              </Text>
            </Pressable>
          </View>

          {step === 0 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(380) : undefined} className="items-center gap-4 my-4">
              <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }} className="text-xl text-center">
                بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
              </Text>
              <WelcomeEmblem color={theme.gold} bg={theme.sageSoftBg} reduceMotion={reduceMotion} />
              <View className="items-center gap-1">
                <Text style={{ color: theme.textPrimary }} className="text-3xl font-black text-center">صحبة القرآن</Text>
                <Text style={{ color: theme.sage }} className="text-xs font-bold text-center">
                  قرآنٌ يُتلى • أذانٌ يُوقظ • ذكرٌ يُطمئِن
                </Text>
              </View>
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.gold, flexDirection: rowDirection }}
                className="w-full rounded-3xl border p-3.5 justify-between gap-2"
              >
                {PILLAR_TILES.map((p) => {
                  const Icon = p.icon;
                  return (
                    <View key={p.t} className="flex-1 items-center gap-1.5">
                      <View style={{ backgroundColor: theme.sageSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center">
                        <Icon size={17} color={theme.sage} />
                      </View>
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-center">{p.t}</Text>
                      <Text style={{ color: theme.textMuted }} className="text-[11px] text-center leading-4">{p.d}</Text>
                    </View>
                  );
                })}
              </View>
            </Animated.View>
          ) : step === 1 ? (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(340) : undefined} className="gap-3 my-4">
              <View className="items-end gap-1">
                <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">
                  رفيقك اليومي في طاعة الله
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-xs text-right">
                  تجربة هادئة صُممت لتعينك على الورد والذكر والصلاة:
                </Text>
              </View>
              <View style={{ flexDirection: rowDirection }} className="flex-wrap justify-between gap-y-2.5">
                {FEATURE_GRID.map((f, idx) => {
                  const Icon = f.icon;
                  const col = idx % 2 === 0 ? theme.sage : theme.gold;
                  const bg = idx % 2 === 0 ? theme.sageSoftBg : theme.goldSoftBg;
                  return (
                    <View
                      key={f.t}
                      style={{ backgroundColor: theme.surface, borderColor: theme.border, width: '48.5%' }}
                      className="rounded-3xl border p-3.5 gap-2 items-end"
                    >
                      <View style={{ backgroundColor: bg }} className="w-10 h-10 rounded-2xl items-center justify-center">
                        <Icon size={18} color={col} />
                      </View>
                      <Text style={{ color: theme.textPrimary }} className="text-[13px] font-black text-right">{f.t}</Text>
                      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-4">{f.d}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 items-center">
                <Text style={{ color: theme.sage }} className="text-xs font-bold text-center">
                  يعمل محلياً في جهازك — بلا إعلانات وبلا تسجيل دخول
                </Text>
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={!reduceMotion ? FadeInDown.duration(340) : undefined} className="gap-3 my-3">
              <View className="items-end gap-0.5">
                <Text style={{ color: theme.textPrimary }} className="text-xl font-black text-right">
                  تهيئة البداية السريعة
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-xs text-right">
                  اختر مدينتك وصوت المؤذن وهدف وردك اليومي — ويمكن تعديلها لاحقاً من الإعدادات
                </Text>
              </View>

              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-3.5 gap-2">
                <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
                  <MapPin size={16} color={theme.sage} />
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black flex-1 text-right">
                    مدينة المواقيت: {cityLabel}
                  </Text>
                </View>
                <View style={{ flexDirection: rowDirection }} className="gap-2">
                  <Pressable
                    onPress={() => { void handleRequestCityAuto(); }}
                    disabled={busy}
                    style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                    className="flex-1 rounded-xl border py-2.5 items-center active:opacity-85"
                  >
                    <Text style={{ color: theme.sage }} className="text-xs font-bold">تحديد مدينتي تلقائياً</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setCityModalOpen(true)}
                    disabled={busy}
                    style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                    className="flex-1 rounded-xl border py-2.5 items-center active:opacity-85"
                  >
                    <Text style={{ color: theme.gold }} className="text-xs font-bold">اختيار مدينة يدوياً</Text>
                  </Pressable>
                </View>
                {locNotice ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">{locNotice}</Text> : null}
              </View>

              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-3.5 gap-2.5">
                <View style={{ flexDirection: rowDirection }} className="items-center justify-between gap-2">
                  <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
                    <Volume2 size={16} color={theme.gold} />
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">صوت المؤذن</Text>
                  </View>
                  <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-left" numberOfLines={1}>
                    {activeMuezzinLabel}
                  </Text>
                </View>
                <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-1.5">
                  {muezzinList.map((choice) => {
                    const active = muezzin === choice;
                    const label = MUEZZIN_CHANNEL_MAP[choice]?.labelAr ?? choice;
                    return (
                      <Pressable
                        key={choice}
                        onPress={() => {
                          tap();
                          setMuezzin(choice);
                        }}
                        style={{
                          backgroundColor: active ? theme.sage : theme.surfaceElevated,
                          borderColor: active ? theme.sage : theme.border,
                        }}
                        className="rounded-xl border px-2.5 py-1.5 active:opacity-85"
                      >
                        <Text
                          style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                          className="text-xs font-bold"
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-3.5 gap-2.5">
                <View style={{ flexDirection: rowDirection }} className="items-center justify-between gap-2">
                  <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
                    <BookOpen size={16} color={theme.sage} />
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">هدف الورد اليومي</Text>
                  </View>
                  <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2.5 py-0.5">
                    <Text style={{ color: theme.sage }} className="text-[11px] font-black">
                      {formatPagesLabel(dailyWirdTargetPages)}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: rowDirection }} className="flex-wrap justify-between gap-y-2">
                  {DAILY_WIRD_PRESETS.map((preset) => {
                    const active = dailyWirdTargetPages === preset.pages;
                    return (
                      <Pressable
                        key={preset.pages}
                        onPress={() => {
                          tap();
                          updatePrefs({ dailyWirdTargetPages: preset.pages });
                        }}
                        style={{
                          width: '48.5%',
                          backgroundColor: active ? theme.goldSoftBg : theme.surfaceElevated,
                          borderColor: active ? theme.gold : theme.border,
                        }}
                        className="rounded-2xl border px-3 py-2 items-end active:opacity-85"
                      >
                        <Text style={{ color: active ? theme.gold : theme.textPrimary }} className="text-xs font-black text-right">
                          {preset.label}
                        </Text>
                        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
                          {preset.hint}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1.5">
                <Pressable
                  onPress={() => { void handleNotificationCardPress(); }}
                  disabled={busy}
                  style={{
                    flexDirection: rowDirection,
                    backgroundColor: adhanActive
                      ? theme.sageSoftBg
                      : notifGrantedLive
                        ? theme.surface
                        : theme.goldSoftBg,
                    borderColor: adhanActive
                      ? theme.sage
                      : notifGrantedLive
                        ? theme.border
                        : theme.gold,
                  }}
                  className="rounded-2xl border p-3.5 items-center gap-2.5 active:opacity-85"
                >
                  <View
                    style={{ backgroundColor: adhanActive ? theme.surface : theme.surfaceElevated }}
                    className="w-10 h-10 rounded-xl items-center justify-center"
                  >
                    <BellRing size={17} color={adhanActive ? theme.sage : theme.gold} />
                  </View>
                  <View className="flex-1 items-end">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                      إذن التنبيهات وتفعيل الأذان
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-4">
                      {adhanActive
                        ? 'تم منح الإذن والأذان مفعّل في أوقاته ✓'
                        : notifGrantedLive
                          ? 'الإذن ممنوح — اضغط لإعادة تفعيل الأذان'
                          : 'اضغط لمنح إذن التنبيهات وتشغيل الأذان والأذكار'}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: adhanActive ? theme.sage : theme.gold,
                      borderColor: adhanActive ? theme.sage : theme.gold,
                    }}
                    className="rounded-xl border px-2.5 py-1.5 flex-row items-center gap-1"
                  >
                    {adhanActive ? <CheckCircle2 size={12} color="#FFF" /> : null}
                    <Text style={{ color: adhanActive ? '#FFF' : theme.onGold }} className="text-[11px] font-black">
                      {adhanActive ? 'مفعّل' : notifGrantedLive ? 'متوقف' : 'تفعيل الأذان'}
                    </Text>
                  </View>
                </Pressable>
                {notifNotice ? (
                  <Text style={{ color: adhanActive ? theme.sage : theme.textMuted }} className="text-xs font-bold text-right px-1">
                    {notifNotice}
                  </Text>
                ) : null}
              </View>
            </Animated.View>
          )}

          <Animated.View entering={!reduceMotion ? FadeInUp.duration(340) : undefined} className="gap-2 pt-2">
            {step < 2 ? (
              <Pressable
                onPress={() => {
                  tap();
                  setStep((s) => (s === 0 ? 1 : 2));
                }}
                style={{ backgroundColor: theme.sage }}
                className="rounded-2xl py-4 flex-row items-center justify-center gap-2 active:opacity-90"
              >
                <ArrowLeft size={16} color="#FFF" />
                <Text className="text-white text-sm font-black">
                  {step === 0 ? 'اكتشف المزايا' : 'التالي: المدينة والأذان والورد'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => { void handleFinishAndSchedule(); }}
                disabled={busy}
                style={{ backgroundColor: theme.sage }}
                className="rounded-2xl py-4 flex-row items-center justify-center gap-2 active:opacity-90"
              >
                {busy ? <ActivityIndicator size="small" color="#FFF" /> : null}
                <Text className="text-white text-sm font-black">
                  {openedForReviewRef.current ? 'حفظ والعودة للإعدادات' : 'ابدأ رحلتك مع صحبة القرآن'}
                </Text>
              </Pressable>
            )}
          </Animated.View>
        </ScrollView>

        <CitySelectorModal
          visible={cityModalOpen}
          selectedCityId={selectedCityId}
          onSelectCity={(id) => {
            setSelectedCityId(id);
            useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null });
            setCityModalOpen(false);
            setLocNotice('تم ضبط المدينة المختارة بنجاح ✓');
          }}
          onClose={() => setCityModalOpen(false)}
        />
      </SafeAreaView>
    </ErrorBoundary>
  );
}