import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';

export type DailyPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const FIVE_PRAYER_KEYS: readonly DailyPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_LABELS_AR: Record<DailyPrayerKey, string> = {
  fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
};

export interface DailyPrayerLogRecord {
  prayers: Record<DailyPrayerKey, boolean>;
  onTime: Record<DailyPrayerKey, boolean>;
  updatedAtMs: number;
}

export interface PrayerStreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  todayCompletedCount: number;
  isTodayComplete: boolean;
  lastCompleteDateKey: string | null;
}

export interface PrayerStreakState {
  logsByDate: Record<string, DailyPrayerLogRecord>;
  excuseDates: Record<string, boolean>;
  currentStreakDays: number;
  longestStreakDays: number;
  lastCompleteDateKey: string | null;
  markPrayerLogged: (dateKey: string, prayer: DailyPrayerKey, logged?: boolean, onTime?: boolean) => { isDayCompleteNow: boolean; currentStreakDays: number };
  togglePrayerLogged: (dateKey: string, prayer: DailyPrayerKey, onTime?: boolean) => { logged: boolean; isDayCompleteNow: boolean; currentStreakDays: number };
  setExcuseDay: (dateKey: string, active: boolean) => void;
  recomputePrayerStreak: (todayKey?: string) => void;
  resetStreakIfBroken: (todayKey?: string) => void;
  getStreakSummary: (todayKey?: string) => PrayerStreakSummary;
}

const emptyBoolMap = (): Record<DailyPrayerKey, boolean> => ({
  fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false,
});

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return formatGregorianDateKey(new Date(y, m - 1, d + deltaDays));
}

export function isPrayerDayComplete(rec?: DailyPrayerLogRecord): boolean {
  if (!rec) return false;
  return FIVE_PRAYER_KEYS.every((k) => Boolean(rec.prayers?.[k]));
}

export function countCompletedPrayersInDay(rec?: DailyPrayerLogRecord): number {
  if (!rec) return 0;
  return FIVE_PRAYER_KEYS.reduce((acc, k) => acc + (rec.prayers?.[k] ? 1 : 0), 0);
}

function computeStreakMetrics(logs: Record<string, DailyPrayerLogRecord>, todayKey: string, prevLongest: number, excuseDates: Record<string, boolean> = {}) {
  const completeDays = Object.keys(logs).filter((k) => isPrayerDayComplete(logs[k])).sort();
  const lastCompleteDateKey = completeDays.length > 0 ? completeDays[completeDays.length - 1] : null;
  let current = 0;
  let cursor = (isPrayerDayComplete(logs[todayKey]) || excuseDates[todayKey]) ? todayKey : shiftDateKey(todayKey, -1);
  let safety = 0;
  while ((isPrayerDayComplete(logs[cursor]) || excuseDates[cursor]) && safety < 2000) {
    if (isPrayerDayComplete(logs[cursor])) current += 1;
    cursor = shiftDateKey(cursor, -1);
    safety += 1;
  }
  let maxRun = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const dayKey of completeDays) {
    run = prevDay && shiftDateKey(prevDay, 1) === dayKey ? run + 1 : 1;
    if (run > maxRun) maxRun = run;
    prevDay = dayKey;
  }
  return { currentStreakDays: current, longestStreakDays: Math.max(prevLongest, maxRun, current), lastCompleteDateKey };
}

export const usePrayerStreakStore = create<PrayerStreakState>()(
  persist(
    (set, get) => ({
      logsByDate: {}, excuseDates: {}, currentStreakDays: 0, longestStreakDays: 0, lastCompleteDateKey: null,
      markPrayerLogged: (dateKey, prayer, logged = true, onTime = true) => {
        const prev = get().logsByDate[dateKey];
        const nextRec: DailyPrayerLogRecord = {
          prayers: { ...emptyBoolMap(), ...(prev?.prayers ?? {}), [prayer]: logged },
          onTime: { ...emptyBoolMap(), ...(prev?.onTime ?? {}), [prayer]: logged ? onTime : false },
          updatedAtMs: Date.now(),
        };
        const nextLogs = { ...get().logsByDate, [dateKey]: nextRec };
        const metrics = computeStreakMetrics(nextLogs, formatGregorianDateKey(new Date()), get().longestStreakDays, get().excuseDates);
        set({ logsByDate: nextLogs, ...metrics });
        return { isDayCompleteNow: isPrayerDayComplete(nextRec), currentStreakDays: metrics.currentStreakDays };
      },
      togglePrayerLogged: (dateKey, prayer, onTime = true) => {
        const nextVal = !Boolean(get().logsByDate[dateKey]?.prayers?.[prayer]);
        const res = get().markPrayerLogged(dateKey, prayer, nextVal, onTime);
        return { logged: nextVal, ...res };
      },
      setExcuseDay: (dateKey, active) => {
        const nextExcuse = { ...get().excuseDates };
        if (active) nextExcuse[dateKey] = true; else delete nextExcuse[dateKey];
        const metrics = computeStreakMetrics(get().logsByDate, formatGregorianDateKey(new Date()), get().longestStreakDays, nextExcuse);
        set({ excuseDates: nextExcuse, ...metrics });
      },
      recomputePrayerStreak: (todayKey) => {
        const key = todayKey || formatGregorianDateKey(new Date());
        set(computeStreakMetrics(get().logsByDate, key, get().longestStreakDays, get().excuseDates));
      },
      resetStreakIfBroken: (todayKey) => {
        const key = todayKey || formatGregorianDateKey(new Date());
        set(computeStreakMetrics(get().logsByDate, key, get().longestStreakDays, get().excuseDates));
      },
      getStreakSummary: (todayKey) => {
        const key = todayKey || formatGregorianDateKey(new Date());
        const rec = get().logsByDate[key];
        const m = computeStreakMetrics(get().logsByDate, key, get().longestStreakDays, get().excuseDates);
        return { ...m, todayCompletedCount: countCompletedPrayersInDay(rec), isTodayComplete: isPrayerDayComplete(rec) };
      },
    }),
    {
      name: 'nafsi-prayer-streak-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        logsByDate: s.logsByDate, excuseDates: s.excuseDates, currentStreakDays: s.currentStreakDays,
        longestStreakDays: s.longestStreakDays, lastCompleteDateKey: s.lastCompleteDateKey,
      }),
    }
  )
);
