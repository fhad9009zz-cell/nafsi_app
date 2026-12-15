import { useFocusEffect } from 'expo-router';
import { CloudRain, MapPin } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiLiquidStageUI, type LivePopupSpec } from '@/components/nafsi/NafsiLiquidStageUI';
import { NafsiMasterHubModal } from '@/components/nafsi/NafsiMasterHubModal';
import { LiveAdhkarReaderModal, ProactiveWirdModal } from '@/components/nafsi/NafsiPopupsAndHub';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { TravelStatusBanner } from '@/components/nafsi/TravelStatusBanner';
import { CONTEXTUAL_DAILY_ADHKAR, PROPHETIC_12_STATIONS } from '@/components/nafsi/propheticDayData';
import { readPrayerUiSnapshotSync, saveDismissedWindowSync, savePrayerLogSync, savePromptAnswerSync } from '@/lib/prayerPromptDb';
import { evaluatePropheticStations, stationIdToPrayerKey } from '@/components/nafsi/propheticDayEval';
import { useNafsiWeather } from '@/components/nafsi/useNafsiWeather';
import { NafsiSerenityStage, type SceneInteractionTarget } from '@/components/stage/NafsiSerenityStage';
import { useNafsiTheme } from '@/constants/theme';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import { getCityPresetById } from '@/data/cities';
import { getOrCreateDeviceId } from '@/lib/device';
import { evaluateProactiveContext } from '@/lib/proactiveEngine';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { formatGregorianDateKey, getTaskCompletionPraiseAr } from '@/lib/propheticTimeEngine';
import { completeTodayWirdManuallyAsync, getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useFastingStore } from '@/store/useFastingStore';
import { computeEnvironmentEvolution, useNafsiStore } from '@/store/useNafsiStore';
import { computePendingQadaPrayers, FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, shiftPrayerDateKey, usePrayerStreakStore, type DailyPrayerKey, type PendingQadaEntry } from '@/store/usePrayerStreakStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { DhikrPeriod } from '@/types/adhkar';
import type { PropheticWindowId } from '@/types/phase2';

const EMPTY_IDS: PropheticWindowId[] = [];

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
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
  const [storesHydrated, setStoresHydrated] = useState(() => usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated());
  const [syncSnap, setSyncSnap] = useState(() => { const d = formatGregorianDateKey(new Date()); const [y, m, day] = d.split('-').map(Number); const yd = formatGregorianDateKey(new Date(y, m - 1, day - 1)); return readPrayerUiSnapshotSync(d, yd); });
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);

  const [tickMs, setTickMs] = useState(() => Date.now());
  const [cityOpen, setCityOpen] = useState(false);
  const [adhkarOpen, setAdhkarOpen] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const [hubModal, setHubModal] = useState<{ open: boolean; sec: 'hub' | 'streak' | 'ahwal' | 'emergency' }>({ open: false, sec: 'hub' });
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [pulseDeviceId, setPulseDeviceId] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    void getOrCreateDeviceId().then((id) => {
      if (active) setPulseDeviceId(id);
    }).catch(() => {});
    return () => { active = false; };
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

  const proactive = useMemo(() => evaluateProactiveContext(new Date(tickMs)), [tickMs, selectedCityId, hijriDayOffset, isExcuseMode, locationMode, customLat, customLon]);
  const snapshot = proactive.daySnapshot;
  const dateKey = snapshot.gregorianDateKey;
  const completedWindows = useNafsiStore((s) => s.completedWindowsByDate[dateKey]) ?? EMPTY_IDS;
  const sunanRaw = useNafsiStore((s) => s.completedSunanByDate[dateKey]);
  const fajrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.fajr));
  const dhuhrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.dhuhr));
  const asrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.asr));
  const maghribDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.maghrib));
  const ishaDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.isha));
  const prayerDoneMap: Record<DailyPrayerKey, boolean> = useMemo(() => ({ fajr: fajrDone, dhuhr: dhuhrDone, asr: asrDone, maghrib: maghribDone, isha: ishaDone }), [fajrDone, dhuhrDone, asrDone, maghribDone, ishaDone]);

  const cityPreset = getCityPresetById(selectedCityId);
  const lat = locationMode === 'auto_once' && customLat !== null ? customLat : cityPreset.latitude;
  const lon = locationMode === 'auto_once' && customLon !== null ? customLon : cityPreset.longitude;
  const cityLabel = locationMode === 'auto_once' && customLabel ? customLabel : cityPreset.nameAr;
  const weather = useNafsiWeather(lat, lon);

  const refreshAll = useCallback(() => { const now = new Date(); setTickMs(now.getTime()); const d = formatGregorianDateKey(now); if (usePrayerStreakStore.persist.hasHydrated() && !usePrayerStreakStore.getState().trackingStartDateKey) { const ptNow = evaluateProactiveContext(now).daySnapshot.prayerTimes; usePrayerStreakStore.getState().ensureTrackingStarted(d, now.getTime(), { fajr: ptNow.sunrise.getTime(), dhuhr: ptNow.asr.getTime(), asr: ptNow.maghrib.getTime(), maghrib: ptNow.isha.getTime(), isha: ptNow.fajr.getTime() + 86_400_000 }); } setSyncSnap(readPrayerUiSnapshotSync(d, shiftPrayerDateKey(d, -1))); void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { refreshAll(); }, [refreshAll]));
  useEffect(() => {
    const syncCheck = () => { if (usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated()) setStoresHydrated(true); };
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
    snapshot, completedStationIds: completedIds, wirdDoneToday: Boolean(wirdSummary?.isCompletedToday),
    rawatibCountToday: 0, prayersLogged: prayerDoneMap, isExcuseMode, now: new Date(tickMs),
    trackingStartDateKey: syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey,
    trackingStartAtMs: syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs,
  }), [snapshot, completedIds, wirdSummary?.isCompletedToday, prayerDoneMap, isExcuseMode, tickMs, syncSnap.installMeta, trackingStartDateKey, trackingStartAtMs]);

  const dayProgressRatio = useMemo(() => {
    const pt = snapshot.prayerTimes;
    if (!snapshot.isNightSleepTime) return Math.max(0.05, Math.min(0.95, (tickMs - pt.sunrise.getTime()) / Math.max(1, pt.maghrib.getTime() - pt.sunrise.getTime())));
    const s = tickMs < pt.fajr.getTime() ? pt.maghrib.getTime() - 86_400_000 : pt.maghrib.getTime();
    const e = tickMs < pt.fajr.getTime() ? pt.sunrise.getTime() : pt.sunrise.getTime() + 86_400_000;
    return Math.max(0.06, Math.min(0.94, (tickMs - s) / Math.max(1, e - s)));
  }, [snapshot, tickMs]);

  const evo = useMemo(() => computeEnvironmentEvolution({
    completedWindowsCount: evaluation.completedStations.length, completedSunanCount: sunanRaw?.length ?? 0, shareGoodCount, muhasabahCount,
  }), [evaluation.completedStations.length, sunanRaw?.length, shareGoodCount, muhasabahCount]);

  const pt = snapshot.prayerTimes;
  const prayerEndTimesMs: Record<DailyPrayerKey, number> = useMemo(() => ({
    fajr: pt.sunrise.getTime(), dhuhr: pt.asr.getTime(), asr: pt.maghrib.getTime(), maghrib: pt.isha.getTime(), isha: pt.fajr.getTime() + 86_400_000,
  }), [pt.sunrise.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(), pt.fajr.getTime()]);
  useEffect(() => {
    if (!storesHydrated) return;
    ensureTrackingStarted(dateKey, tickMs, prayerEndTimesMs);
    const snap = readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1));
    setSyncSnap(snap);
    for (const [dk, pMap] of Object.entries(snap.logsByDate)) {
      for (const [pk, val] of Object.entries(pMap)) if (val?.logged && !usePrayerStreakStore.getState().logsByDate[dk]?.prayers?.[pk as DailyPrayerKey]) markPrayerLogged(dk, pk as DailyPrayerKey, true, val.onTime);
    }
    for (const [dk, aMap] of Object.entries(snap.answersByDate)) {
      for (const [pk, st] of Object.entries(aMap)) if (st === 'later' && !usePrayerStreakStore.getState().answeredPromptsByDate[dk]?.[pk as DailyPrayerKey]) dismissPrayerPrompt(dk, pk as DailyPrayerKey);
    }
    for (const winId of Object.keys(snap.dismissedWindowsByDate[dateKey] ?? {})) {
      if (!(useNafsiStore.getState().completedWindowsByDate[dateKey] ?? []).includes(winId as PropheticWindowId)) toggleWindowCompletion(dateKey, winId as PropheticWindowId, 'إنجاز محفوظ');
    }
  }, [storesHydrated, dateKey, ensureTrackingStarted]);

  const effStartKey = syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey;
  const effStartAt = syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs;
  const effPreSkip = syncSnap.installMeta?.preInstallSkipped ?? preInstallSkippedPrayers;
  const isDoneOrSq = (dk: string, k: DailyPrayerKey) => Boolean((dk === dateKey ? prayerDoneMap[k] : logsByDate[dk]?.prayers?.[k]) || syncSnap.logsByDate[dk]?.[k]?.logged);
  const isAnsOrSq = (dk: string, k: DailyPrayerKey) => Boolean(answeredPromptsByDate[dk]?.[k] || syncSnap.answersByDate[dk]?.[k]);

  const activePrayerPrompt = useMemo<{ dateKey: string; prayer: DailyPrayerKey } | null>(() => {
    if (!storesHydrated || isExcuseMode || excuseDates[dateKey]) return null;
    if (tickMs < pt.fajr.getTime()) {
      const yKey = shiftPrayerDateKey(dateKey, -1);
      if (effStartKey && yKey >= effStartKey && !(yKey === effStartKey && effPreSkip?.isha) && !excuseDates[yKey] && !isDoneOrSq(yKey, 'isha') && !isAnsOrSq(yKey, 'isha')) return { dateKey: yKey, prayer: 'isha' };
      return null;
    }
    const startMap: Record<DailyPrayerKey, number> = { fajr: pt.fajr.getTime(), dhuhr: pt.dhuhr.getTime(), asr: pt.asr.getTime(), maghrib: pt.maghrib.getTime(), isha: pt.isha.getTime() };
    for (let i = FIVE_PRAYER_KEYS.length - 1; i >= 0; i--) {
      const k = FIVE_PRAYER_KEYS[i];
      if (tickMs >= startMap[k] && tickMs < prayerEndTimesMs[k] && !isDoneOrSq(dateKey, k) && !isAnsOrSq(dateKey, k)) return { dateKey, prayer: k };
    }
    return null;
  }, [storesHydrated, isExcuseMode, excuseDates, dateKey, tickMs, pt.fajr.getTime(), pt.dhuhr.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(), prayerEndTimesMs, prayerDoneMap, logsByDate, answeredPromptsByDate, syncSnap, effStartKey, effPreSkip]);

  const pendingQada = useMemo(() => !storesHydrated ? [] : computePendingQadaPrayers({
    logsByDate, excuseDates, trackingStartDateKey: effStartKey, trackingStartAtMs: effStartAt, preInstallSkippedPrayers: effPreSkip, manualQadaQueue, todayKey: dateKey, prayerEndTimesMs, nowMs: tickMs, isExcuseMode, todayFajrMs: pt.fajr.getTime(),
  }), [storesHydrated, logsByDate, excuseDates, effStartKey, effStartAt, effPreSkip, manualQadaQueue, dateKey, prayerEndTimesMs, tickMs, isExcuseMode, pt.fajr.getTime()]);

  const currentPeriod: DhikrPeriod = useMemo(() => {
    const pt = snapshot.prayerTimes;
    if (tickMs >= pt.isha.getTime() || tickMs < pt.fajr.getTime()) return 'SLEEP';
    if (tickMs < pt.sunrise.getTime() + 35 * 60_000) return 'WAKEUP';
    if (tickMs < pt.dhuhr.getTime()) return 'MORNING';
    if (tickMs >= pt.asr.getTime()) return 'EVENING';
    return 'POST_PRAYER';
  }, [snapshot.prayerTimes, tickMs]);

  const periodAdhkar = useMemo(() => {
    const all = buildEncyclopediaSeedBundle().adhkarList;
    const list = all.filter((d) => d.period === currentPeriod);
    return list.length > 0 ? list : all.filter((d) => d.period === 'MORNING');
  }, [currentPeriod]);
  const adhkarDone = periodAdhkar.filter((d) => (dailyDhikrCounts[d.id] ?? 0) >= d.repeatCount).length;

  const showToast = (msg: string) => { setWhisper(msg); setTimeout(() => setWhisper((c) => (c === msg ? null : c)), 2800); };
  const markWindow = (id: string, label: string) => {
    const k = (`st_${id}`) as PropheticWindowId;
    saveDismissedWindowSync(dateKey, k);
    setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1)));
    if (!completedWindows.includes(k)) toggleWindowCompletion(dateKey, k, label);
    showToast(getTaskCompletionPraiseAr(label, completedWindows.length));
  };

  const isWinDone = (id: string) => completedWindows.includes(('st_' + id) as PropheticWindowId) || Boolean(syncSnap.dismissedWindowsByDate[dateKey]?.['st_' + id]);
  const livePopup: LivePopupSpec | null = useMemo(() => {
    if (!storesHydrated) return null;
    const pt = snapshot.prayerTimes;
    if (weather.isRaining && !isWinDone('rain')) {
      return { id: 'rain', badgeAr: 'رحمة نازلة • وقت إجابة', titleAr: 'ينزل المطر الآن', bodyAr: 'قل: «اللَّهُمَّ صَيِّباً نَافِعاً» — واغتنم الدعاء تحت المطر.', accent: theme.sky, evidence: { titleAr: 'دعاء المطر', authenticText: '«اللَّهُمَّ صَيِّباً نَافِعاً»', whyEvidenceAr: 'وقت إجابة ثابت.', sourceCitation: 'البخاري (1032) وأبو داود', grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_rain'), onComplete: () => markWindow('rain', 'دعاء المطر') };
    }
    if (evaluation.betweenAdhanIqamahAr && !isWinDone('iqamah')) {
      return { id: 'iqamah', badgeAr: 'نافذة استجابة ذهبية', titleAr: evaluation.betweenAdhanIqamahAr, bodyAr: 'الدعاء بين الأذان والإقامة لا يُرد — بادر بدعائك الآن.', accent: theme.gold, evidence: { titleAr: 'بين الأذان والإقامة', authenticText: '«الدعاء لا يُرد بين الأذان والإقامة»', whyEvidenceAr: 'ساعة إجابة بعد كل أذان.', sourceCitation: 'أبو داود (521) والترمذي', grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_iqamah'), onComplete: () => markWindow('iqamah', 'دعاء الإقامة') };
    }
    const lunchTime = tickMs >= pt.dhuhr.getTime() + 45 * 60_000 && tickMs <= pt.dhuhr.getTime() + 125 * 60_000;
    if (lunchTime && !isWinDone('lunch')) {
      const food = CONTEXTUAL_DAILY_ADHKAR[2];
      return { id: 'lunch', badgeAr: 'آداب الغداء واليوم', titleAr: food.titleAr, bodyAr: food.textAr, accent: theme.sage, evidence: { titleAr: food.titleAr, authenticText: food.textAr, whyEvidenceAr: 'تحويل العادة اليومية إلى عبادة.', sourceCitation: food.noteAr, grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_lunch'), onComplete: () => markWindow('lunch', food.titleAr) };
    }
    const nonFardActive = evaluation.stations.filter((s) => s.status === 'active' && !stationIdToPrayerKey(s.spec.id) && !isWinDone(s.spec.id));
    const act = nonFardActive.find((s) => s.spec.id !== 'quran_wird') ?? nonFardActive[0] ?? null;
    if (!act) return null;
    return {
      id: act.spec.id, badgeAr: 'ينبثق لوقتك الآن', titleAr: act.spec.titleAr, bodyAr: act.spec.actionAr,
      countdownAr: evaluation.activeEndsInAr, accent: theme.gold,
      evidence: { titleAr: act.spec.titleAr, authenticText: act.spec.evidenceTextAr, whyEvidenceAr: act.spec.whyAr, sourceCitation: act.spec.sourceCitationAr, grade: act.spec.grade, disputeNote: act.spec.disputeNoteAr, howToStepsAr: act.spec.howToStepsAr },
      onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_' + act.spec.id),
      onComplete: () => {
        if (act.spec.id === 'quran_wird') void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {});
        markWindow(act.spec.id, act.spec.titleAr);
      },
    };
  }, [storesHydrated, weather.isRaining, evaluation, completedWindows, syncSnap, tickMs, snapshot.prayerTimes, theme.sky, theme.gold, theme.sage, dateKey]);

  const skyText = theme.isDark || snapshot.isNightSleepTime || snapshot.atmospherePhase === 'fajr_dawn' || snapshot.atmospherePhase === 'maghrib_sunset' ? '#F6F2E6' : '#182422';
  const skySub = theme.isDark || snapshot.isNightSleepTime || snapshot.atmospherePhase === 'fajr_dawn' || snapshot.atmospherePhase === 'maghrib_sunset' ? 'rgba(246,242,230,0.72)' : 'rgba(24,36,34,0.72)';
  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={StyleSheet.absoluteFill}><NafsiSerenityStage phase={snapshot.atmospherePhase} evolutionLevel={evo.level} auraBoost={evo.auraBoost} transitiveStarsCount={evo.transitiveStarsCount} latitude={lat} isQuranPlaying={isQuranPlaying} isDuaWindow={Boolean(snapshot.answerWindow || weather.isRaining)} sunnahDone={evaluation.completedStations.length > 0} dayProgressRatio={dayProgressRatio} isRaining={weather.isRaining} onSceneTap={(_t?: SceneInteractionTarget, msg?: string) => { if (msg) showToast(msg); }} /></View>
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between' }} edges={['top', 'left', 'right']} pointerEvents="box-none">
          <View className="px-5 pt-2 gap-1.5" pointerEvents="box-none">
            <View className="flex-row-reverse items-center justify-between flex-wrap gap-y-1.5">
              <View className="flex-row-reverse items-center gap-2 flex-wrap">
                <Pressable onPress={() => setHubModal({ open: true, sec: 'streak' })} style={{ backgroundColor: 'rgba(212,175,55,0.18)', borderColor: theme.gold }} className="rounded-full border px-2.5 py-1"><Text style={{ color: theme.gold }} className="text-xs font-black">🔥 {currentStreak}</Text></Pressable>
                <Pressable onPress={() => setCityOpen(true)} className="flex-row-reverse items-center gap-1"><MapPin size={12} color={theme.gold} /><Text style={{ color: skyText }} className="text-xs font-black">{cityLabel}</Text></Pressable>
                {contributeUmmahPulse && ummahPulse.isLiveConnected ? (
                  <Pressable
                    onPress={() => showToast(`نبض الأمة الحي: ${ummahPulse.activeCount === 1 ? 'أنت في صحبة الذكر الآن — استمر' : `${ummahPulse.activeCount} يذكرون الله الآن في نفس اللحظة`}`)}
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
                <Text style={{ color: skySub }} className="text-[11px] font-bold">{snapshot.hijriFormattedAr}{weather.temperatureC !== null ? ` • ${weather.temperatureC}°` : ''}</Text>
              </Pressable>
            </View>
            <TravelStatusBanner />
          </View>

          <View className="items-center px-6" pointerEvents="none">
            <Text style={{ color: skyText }} className="text-4xl font-black text-center">{snapshot.nextPrayerNameAr}</Text>
            <Text style={{ color: theme.gold }} className="text-sm font-black mt-1">{snapshot.nextPrayerCountdownAr}</Text>
            {whisper ? <Text style={{ color: skyText }} className="text-xs font-bold mt-2 text-center">{whisper}</Text> : null}
          </View>

          <View className="px-4 pb-3" pointerEvents="box-none">
            <NafsiLiquidStageUI
              theme={theme} skyText={skyText} activePrayerPrompt={activePrayerPrompt} pendingQada={pendingQada}
              popup={livePopup} evaluation={evaluation} currentPeriod={currentPeriod}
              adhkarDone={adhkarDone} adhkarTotal={periodAdhkar.length} wirdSummary={wirdSummary}
              isNight={snapshot.isNightSleepTime}
              onCommitPrayerSync={(dk, k, kind) => { if (kind === 'yes') savePrayerLogSync(dk, k, true, true); savePromptAnswerSync(dk, k, kind); }}
              onCompletePrayer={(dk, k) => { const res = markPrayerLogged(dk, k, true, true); setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1))); showToast(`تقبّل الله ${PRAYER_LABELS_AR[k]} في وقتها • 🔥 ${res.currentStreakDays} يوم`); }}
              onDismissPrayer={(dk, k) => { dismissPrayerPrompt(dk, k); setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1))); }}
              onShowPrayerGuide={(k) => { const st = PROPHETIC_12_STATIONS.find((x) => x.id === k); if (st) setEvidencePayload({ titleAr: st.titleAr, authenticText: st.evidenceTextAr, whyEvidenceAr: st.whyAr, sourceCitation: st.sourceCitationAr, grade: st.grade, disputeNote: st.disputeNoteAr, howToStepsAr: st.howToStepsAr }); }}
              onCompleteQada={(entry: PendingQadaEntry) => {
                if (entry.kind === 'manual' && entry.manualId) { completeManualQadaItem(entry.manualId); showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} ✓`); }
                else { const r = markPrayerQadaCompleted(entry.dateKey, entry.prayer); showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} • المقضية: ${r.totalQadaDoneCount}`); }
              }}
              onOpenQadaHub={() => setHubModal({ open: true, sec: 'streak' })}
              onOpenAdhkar={() => setAdhkarOpen(true)} onOpenWird={() => setWirdModalOpen(true)}
              onOpenMasterHub={() => setHubModal({ open: true, sec: 'hub' })}
              onOpenEmergency={() => setHubModal({ open: true, sec: 'emergency' })}
              onShowEvidence={setEvidencePayload}
            />
          </View>
        </SafeAreaView>

        <CitySelectorModal visible={cityOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null }); setCityOpen(false); }} onClose={() => setCityOpen(false)} />
        <LiveAdhkarReaderModal visible={adhkarOpen} period={currentPeriod} theme={theme} onClose={() => setAdhkarOpen(false)} onShowEvidence={setEvidencePayload} />
        <ProactiveWirdModal visible={wirdModalOpen} theme={theme} summary={wirdSummary} nextSuggestedAr={evaluation.activeStation?.spec.titleAr ?? 'أذكار اللحظة'} onClose={() => setWirdModalOpen(false)} onOpenPicker={() => setWirdPickerOpen(true)} onCompleteWird={() => { void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {}); }} />
        <QuickWirdPickerModal visible={wirdPickerOpen} currentPages={wirdSummary?.dailyPages ?? 4} onUpdated={setWirdSummary} onClose={() => setWirdPickerOpen(false)} />
        <NafsiMasterHubModal visible={hubModal.open} initialSection={hubModal.sec} theme={theme} snapshot={snapshot} onClose={() => setHubModal((m) => ({ ...m, open: false }))} />
        <EvidenceModal visible={Boolean(evidencePayload)} payload={evidencePayload} onClose={() => setEvidencePayload(null)} />
      </View>
    </ErrorBoundary>
  );
}
