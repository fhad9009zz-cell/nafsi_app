import { AppState, Platform } from 'react-native';
import { consumeNativeCompletedTaskIdsAsync } from '@/modules/nafsi-adhan-alarm';
import type { PropheticWindowId } from '@/types/phase2';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import { computePropheticDaySnapshot, getDaysUntilRamadan } from '@/lib/propheticTimeEngine';
import { prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getSurahAyahs, getSurahMeta } from '@/lib/quranDb';
import { checkAndAutoCompleteWirdOnPageAsync, getWirdPlanStateAsync } from '@/lib/quranPlannerDb';
import { computeSeasonAtmosphere } from '@/lib/seasonAtmosphere';
import { evaluateTravelStatus } from '@/lib/travelFiqh';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';
import { useTravelStore } from '@/store/useTravelStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

export interface ProactiveFastPrepAlert {
  id: 'monday_fast_prep' | 'thursday_fast_prep' | 'white_days_prep' | 'ramadan_eve_prep';
  titleAr: string;
  detailAr: string;
}

export interface ProactiveContextSnapshot {
  evaluatedAtMs: number;
  daySnapshot: PropheticDaySnapshot;
  upcomingFastPrep: ProactiveFastPrepAlert | null;
  daysToRamadan: number;
  seasonLabelAr: string;
  nextTransitionAtMs: number;
}

export function evaluateProactiveContext(now: Date = new Date()): ProactiveContextSnapshot {
  const prefs = useAppPrefsStore.getState();
  const nafsi = useNafsiStore.getState();
  const fasting = useFastingStore.getState();
  const travel = useTravelStore.getState();
  const travelEval = evaluateTravelStatus(travel.lastDistanceKm, travel.stayIntent);

  const daySnapshot = computePropheticDaySnapshot(nafsi.selectedCityId, now, {
    customCoords: prefs.locationMode === 'auto_once' ? prefs.customCoords : null,
    calculationMethod: prefs.calculationMethod,
    asrJuristic: prefs.asrJuristic,
    highLatitudeRule: prefs.highLatitudeRule,
    manualMinuteOffsets: prefs.manualMinuteOffsets,
    hijriDayOffset: prefs.hijriDayOffset,
    isTraveler: travelEval.canShortenAndJoin,
    isExcuseMode: fasting.excuseModeActive,
  });

  const nowMs = now.getTime();
  const maghribMs = daySnapshot.prayerTimes.maghrib.getTime();
  const weekday = now.getDay();
  const hDay = daySnapshot.hijriDay;
  const hMonth = daySnapshot.hijriMonthIndex;
  const daysToRamadan = getDaysUntilRamadan(now, prefs.hijriDayOffset);

  let upcomingFastPrep: ProactiveFastPrepAlert | null = null;
  if (hMonth === 7 && hDay >= 29 && nowMs >= maghribMs) {
    upcomingFastPrep = {
      id: 'ramadan_eve_prep',
      titleAr: 'مقبلون على ليالي رمضان — راجع أحكام الصيام والنية',
      detailAr: 'تحرَّ رؤية الهلال وتفقّه في مفسدات الصيام وقيام الليل.',
    };
  } else if (nowMs >= maghribMs && (hDay === 12 || hDay === 13 || hDay === 14)) {
    upcomingFastPrep = {
      id: 'white_days_prep',
      titleAr: 'دخلت ليلة من الأيام البيض — تهيّأ لصيام الغد',
      detailAr: 'بيّت نية صيام غدٍ واستعن بالسحور في السحر.',
    };
  } else if (nowMs >= maghribMs && weekday === 0) {
    upcomingFastPrep = {
      id: 'monday_fast_prep',
      titleAr: 'ليلة الإثنين — استعد لصيام الغد والسحور',
      detailAr: 'تُعرض الأعمال الإثنين والخميس؛ يصح الجمع في التطوع دون الفرض.',
    };
  } else if (nowMs >= maghribMs && weekday === 3) {
    upcomingFastPrep = {
      id: 'thursday_fast_prep',
      titleAr: 'ليلة الخميس — استعد لصيام الغد والسحور',
      detailAr: 'سنة نبوية مباركة؛ يمكنك تبييت النية وتجهيز السحور.',
    };
  }

  const midnightMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 15).getTime();
  const nextTransitionAtMs = Math.min(daySnapshot.nextPrayerTime.getTime(), midnightMs);
  const lat = prefs.locationMode === 'auto_once' && prefs.customCoords ? prefs.customCoords.latitude : 24.71;
  const season = computeSeasonAtmosphere(lat, now, daySnapshot.atmospherePhase, prefs.hijriDayOffset);

  return {
    evaluatedAtMs: nowMs,
    daySnapshot,
    upcomingFastPrep,
    daysToRamadan,
    seasonLabelAr: season.occasion?.labelAr ?? season.seasonLabelAr,
    nextTransitionAtMs,
  };
}

let lastPrefetchKey = '';
export async function runPredictiveWirdPrefetchAsync(): Promise<void> {
  try {
    const q = useQuranStore.getState();
    const surah = q.lastSurah || 1;
    const ayah = q.lastAyah || 1;
    const meta = getSurahMeta(surah);
    const key = surah + ':' + ayah + ':' + q.reciterId;
    if (key === lastPrefetchKey) return;
    lastPrefetchKey = key;

    if (surah < 114 && meta.ayahCount - ayah <= 3) {
      void getSurahAyahs(surah + 1).catch(() => {});
      const plan = await getWirdPlanStateAsync().catch(() => null);
      const isPlayingNow = useQuranAudioStore.getState().isActive;
      if (isPlayingNow || (plan && !plan.wifiOnlyAudio)) {
        void prefetchAyahAudioAsync(q.reciterId, surah + 1, 1).catch(() => {});
      }
    }
  } catch {
    // تجاهل آمن أثناء الاستباق
  }
}

export function startProactiveEngineLifecycle(): () => void {
  let boundaryTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const clearBoundary = () => {
    if (boundaryTimer !== null) { clearTimeout(boundaryTimer); boundaryTimer = null; }
  };

  const scheduleNextBoundary = () => {
    clearBoundary();
    if (disposed) return;
    const ctx = evaluateProactiveContext(new Date());
    const delay = Math.max(30_000, Math.min(3_600_000, ctx.nextTransitionAtMs - Date.now() + 2000));
    boundaryTimer = setTimeout(() => {
      if (disposed) return;
      void rescheduleIfPermittedSilentAsync().catch(() => {});
      void runPredictiveWirdPrefetchAsync().catch(() => {});
      scheduleNextBoundary();
    }, delay);
  };

  const syncNativeTasks = () => {
    void consumeNativeCompletedTaskIdsAsync().then((list) => {
      const store = useNafsiStore.getState();
      for (const entry of list) {
        const [dKey, wId] = entry.split('|');
        if (dKey && wId && !(store.completedWindowsByDate[dKey] ?? []).includes(wId as PropheticWindowId)) {
          store.toggleWindowCompletion(dKey, wId as PropheticWindowId, 'إنجاز من التنبيه التفاعلي');
        }
      }
    }).catch(() => {});
  };
  syncNativeTasks();
  scheduleNextBoundary();
  void runPredictiveWirdPrefetchAsync().catch(() => {});

  const sub = Platform.OS !== 'web' ? AppState.addEventListener('change', (st) => {
    if (st === 'active') {
      syncNativeTasks();
      void rescheduleIfPermittedSilentAsync().catch(() => {});
      void runPredictiveWirdPrefetchAsync().catch(() => {});
      scheduleNextBoundary();
    } else if (st === 'background' || st === 'inactive') {
      clearBoundary();
      const page = useQuranStore.getState().lastPage;
      if (page >= 1) void checkAndAutoCompleteWirdOnPageAsync(page).catch(() => {});
    }
  }) : null;

  return () => {
    disposed = true;
    clearBoundary();
    sub?.remove();
  };
}
