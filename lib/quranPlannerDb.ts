import * as Notifications from 'expo-notifications';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { ensureAdhanPermissionsAndChannel, NAFILAH_CHANNEL_ID } from '@/lib/adhanChannelMeta';
import { formatGregorianDateKey, getUmmAlQuraHijriParts } from '@/lib/propheticTimeEngine';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

export type WirdPresetId = 'khatmah_30' | 'khatmah_15' | 'daily_quarter' | 'daily_page' | 'daily_surahs';

export interface WirdPlanState {
  preset: WirdPresetId;
  currentPage: number;
  dailyPages: number;
  reminderHour: number;
  wifiOnlyAudio: boolean;
  progressPage: number;
  prevCurrentPage: number;
  prevProgressPage: number;
  lastCompletedHijri: string;
  pausedHijri?: string;
  pausedSurah?: number;
  pausedAyah?: number;
  tajweedUnlockedStage: number;
  completedWirdsCount: number;
}

export interface HifzSrsCard {
  id: string;
  surah: number;
  startAyah: number;
  endAyah: number;
  page: number;
  labelAr: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewMs: number;
  lastRating: number;
}

export const WIRD_PRESETS: readonly { id: WirdPresetId; titleAr: string; dailyPages: number; descAr: string }[] = [
  { id: 'khatmah_30', titleAr: 'ختمة شهرية', dailyPages: 20, descAr: 'جزء كامل يومياً (20 صفحة)' },
  { id: 'khatmah_15', titleAr: 'ختمة في أسبوعين', dailyPages: 40, descAr: 'جزآن يومياً (40 صفحة)' },
  { id: 'daily_quarter', titleAr: 'ربع حزب يومياً', dailyPages: 3, descAr: 'ورد ميسّر (~3 صفحات)' },
  { id: 'daily_page', titleAr: 'صفحة يومياً', dailyPages: 1, descAr: 'أحب الأعمال أدومها وإن قل' },
  { id: 'daily_surahs', titleAr: 'السور اليومية', dailyPages: 4, descAr: 'الملك والسجدة والكهف والمعوذات' },
];

const PLANNER_DB_NAME = 'nafsi_quran_planner_v1.db';
const DB_OPTS = { useNewConnection: true } as const;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let readyPromise: Promise<void> | null = null;
let wirdCompletionQueue: Promise<unknown> = Promise.resolve();

function formatArabicPagesCount(count: number): string {
  const safe = Math.max(1, Math.round(count));
  if (safe === 1) return 'صفحة واحدة';
  if (safe === 2) return 'صفحتان';
  if (safe >= 3 && safe <= 10) return `${safe} صفحات`;
  return `${safe} صفحة`;
}

function runSerializedCompletion<T>(fn: () => Promise<T>): Promise<T> {
  const next = wirdCompletionQueue.then(fn, fn);
  wirdCompletionQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync(PLANNER_DB_NAME, DB_OPTS);
  return dbPromise;
}

export function getTodayHijriKey(): string {
  const h = getUmmAlQuraHijriParts(new Date(), useAppPrefsStore.getState().hijriDayOffset);
  return `${h.year}-${h.monthNumber}-${h.day}`;
}

export async function ensurePlannerReady(): Promise<void> {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    const db = await getDb();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS wird_plan (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        preset TEXT NOT NULL, current_page INTEGER NOT NULL, daily_pages INTEGER NOT NULL,
        reminder_hour INTEGER NOT NULL, wifi_only_audio INTEGER NOT NULL DEFAULT 1,
        last_completed_hijri TEXT NOT NULL DEFAULT '', tajweed_stage INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE IF NOT EXISTS hifz_srs (
        id TEXT PRIMARY KEY NOT NULL, surah INTEGER NOT NULL, start_ayah INTEGER NOT NULL,
        end_ayah INTEGER NOT NULL, page INTEGER NOT NULL, label_ar TEXT NOT NULL,
        ease_factor REAL NOT NULL, interval_days INTEGER NOT NULL, repetitions INTEGER NOT NULL,
        next_review_ms INTEGER NOT NULL, last_rating INTEGER NOT NULL DEFAULT 0
      );
    `);
    await db.runAsync(
      'INSERT OR IGNORE INTO wird_plan (id, preset, current_page, daily_pages, reminder_hour, wifi_only_audio, last_completed_hijri, tajweed_stage) VALUES (1, ?, 1, ?, 6, 1, ?, 1)',
      ['daily_surahs', Math.max(1, Math.min(60, useAppPrefsStore.getState().dailyWirdTargetPages || 4)), ''],
    );
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN progress_page INTEGER NOT NULL DEFAULT 0'); } catch {}
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN prev_current_page INTEGER NOT NULL DEFAULT 0'); } catch {}
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN prev_progress_page INTEGER NOT NULL DEFAULT 0'); } catch {}
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN completed_wirds_count INTEGER NOT NULL DEFAULT 0'); } catch {}
    try { await db.execAsync("ALTER TABLE wird_plan ADD COLUMN paused_hijri TEXT NOT NULL DEFAULT ''"); } catch {}
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN paused_surah INTEGER NOT NULL DEFAULT 0'); } catch {}
    try { await db.execAsync('ALTER TABLE wird_plan ADD COLUMN paused_ayah INTEGER NOT NULL DEFAULT 0'); } catch {}
  })();
  return readyPromise;
}

export async function getWirdPlanStateAsync(): Promise<WirdPlanState> {
  await ensurePlannerReady();
  const db = await getDb();
  const row = await db.getFirstAsync<{
    preset: WirdPresetId;
    current_page: number;
    daily_pages: number;
    reminder_hour: number;
    wifi_only_audio: number;
    progress_page?: number;
    prev_current_page?: number;
    prev_progress_page?: number;
    last_completed_hijri: string;
    paused_hijri?: string;
    paused_surah?: number;
    paused_ayah?: number;
    tajweed_stage: number;
    completed_wirds_count?: number;
  }>('SELECT * FROM wird_plan WHERE id = 1');
  if (!row) {
    return {
      preset: 'khatmah_30',
      currentPage: 1,
      dailyPages: 20,
      reminderHour: 6,
      wifiOnlyAudio: true,
      progressPage: 0,
      prevCurrentPage: 1,
      prevProgressPage: 0,
      lastCompletedHijri: '',
      pausedHijri: '',
      tajweedUnlockedStage: 1,
      completedWirdsCount: 0,
    };
  }
  return {
    preset: row.preset,
    currentPage: row.current_page,
    dailyPages: row.daily_pages,
    reminderHour: row.reminder_hour,
    wifiOnlyAudio: row.wifi_only_audio === 1,
    progressPage: row.progress_page ?? 0,
    prevCurrentPage: row.prev_current_page ?? 0,
    prevProgressPage: row.prev_progress_page ?? 0,
    lastCompletedHijri: row.last_completed_hijri,
    pausedHijri: row.paused_hijri ?? '',
    pausedSurah: row.paused_surah ?? 0,
    pausedAyah: row.paused_ayah ?? 0,
    tajweedUnlockedStage: row.tajweed_stage,
    completedWirdsCount: row.completed_wirds_count ?? 0,
  };
}

export async function saveWirdPlanSelectionAsync(
  preset: WirdPresetId,
  startPage: number,
  reminderHour: number,
  wifiOnlyAudio: boolean,
  precompletedWirdsCount?: number,
  customDailyPages?: number,
): Promise<WirdPlanState> {
  await ensurePlannerReady();
  const db = await getDb();
  const cur = await getWirdPlanStateAsync();
  const meta = WIRD_PRESETS.find((p) => p.id === preset) ?? WIRD_PRESETS[0];
  const safePage = Math.max(1, Math.min(604, startPage));
  const safeProg = Math.max(0, safePage - 1);
  const safeDaily = typeof customDailyPages === 'number' ? Math.max(1, Math.min(60, Math.round(customDailyPages))) : meta.dailyPages;
  const nextCount = typeof precompletedWirdsCount === 'number' ? Math.max(0, Math.min(9999, Math.round(precompletedWirdsCount))) : cur.completedWirdsCount;
  await db.runAsync(
    'UPDATE wird_plan SET preset = ?, current_page = ?, daily_pages = ?, progress_page = ?, prev_current_page = ?, prev_progress_page = ?, last_completed_hijri = ?, reminder_hour = ?, wifi_only_audio = ?, completed_wirds_count = ? WHERE id = 1',
    [preset, safePage, safeDaily, safeProg, safePage, safeProg, '', Math.max(0, Math.min(23, reminderHour)), wifiOnlyAudio ? 1 : 0, nextCount],
  );
  if (Platform.OS !== 'web') {
    try {
      await ensureAdhanPermissionsAndChannel('chime', false);
      await Notifications.scheduleNotificationAsync({
        identifier: 'nafsi-daily-wird-plan',
        content: { title: `وردك اليومي (${meta.titleAr})`, body: `مقدار اليوم: من ص ${safePage} (${formatArabicPagesCount(safeDaily)}).` },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: Math.max(0, Math.min(23, reminderHour)),
          minute: 0,
          ...(Platform.OS === 'android' ? { channelId: NAFILAH_CHANNEL_ID } : {}),
        },
      });
    } catch { /* ignore on unsupported */ }
  }
  return getWirdPlanStateAsync();
}

export function checkAndAutoCompleteWirdOnPageAsync(viewedPage: number): Promise<boolean> {
  return runSerializedCompletion(async () => {
    const plan = await getWirdPlanStateAsync();
    const todayHijri = getTodayHijriKey();
    if (plan.lastCompletedHijri === todayHijri) return false;
    const targetEnd = Math.min(604, plan.currentPage + plan.dailyPages - 1);
    const db = await getDb();
    if (viewedPage < targetEnd) {
      if (viewedPage >= plan.currentPage && viewedPage > plan.progressPage) {
        await db.runAsync('UPDATE wird_plan SET progress_page = ? WHERE id = 1', [viewedPage]);
      }
      return false;
    }
    const prevCurrent = plan.currentPage;
    const prevProgress = plan.progressPage >= targetEnd ? Math.max(0, plan.currentPage - 1) : plan.progressPage;
    const nextPage = targetEnd >= 604 ? 1 : targetEnd + 1;
    await db.runAsync(
      "UPDATE wird_plan SET prev_current_page = ?, prev_progress_page = ?, current_page = ?, progress_page = ?, last_completed_hijri = ?, paused_hijri = '', paused_surah = 0, paused_ayah = 0, completed_wirds_count = completed_wirds_count + 1 WHERE id = 1 AND last_completed_hijri != ?",
      [prevCurrent, prevProgress, nextPage, Math.max(0, nextPage - 1), todayHijri, todayHijri],
    );
    const gKey = formatGregorianDateKey(new Date());
    const store = useNafsiStore.getState();
    if (!(store.completedWindowsByDate[gKey] ?? []).includes('daily_wird')) {
      store.toggleWindowCompletion(gKey, 'daily_wird', 'وردك اليومي ورحلة القارئ المتقن');
    }
    return true;
  });
}

export async function unlockTajweedStageAsync(completedStage: number): Promise<number> {
  await ensurePlannerReady();
  const db = await getDb();
  const cur = await getWirdPlanStateAsync();
  const next = Math.min(12, Math.max(cur.tajweedUnlockedStage, completedStage + 1));
  await db.runAsync('UPDATE wird_plan SET tajweed_stage = ? WHERE id = 1', [next]);
  return next;
}

export async function addSrsCardAsync(surah: number, startAyah: number, endAyah: number, page: number, labelAr: string): Promise<void> {
  await ensurePlannerReady();
  const db = await getDb();
  const id = `${surah}:${startAyah}-${endAyah}`;
  await db.runAsync(
    'INSERT OR IGNORE INTO hifz_srs (id, surah, start_ayah, end_ayah, page, label_ar, ease_factor, interval_days, repetitions, next_review_ms, last_rating) VALUES (?, ?, ?, ?, ?, ?, 2.5, 1, 0, ?, 0)',
    [id, surah, startAyah, endAyah, page, labelAr, Date.now()],
  );
}

export async function getDueAndAllSrsCardsAsync(): Promise<HifzSrsCard[]> {
  await ensurePlannerReady();
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string; surah: number; start_ayah: number; end_ayah: number; page: number; label_ar: string;
    ease_factor: number; interval_days: number; repetitions: number; next_review_ms: number; last_rating: number;
  }>('SELECT * FROM hifz_srs ORDER BY next_review_ms ASC');
  return rows.map((r) => ({
    id: r.id, surah: r.surah, startAyah: r.start_ayah, endAyah: r.end_ayah, page: r.page, labelAr: r.label_ar,
    easeFactor: r.ease_factor, intervalDays: r.interval_days, repetitions: r.repetitions, nextReviewMs: r.next_review_ms, lastRating: r.last_rating,
  }));
}

export async function reviewSrsCardAsync(id: string, rating: 1 | 2 | 3): Promise<void> {
  await ensurePlannerReady();
  const db = await getDb();
  const row = await db.getFirstAsync<{ ease_factor: number; interval_days: number; repetitions: number }>('SELECT ease_factor, interval_days, repetitions FROM hifz_srs WHERE id = ?', [id]);
  if (!row) return;
  const reps = rating === 1 ? 0 : row.repetitions + 1;
  let interval = rating === 1 ? 1 : reps === 1 ? 1 : reps === 2 ? 3 : Math.round(row.interval_days * row.ease_factor);
  if (rating === 3 && reps === 1) interval = 4;
  const ease = Math.max(1.3, row.ease_factor + (rating === 3 ? 0.12 : rating === 2 ? 0 : -0.25));
  await db.runAsync('UPDATE hifz_srs SET ease_factor = ?, interval_days = ?, repetitions = ?, next_review_ms = ?, last_rating = ? WHERE id = ?', [ease, interval, reps, Date.now() + interval * 86_400_000, rating, id]);
}

export interface WirdDailySummary {
  preset: WirdPresetId; presetTitleAr: string; startPage: number; targetEndPage: number;
  resumePage: number; dailyPages: number; readPagesToday: number; remainingPages: number; progressPct: number; isCompletedToday: boolean; isPausedToday: boolean;
  completedWirdsCount: number;
  pausedSurah?: number;
  pausedAyah?: number;
}

export function computeWirdDailySummary(plan: WirdPlanState): WirdDailySummary {
  const meta = WIRD_PRESETS.find((p) => p.id === plan.preset) ?? WIRD_PRESETS[0];
  const todayKey = getTodayHijriKey();
  const isCompletedToday = plan.lastCompletedHijri === todayKey;
  const isPausedToday = !isCompletedToday && plan.pausedHijri === todayKey;
  const targetEndPage = Math.min(604, plan.currentPage + plan.dailyPages - 1);
  const totalToday = Math.max(1, targetEndPage - plan.currentPage + 1);
  const readPagesToday = isCompletedToday ? totalToday : (plan.progressPage >= plan.currentPage ? Math.min(totalToday, plan.progressPage - plan.currentPage + 1) : 0);
  const remainingPages = isCompletedToday ? 0 : Math.max(0, totalToday - readPagesToday);
  const resumePage = Math.max(plan.currentPage, Math.min(targetEndPage, plan.progressPage >= plan.currentPage ? plan.progressPage : plan.currentPage));
  const presetTitleAr = meta.dailyPages === plan.dailyPages ? meta.titleAr : `ورد يومي (${formatArabicPagesCount(plan.dailyPages)})`;
  const progressPct = Math.min(100, Math.round((readPagesToday / Math.max(1, totalToday)) * 100));
  return {
    preset: plan.preset,
    presetTitleAr,
    completedWirdsCount: plan.completedWirdsCount,
    startPage: plan.currentPage,
    targetEndPage,
    resumePage,
    dailyPages: totalToday,
    readPagesToday,
    remainingPages,
    progressPct,
    isCompletedToday,
    isPausedToday,
    pausedSurah: plan.pausedSurah || undefined,
    pausedAyah: plan.pausedAyah || undefined,
  };
}

export async function getWirdDailySummaryAsync(): Promise<WirdDailySummary> {
  return computeWirdDailySummary(await getWirdPlanStateAsync());
}

export function completeTodayWirdManuallyAsync(): Promise<WirdDailySummary> {
  return runSerializedCompletion(async () => {
    const plan = await getWirdPlanStateAsync();
    const todayHijri = getTodayHijriKey();
    const gKey = formatGregorianDateKey(new Date());
    const store = useNafsiStore.getState();

    if (plan.lastCompletedHijri === todayHijri) {
      if (!(store.completedWindowsByDate[gKey] ?? []).includes('daily_wird')) {
        store.toggleWindowCompletion(gKey, 'daily_wird', 'وردك اليومي');
      }
      return computeWirdDailySummary(plan);
    }

    const targetEnd = Math.min(604, plan.currentPage + plan.dailyPages - 1);
    const prevCurrent = plan.currentPage;
    const prevProgress = plan.progressPage >= targetEnd ? Math.max(0, plan.currentPage - 1) : plan.progressPage;
    const nextPage = targetEnd >= 604 ? 1 : targetEnd + 1;
    const db = await getDb();
    await db.runAsync(
      "UPDATE wird_plan SET prev_current_page = ?, prev_progress_page = ?, current_page = ?, progress_page = ?, last_completed_hijri = ?, paused_hijri = '', paused_surah = 0, paused_ayah = 0, completed_wirds_count = completed_wirds_count + 1 WHERE id = 1 AND last_completed_hijri != ?",
      [prevCurrent, prevProgress, nextPage, Math.max(0, nextPage - 1), todayHijri, todayHijri],
    );
    if (!(store.completedWindowsByDate[gKey] ?? []).includes('daily_wird')) {
      store.toggleWindowCompletion(gKey, 'daily_wird', 'وردك اليومي');
    }
    return computeWirdDailySummary({
      ...plan,
      prevCurrentPage: prevCurrent,
      prevProgressPage: prevProgress,
      currentPage: nextPage,
      progressPage: Math.max(0, nextPage - 1),
      lastCompletedHijri: todayHijri,
      pausedHijri: '',
      completedWirdsCount: plan.completedWirdsCount + 1,
    });
  });
}

export function uncompleteTodayWirdManuallyAsync(): Promise<void> {
  return runSerializedCompletion(async () => {
    await ensurePlannerReady();
    const plan = await getWirdPlanStateAsync();
    const todayHijri = getTodayHijriKey();
    const db = await getDb();

    if (plan.lastCompletedHijri !== '' && plan.lastCompletedHijri === todayHijri) {
      const hasValidSavedPrev = plan.prevCurrentPage >= 1 && plan.prevCurrentPage <= 604;
      const restoredCurrent = hasValidSavedPrev
        ? plan.prevCurrentPage
        : plan.currentPage > plan.dailyPages
          ? Math.max(1, plan.currentPage - plan.dailyPages)
          : Math.max(1, plan.currentPage);
      const restoredProgress = hasValidSavedPrev
        ? Math.max(0, Math.min(604, plan.prevProgressPage))
        : Math.max(0, restoredCurrent - 1);

      await db.runAsync(
        "UPDATE wird_plan SET current_page = ?, progress_page = ?, last_completed_hijri = '', completed_wirds_count = MAX(0, completed_wirds_count - 1) WHERE id = 1 AND last_completed_hijri = ?",
        [restoredCurrent, restoredProgress, todayHijri],
      );
    }

    const gKey = formatGregorianDateKey(new Date());
    const store = useNafsiStore.getState();
    if ((store?.completedWindowsByDate?.[gKey] ?? []).includes('daily_wird')) {
      store.toggleWindowCompletion(gKey, 'daily_wird', 'وردك اليومي');
    }
  });
}

export async function syncDailyWirdTargetPagesAsync(dailyPages: number): Promise<void> {
  await ensurePlannerReady();
  const db = await getDb();
  const safe = Math.max(1, Math.min(60, Math.round(dailyPages)));
  await db.runAsync('UPDATE wird_plan SET daily_pages = ? WHERE id = 1', [safe]);
}

export async function changeWirdFromHomeAsync(preset: WirdPresetId, dailyPages: number, startPage?: number, precompletedWirdsCount?: number): Promise<WirdDailySummary> {
  await ensurePlannerReady();
  const db = await getDb();
  const cur = await getWirdPlanStateAsync();
  const safePages = Math.max(1, Math.min(60, Math.round(dailyPages)));
  const nextStart = typeof startPage === 'number' ? Math.max(1, Math.min(604, Math.round(startPage))) : cur.currentPage;
  const nextProg = typeof startPage === 'number' ? Math.max(0, nextStart - 1) : cur.progressPage;
  const nextCount = typeof precompletedWirdsCount === 'number' ? Math.max(0, Math.min(9999, Math.round(precompletedWirdsCount))) : cur.completedWirdsCount;
  await db.runAsync(
    "UPDATE wird_plan SET preset = ?, current_page = ?, daily_pages = ?, progress_page = ?, prev_current_page = ?, prev_progress_page = ?, last_completed_hijri = '', paused_hijri = '', paused_surah = 0, paused_ayah = 0, completed_wirds_count = ? WHERE id = 1",
    [preset, nextStart, safePages, nextProg, nextStart, nextProg, nextCount],
  );
  return getWirdDailySummaryAsync();
}

export async function pauseWirdProgressAsync(currentPage: number, _progressPct?: number, surah?: number, ayah?: number): Promise<WirdDailySummary> {
  await ensurePlannerReady();
  const db = await getDb();
  const plan = await getWirdPlanStateAsync();
  const targetEnd = Math.min(604, plan.currentPage + plan.dailyPages - 1);
  const safeProgress = Math.max(plan.currentPage, Math.min(targetEnd, Math.round(currentPage)));
  await db.runAsync('UPDATE wird_plan SET progress_page = ?, paused_hijri = ?, paused_surah = ?, paused_ayah = ? WHERE id = 1', [safeProgress, getTodayHijriKey(), surah ?? 0, ayah ?? 0]);
  return getWirdDailySummaryAsync();
}

export async function getWirdProgressStatsAsync(): Promise<{ readPages: number; remainingPages: number; progressPct: number; isPausedToday: boolean; resumePage: number; dailyPages: number }> {
  const s = await getWirdDailySummaryAsync();
  return { readPages: s.readPagesToday, remainingPages: s.remainingPages, progressPct: s.progressPct, isPausedToday: s.isPausedToday, resumePage: s.resumePage, dailyPages: s.dailyPages };
}

export async function resetWirdPlannerToFreshAsync(): Promise<void> {
  await ensurePlannerReady();
  const db = await getDb();
  const defPages = Math.max(1, Math.min(60, useAppPrefsStore.getState().dailyWirdTargetPages || 4));
  await db.runAsync("UPDATE wird_plan SET preset = 'daily_surahs', current_page = 1, daily_pages = ?, progress_page = 0, prev_current_page = 1, prev_progress_page = 0, last_completed_hijri = '', paused_hijri = '', paused_surah = 0, paused_ayah = 0, tajweed_stage = 1, completed_wirds_count = 0 WHERE id = 1", [defPages]);
  await db.runAsync('DELETE FROM hifz_srs');
}