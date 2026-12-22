import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  deletePromptAnswerSync, readInstallMetaSync, saveInstallMetaIfMissingSync,
  savePrayerLogSync, savePromptAnswerSync,
} from '@/lib/prayerPromptDb';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { useFastingStore } from '@/store/useFastingStore';

export type DailyPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const FIVE_PRAYER_KEYS: readonly DailyPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_LABELS_AR: Record<DailyPrayerKey, string> = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

export interface DailyPrayerLogRecord { prayers: Record<DailyPrayerKey, boolean>; onTime: Record<DailyPrayerKey, boolean>; updatedAtMs: number; }
export interface ManualQadaItem { id: string; dateKey: string; prayer: DailyPrayerKey; addedAtMs: number; }
export interface PendingQadaEntry { uid: string; kind: 'today' | 'past' | 'manual'; dateKey: string; prayer: DailyPrayerKey; labelAr: string; manualId?: string; }
export interface PrayerStreakSummary { currentStreakDays: number; longestStreakDays: number; onTimeStreakDays: number; todayCompletedCount: number; isTodayComplete: boolean; lastCompleteDateKey: string | null; }

export interface PrayerStreakState {
  logsByDate: Record<string, DailyPrayerLogRecord>;
  excuseDates: Record<string, boolean>;
  excuseEndTimestamp?: number;
  trackingStartDateKey: string | null;
  trackingStartAtMs: number | null;
  preInstallSkippedPrayers: Partial<Record<DailyPrayerKey, boolean>>;
  currentStreakDays: number;
  longestStreakDays: number;
  onTimeStreakDays: number;
  totalOnTimeCount: number;
  totalQadaDoneCount: number;
  lastCompleteDateKey: string | null;
  manualQadaQueue: ManualQadaItem[];
  answeredPromptsByDate: Record<string, Partial<Record<DailyPrayerKey, 'yes' | 'later'>>>;
  ensureTrackingStarted: (todayKey: string, nowMs?: number, prayerEndTimesMs?: Record<DailyPrayerKey, number>) => void;
  markPrayerLogged: (dateKey: string, prayer: DailyPrayerKey, logged?: boolean, onTime?: boolean) => { isDayCompleteNow: boolean; currentStreakDays: number };
  markPrayerQadaCompleted: (dateKey: string, prayer: DailyPrayerKey) => { isDayCompleteNow: boolean; currentStreakDays: number; totalQadaDoneCount: number };
  togglePrayerLogged: (dateKey: string, prayer: DailyPrayerKey, onTime?: boolean) => { logged: boolean; isDayCompleteNow: boolean; currentStreakDays: number };
  dismissPrayerPrompt: (dateKey: string, prayer: DailyPrayerKey) => void;
  addManualQadaItem: (prayer: DailyPrayerKey, dateKey?: string) => void;
  completeManualQadaItem: (id: string) => void;
  removeManualQadaItem: (id: string) => void;
  setExcuseDay: (dateKey: string, active: boolean) => void;
  setExcuseEndTimestamp: (timestamp?: number) => void;
  recomputePrayerStreak: (todayKey?: string, isExcuseMode?: boolean) => void;
  resetStreakIfBroken: (todayKey?: string, isExcuseMode?: boolean) => void;
  resetAllStreakState: () => void;
  getStreakSummary: (todayKey?: string, isExcuseMode?: boolean) => PrayerStreakSummary;
}

const emptyBool = (): Record<DailyPrayerKey, boolean> => ({ fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false });

export function shiftPrayerDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return (!y || !m || !d) ? dateKey : formatGregorianDateKey(new Date(y, m - 1, d + deltaDays));
}

export function isPrayerDayComplete(rec?: DailyPrayerLogRecord): boolean {
  return Boolean(rec && FIVE_PRAYER_KEYS.every((k) => Boolean(rec.prayers?.[k])));
}

export function isPrayerDayOnTime(rec?: DailyPrayerLogRecord): boolean {
  return Boolean(rec && FIVE_PRAYER_KEYS.every((k) => Boolean(rec.prayers?.[k] && rec.onTime?.[k])));
}

export function countCompletedPrayersInDay(rec?: DailyPrayerLogRecord): number {
  return rec ? FIVE_PRAYER_KEYS.reduce((a, k) => a + (rec.prayers?.[k] ? 1 : 0), 0) : 0;
}

function readFastingExcuseSnapshot(): { isExcuseMode: boolean; excuseStartDateKey: string | null } {
  try {
    const f = useFastingStore.getState();
    return {
      isExcuseMode: Boolean(f?.excuseModeActive),
      excuseStartDateKey: typeof f?.excuseStartDateKey === 'string' ? f.excuseStartDateKey : null,
    };
  } catch {
    return { isExcuseMode: false, excuseStartDateKey: null };
  }
}

function isValidDateKey(key: string | null | undefined): key is string {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key);
}

function computeMetrics(
  logs: Record<string, DailyPrayerLogRecord>,
  todayKey: string,
  prevLongest: number,
  excuseDates: Record<string, boolean> = {},
  isExcuseMode?: boolean,
  excuseEndTimestamp?: number,
) {
  const completeDays = Object.keys(logs).filter((k) => isPrayerDayComplete(logs[k])).sort();
  const lastCompleteDateKey = completeDays.length > 0 ? completeDays[completeDays.length - 1] : null;

  const fastingSnap = readFastingExcuseSnapshot();
  const excuseActive = typeof isExcuseMode === 'boolean' ? isExcuseMode : fastingSnap.isExcuseMode;
  const minWindowKey = shiftPrayerDateKey(todayKey, -20);

  let activeExcuseStartKey: string | null = null;
  if (excuseActive) {
    const validStartFromStore =
      isValidDateKey(fastingSnap.excuseStartDateKey) &&
      fastingSnap.excuseStartDateKey <= todayKey &&
      fastingSnap.excuseStartDateKey >= minWindowKey
        ? fastingSnap.excuseStartDateKey
        : null;

    const latestRecentExcuseDateKey =
      Object.keys(excuseDates)
        .filter((k) => Boolean(excuseDates[k]) && isValidDateKey(k) && k <= todayKey && k >= minWindowKey)
        .sort()
        .pop() ?? null;

    if (validStartFromStore && latestRecentExcuseDateKey) {
      activeExcuseStartKey =
        validStartFromStore <= latestRecentExcuseDateKey ? validStartFromStore : latestRecentExcuseDateKey;
    } else {
      activeExcuseStartKey = validStartFromStore ?? latestRecentExcuseDateKey ?? todayKey;
    }
  }

  const excuseEndDateKey =
    typeof excuseEndTimestamp === 'number' && Number.isFinite(excuseEndTimestamp)
      ? formatGregorianDateKey(new Date(excuseEndTimestamp))
      : null;

  const isDateExcusedForStreak = (dk: string): boolean => {
    if (excuseDates[dk]) return true;
    if (excuseActive && activeExcuseStartKey && dk >= activeExcuseStartKey && dk <= todayKey) {
      return true;
    }
    if (!excuseActive && excuseEndDateKey === dk) {
      // On purification day itself, keep streak bridged while finishing post-purity prayers;
      // on subsequent days, bridge the partial day if any post-purity prayer was logged.
      if (dk === todayKey) return true;
      if (dk < todayKey && countCompletedPrayersInDay(logs[dk]) > 0) return true;
    }
    return false;
  };

  let current = 0;
  let onTimeStreak = 0;
  let c = (isPrayerDayComplete(logs[todayKey]) || isDateExcusedForStreak(todayKey))
    ? todayKey
    : shiftPrayerDateKey(todayKey, -1);
  for (let i = 0; i < 2000 && (isPrayerDayComplete(logs[c]) || isDateExcusedForStreak(c)); i++) {
    if (isPrayerDayComplete(logs[c])) current++;
    c = shiftPrayerDateKey(c, -1);
  }

  let ct = (isPrayerDayOnTime(logs[todayKey]) || isDateExcusedForStreak(todayKey))
    ? todayKey
    : shiftPrayerDateKey(todayKey, -1);
  for (let i = 0; i < 2000 && (isPrayerDayOnTime(logs[ct]) || isDateExcusedForStreak(ct)); i++) {
    if (isPrayerDayOnTime(logs[ct])) onTimeStreak++;
    ct = shiftPrayerDateKey(ct, -1);
  }

  let maxRun = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const dk of completeDays) {
    run = prevDay && shiftPrayerDateKey(prevDay, 1) === dk ? run + 1 : 1;
    if (run > maxRun) maxRun = run;
    prevDay = dk;
  }

  let totalOnTimeCount = 0;
  for (const rec of Object.values(logs)) {
    for (const k of FIVE_PRAYER_KEYS) {
      if (rec?.prayers?.[k] && rec?.onTime?.[k] !== false) totalOnTimeCount++;
    }
  }

  return {
    currentStreakDays: current,
    longestStreakDays: Math.max(prevLongest, maxRun, current),
    onTimeStreakDays: onTimeStreak,
    totalOnTimeCount,
    lastCompleteDateKey,
  };
}

export function computePendingQadaPrayers(p: {
  logsByDate: Record<string, DailyPrayerLogRecord>;
  excuseDates: Record<string, boolean>;
  trackingStartDateKey: string | null;
  trackingStartAtMs?: number | null;
  preInstallSkippedPrayers?: Partial<Record<DailyPrayerKey, boolean>>;
  manualQadaQueue: readonly ManualQadaItem[];
  todayKey: string;
  prayerEndTimesMs: Record<DailyPrayerKey, number>;
  nowMs: number;
  isExcuseMode: boolean;
  todayFajrMs?: number;
  excuseEndTimestamp?: number;
}): PendingQadaEntry[] {
  const out: PendingQadaEntry[] = [];
  const beforeFajrToday = typeof p.todayFajrMs === 'number' && p.nowMs < p.todayFajrMs;

  const effectiveExcuseEndTs =
    'excuseEndTimestamp' in p
      ? p.excuseEndTimestamp
      : usePrayerStreakStore.getState().excuseEndTimestamp;

  const excuseEndDateKey =
    !p.isExcuseMode && typeof effectiveExcuseEndTs === 'number' && Number.isFinite(effectiveExcuseEndTs)
      ? formatGregorianDateKey(new Date(effectiveExcuseEndTs))
      : null;

  const latestPreviousExcuseDateKey = p.isExcuseMode
    ? Object.keys(p.excuseDates)
        .filter((k) => Boolean(p.excuseDates[k]) && /^\d{4}-\d{2}-\d{2}$/.test(k) && k < p.todayKey)
        .sort()
        .pop() ?? null
    : null;

  if (p.trackingStartDateKey) {
    for (let d = 14; d >= 1; d--) {
      const dk = shiftPrayerDateKey(p.todayKey, -d);
      const isExcusedDate =
        Boolean(p.excuseDates[dk]) ||
        (p.isExcuseMode &&
          latestPreviousExcuseDateKey !== null &&
          dk >= latestPreviousExcuseDateKey &&
          dk <= p.todayKey);
      if (dk < p.trackingStartDateKey || isExcusedDate) continue;
      for (const k of FIVE_PRAYER_KEYS) {
        if (dk === p.trackingStartDateKey && p.preInstallSkippedPrayers?.[k]) continue;
        if (d === 1 && beforeFajrToday && k === 'isha') continue;
        if (
          excuseEndDateKey === dk &&
          typeof effectiveExcuseEndTs === 'number' &&
          p.prayerEndTimesMs[k] - d * 86_400_000 <= effectiveExcuseEndTs
        ) {
          continue;
        }
        if (!p.logsByDate[dk]?.prayers?.[k]) {
          out.push({
            uid: `past:${dk}:${k}`,
            kind: 'past',
            dateKey: dk,
            prayer: k,
            labelAr: `${PRAYER_LABELS_AR[k]} (${d === 1 ? 'أمس' : dk})`,
          });
        }
      }
    }
  }

  if (!p.isExcuseMode && !p.excuseDates[p.todayKey] && !beforeFajrToday) {
    const isInstallDay = p.todayKey === p.trackingStartDateKey;
    for (const k of FIVE_PRAYER_KEYS) {
      if (isInstallDay && (p.preInstallSkippedPrayers?.[k] || (p.trackingStartAtMs && p.prayerEndTimesMs[k] <= p.trackingStartAtMs))) {
        continue;
      }
      if (
        excuseEndDateKey === p.todayKey &&
        typeof effectiveExcuseEndTs === 'number' &&
        p.prayerEndTimesMs[k] <= effectiveExcuseEndTs
      ) {
        continue;
      }
      if (p.nowMs >= p.prayerEndTimesMs[k] && !p.logsByDate[p.todayKey]?.prayers?.[k]) {
        out.push({
          uid: `today:${p.todayKey}:${k}`,
          kind: 'today',
          dateKey: p.todayKey,
          prayer: k,
          labelAr: `${PRAYER_LABELS_AR[k]} (اليوم)`,
        });
      }
    }
  }

  for (const m of p.manualQadaQueue) {
    out.push({
      uid: `man:${m.id}`,
      kind: 'manual',
      dateKey: m.dateKey,
      prayer: m.prayer,
      labelAr: `${PRAYER_LABELS_AR[m.prayer]} (مضافة للقضاء)`,
      manualId: m.id,
    });
  }
  return out;
}

const INITIAL_STREAK = {
  logsByDate: {} as Record<string, DailyPrayerLogRecord>,
  excuseDates: {} as Record<string, boolean>,
  excuseEndTimestamp: undefined as number | undefined,
  trackingStartDateKey: null as string | null,
  trackingStartAtMs: null as number | null,
  preInstallSkippedPrayers: {} as Partial<Record<DailyPrayerKey, boolean>>,
  currentStreakDays: 0,
  longestStreakDays: 0,
  onTimeStreakDays: 0,
  totalOnTimeCount: 0,
  totalQadaDoneCount: 0,
  lastCompleteDateKey: null as string | null,
  manualQadaQueue: [] as ManualQadaItem[],
  answeredPromptsByDate: {} as Record<string, Partial<Record<DailyPrayerKey, 'yes' | 'later'>>>,
};

export const usePrayerStreakStore = create<PrayerStreakState>()(persist((set, get) => ({
  ...INITIAL_STREAK,
  ensureTrackingStarted: (todayKey, nowMs = Date.now(), prayerEndTimesMs) => {
    const s = get();
    const sqliteMeta = readInstallMetaSync();
    if (sqliteMeta) {
      if (!s.trackingStartDateKey || !s.trackingStartAtMs) {
        set({ trackingStartDateKey: sqliteMeta.trackingStartDateKey, trackingStartAtMs: sqliteMeta.trackingStartAtMs, preInstallSkippedPrayers: sqliteMeta.preInstallSkipped });
      }
      return;
    }
    if (s.trackingStartDateKey && s.trackingStartAtMs) {
      saveInstallMetaIfMissingSync(s.trackingStartDateKey, s.trackingStartAtMs, s.preInstallSkippedPrayers ?? {});
      return;
    }
    const startKey = s.trackingStartDateKey ?? todayKey;
    const skipped: Partial<Record<DailyPrayerKey, boolean>> = { ...(s.preInstallSkippedPrayers ?? {}) };
    if (prayerEndTimesMs && startKey === todayKey) {
      for (const k of FIVE_PRAYER_KEYS) if (nowMs >= prayerEndTimesMs[k] && !s.logsByDate[startKey]?.prayers?.[k]) skipped[k] = true;
    }
    const saved = saveInstallMetaIfMissingSync(startKey, s.trackingStartAtMs ?? nowMs, skipped);
    set({ trackingStartDateKey: saved.trackingStartDateKey, trackingStartAtMs: saved.trackingStartAtMs, preInstallSkippedPrayers: saved.preInstallSkipped });
  },
  markPrayerLogged: (dateKey, prayer, logged = true, onTime = true) => {
    savePrayerLogSync(dateKey, prayer, logged, onTime);
    if (logged) savePromptAnswerSync(dateKey, prayer, 'yes'); else deletePromptAnswerSync(dateKey, prayer);
    const s = get();
    const prev = s.logsByDate[dateKey];
    const nextRec: DailyPrayerLogRecord = {
      prayers: { ...emptyBool(), ...(prev?.prayers ?? {}), [prayer]: logged },
      onTime: { ...emptyBool(), ...(prev?.onTime ?? {}), [prayer]: logged ? onTime : false },
      updatedAtMs: Date.now(),
    };
    const nextLogs = { ...s.logsByDate, [dateKey]: nextRec };
    const dayAns = { ...(s.answeredPromptsByDate[dateKey] ?? {}) };
    if (logged) dayAns[prayer] = 'yes'; else delete dayAns[prayer];
    const nextAns = { ...s.answeredPromptsByDate, [dateKey]: dayAns };
    const metrics = computeMetrics(
      nextLogs,
      formatGregorianDateKey(new Date()),
      s.longestStreakDays,
      s.excuseDates,
      undefined,
      s.excuseEndTimestamp,
    );
    set({
      trackingStartDateKey: s.trackingStartDateKey ?? dateKey,
      trackingStartAtMs: s.trackingStartAtMs ?? Date.now(),
      logsByDate: nextLogs,
      answeredPromptsByDate: nextAns,
      ...metrics,
    });
    return { isDayCompleteNow: isPrayerDayComplete(nextRec), currentStreakDays: metrics.currentStreakDays };
  },
  markPrayerQadaCompleted: (dateKey, prayer) => {
    const res = get().markPrayerLogged(dateKey, prayer, true, false);
    const nextQ = get().totalQadaDoneCount + 1;
    set({ totalQadaDoneCount: nextQ });
    return { isDayCompleteNow: res.isDayCompleteNow, currentStreakDays: res.currentStreakDays, totalQadaDoneCount: nextQ };
  },
  togglePrayerLogged: (dateKey, prayer, onTime = true) => {
    const nextVal = !Boolean(get().logsByDate[dateKey]?.prayers?.[prayer]);
    const res = get().markPrayerLogged(dateKey, prayer, nextVal, onTime);
    return { logged: nextVal, ...res };
  },
  dismissPrayerPrompt: (dateKey, prayer) => {
    savePromptAnswerSync(dateKey, prayer, 'later');
    const nextAns = { ...get().answeredPromptsByDate, [dateKey]: { ...(get().answeredPromptsByDate[dateKey] ?? {}), [prayer]: 'later' as const } };
    set({ answeredPromptsByDate: nextAns });
  },
  addManualQadaItem: (prayer, dateKey) => set((s) => ({
    manualQadaQueue: [...s.manualQadaQueue, { id: `mq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, dateKey: dateKey ?? formatGregorianDateKey(new Date()), prayer, addedAtMs: Date.now() }],
  })),
  completeManualQadaItem: (id) => set((s) => ({ manualQadaQueue: s.manualQadaQueue.filter((x) => x.id !== id), totalQadaDoneCount: s.totalQadaDoneCount + 1 })),
  removeManualQadaItem: (id) => set((s) => ({ manualQadaQueue: s.manualQadaQueue.filter((x) => x.id !== id) })),
  setExcuseDay: (dateKey, active) => {
    const s = get();
    const ne = { ...s.excuseDates };
    if (active) ne[dateKey] = true; else delete ne[dateKey];
    set({
      excuseDates: ne,
      ...computeMetrics(s.logsByDate, formatGregorianDateKey(new Date()), s.longestStreakDays, ne, undefined, s.excuseEndTimestamp),
    });
  },
  setExcuseEndTimestamp: (timestamp) => {
    const s = get();
    const k = formatGregorianDateKey(new Date());
    set({
      excuseEndTimestamp: timestamp,
      ...computeMetrics(s.logsByDate, k, s.longestStreakDays, s.excuseDates, undefined, timestamp),
    });
  },
  recomputePrayerStreak: (todayKey, isExcuseMode) => {
    const s = get();
    const k = todayKey || formatGregorianDateKey(new Date());
    set(computeMetrics(s.logsByDate, k, s.longestStreakDays, s.excuseDates, isExcuseMode, s.excuseEndTimestamp));
  },
  resetStreakIfBroken: (todayKey, isExcuseMode) => {
    const s = get();
    const k = todayKey || formatGregorianDateKey(new Date());
    set(computeMetrics(s.logsByDate, k, s.longestStreakDays, s.excuseDates, isExcuseMode, s.excuseEndTimestamp));
  },
  resetAllStreakState: () => set({ ...INITIAL_STREAK }),
  getStreakSummary: (todayKey, isExcuseMode) => {
    const s = get();
    const k = todayKey || formatGregorianDateKey(new Date());
    const rec = s.logsByDate[k];
    const m = computeMetrics(s.logsByDate, k, s.longestStreakDays, s.excuseDates, isExcuseMode, s.excuseEndTimestamp);
    return { ...m, todayCompletedCount: countCompletedPrayersInDay(rec), isTodayComplete: isPrayerDayComplete(rec) };
  },
}), {
  name: 'nafsi-prayer-streak-v1',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: (s) => ({
    logsByDate: s.logsByDate,
    excuseDates: s.excuseDates,
    excuseEndTimestamp: s.excuseEndTimestamp,
    trackingStartDateKey: s.trackingStartDateKey,
    trackingStartAtMs: s.trackingStartAtMs,
    preInstallSkippedPrayers: s.preInstallSkippedPrayers,
    currentStreakDays: s.currentStreakDays,
    longestStreakDays: s.longestStreakDays,
    onTimeStreakDays: s.onTimeStreakDays,
    totalOnTimeCount: s.totalOnTimeCount,
    totalQadaDoneCount: s.totalQadaDoneCount,
    lastCompleteDateKey: s.lastCompleteDateKey,
    manualQadaQueue: s.manualQadaQueue,
    answeredPromptsByDate: s.answeredPromptsByDate,
  }),
  merge: (p, cur) => {
    const persisted = (p as Partial<PrayerStreakState>) || {};
    const sqMeta = readInstallMetaSync();
    return {
      ...cur,
      ...persisted,
      excuseEndTimestamp: persisted.excuseEndTimestamp,
      trackingStartDateKey: sqMeta?.trackingStartDateKey ?? persisted.trackingStartDateKey ?? null,
      trackingStartAtMs: sqMeta?.trackingStartAtMs ?? persisted.trackingStartAtMs ?? null,
      preInstallSkippedPrayers: sqMeta?.preInstallSkipped ?? persisted.preInstallSkippedPrayers ?? {},
      manualQadaQueue: persisted.manualQadaQueue ?? [],
      answeredPromptsByDate: persisted.answeredPromptsByDate ?? {},
    };
  },
}));