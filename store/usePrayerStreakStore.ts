import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';

export type DailyPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const FIVE_PRAYER_KEYS: readonly DailyPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_LABELS_AR: Record<DailyPrayerKey, string> = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

export interface DailyPrayerLogRecord { prayers: Record<DailyPrayerKey, boolean>; onTime: Record<DailyPrayerKey, boolean>; updatedAtMs: number; }
export interface ManualQadaItem { id: string; dateKey: string; prayer: DailyPrayerKey; addedAtMs: number; }
export interface PendingQadaEntry { uid: string; kind: 'today' | 'past' | 'manual'; dateKey: string; prayer: DailyPrayerKey; labelAr: string; manualId?: string; }
export interface PrayerStreakSummary { currentStreakDays: number; longestStreakDays: number; onTimeStreakDays: number; todayCompletedCount: number; isTodayComplete: boolean; lastCompleteDateKey: string | null; }

export interface PrayerStreakState {
  logsByDate: Record<string, DailyPrayerLogRecord>; excuseDates: Record<string, boolean>; trackingStartDateKey: string | null;
  currentStreakDays: number; longestStreakDays: number; onTimeStreakDays: number; totalOnTimeCount: number; totalQadaDoneCount: number;
  lastCompleteDateKey: string | null; manualQadaQueue: ManualQadaItem[];
  ensureTrackingStarted: (todayKey: string) => void;
  markPrayerLogged: (dateKey: string, prayer: DailyPrayerKey, logged?: boolean, onTime?: boolean) => { isDayCompleteNow: boolean; currentStreakDays: number };
  markPrayerQadaCompleted: (dateKey: string, prayer: DailyPrayerKey) => { isDayCompleteNow: boolean; currentStreakDays: number; totalQadaDoneCount: number };
  togglePrayerLogged: (dateKey: string, prayer: DailyPrayerKey, onTime?: boolean) => { logged: boolean; isDayCompleteNow: boolean; currentStreakDays: number };
  addManualQadaItem: (prayer: DailyPrayerKey, dateKey?: string) => void;
  completeManualQadaItem: (id: string) => void;
  removeManualQadaItem: (id: string) => void;
  setExcuseDay: (dateKey: string, active: boolean) => void;
  recomputePrayerStreak: (todayKey?: string) => void;
  resetStreakIfBroken: (todayKey?: string) => void;
  getStreakSummary: (todayKey?: string) => PrayerStreakSummary;
}

const emptyBool = (): Record<DailyPrayerKey, boolean> => ({ fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false });
export function shiftPrayerDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return (!y || !m || !d) ? dateKey : formatGregorianDateKey(new Date(y, m - 1, d + deltaDays));
}
export function isPrayerDayComplete(rec?: DailyPrayerLogRecord): boolean { return Boolean(rec && FIVE_PRAYER_KEYS.every((k) => Boolean(rec.prayers?.[k]))); }
export function isPrayerDayOnTime(rec?: DailyPrayerLogRecord): boolean { return Boolean(rec && FIVE_PRAYER_KEYS.every((k) => Boolean(rec.prayers?.[k] && rec.onTime?.[k]))); }
export function countCompletedPrayersInDay(rec?: DailyPrayerLogRecord): number { return rec ? FIVE_PRAYER_KEYS.reduce((a, k) => a + (rec.prayers?.[k] ? 1 : 0), 0) : 0; }

function computeMetrics(logs: Record<string, DailyPrayerLogRecord>, todayKey: string, prevLongest: number, excuseDates: Record<string, boolean> = {}) {
  const completeDays = Object.keys(logs).filter((k) => isPrayerDayComplete(logs[k])).sort();
  const lastCompleteDateKey = completeDays.length > 0 ? completeDays[completeDays.length - 1] : null;
  let current = 0; let onTimeStreak = 0;
  let c = (isPrayerDayComplete(logs[todayKey]) || excuseDates[todayKey]) ? todayKey : shiftPrayerDateKey(todayKey, -1);
  for (let i = 0; i < 2000 && (isPrayerDayComplete(logs[c]) || excuseDates[c]); i++) { if (isPrayerDayComplete(logs[c])) current++; c = shiftPrayerDateKey(c, -1); }
  let ct = (isPrayerDayOnTime(logs[todayKey]) || excuseDates[todayKey]) ? todayKey : shiftPrayerDateKey(todayKey, -1);
  for (let i = 0; i < 2000 && (isPrayerDayOnTime(logs[ct]) || excuseDates[ct]); i++) { if (isPrayerDayOnTime(logs[ct])) onTimeStreak++; ct = shiftPrayerDateKey(ct, -1); }
  let maxRun = 0; let run = 0; let prevDay: string | null = null;
  for (const dk of completeDays) { run = prevDay && shiftPrayerDateKey(prevDay, 1) === dk ? run + 1 : 1; if (run > maxRun) maxRun = run; prevDay = dk; }
  let totalOnTimeCount = 0;
  for (const rec of Object.values(logs)) for (const k of FIVE_PRAYER_KEYS) if (rec?.prayers?.[k] && rec?.onTime?.[k] !== false) totalOnTimeCount++;
  return { currentStreakDays: current, longestStreakDays: Math.max(prevLongest, maxRun, current), onTimeStreakDays: onTimeStreak, totalOnTimeCount, lastCompleteDateKey };
}

export function computePendingQadaPrayers(p: {
  logsByDate: Record<string, DailyPrayerLogRecord>; excuseDates: Record<string, boolean>; trackingStartDateKey: string | null;
  manualQadaQueue: readonly ManualQadaItem[]; todayKey: string; prayerEndTimesMs: Record<DailyPrayerKey, number>; nowMs: number; isExcuseMode: boolean;
}): PendingQadaEntry[] {
  const out: PendingQadaEntry[] = [];
  if (p.trackingStartDateKey) {
    for (let d = 14; d >= 1; d--) {
      const dk = shiftPrayerDateKey(p.todayKey, -d);
      if (dk < p.trackingStartDateKey || p.excuseDates[dk]) continue;
      for (const k of FIVE_PRAYER_KEYS) {
        if (!p.logsByDate[dk]?.prayers?.[k]) out.push({ uid: `past:${dk}:${k}`, kind: 'past', dateKey: dk, prayer: k, labelAr: `${PRAYER_LABELS_AR[k]} (${d === 1 ? 'أمس' : dk})` });
      }
    }
  }
  if (!p.isExcuseMode && !p.excuseDates[p.todayKey]) {
    for (const k of FIVE_PRAYER_KEYS) {
      if (p.nowMs >= p.prayerEndTimesMs[k] && !p.logsByDate[p.todayKey]?.prayers?.[k]) {
        out.push({ uid: `today:${p.todayKey}:${k}`, kind: 'today', dateKey: p.todayKey, prayer: k, labelAr: `${PRAYER_LABELS_AR[k]} (اليوم)` });
      }
    }
  }
  for (const m of p.manualQadaQueue) out.push({ uid: `man:${m.id}`, kind: 'manual', dateKey: m.dateKey, prayer: m.prayer, labelAr: `${PRAYER_LABELS_AR[m.prayer]} (مضافة للقضاء)`, manualId: m.id });
  return out;
}

export const usePrayerStreakStore = create<PrayerStreakState>()(persist((set, get) => ({
  logsByDate: {}, excuseDates: {}, trackingStartDateKey: null, currentStreakDays: 0, longestStreakDays: 0, onTimeStreakDays: 0, totalOnTimeCount: 0, totalQadaDoneCount: 0, lastCompleteDateKey: null, manualQadaQueue: [],
  ensureTrackingStarted: (todayKey) => { if (!get().trackingStartDateKey) set({ trackingStartDateKey: todayKey }); },
  markPrayerLogged: (dateKey, prayer, logged = true, onTime = true) => {
    const s = get(); const prev = s.logsByDate[dateKey];
    const nextRec: DailyPrayerLogRecord = { prayers: { ...emptyBool(), ...(prev?.prayers ?? {}), [prayer]: logged }, onTime: { ...emptyBool(), ...(prev?.onTime ?? {}), [prayer]: logged ? onTime : false }, updatedAtMs: Date.now() };
    const nextLogs = { ...s.logsByDate, [dateKey]: nextRec };
    const metrics = computeMetrics(nextLogs, formatGregorianDateKey(new Date()), s.longestStreakDays, s.excuseDates);
    set({ trackingStartDateKey: s.trackingStartDateKey ?? dateKey, logsByDate: nextLogs, ...metrics });
    return { isDayCompleteNow: isPrayerDayComplete(nextRec), currentStreakDays: metrics.currentStreakDays };
  },
  markPrayerQadaCompleted: (dateKey, prayer) => {
    const res = get().markPrayerLogged(dateKey, prayer, true, false);
    const nextQ = get().totalQadaDoneCount + 1;
    set({ totalQadaDoneCount: nextQ });
    return { isDayCompleteNow: res.isDayCompleteNow, currentStreakDays: res.currentStreakDays, totalQadaDoneCount: nextQ };
  },
  togglePrayerLogged: (dateKey, prayer, onTime = true) => { const nextVal = !Boolean(get().logsByDate[dateKey]?.prayers?.[prayer]); const res = get().markPrayerLogged(dateKey, prayer, nextVal, onTime); return { logged: nextVal, ...res }; },
  addManualQadaItem: (prayer, dateKey) => set((s) => ({ manualQadaQueue: [...s.manualQadaQueue, { id: `mq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, dateKey: dateKey ?? formatGregorianDateKey(new Date()), prayer, addedAtMs: Date.now() }] })),
  completeManualQadaItem: (id) => set((s) => ({ manualQadaQueue: s.manualQadaQueue.filter((x) => x.id !== id), totalQadaDoneCount: s.totalQadaDoneCount + 1 })),
  removeManualQadaItem: (id) => set((s) => ({ manualQadaQueue: s.manualQadaQueue.filter((x) => x.id !== id) })),
  setExcuseDay: (dateKey, active) => { const ne = { ...get().excuseDates }; if (active) ne[dateKey] = true; else delete ne[dateKey]; set({ excuseDates: ne, ...computeMetrics(get().logsByDate, formatGregorianDateKey(new Date()), get().longestStreakDays, ne) }); },
  recomputePrayerStreak: (todayKey) => { const k = todayKey || formatGregorianDateKey(new Date()); set(computeMetrics(get().logsByDate, k, get().longestStreakDays, get().excuseDates)); },
  resetStreakIfBroken: (todayKey) => { const k = todayKey || formatGregorianDateKey(new Date()); set(computeMetrics(get().logsByDate, k, get().longestStreakDays, get().excuseDates)); },
  getStreakSummary: (todayKey) => { const k = todayKey || formatGregorianDateKey(new Date()); const rec = get().logsByDate[k]; const m = computeMetrics(get().logsByDate, k, get().longestStreakDays, get().excuseDates); return { ...m, todayCompletedCount: countCompletedPrayersInDay(rec), isTodayComplete: isPrayerDayComplete(rec) }; },
}), {
  name: 'nafsi-prayer-streak-v1', storage: createJSONStorage(() => AsyncStorage),
  partialize: (s) => ({ logsByDate: s.logsByDate, excuseDates: s.excuseDates, trackingStartDateKey: s.trackingStartDateKey, currentStreakDays: s.currentStreakDays, longestStreakDays: s.longestStreakDays, onTimeStreakDays: s.onTimeStreakDays, totalOnTimeCount: s.totalOnTimeCount, totalQadaDoneCount: s.totalQadaDoneCount, lastCompleteDateKey: s.lastCompleteDateKey, manualQadaQueue: s.manualQadaQueue }),
  merge: (p, cur) => ({ ...cur, ...((p as Partial<PrayerStreakState>) || {}), manualQadaQueue: ((p as Partial<PrayerStreakState>)?.manualQadaQueue) ?? [] }),
}));
