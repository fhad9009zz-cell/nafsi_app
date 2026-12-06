import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'nafsi_v2.db';
const WEB_PREF_PREFIX = '@nafsi/sqlite_pref_';
const WEB_DAILY_PREFIX = '@nafsi/sqlite_daily_';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;

export interface LocalDailyProgress {
  dateKey: string;
  dhikrCount: number;
  completedPrayers: string[];
}

export async function initLocalDatabase(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  if (initPromise) {
    return initPromise;
  }
  initPromise = (async () => {
    try {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS app_prefs (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS daily_logs (
          date_key TEXT PRIMARY KEY NOT NULL,
          dhikr_count INTEGER NOT NULL DEFAULT 0,
          prayers_json TEXT NOT NULL DEFAULT '[]',
          updated_at TEXT NOT NULL
        );
      `);
      dbInstance = db;
    } catch {
      dbInstance = null;
    }
  })();
  return initPromise;
}

export async function getLocalPref(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return await AsyncStorage.getItem(`${WEB_PREF_PREFIX}${key}`);
    } catch {
      return null;
    }
  }
  await initLocalDatabase();
  if (!dbInstance) {
    return AsyncStorage.getItem(`${WEB_PREF_PREFIX}${key}`).catch(() => null);
  }
  try {
    const row = await dbInstance.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_prefs WHERE key = ? LIMIT 1',
      [key]
    );
    return row ? row.value : null;
  } catch {
    return null;
  }
}

export async function setLocalPref(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(`${WEB_PREF_PREFIX}${key}`, value).catch(() => undefined);
    return;
  }
  await initLocalDatabase();
  if (!dbInstance) {
    await AsyncStorage.setItem(`${WEB_PREF_PREFIX}${key}`, value).catch(() => undefined);
    return;
  }
  try {
    await dbInstance.runAsync(
      'INSERT INTO app_prefs (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value]
    );
  } catch {
    await AsyncStorage.setItem(`${WEB_PREF_PREFIX}${key}`, value).catch(() => undefined);
  }
}

export async function getTodayLocalProgress(
  dateKey: string
): Promise<LocalDailyProgress> {
  const fallback: LocalDailyProgress = {
    dateKey,
    dhikrCount: 0,
    completedPrayers: [],
  };

  if (Platform.OS === 'web' || !dbInstance) {
    await initLocalDatabase();
  }

  if (Platform.OS === 'web' || !dbInstance) {
    try {
      const raw = await AsyncStorage.getItem(`${WEB_DAILY_PREFIX}${dateKey}`);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<LocalDailyProgress>;
      return {
        dateKey,
        dhikrCount: Number(parsed.dhikrCount ?? 0),
        completedPrayers: Array.isArray(parsed.completedPrayers)
          ? parsed.completedPrayers
          : [],
      };
    } catch {
      return fallback;
    }
  }

  try {
    const row = await dbInstance.getFirstAsync<{
      dhikr_count: number;
      prayers_json: string;
    }>(
      'SELECT dhikr_count, prayers_json FROM daily_logs WHERE date_key = ? LIMIT 1',
      [dateKey]
    );
    if (!row) return fallback;
    const prayers = JSON.parse(row.prayers_json) as unknown;
    return {
      dateKey,
      dhikrCount: Math.max(0, Number(row.dhikr_count ?? 0)),
      completedPrayers: Array.isArray(prayers)
        ? prayers.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

export async function saveTodayLocalProgress(
  dateKey: string,
  dhikrCount: number,
  completedPrayers: string[]
): Promise<void> {
  const cleanCount = Math.max(0, Math.floor(dhikrCount));
  const prayersJson = JSON.stringify(Array.from(new Set(completedPrayers)));

  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(
      `${WEB_DAILY_PREFIX}${dateKey}`,
      JSON.stringify({ dateKey, dhikrCount: cleanCount, completedPrayers })
    ).catch(() => undefined);
    return;
  }

  await initLocalDatabase();
  if (!dbInstance) {
    return;
  }
  try {
    await dbInstance.runAsync(
      `INSERT INTO daily_logs (date_key, dhikr_count, prayers_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(date_key) DO UPDATE SET
         dhikr_count = excluded.dhikr_count,
         prayers_json = excluded.prayers_json,
         updated_at = excluded.updated_at`,
      [dateKey, cleanCount, prayersJson, new Date().toISOString()]
    );
  } catch {
    // استمرار صامت دون تعطيل الواجهة
  }
}
