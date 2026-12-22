import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import type { DailyPrayerKey } from '@/store/usePrayerStreakStore';

export type PromptAnswerStatus = 'yes' | 'later';
export interface InstallMetaRecord {
  trackingStartDateKey: string;
  trackingStartAtMs: number;
  preInstallSkipped: Partial<Record<DailyPrayerKey, boolean>>;
}
export interface PrayerUiSnapshotSync {
  installMeta: InstallMetaRecord | null;
  answersByDate: Record<string, Partial<Record<DailyPrayerKey, PromptAnswerStatus>>>;
  logsByDate: Record<string, Partial<Record<DailyPrayerKey, { logged: boolean; onTime: boolean }>>>;
  dismissedWindowsByDate: Record<string, Record<string, boolean>>;
}

let dbInst: SQLite.SQLiteDatabase | null = null;
function getSyncDb(): SQLite.SQLiteDatabase | null {
  if (Platform.OS === 'web') return null;
  if (dbInst) return dbInst;
  try {
    const db = SQLite.openDatabaseSync('nafsi_prayer_state_v1.db', { useNewConnection: false });
    db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS install_meta (id INTEGER PRIMARY KEY CHECK (id = 1), start_date_key TEXT NOT NULL, start_at_ms INTEGER NOT NULL, skipped_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS prompt_answers (date_key TEXT NOT NULL, prayer TEXT NOT NULL, status TEXT NOT NULL, answered_at_ms INTEGER NOT NULL, PRIMARY KEY (date_key, prayer));
      CREATE TABLE IF NOT EXISTS prayer_logs (date_key TEXT NOT NULL, prayer TEXT NOT NULL, logged INTEGER NOT NULL, on_time INTEGER NOT NULL, updated_at_ms INTEGER NOT NULL, PRIMARY KEY (date_key, prayer));
      CREATE TABLE IF NOT EXISTS dismissed_windows (date_key TEXT NOT NULL, window_id TEXT NOT NULL, dismissed_at_ms INTEGER NOT NULL, PRIMARY KEY (date_key, window_id));
    `);
    dbInst = db;
    return db;
  } catch { return null; }
}

export function readInstallMetaSync(): InstallMetaRecord | null {
  const db = getSyncDb();
  if (!db) return null;
  try {
    const row = db.getFirstSync<{ start_date_key: string; start_at_ms: number; skipped_json: string }>('SELECT start_date_key, start_at_ms, skipped_json FROM install_meta WHERE id = 1');
    if (!row) return null;
    return { trackingStartDateKey: row.start_date_key, trackingStartAtMs: row.start_at_ms, preInstallSkipped: JSON.parse(row.skipped_json || '{}') as Partial<Record<DailyPrayerKey, boolean>> };
  } catch { return null; }
}

export function saveInstallMetaIfMissingSync(dateKey: string, atMs: number, preSkipped: Partial<Record<DailyPrayerKey, boolean>>): InstallMetaRecord {
  const existing = readInstallMetaSync();
  if (existing) return existing;
  const db = getSyncDb();
  if (db) {
    try { db.runSync('INSERT OR IGNORE INTO install_meta (id, start_date_key, start_at_ms, skipped_json) VALUES (1, ?, ?, ?)', [dateKey, atMs, JSON.stringify(preSkipped)]); } catch {}
  }
  return { trackingStartDateKey: dateKey, trackingStartAtMs: atMs, preInstallSkipped: preSkipped };
}

export function savePromptAnswerSync(dateKey: string, prayer: DailyPrayerKey, status: PromptAnswerStatus): void {
  const db = getSyncDb();
  if (db) try { db.runSync('INSERT OR REPLACE INTO prompt_answers (date_key, prayer, status, answered_at_ms) VALUES (?, ?, ?, ?)', [dateKey, prayer, status, Date.now()]); } catch {}
}

export function deletePromptAnswerSync(dateKey: string, prayer: DailyPrayerKey): void {
  const db = getSyncDb();
  if (db) try { db.runSync('DELETE FROM prompt_answers WHERE date_key = ? AND prayer = ?', [dateKey, prayer]); } catch {}
}

export function savePrayerLogSync(dateKey: string, prayer: DailyPrayerKey, logged: boolean, onTime: boolean): void {
  const db = getSyncDb();
  if (db) try { db.runSync('INSERT OR REPLACE INTO prayer_logs (date_key, prayer, logged, on_time, updated_at_ms) VALUES (?, ?, ?, ?, ?)', [dateKey, prayer, logged ? 1 : 0, onTime ? 1 : 0, Date.now()]); } catch {}
}

export function saveDismissedWindowSync(dateKey: string, windowId: string): void {
  const db = getSyncDb();
  if (db) try { db.runSync('INSERT OR REPLACE INTO dismissed_windows (date_key, window_id, dismissed_at_ms) VALUES (?, ?, ?)', [dateKey, windowId, Date.now()]); } catch {}
}

export async function deleteDismissedWindowAsync(windowId: string, hijriDayKey: string): Promise<void> {
  if (!windowId || !hijriDayKey) return;
  const db = getSyncDb();
  if (!db) return;
  try {
    db.runSync('DELETE FROM dismissed_windows WHERE date_key = ? AND window_id = ?', [hijriDayKey, windowId]);
  } catch {}
}

export function readPrayerUiSnapshotSync(todayKey: string, yesterdayKey: string): PrayerUiSnapshotSync {
  const empty: PrayerUiSnapshotSync = { installMeta: null, answersByDate: {}, logsByDate: {}, dismissedWindowsByDate: {} };
  const db = getSyncDb();
  if (!db) return empty;
  try {
    const installMeta = readInstallMetaSync();
    const ansRows = db.getAllSync<{ date_key: string; prayer: DailyPrayerKey; status: PromptAnswerStatus }>('SELECT date_key, prayer, status FROM prompt_answers WHERE date_key IN (?, ?)', [todayKey, yesterdayKey]);
    for (const r of ansRows) (empty.answersByDate[r.date_key] ??= {})[r.prayer] = r.status;
    const logRows = db.getAllSync<{ date_key: string; prayer: DailyPrayerKey; logged: number; on_time: number }>('SELECT date_key, prayer, logged, on_time FROM prayer_logs WHERE date_key IN (?, ?)', [todayKey, yesterdayKey]);
    for (const r of logRows) (empty.logsByDate[r.date_key] ??= {})[r.prayer] = { logged: r.logged === 1, onTime: r.on_time === 1 };
    const winRows = db.getAllSync<{ date_key: string; window_id: string }>('SELECT date_key, window_id FROM dismissed_windows WHERE date_key = ?', [todayKey]);
    for (const r of winRows) (empty.dismissedWindowsByDate[r.date_key] ??= {})[r.window_id] = true;
    return { ...empty, installMeta };
  } catch { return empty; }
}

export function resetPrayerPromptDbSync(): void {
  const db = getSyncDb();
  if (db) try { db.execSync('DELETE FROM install_meta; DELETE FROM prompt_answers; DELETE FROM prayer_logs; DELETE FROM dismissed_windows;'); } catch {}
}