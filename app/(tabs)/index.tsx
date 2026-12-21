import { useFocusEffect, useRouter } from 'expo-router';
import {
  BookOpen, Check, Clock, CloudRain, Compass, FileText, Flame, Heart,
  HelpCircle, MapPin, Moon, RotateCcw, Shield, Sparkles, Star, Sun, Sunrise, Sunset, X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, AppState, Easing, LayoutAnimation, Modal, Platform,
  Pressable, ScrollView, StyleSheet, Text, UIManager, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiMasterHubModal } from '@/components/nafsi/NafsiMasterHubModal';
import { LiveAdhkarReaderModal, ProactiveWirdModal } from '@/components/nafsi/NafsiPopupsAndHub';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { TravelStatusBanner } from '@/components/nafsi/TravelStatusBanner';
import { CONTEXTUAL_DAILY_ADHKAR, PROPHETIC_12_STATIONS } from '@/components/nafsi/propheticDayData';
import { evaluatePropheticStations } from '@/components/nafsi/propheticDayEval';
import { useNafsiWeather } from '@/components/nafsi/useNafsiWeather';
import { NafsiSerenityStage, type SceneInteractionTarget } from '@/components/stage/NafsiSerenityStage';
import { useNafsiTheme } from '@/constants/theme';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import { getCityPresetById } from '@/data/cities';
import { getOrCreateDeviceId } from '@/lib/device';
import { readPrayerUiSnapshotSync, savePrayerLogSync, savePromptAnswerSync } from '@/lib/prayerPromptDb';
import { evaluateProactiveContext } from '@/lib/proactiveEngine';
import {
  formatGregorianDateKey, formatTaskCountdownAr, formatTimeAr,
  getTaskCompletionPraiseAr, type EngineSmartActionWindow,
} from '@/lib/propheticTimeEngine';
import { completeTodayWirdManuallyAsync, getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useFastingStore } from '@/store/useFastingStore';
import { computeEnvironmentEvolution, useNafsiStore } from '@/store/useNafsiStore';
import {
  computePendingQadaPrayers, FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, shiftPrayerDateKey,
  usePrayerStreakStore, type DailyPrayerKey, type PendingQadaEntry,
} from '@/store/usePrayerStreakStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { DhikrPeriod } from '@/types/adhkar';
import type { PropheticWindowId } from '@/types/phase2';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const EMPTY_IDS: PropheticWindowId[] = [];
const EXIT_ANIM_MS = 340;

type CircleFilterTab = 'pending' | 'done';

type SmartCircleItem =
  | {
      kind: 'window';
      id: string;
      shortLabelAr: string;
      isDone: boolean;
      win: EngineSmartActionWindow;
    }
  | {
      kind: 'prayer';
      id: 'prayer_prompt';
      shortLabelAr: string;
      isDone: boolean;
      prayerDateKey: string;
      prayer: DailyPrayerKey;
      expiresAtMs: number;
      titleAr: string;
      subtitleAr: string;
      hadithText: string;
      whyAndHowAr: string;
      timeWindowHintAr: string;
      evidence: EvidencePayload;
    }
  | {
      kind: 'qada';
      id: 'pending_qada';
      shortLabelAr: string;
      isDone: boolean;
      entries: PendingQadaEntry[];
    };

const SHORT_WINDOW_LABELS: Record<string, string> = {
  adhan_response: 'ترديد الأذان',
  between_adhan_iqamah: 'دعاء الإقامة',
  post_prayer_adhkar: 'أذكار الصلاة',
  fajr_sunnah_qabliyah: 'سنة الفجر',
  fajr_right_side_rest: 'الاضطجاع يميناً',
  wakeup_sunnah: 'سنن الاستيقاظ',
  morning_adhkar: 'أذكار الصباح',
  juwayriyah_dhikr: 'ذكر جويرية',
  duha_prayer: 'صلاة الضحى',
  dhuhr_rawatib: 'رواتب الظهر',
  asr_before_four: '٤ قبل العصر',
  evening_adhkar: 'أذكار المساء',
  maghrib_ratibah: 'راتبة المغرب',
  isha_ratibah: 'راتبة العشاء',
  witr_prayer: 'صلاة الوتر',
  last_third: 'الثلث الأخير',
  kahf_friday: 'سورة الكهف',
  friday_last_hour: 'ساعة الإجابة',
  monday_thursday_fast: 'صيام ٢ و٥',
  white_days_fast: 'الأيام البيض',
  seasonal_fiqh_fast: 'صيام الموسم',
  sleep_wird: 'أذكار النوم',
  daily_wird: 'الورد اليومي',
  asma_contemplation: 'أسماء الله',
  travel_fiqh: 'رخصة السفر',
  excuse_adhkar: 'ورد الطمأنينة',
  rain: 'دعاء المطر',
  lunch: 'آداب الطعام',
};

function getAccentHex(
  tone: 'gold' | 'sage' | 'sky' | 'violet',
  theme: ReturnType<typeof useNafsiTheme>
): string {
  switch (tone) {
    case 'sky': return theme.sky;
    case 'sage': return theme.sage;
    case 'violet': return '#A78BFA';
    default: return theme.gold;
  }
}

function getCircleAccent(item: SmartCircleItem, theme: ReturnType<typeof useNafsiTheme>): string {
  if (item.kind === 'prayer') return '#2EE59D';
  if (item.kind === 'qada') return theme.gold;
  return getAccentHex(item.win.accentTone, theme);
}

function renderCircleIcon(item: SmartCircleItem, color: string) {
  if (item.kind === 'prayer') return <Sparkles size={22} color={color} />;
  if (item.kind === 'qada') return <Clock size={22} color={color} />;
  switch (item.win.id as string) {
    case 'rain': return <CloudRain size={22} color={color} />;
    case 'fajr_sunnah_qabliyah':
    case 'wakeup_sunnah': return <Sunrise size={22} color={color} />;
    case 'fajr_right_side_rest':
    case 'sleep_wird':
    case 'witr_prayer':
    case 'last_third': return <Moon size={22} color={color} />;
    case 'duha_prayer':
    case 'morning_adhkar': return <Sun size={22} color={color} />;
    case 'maghrib_ratibah':
    case 'evening_adhkar': return <Sunset size={22} color={color} />;
    case 'kahf_friday':
    case 'daily_wird': return <BookOpen size={22} color={color} />;
    case 'asma_contemplation': return <Star size={22} color={color} />;
    case 'juwayriyah_dhikr':
    case 'friday_last_hour':
    case 'between_adhan_iqamah': return <Heart size={22} color={color} />;
    case 'travel_fiqh': return <Compass size={22} color={color} />;
    case 'excuse_adhkar': return <Shield size={22} color={color} />;
    case 'monday_thursday_fast':
    case 'white_days_fast':
    case 'seasonal_fiqh_fast': return <Flame size={22} color={color} />;
    default: return <Sparkles size={22} color={color} />;
  }
}

function formatCompactCircleCountdown(expiresAtMs: number | undefined, nowMs: number): string {
  if (typeof expiresAtMs !== 'number' || !Number.isFinite(expiresAtMs)) return 'يومي';
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) return 'الآن';
  const totalSec = Math.ceil(diffMs / 1000);
  if (totalSec < 60) return `${totalSec} ث`;
  const totalMin = Math.ceil(diffMs / 60_000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs > 0 && mins > 0) return `${hrs}س ${mins}د`;
  if (hrs > 0) return `${hrs} س`;
  return `${mins} د`;
}

interface AnimatedSmartCircleProps {
  item: SmartCircleItem;
  isExiting: boolean;
  tickMs: number;
  theme: ReturnType<typeof useNafsiTheme>;
  skyText: string;
  reduceMotion: boolean;
  onPress: () => void;
}

function AnimatedSmartCircle({
  item, isExiting, tickMs, theme, skyText, reduceMotion, onPress,
}: AnimatedSmartCircleProps) {
  const opacityAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0.86)).current;
  const collapseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacityAnim.setValue(isExiting ? 0 : 1);
      scaleAnim.setValue(1);
      collapseAnim.setValue(isExiting ? 0 : 1);
      return undefined;
    }

    if (isExiting) {
      const exitAnim = Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 230,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.48,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(collapseAnim, {
          toValue: 0,
          duration: EXIT_ANIM_MS,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
      ]);
      exitAnim.start();
      return () => exitAnim.stop();
    }

    collapseAnim.setValue(1);
    const enterAnim = Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 68,
        useNativeDriver: true,
      }),
    ]);
    enterAnim.start();
    return () => enterAnim.stop();
  }, [isExiting, reduceMotion, opacityAnim, scaleAnim, collapseAnim]);

  const accent = getCircleAccent(item, theme);
  const expiresAtMs = item.kind === 'window'
    ? item.win.expiresAtMs
    : item.kind === 'prayer'
      ? item.expiresAtMs
      : undefined;
  const compactBadge = item.kind === 'qada'
    ? `${item.entries.length} فائتة`
    : formatCompactCircleCountdown(expiresAtMs, tickMs);

  const outerWidth = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 82],
  });
  const outerMargin = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 5],
  });

  const orbBg = theme.isDark ? 'rgba(13,26,23,0.68)' : 'rgba(252,249,240,0.82)';
  const pillBg = theme.isDark ? 'rgba(9,19,17,0.92)' : 'rgba(255,255,255,0.95)';

  return (
    <Animated.View
      style={{
        width: outerWidth,
        marginHorizontal: outerMargin,
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <Animated.View
        style={{
          width: 82,
          alignItems: 'center',
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
        }}
      >
        <Pressable
          onPress={onPress}
          disabled={isExiting}
          style={{ alignItems: 'center', paddingVertical: 4 }}
        >
          <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: orbBg,
                borderWidth: 1.75,
                borderColor: accent,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: accent,
                shadowOpacity: 0.28,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
              }}
            >
              {renderCircleIcon(item, accent)}
            </View>

            {item.isDone ? (
              <View
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: '#2EE59D',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: theme.isDark ? '#0B1614' : '#FFFFFF',
                }}
              >
                <Check size={11} color="#0B1614" strokeWidth={3} />
              </View>
            ) : null}

            <View
              style={{
                position: 'absolute',
                bottom: -7,
                paddingHorizontal: 7,
                paddingVertical: 1.5,
                borderRadius: 10,
                backgroundColor: pillBg,
                borderWidth: 1,
                borderColor: accent,
                maxWidth: 76,
              }}
            >
              <Text
                numberOfLines={1}
                style={{ color: accent, fontSize: 10, fontWeight: '800', textAlign: 'center' }}
              >
                {compactBadge}
              </Text>
            </View>
          </View>

          <Text
            numberOfLines={2}
            style={{
              color: skyText,
              fontSize: 11,
              fontWeight: '800',
              textAlign: 'center',
              marginTop: 11,
              lineHeight: 14,
              paddingHorizontal: 2,
            }}
          >
            {item.shortLabelAr}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customLat = useAppPrefsStore((s) => s.customCoords?.latitude ?? null);
  const customLon = useAppPrefsStore((s) => s.customCoords?.longitude ?? null);
  const customLabel = useAppPrefsStore((s) => s.customCoords?.labelAr ?? '');
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const contributeUmmahPulse = useAppPrefsStore((s) => s.contributeUmmahPulse);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const isExcuseMode = useFastingStore((s) => s.excuseModeActive);
  const isQuranPlaying = useQuranAudioStore((s) => s.isPlaying);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const logsByDate = usePrayerStreakStore((s) => s.logsByDate);
  const excuseDates = usePrayerStreakStore((s) => s.excuseDates);
  const trackingStartDateKey = usePrayerStreakStore((s) => s.trackingStartDateKey);
  const trackingStartAtMs = usePrayerStreakStore((s) => s.trackingStartAtMs);
  const preInstallSkippedPrayers = usePrayerStreakStore((s) => s.preInstallSkippedPrayers);
  const manualQadaQueue = usePrayerStreakStore((s) => s.manualQadaQueue);
  const ensureTrackingStarted = usePrayerStreakStore((s) => s.ensureTrackingStarted);
  const markPrayerLogged = usePrayerStreakStore((s) => s.markPrayerLogged);
  const markPrayerQadaCompleted = usePrayerStreakStore((s) => s.markPrayerQadaCompleted);
  const completeManualQadaItem = usePrayerStreakStore((s) => s.completeManualQadaItem);
  const answeredPromptsByDate = usePrayerStreakStore((s) => s.answeredPromptsByDate);
  const dismissPrayerPrompt = usePrayerStreakStore((s) => s.dismissPrayerPrompt);
  const [storesHydrated, setStoresHydrated] = useState(
    () => usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated()
  );
  const [syncSnap, setSyncSnap] = useState(() => {
    const d = formatGregorianDateKey(new Date());
    const [y, m, day] = d.split('-').map(Number);
    const yd = formatGregorianDateKey(new Date(y, m - 1, day - 1));
    return readPrayerUiSnapshotSync(d, yd);
  });
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);

  const [tickMs, setTickMs] = useState(() => Date.now());
  const [cityOpen, setCityOpen] = useState(false);
  const [adhkarOpen, setAdhkarOpen] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const [hubModal, setHubModal] = useState<{ open: boolean; sec: 'hub' | 'streak' | 'ahwal' | 'emergency' }>({
    open: false,
    sec: 'hub',
  });
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [pulseDeviceId, setPulseDeviceId] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const [circleFilter, setCircleFilter] = useState<CircleFilterTab>('pending');
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [showWhyAndHow, setShowWhyAndHow] = useState(false);
  const [leavingIds, setLeavingIds] = useState<Record<string, boolean>>({});
  const [revertedByDate, setRevertedByDate] = useState<Record<string, Record<string, boolean>>>({});
  const exitTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastPrayerSnapshotRef = useRef<SmartCircleItem | null>(null);

  useEffect(() => {
    let active = true;
    void getOrCreateDeviceId().then((id) => {
      if (active) setPulseDeviceId(id);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(exitTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const ummahPulse = useUmmahPulse(pulseDeviceId, contributeUmmahPulse && Boolean(pulseDeviceId));

  useEffect(() => {
    if (reduceMotion || !ummahPulse.isLiveConnected) {
      pulseAnim.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.35, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, ummahPulse.isLiveConnected, pulseAnim]);

  const proactive = useMemo(
    () => evaluateProactiveContext(new Date(tickMs)),
    [tickMs, selectedCityId, hijriDayOffset, isExcuseMode, locationMode, customLat, customLon]
  );
  const snapshot = proactive.daySnapshot;
  const dateKey = snapshot.gregorianDateKey;
  const completedWindows = useNafsiStore((s) => s.completedWindowsByDate[dateKey]) ?? EMPTY_IDS;
  const sunanRaw = useNafsiStore((s) => s.completedSunanByDate[dateKey]);
  const fajrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.fajr));
  const dhuhrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.dhuhr));
  const asrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.asr));
  const maghribDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.maghrib));
  const ishaDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.isha));
  const prayerDoneMap: Record<DailyPrayerKey, boolean> = useMemo(
    () => ({ fajr: fajrDone, dhuhr: dhuhrDone, asr: asrDone, maghrib: maghribDone, isha: ishaDone }),
    [fajrDone, dhuhrDone, asrDone, maghribDone, ishaDone]
  );

  const cityPreset = getCityPresetById(selectedCityId);
  const lat = locationMode === 'auto_once' && customLat !== null ? customLat : cityPreset.latitude;
  const lon = locationMode === 'auto_once' && customLon !== null ? customLon : cityPreset.longitude;
  const cityLabel = locationMode === 'auto_once' && customLabel ? customLabel : cityPreset.nameAr;
  const weather = useNafsiWeather(lat, lon);

  const refreshAll = useCallback(() => {
    const now = new Date();
    setTickMs(now.getTime());
    const d = formatGregorianDateKey(now);
    if (usePrayerStreakStore.persist.hasHydrated() && !usePrayerStreakStore.getState().trackingStartDateKey) {
      const ptNow = evaluateProactiveContext(now).daySnapshot.prayerTimes;
      usePrayerStreakStore.getState().ensureTrackingStarted(d, now.getTime(), {
        fajr: ptNow.sunrise.getTime(),
        dhuhr: ptNow.asr.getTime(),
        asr: ptNow.maghrib.getTime(),
        maghrib: ptNow.isha.getTime(),
        isha: ptNow.fajr.getTime() + 86_400_000,
      });
    }
    setSyncSnap(readPrayerUiSnapshotSync(d, shiftPrayerDateKey(d, -1)));
    void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {});
  }, []);

  useFocusEffect(useCallback(() => { refreshAll(); }, [refreshAll]));

  useEffect(() => {
    const syncCheck = () => {
      if (usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated()) setStoresHydrated(true);
    };
    syncCheck();
    const u1 = usePrayerStreakStore.persist.onFinishHydration(syncCheck);
    const u2 = useNafsiStore.persist.onFinishHydration(syncCheck);
    return () => { u1?.(); u2?.(); };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTickMs(Date.now()), 30_000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refreshAll(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [refreshAll]);

  const completedIds = useMemo(() => completedWindows.map((w) => w.replace(/^st_/, '') as never), [completedWindows]);
  const evaluation = useMemo(() => evaluatePropheticStations({
    snapshot,
    completedStationIds: completedIds,
    wirdDoneToday: Boolean(wirdSummary?.isCompletedToday),
    rawatibCountToday: 0,
    prayersLogged: prayerDoneMap,
    isExcuseMode,
    now: new Date(tickMs),
    trackingStartDateKey: syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey,
    trackingStartAtMs: syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs,
  }), [snapshot, completedIds, wirdSummary?.isCompletedToday, prayerDoneMap, isExcuseMode, tickMs, syncSnap.installMeta, trackingStartDateKey, trackingStartAtMs]);

  const dayProgressRatio = useMemo(() => {
    const pt = snapshot.prayerTimes;
    if (!snapshot.isNightSleepTime) {
      return Math.max(0.05, Math.min(0.95, (tickMs - pt.sunrise.getTime()) / Math.max(1, pt.maghrib.getTime() - pt.sunrise.getTime())));
    }
    const s = tickMs < pt.fajr.getTime() ? pt.maghrib.getTime() - 86_400_000 : pt.maghrib.getTime();
    const e = tickMs < pt.fajr.getTime() ? pt.sunrise.getTime() : pt.sunrise.getTime() + 86_400_000;
    return Math.max(0.06, Math.min(0.94, (tickMs - s) / Math.max(1, e - s)));
  }, [snapshot, tickMs]);

  const evo = useMemo(() => computeEnvironmentEvolution({
    completedWindowsCount: evaluation.completedStations.length + completedWindows.length,
    completedSunanCount: sunanRaw?.length ?? 0,
    shareGoodCount,
    muhasabahCount,
  }), [evaluation.completedStations.length, completedWindows.length, sunanRaw?.length, shareGoodCount, muhasabahCount]);

  const pt = snapshot.prayerTimes;
  const prayerEndTimesMs: Record<DailyPrayerKey, number> = useMemo(() => ({
    fajr: pt.sunrise.getTime(),
    dhuhr: pt.asr.getTime(),
    asr: pt.maghrib.getTime(),
    maghrib: pt.isha.getTime(),
    isha: pt.fajr.getTime() + 86_400_000,
  }), [pt.sunrise.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(), pt.fajr.getTime()]);

  useEffect(() => {
    if (!storesHydrated) return;
    ensureTrackingStarted(dateKey, tickMs, prayerEndTimesMs);
    const snap = readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1));
    setSyncSnap(snap);
    for (const [dk, pMap] of Object.entries(snap.logsByDate)) {
      for (const [pk, val] of Object.entries(pMap)) {
        if (val?.logged && !usePrayerStreakStore.getState().logsByDate[dk]?.prayers?.[pk as DailyPrayerKey]) {
          markPrayerLogged(dk, pk as DailyPrayerKey, true, val.onTime);
        }
      }
    }
    for (const [dk, aMap] of Object.entries(snap.answersByDate)) {
      for (const [pk, st] of Object.entries(aMap)) {
        if (st === 'later' && !usePrayerStreakStore.getState().answeredPromptsByDate[dk]?.[pk as DailyPrayerKey]) {
          dismissPrayerPrompt(dk, pk as DailyPrayerKey);
        }
      }
    }
    for (const winId of Object.keys(snap.dismissedWindowsByDate[dateKey] ?? {})) {
      if (!(useNafsiStore.getState().completedWindowsByDate[dateKey] ?? []).includes(winId as PropheticWindowId)) {
        toggleWindowCompletion(dateKey, winId as PropheticWindowId, 'إنجاز محفوظ');
      }
    }
  }, [storesHydrated, dateKey, ensureTrackingStarted]);

  const effStartKey = syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey;
  const effStartAt = syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs;
  const effPreSkip = syncSnap.installMeta?.preInstallSkipped ?? preInstallSkippedPrayers;
  const isDoneOrSq = (dk: string, k: DailyPrayerKey) =>
    Boolean((dk === dateKey ? prayerDoneMap[k] : logsByDate[dk]?.prayers?.[k]) || syncSnap.logsByDate[dk]?.[k]?.logged);
  const isAnsOrSq = (dk: string, k: DailyPrayerKey) =>
    Boolean(answeredPromptsByDate[dk]?.[k] || syncSnap.answersByDate[dk]?.[k]);

  const activePrayerPrompt = useMemo<{ dateKey: string; prayer: DailyPrayerKey } | null>(() => {
    if (!storesHydrated || isExcuseMode || excuseDates[dateKey]) return null;
    if (tickMs < pt.fajr.getTime()) {
      const yKey = shiftPrayerDateKey(dateKey, -1);
      if (effStartKey && yKey >= effStartKey && !(yKey === effStartKey && effPreSkip?.isha) && !excuseDates[yKey] && !isDoneOrSq(yKey, 'isha') && !isAnsOrSq(yKey, 'isha')) {
        return { dateKey: yKey, prayer: 'isha' };
      }
      return null;
    }
    const startMap: Record<DailyPrayerKey, number> = {
      fajr: pt.fajr.getTime(),
      dhuhr: pt.dhuhr.getTime(),
      asr: pt.asr.getTime(),
      maghrib: pt.maghrib.getTime(),
      isha: pt.isha.getTime(),
    };
    for (let i = FIVE_PRAYER_KEYS.length - 1; i >= 0; i--) {
      const k = FIVE_PRAYER_KEYS[i];
      if (tickMs >= startMap[k] && tickMs < prayerEndTimesMs[k] && !isDoneOrSq(dateKey, k) && !isAnsOrSq(dateKey, k)) {
        return { dateKey, prayer: k };
      }
    }
    return null;
  }, [
    storesHydrated, isExcuseMode, excuseDates, dateKey, tickMs,
    pt.fajr.getTime(), pt.dhuhr.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(),
    prayerEndTimesMs, prayerDoneMap, logsByDate, answeredPromptsByDate, syncSnap, effStartKey, effPreSkip,
  ]);

  const pendingQada = useMemo(() => !storesHydrated ? [] : computePendingQadaPrayers({
    logsByDate,
    excuseDates,
    trackingStartDateKey: effStartKey,
    trackingStartAtMs: effStartAt,
    preInstallSkippedPrayers: effPreSkip,
    manualQadaQueue,
    todayKey: dateKey,
    prayerEndTimesMs,
    nowMs: tickMs,
    isExcuseMode,
    todayFajrMs: pt.fajr.getTime(),
  }), [
    storesHydrated, logsByDate, excuseDates, effStartKey, effStartAt, effPreSkip,
    manualQadaQueue, dateKey, prayerEndTimesMs, tickMs, isExcuseMode, pt.fajr.getTime(),
  ]);

  const currentPeriod: DhikrPeriod = useMemo(() => {
    if (tickMs >= pt.isha.getTime() || tickMs < pt.fajr.getTime()) return 'SLEEP';
    if (tickMs < pt.sunrise.getTime() + 35 * 60_000) return 'WAKEUP';
    if (tickMs < pt.dhuhr.getTime()) return 'MORNING';
    if (tickMs >= pt.asr.getTime()) return 'EVENING';
    return 'POST_PRAYER';
  }, [pt, tickMs]);

  const periodAdhkar = useMemo(() => {
    const all = buildEncyclopediaSeedBundle().adhkarList;
    const list = all.filter((d) => d.period === currentPeriod);
    return list.length > 0 ? list : all.filter((d) => d.period === 'MORNING');
  }, [currentPeriod]);
  const adhkarDone = periodAdhkar.filter((d) => (dailyDhikrCounts[d.id] ?? 0) >= d.repeatCount).length;

  const showToast = useCallback((msg: string) => {
    setWhisper(msg);
    setTimeout(() => setWhisper((c) => (c === msg ? null : c)), 2800);
  }, []);

  const isWinDone = useCallback((id: string) => {
    if (revertedByDate[dateKey]?.[id]) return false;
    const storeKey = (`st_${id}`) as PropheticWindowId;
    return completedWindows.includes(storeKey) || Boolean(syncSnap.dismissedWindowsByDate[dateKey]?.[storeKey]);
  }, [revertedByDate, dateKey, completedWindows, syncSnap.dismissedWindowsByDate]);

  const triggerSmoothExit = useCallback((itemId: string) => {
    if (reduceMotion) return;
    if (exitTimersRef.current[itemId]) clearTimeout(exitTimersRef.current[itemId]);
    setLeavingIds((prev) => ({ ...prev, [itemId]: true }));
    exitTimersRef.current[itemId] = setTimeout(() => {
      setLeavingIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      delete exitTimersRef.current[itemId];
    }, EXIT_ANIM_MS + 30);
  }, [reduceMotion]);

  const completeCircleWindow = useCallback((id: string, titleAr: string) => {
    const storeKey = (`st_${id}`) as PropheticWindowId;
    setSelectedCircleId(null);
    setShowWhyAndHow(false);
    triggerSmoothExit(id);
    setRevertedByDate((prev) => {
      if (!prev[dateKey]?.[id]) return prev;
      const copy = { ...prev[dateKey] };
      delete copy[id];
      return { ...prev, [dateKey]: copy };
    });
    if (id === 'daily_wird') {
      void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {});
    }
    if (!completedWindows.includes(storeKey)) {
      toggleWindowCompletion(dateKey, storeKey, titleAr);
    }
    showToast(getTaskCompletionPraiseAr(titleAr, completedWindows.length));
  }, [dateKey, completedWindows, toggleWindowCompletion, triggerSmoothExit, showToast]);

  const undoCircleWindow = useCallback((id: string, titleAr: string) => {
    const storeKey = (`st_${id}`) as PropheticWindowId;
    setSelectedCircleId(null);
    setShowWhyAndHow(false);
    triggerSmoothExit(id);
    setRevertedByDate((prev) => ({
      ...prev,
      [dateKey]: { ...(prev[dateKey] ?? {}), [id]: true },
    }));
    if (completedWindows.includes(storeKey)) {
      toggleWindowCompletion(dateKey, storeKey, titleAr);
    }
    showToast(`أُعيدت «${titleAr}» إلى المهام الحالية`);
  }, [dateKey, completedWindows, toggleWindowCompletion, triggerSmoothExit, showToast]);

  const allCircles: SmartCircleItem[] = useMemo(() => {
    const items: SmartCircleItem[] = [];

    if (activePrayerPrompt) {
      const pName = PRAYER_LABELS_AR[activePrayerPrompt.prayer];
      const st = PROPHETIC_12_STATIONS.find((x) => x.id === activePrayerPrompt.prayer);
      const prayerCircle: SmartCircleItem = {
        kind: 'prayer',
        id: 'prayer_prompt',
        shortLabelAr: `صلاة ${pName}`,
        isDone: false,
        prayerDateKey: activePrayerPrompt.dateKey,
        prayer: activePrayerPrompt.prayer,
        expiresAtMs: prayerEndTimesMs[activePrayerPrompt.prayer],
        titleAr: st?.titleAr ?? `صلاة ${pName}`,
        subtitleAr: `هل أديت فريضة ${pName} في وقتها؟`,
        hadithText: st?.evidenceTextAr ?? '«إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا»',
        whyAndHowAr: st?.whyAr ?? `المحافظة على صلاة ${pName} في وقتها عمود الدين وأحب الأعمال إلى الله.`,
        timeWindowHintAr: `يمتد وقت ${pName} إلى ${formatTimeAr(new Date(prayerEndTimesMs[activePrayerPrompt.prayer]))}.`,
        evidence: {
          titleAr: st?.titleAr ?? `صلاة ${pName}`,
          authenticText: st?.evidenceTextAr ?? '«إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا»',
          whyEvidenceAr: st?.whyAr ?? 'عمود الإسلام وأول ما يُحاسب عليه العبد يوم القيامة.',
          sourceCitation: st?.sourceCitationAr ?? 'الكتاب والسنة الصحيحة',
          grade: st?.grade ?? 'sahih',
          disputeNote: st?.disputeNoteAr,
          howToStepsAr: st?.howToStepsAr,
        },
      };
      lastPrayerSnapshotRef.current = prayerCircle;
      items.push(prayerCircle);
    } else if (leavingIds.prayer_prompt && lastPrayerSnapshotRef.current) {
      items.push({ ...lastPrayerSnapshotRef.current, isDone: true });
    }

    if (pendingQada.length > 0) {
      items.push({
        kind: 'qada',
        id: 'pending_qada',
        shortLabelAr: 'قضاء فائتة',
        isDone: false,
        entries: pendingQada,
      });
    }

    if (weather.isRaining) {
      const rainWin: EngineSmartActionWindow = {
        id: 'rain' as PropheticWindowId,
        titleAr: 'دعاء نزول المطر',
        subtitleAr: 'ينزل المطر الآن — وقت إجابة عظيم للدعاء',
        timeRangeLabel: 'طوال نزول المطر الآن',
        hadithText: '«اللَّهُمَّ صَيِّباً نَافِعاً»',
        sourceCitation: 'صحيح البخاري (1032) وأبو داود',
        grade: 'sahih',
        accentTone: 'sky',
        actionRoute: '/duas',
        actionTab: 'duas',
        actionParams: { tab: 'duas' },
        actionLabelAr: 'أدعية المطر',
        whyAndHowAr: 'وقت نزول المطر من مواطن إجابة الدعاء؛ ببساطة: قل عند نزول الغيث «اللهم صيباً نافعاً» وارفع يديك بدعاء صادق لنفسك وأهلك والمسلمين.',
        timeWindowHintAr: 'يظهر تلقائياً عند رصد هطول الأمطار في مدينتك الآن.',
      };
      items.push({
        kind: 'window',
        id: 'rain',
        shortLabelAr: SHORT_WINDOW_LABELS.rain,
        isDone: isWinDone('rain'),
        win: rainWin,
      });
    }

    const lunchStartMs = pt.dhuhr.getTime() + 45 * 60_000;
    const lunchEndMs = pt.dhuhr.getTime() + 125 * 60_000;
    if (tickMs >= lunchStartMs && tickMs <= lunchEndMs) {
      const food = CONTEXTUAL_DAILY_ADHKAR[2];
      const lunchWin: EngineSmartActionWindow = {
        id: 'lunch' as PropheticWindowId,
        titleAr: food.titleAr,
        subtitleAr: 'تحويل وقت الطعام إلى عبادة وشكر لله',
        timeRangeLabel: `${formatTimeAr(new Date(lunchStartMs))} - ${formatTimeAr(new Date(lunchEndMs))}`,
        expiresAtMs: lunchEndMs,
        hadithText: food.textAr,
        sourceCitation: food.noteAr,
        grade: 'sahih',
        accentTone: 'sage',
        actionRoute: '/duas',
        actionTab: 'adhkar',
        actionParams: { tab: 'adhkar' },
        actionLabelAr: 'أذكار اليوم',
        whyAndHowAr: 'من أكل طعاماً فحمد الله غُفر له ما تقدم من ذنبه؛ ببساطة: سمِّ الله قبل الغداء، وإذا خلّصت قل: «الحمد لله الذي أطعمني هذا ورزقنيه من غير حول مني ولا قوة».',
        timeWindowHintAr: `متاح خلال وقت الغداء حتى ${formatTimeAr(new Date(lunchEndMs))}.`,
      };
      items.push({
        kind: 'window',
        id: 'lunch',
        shortLabelAr: SHORT_WINDOW_LABELS.lunch,
        isDone: isWinDone('lunch'),
        win: lunchWin,
      });
    }

    for (const rawWin of snapshot.activeWindows) {
      const win = rawWin as EngineSmartActionWindow;
      const done = win.id === 'daily_wird'
        ? Boolean(wirdSummary?.isCompletedToday || isWinDone(win.id))
        : isWinDone(win.id);
      items.push({
        kind: 'window',
        id: win.id,
        shortLabelAr: SHORT_WINDOW_LABELS[win.id] ?? win.titleAr.split(':')[0].trim(),
        isDone: done,
        win,
      });
    }

    return items;
  }, [
    activePrayerPrompt, leavingIds.prayer_prompt, pendingQada, weather.isRaining,
    pt.dhuhr, tickMs, snapshot.activeWindows, prayerEndTimesMs, wirdSummary?.isCompletedToday, isWinDone,
  ]);

  const pendingCircles = useMemo(
    () => allCircles.filter((item) => !item.isDone || Boolean(leavingIds[item.id])),
    [allCircles, leavingIds]
  );
  const doneCircles = useMemo(
    () => allCircles.filter((item) => item.isDone || Boolean(leavingIds[item.id])),
    [allCircles, leavingIds]
  );
  const pendingCount = useMemo(() => allCircles.filter((i) => !i.isDone).length, [allCircles]);
  const doneCount = useMemo(() => allCircles.filter((i) => i.isDone).length, [allCircles]);

  const displayedCircles = circleFilter === 'pending' ? pendingCircles : doneCircles;

  const selectedCircle = useMemo(
    () => allCircles.find((i) => i.id === selectedCircleId) ?? null,
    [allCircles, selectedCircleId]
  );

  const skyText = theme.isDark || snapshot.isNightSleepTime || snapshot.atmospherePhase === 'fajr_dawn' || snapshot.atmospherePhase === 'maghrib_sunset'
    ? '#F6F2E6'
    : '#182422';
  const skySub = theme.isDark || snapshot.isNightSleepTime || snapshot.atmospherePhase === 'fajr_dawn' || snapshot.atmospherePhase === 'maghrib_sunset'
    ? 'rgba(246,242,230,0.72)'
    : 'rgba(24,36,34,0.72)';

  const sheetBg = theme.isDark ? '#0D1B18' : '#FCF9F0';
  const sheetText = theme.isDark ? '#F6F2E6' : '#182422';
  const sheetSub = theme.isDark ? 'rgba(246,242,230,0.76)' : 'rgba(24,36,34,0.72)';
  const sheetBoxBg = theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(24,36,34,0.04)';
  const sheetBorder = theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(24,36,34,0.12)';

  const switchFilter = (next: CircleFilterTab) => {
    if (next === circleFilter) return;
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setLeavingIds({});
    setCircleFilter(next);
  };

  const handleActionRoute = (win: EngineSmartActionWindow) => {
    setSelectedCircleId(null);
    setShowWhyAndHow(false);
    if (win.id === 'daily_wird') {
      setWirdModalOpen(true);
      return;
    }
    if (win.actionRoute) {
      router.push({
        pathname: win.actionRoute as never,
        params: win.actionParams as never,
      });
    }
  };

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={StyleSheet.absoluteFill}>
          <NafsiSerenityStage
            phase={snapshot.atmospherePhase}
            evolutionLevel={evo.level}
            auraBoost={evo.auraBoost}
            transitiveStarsCount={evo.transitiveStarsCount}
            latitude={lat}
            isQuranPlaying={isQuranPlaying}
            isDuaWindow={Boolean(snapshot.answerWindow || weather.isRaining)}
            sunnahDone={evaluation.completedStations.length > 0 || completedWindows.length > 0}
            dayProgressRatio={dayProgressRatio}
            isRaining={weather.isRaining}
            onSceneTap={(_t?: SceneInteractionTarget, msg?: string) => { if (msg) showToast(msg); }}
          />
        </View>

        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between' }} edges={['top', 'left', 'right']} pointerEvents="box-none">
          {/* الشريط العلوي */}
          <View className="px-5 pt-2 gap-1.5" pointerEvents="box-none">
            <View className="flex-row-reverse items-center justify-between flex-wrap gap-y-1.5">
              <View className="flex-row-reverse items-center gap-2 flex-wrap">
                <Pressable
                  onPress={() => setHubModal({ open: true, sec: 'streak' })}
                  style={{ backgroundColor: 'rgba(212,175,55,0.18)', borderColor: theme.gold }}
                  className="rounded-full border px-2.5 py-1"
                >
                  <Text style={{ color: theme.gold }} className="text-xs font-black">🔥 {currentStreak}</Text>
                </Pressable>
                <Pressable onPress={() => setCityOpen(true)} className="flex-row-reverse items-center gap-1">
                  <MapPin size={12} color={theme.gold} />
                  <Text style={{ color: skyText }} className="text-xs font-black">{cityLabel}</Text>
                </Pressable>
                {contributeUmmahPulse && ummahPulse.isLiveConnected ? (
                  <Pressable
                    onPress={() =>
                      showToast(
                        `نبض الأمة الحي: ${
                          ummahPulse.activeCount === 1
                            ? 'أنت في صحبة الذكر الآن — استمر'
                            : `${ummahPulse.activeCount} يذكرون الله الآن في نفس اللحظة`
                        }`
                      )
                    }
                    style={{ backgroundColor: 'rgba(46,160,107,0.18)', borderColor: 'rgba(46,160,107,0.5)' }}
                    className="flex-row-reverse items-center gap-1.5 rounded-full border px-2 py-0.5"
                  >
                    <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#2EE59D', opacity: pulseAnim }} />
                    <Text style={{ color: skyText }} className="text-[11px] font-black">
                      {ummahPulse.activeCount === 1 ? '1 يذكر الآن' : `${ummahPulse.activeCount} يذكرون الآن`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Pressable onPress={() => setHubModal({ open: true, sec: 'ahwal' })} className="flex-row items-center gap-1.5">
                {weather.isRaining ? <CloudRain size={12} color={theme.sky} /> : null}
                <Text style={{ color: skySub }} className="text-[11px] font-bold">
                  {snapshot.hijriFormattedAr}{weather.temperatureC !== null ? ` • ${weather.temperatureC}°` : ''}
                </Text>
              </Pressable>
            </View>
            <TravelStatusBanner />
          </View>

          {/* منتصف السماء: الصلاة القادمة وعدّادها فقط دون أي بطاقات ثقيلة */}
          <View className="items-center px-6" pointerEvents="none">
            <Text style={{ color: skyText }} className="text-4xl font-black text-center">{snapshot.nextPrayerNameAr}</Text>
            <Text style={{ color: theme.gold }} className="text-sm font-black mt-1">{snapshot.nextPrayerCountdownAr}</Text>
            {whisper ? (
              <Text style={{ color: skyText }} className="text-xs font-bold mt-2 text-center">{whisper}</Text>
            ) : null}
          </View>

          {/* أسفل الشاشة: فلتر الدوائر + صف الدوائر الذكية + شريط الوصول السريع */}
          <View className="pb-3 gap-2.5" pointerEvents="box-none">
            <View className="px-4 flex-row-reverse items-center justify-between">
              <View className="flex-row-reverse items-center gap-2">
                <Pressable
                  onPress={() => switchFilter('pending')}
                  style={{
                    backgroundColor: circleFilter === 'pending'
                      ? 'rgba(212,175,55,0.26)'
                      : theme.isDark ? 'rgba(13,26,23,0.52)' : 'rgba(255,255,255,0.55)',
                    borderColor: circleFilter === 'pending' ? theme.gold : 'rgba(212,175,55,0.28)',
                  }}
                  className="rounded-full border px-3.5 py-1"
                >
                  <Text style={{ color: circleFilter === 'pending' ? theme.gold : skyText }} className="text-xs font-black">
                    الكل ({pendingCount})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchFilter('done')}
                  style={{
                    backgroundColor: circleFilter === 'done'
                      ? 'rgba(46,229,157,0.22)'
                      : theme.isDark ? 'rgba(13,26,23,0.52)' : 'rgba(255,255,255,0.55)',
                    borderColor: circleFilter === 'done' ? '#2EE59D' : 'rgba(46,229,157,0.32)',
                  }}
                  className="rounded-full border px-3.5 py-1"
                >
                  <Text style={{ color: circleFilter === 'done' ? '#2EE59D' : skyText }} className="text-xs font-black">
                    ✓ تم ({doneCount})
                  </Text>
                </Pressable>
              </View>

              {snapshot.prohibitedPrayerWindow ? (
                <Pressable
                  onPress={() => showToast(snapshot.prohibitedPrayerWindow?.guidanceAr ?? '')}
                  style={{ backgroundColor: 'rgba(212,175,55,0.14)', borderColor: 'rgba(212,175,55,0.38)' }}
                  className="rounded-full border px-2.5 py-1"
                >
                  <Text style={{ color: theme.gold }} className="text-[10px] font-black">تنبيه وقت نهي</Text>
                </Pressable>
              ) : null}
            </View>

            {displayedCircles.length === 0 ? (
              <View className="items-center justify-center py-4 px-5">
                <Pressable
                  onPress={() => switchFilter(circleFilter === 'pending' ? 'done' : 'pending')}
                  style={{
                    backgroundColor: theme.isDark ? 'rgba(13,26,23,0.56)' : 'rgba(255,255,255,0.68)',
                    borderColor: 'rgba(212,175,55,0.35)',
                  }}
                  className="rounded-full border px-4 py-2"
                >
                  <Text style={{ color: skyText }} className="text-xs font-bold text-center">
                    {circleFilter === 'pending'
                      ? 'أتممت عبادات هذا الوقت ما شاء الله ✨ (اضغط لعرض المنجز)'
                      : 'لا توجد دوائر منجزة بعد في هذا اليوم — ابدأ من تبويب «الكل»'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 14, alignItems: 'flex-start' }}
              >
                {displayedCircles.map((item) => (
                  <AnimatedSmartCircle
                    key={item.id}
                    item={item}
                    isExiting={Boolean(leavingIds[item.id])}
                    tickMs={tickMs}
                    theme={theme}
                    skyText={skyText}
                    reduceMotion={reduceMotion}
                    onPress={() => {
                      setShowWhyAndHow(false);
                      setSelectedCircleId(item.id);
                    }}
                  />
                ))}
              </ScrollView>
            )}

            {/* شريط وصول سريع نحيف للوحدات المساندة */}
            <View className="px-4 pt-1 flex-row-reverse items-center justify-between gap-2">
              <Pressable
                onPress={() => setAdhkarOpen(true)}
                style={{
                  backgroundColor: theme.isDark ? 'rgba(13,26,23,0.62)' : 'rgba(255,255,255,0.72)',
                  borderColor: 'rgba(212,175,55,0.3)',
                }}
                className="flex-1 rounded-full border py-2 items-center"
              >
                <Text style={{ color: skyText }} className="text-[11px] font-black">
                  الأذكار {adhkarDone}/{periodAdhkar.length}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setWirdModalOpen(true)}
                style={{
                  backgroundColor: theme.isDark ? 'rgba(13,26,23,0.62)' : 'rgba(255,255,255,0.72)',
                  borderColor: 'rgba(212,175,55,0.3)',
                }}
                className="flex-1 rounded-full border py-2 items-center"
              >
                <Text style={{ color: skyText }} className="text-[11px] font-black">
                  {wirdSummary?.isCompletedToday ? 'الورد ✓' : 'ورد القرآن'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setHubModal({ open: true, sec: 'hub' })}
                style={{
                  backgroundColor: theme.isDark ? 'rgba(13,26,23,0.62)' : 'rgba(255,255,255,0.72)',
                  borderColor: 'rgba(212,175,55,0.3)',
                }}
                className="flex-1 rounded-full border py-2 items-center"
              >
                <Text style={{ color: skyText }} className="text-[11px] font-black">السجل</Text>
              </Pressable>

              <Pressable
                onPress={() => setHubModal({ open: true, sec: 'emergency' })}
                style={{
                  backgroundColor: theme.isDark ? 'rgba(13,26,23,0.62)' : 'rgba(255,255,255,0.72)',
                  borderColor: 'rgba(212,175,55,0.3)',
                }}
                className="flex-1 rounded-full border py-2 items-center"
              >
                <Text style={{ color: skyText }} className="text-[11px] font-black">استعاذة</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>

        {/* النافذة المنبثقة النظيفة للدائرة */}
        <Modal
          visible={Boolean(selectedCircle)}
          transparent
          animationType="fade"
          onRequestClose={() => {
            setSelectedCircleId(null);
            setShowWhyAndHow(false);
          }}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' }}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => {
                setSelectedCircleId(null);
                setShowWhyAndHow(false);
              }}
            />

            {selectedCircle ? (
              <View
                style={{
                  backgroundColor: sheetBg,
                  borderTopLeftRadius: 28,
                  borderTopRightRadius: 28,
                  borderTopWidth: 1,
                  borderColor: sheetBorder,
                  maxHeight: '84%',
                  paddingTop: 10,
                  paddingHorizontal: 20,
                  paddingBottom: 26,
                }}
              >
                <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: sheetBorder, marginBottom: 12 }} />

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 6 }}>
                  {selectedCircle.kind === 'window' ? (
                    <>
                      {/* رأس البطاقة */}
                      <View className="flex-row-reverse items-start justify-between gap-3">
                        <View className="flex-1 gap-1">
                          <View className="flex-row-reverse items-center gap-2 flex-wrap">
                            <View
                              style={{
                                backgroundColor: 'rgba(212,175,55,0.14)',
                                borderColor: getAccentHex(selectedCircle.win.accentTone, theme),
                              }}
                              className="rounded-full border px-2.5 py-0.5"
                            >
                              <Text style={{ color: getAccentHex(selectedCircle.win.accentTone, theme) }} className="text-[11px] font-black">
                                {formatTaskCountdownAr(selectedCircle.win.expiresAtMs, tickMs) ?? selectedCircle.win.timeRangeLabel}
                              </Text>
                            </View>
                            <Text style={{ color: sheetSub }} className="text-[11px] font-bold">
                              {selectedCircle.win.timeRangeLabel}
                            </Text>
                          </View>

                          <Text style={{ color: sheetText }} className="text-lg font-black text-right mt-1">
                            {selectedCircle.win.titleAr}
                          </Text>
                          <Text style={{ color: sheetSub }} className="text-xs font-semibold text-right leading-5">
                            {selectedCircle.win.subtitleAr}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => {
                            setSelectedCircleId(null);
                            setShowWhyAndHow(false);
                          }}
                          style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                          className="w-9 h-9 rounded-full border items-center justify-center"
                        >
                          <X size={16} color={sheetText} />
                        </Pressable>
                      </View>

                      {selectedCircle.win.timeWindowHintAr ? (
                        <View className="flex-row-reverse items-center gap-1.5 px-1">
                          <Clock size={13} color={theme.gold} />
                          <Text style={{ color: sheetSub }} className="flex-1 text-[11px] font-bold text-right leading-4">
                            {selectedCircle.win.timeWindowHintAr}
                          </Text>
                        </View>
                      ) : null}

                      {/* صندوق الآية / الذكر بخط المصحف */}
                      <View
                        style={{
                          backgroundColor: sheetBoxBg,
                          borderColor: sheetBorder,
                          borderRadius: 18,
                          borderWidth: 1,
                          paddingHorizontal: 16,
                          paddingVertical: 14,
                        }}
                      >
                        <Text
                          style={{
                            color: sheetText,
                            fontFamily: 'UthmanicHafs',
                            fontSize: 21,
                            lineHeight: 38,
                            textAlign: 'right',
                            writingDirection: 'rtl',
                          }}
                        >
                          {selectedCircle.win.hadithText}
                        </Text>
                      </View>

                      {/* قسم «لماذا وكيف؟» القابل للطي بدون تكديس */}
                      {showWhyAndHow ? (
                        <View
                          style={{
                            backgroundColor: 'rgba(212,175,55,0.09)',
                            borderColor: 'rgba(212,175,55,0.36)',
                            borderRadius: 16,
                            borderWidth: 1,
                            paddingHorizontal: 14,
                            paddingVertical: 12,
                          }}
                        >
                          <Text style={{ color: theme.gold }} className="text-xs font-black text-right mb-1">
                            لماذا شُرعت؟ وببساطة وش تسوي اليوم:
                          </Text>
                          <Text style={{ color: sheetText }} className="text-xs font-semibold text-right leading-6">
                            {selectedCircle.win.whyAndHowAr || selectedCircle.win.subtitleAr}
                          </Text>
                        </View>
                      ) : null}

                      {/* شريط الأزرار السفلي: «لماذا وكيف؟» بجانب «الدليل» + إجراء الإنجاز */}
                      <View className="gap-2.5 pt-1">
                        <View className="flex-row-reverse items-center gap-2">
                          <Pressable
                            onPress={() => {
                              if (!reduceMotion) {
                                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                              }
                              setShowWhyAndHow((v) => !v);
                            }}
                            style={{
                              backgroundColor: showWhyAndHow ? 'rgba(212,175,55,0.22)' : sheetBoxBg,
                              borderColor: showWhyAndHow ? theme.gold : sheetBorder,
                            }}
                            className="flex-1 flex-row-reverse items-center justify-center gap-1.5 rounded-2xl border py-2.5 px-3"
                          >
                            <HelpCircle size={15} color={showWhyAndHow ? theme.gold : sheetText} />
                            <Text style={{ color: showWhyAndHow ? theme.gold : sheetText }} className="text-xs font-black">
                              لماذا وكيف؟
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => {
                              const w = selectedCircle.win;
                              setEvidencePayload({
                                titleAr: w.titleAr,
                                authenticText: w.hadithText,
                                whyEvidenceAr: w.whyAndHowAr || w.subtitleAr,
                                sourceCitation: w.sourceCitation,
                                grade: w.grade,
                                disputeNote: w.disputeNote,
                              });
                            }}
                            style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                            className="flex-1 flex-row-reverse items-center justify-center gap-1.5 rounded-2xl border py-2.5 px-3"
                          >
                            <FileText size={15} color={sheetText} />
                            <Text style={{ color: sheetText }} className="text-xs font-black">
                              الدليل
                            </Text>
                          </Pressable>

                          {selectedCircle.win.actionLabelAr ? (
                            <Pressable
                              onPress={() => handleActionRoute(selectedCircle.win)}
                              style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                              className="flex-row-reverse items-center justify-center rounded-2xl border py-2.5 px-3.5"
                            >
                              <Text style={{ color: theme.gold }} className="text-xs font-black">
                                {selectedCircle.win.actionLabelAr}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>

                        {selectedCircle.isDone ? (
                          <Pressable
                            onPress={() => undoCircleWindow(selectedCircle.id, selectedCircle.win.titleAr)}
                            style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                            className="flex-row-reverse items-center justify-center gap-2 rounded-2xl border py-3.5"
                          >
                            <RotateCcw size={16} color={sheetText} />
                            <Text style={{ color: sheetText }} className="text-sm font-black">
                              التراجع عن الإنجاز وإعادتها للكل
                            </Text>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => completeCircleWindow(selectedCircle.id, selectedCircle.win.titleAr)}
                            style={{ backgroundColor: getAccentHex(selectedCircle.win.accentTone, theme) }}
                            className="flex-row-reverse items-center justify-center gap-2 rounded-2xl py-3.5"
                          >
                            <Check size={17} color="#0B1614" strokeWidth={3} />
                            <Text style={{ color: '#0B1614' }} className="text-sm font-black">
                              تم الإنجاز بحمد الله
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </>
                  ) : selectedCircle.kind === 'prayer' ? (
                    <>
                      <View className="flex-row-reverse items-start justify-between gap-3">
                        <View className="flex-1 gap-1">
                          <View
                            style={{ backgroundColor: 'rgba(46,229,157,0.16)', borderColor: '#2EE59D', alignSelf: 'flex-end' }}
                            className="rounded-full border px-2.5 py-0.5"
                          >
                            <Text style={{ color: '#2EE59D' }} className="text-[11px] font-black">
                              {formatTaskCountdownAr(selectedCircle.expiresAtMs, tickMs) ?? 'الآن'}
                            </Text>
                          </View>
                          <Text style={{ color: sheetText }} className="text-lg font-black text-right mt-1">
                            {selectedCircle.titleAr}
                          </Text>
                          <Text style={{ color: sheetSub }} className="text-xs font-semibold text-right">
                            {selectedCircle.subtitleAr}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            setSelectedCircleId(null);
                            setShowWhyAndHow(false);
                          }}
                          style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                          className="w-9 h-9 rounded-full border items-center justify-center"
                        >
                          <X size={16} color={sheetText} />
                        </Pressable>
                      </View>

                      <View
                        style={{
                          backgroundColor: sheetBoxBg,
                          borderColor: sheetBorder,
                          borderRadius: 18,
                          borderWidth: 1,
                          paddingHorizontal: 16,
                          paddingVertical: 14,
                        }}
                      >
                        <Text
                          style={{
                            color: sheetText,
                            fontFamily: 'UthmanicHafs',
                            fontSize: 21,
                            lineHeight: 38,
                            textAlign: 'right',
                            writingDirection: 'rtl',
                          }}
                        >
                          {selectedCircle.hadithText}
                        </Text>
                      </View>

                      {showWhyAndHow ? (
                        <View
                          style={{
                            backgroundColor: 'rgba(46,229,157,0.08)',
                            borderColor: 'rgba(46,229,157,0.34)',
                            borderRadius: 16,
                            borderWidth: 1,
                            paddingHorizontal: 14,
                            paddingVertical: 12,
                          }}
                        >
                          <Text style={{ color: '#2EE59D' }} className="text-xs font-black text-right mb-1">
                            لماذا وكيف:
                          </Text>
                          <Text style={{ color: sheetText }} className="text-xs font-semibold text-right leading-6">
                            {selectedCircle.whyAndHowAr}
                          </Text>
                        </View>
                      ) : null}

                      <View className="gap-2.5 pt-1">
                        <View className="flex-row-reverse items-center gap-2">
                          <Pressable
                            onPress={() => {
                              if (!reduceMotion) {
                                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                              }
                              setShowWhyAndHow((v) => !v);
                            }}
                            style={{
                              backgroundColor: showWhyAndHow ? 'rgba(212,175,55,0.22)' : sheetBoxBg,
                              borderColor: showWhyAndHow ? theme.gold : sheetBorder,
                            }}
                            className="flex-1 flex-row-reverse items-center justify-center gap-1.5 rounded-2xl border py-2.5"
                          >
                            <HelpCircle size={15} color={showWhyAndHow ? theme.gold : sheetText} />
                            <Text style={{ color: showWhyAndHow ? theme.gold : sheetText }} className="text-xs font-black">
                              لماذا وكيف؟
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => setEvidencePayload(selectedCircle.evidence)}
                            style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                            className="flex-1 flex-row-reverse items-center justify-center gap-1.5 rounded-2xl border py-2.5"
                          >
                            <FileText size={15} color={sheetText} />
                            <Text style={{ color: sheetText }} className="text-xs font-black">
                              الدليل
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => {
                              const dk = selectedCircle.prayerDateKey;
                              const pk = selectedCircle.prayer;
                              setSelectedCircleId(null);
                              setShowWhyAndHow(false);
                              triggerSmoothExit('prayer_prompt');
                              savePromptAnswerSync(dk, pk, 'later');
                              dismissPrayerPrompt(dk, pk);
                              setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1)));
                            }}
                            style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                            className="flex-row-reverse items-center justify-center rounded-2xl border py-2.5 px-3.5"
                          >
                            <Text style={{ color: sheetSub }} className="text-xs font-black">لاحقاً</Text>
                          </Pressable>
                        </View>

                        <Pressable
                          onPress={() => {
                            const dk = selectedCircle.prayerDateKey;
                            const pk = selectedCircle.prayer;
                            setSelectedCircleId(null);
                            setShowWhyAndHow(false);
                            triggerSmoothExit('prayer_prompt');
                            savePrayerLogSync(dk, pk, true, true);
                            savePromptAnswerSync(dk, pk, 'yes');
                            const res = markPrayerLogged(dk, pk, true, true);
                            setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1)));
                            showToast(`تقبّل الله ${PRAYER_LABELS_AR[pk]} في وقتها • 🔥 ${res.currentStreakDays} يوم`);
                          }}
                          style={{ backgroundColor: '#2EE59D' }}
                          className="flex-row-reverse items-center justify-center gap-2 rounded-2xl py-3.5"
                        >
                          <Check size={17} color="#0B1614" strokeWidth={3} />
                          <Text style={{ color: '#0B1614' }} className="text-sm font-black">
                            نعم، صليتها في وقتها
                          </Text>
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    <>
                      <View className="flex-row-reverse items-start justify-between gap-3">
                        <View className="flex-1 gap-1">
                          <Text style={{ color: sheetText }} className="text-lg font-black text-right">
                            صلوات فائتة بانتظار القضاء ({selectedCircle.entries.length})
                          </Text>
                          <Text style={{ color: sheetSub }} className="text-xs font-semibold text-right">
                            تُقضى مرتبةً متى تذكّرها المسلم مع الاطمئنان
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => setSelectedCircleId(null)}
                          style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                          className="w-9 h-9 rounded-full border items-center justify-center"
                        >
                          <X size={16} color={sheetText} />
                        </Pressable>
                      </View>

                      <View className="gap-2">
                        {selectedCircle.entries.slice(0, 5).map((entry, idx) => (
                          <View
                            key={`${entry.dateKey}_${entry.prayer}_${entry.manualId ?? idx}`}
                            style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                            className="flex-row-reverse items-center justify-between rounded-2xl border px-3.5 py-2.5"
                          >
                            <View>
                              <Text style={{ color: sheetText }} className="text-sm font-black text-right">
                                صلاة {PRAYER_LABELS_AR[entry.prayer]}
                              </Text>
                              <Text style={{ color: sheetSub }} className="text-[11px] font-semibold text-right">
                                {entry.dateKey}
                              </Text>
                            </View>
                            <Pressable
                              onPress={() => {
                                if (selectedCircle.entries.length <= 1) {
                                  setSelectedCircleId(null);
                                  triggerSmoothExit('pending_qada');
                                }
                                if (entry.kind === 'manual' && entry.manualId) {
                                  completeManualQadaItem(entry.manualId);
                                  showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} ✓`);
                                } else {
                                  const r = markPrayerQadaCompleted(entry.dateKey, entry.prayer);
                                  showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} • المقضية: ${r.totalQadaDoneCount}`);
                                }
                              }}
                              style={{ backgroundColor: theme.gold }}
                              className="rounded-xl px-3 py-1.5"
                            >
                              <Text style={{ color: '#0B1614' }} className="text-xs font-black">تم القضاء ✓</Text>
                            </Pressable>
                          </View>
                        ))}
                      </View>

                      <Pressable
                        onPress={() => {
                          setSelectedCircleId(null);
                          setHubModal({ open: true, sec: 'streak' });
                        }}
                        style={{ backgroundColor: sheetBoxBg, borderColor: sheetBorder }}
                        className="rounded-2xl border py-3 items-center"
                      >
                        <Text style={{ color: theme.gold }} className="text-xs font-black">
                          فتح سجل الصلوات والقضاء الكامل
                        </Text>
                      </Pressable>
                    </>
                  )}
                </ScrollView>
              </View>
            ) : null}
          </View>
        </Modal>

        <CitySelectorModal
          visible={cityOpen}
          selectedCityId={selectedCityId}
          onSelectCity={(id) => {
            setSelectedCityId(id);
            useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null });
            setCityOpen(false);
          }}
          onClose={() => setCityOpen(false)}
        />
        <LiveAdhkarReaderModal
          visible={adhkarOpen}
          period={currentPeriod}
          theme={theme}
          onClose={() => setAdhkarOpen(false)}
          onShowEvidence={setEvidencePayload}
        />
        <ProactiveWirdModal
          visible={wirdModalOpen}
          theme={theme}
          summary={wirdSummary}
          nextSuggestedAr={evaluation.activeStation?.spec.titleAr ?? 'أذكار اللحظة'}
          onClose={() => setWirdModalOpen(false)}
          onOpenPicker={() => setWirdPickerOpen(true)}
          onCompleteWird={() => { void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {}); }}
        />
        <QuickWirdPickerModal
          visible={wirdPickerOpen}
          currentPages={wirdSummary?.dailyPages ?? 4}
          onUpdated={setWirdSummary}
          onClose={() => setWirdPickerOpen(false)}
        />
        <NafsiMasterHubModal
          visible={hubModal.open}
          initialSection={hubModal.sec}
          theme={theme}
          snapshot={snapshot}
          onClose={() => setHubModal((m) => ({ ...m, open: false }))}
        />
        <EvidenceModal
          visible={Boolean(evidencePayload)}
          payload={evidencePayload}
          onClose={() => setEvidencePayload(null)}
        />
      </View>
    </ErrorBoundary>
  );
}