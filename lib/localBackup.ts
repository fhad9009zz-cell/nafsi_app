import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as Sharing from 'expo-sharing';
import * as SQLite from 'expo-sqlite';
import { NativeModules } from 'react-native';
import * as adhanNotifications from '@/lib/adhanNotifications';
import type { NafsiBackupPayload as BaseNafsiBackupPayload } from '@/lib/localBackupTypes';
import { resetPrayerPromptDbSync, savePrayerLogSync } from '@/lib/prayerPromptDb';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { clearOfflineAudioCacheAsync, requestCancelSurahDownload } from '@/lib/quranAudioCache';
import { clearExtraTafsirCacheAsync } from '@/lib/quranDb';
import { resetWirdPlannerToFreshAsync } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useMajalisStatsStore, type CategoryStat } from '@/store/useMajalisStatsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { FIVE_PRAYER_KEYS, usePrayerStreakStore, type DailyPrayerLogRecord } from '@/store/usePrayerStreakStore';
import { useQuranStore } from '@/store/useQuranStore';
import { useTravelStore } from '@/store/useTravelStore';
import type { AppPrefsState } from '@/types/settings';

export const PROGRESS_STORAGE_KEYS = [
  '@nafsi_progress_salah_guide_v1',
  '@nafsi_progress_new_muslim_v1',
  '@nafsi_progress_tazkiyah_v1',
  '@nafsi_progress_birr_v1',
] as const;

export type ProgressStorageKey = (typeof PROGRESS_STORAGE_KEYS)[number];

const SECURE_STORE_KEYS = [
  'nafsi_secure_device_id_v1',
  'nafsi_support_device_secret_v1',
  'nafsi_owner_support_key_v1',
] as const;

export interface MajalisStatsBackupSlice {
  totalRounds: number;
  totalQuestions: number;
  totalCorrect: number;
  bestStreak: number;
  seenIds: string[];
  categoryStats: Record<string, CategoryStat>;
  unlockedBadges: string[];
  todayDateKey: string;
  todayQuestionsCount: number;
  todayBestPct: number;
}

export interface NafsiBackupPayload extends BaseNafsiBackupPayload {
  majalisStats?: MajalisStatsBackupSlice;
  progressRecords?: Partial<Record<ProgressStorageKey, string>>;
}

const ENCRYPTED_MAGIC = 'nafsi-backup-v1';

interface EncryptedEnvelope {
  format: typeof ENCRYPTED_MAGIC;
  saltB64: string;
  payloadB64: string;
}

async function readProgressRecordsAsync(): Promise<Partial<Record<ProgressStorageKey, string>>> {
  const entries = await Promise.all(
    PROGRESS_STORAGE_KEYS.map(async (key) => {
      const value = await AsyncStorage.getItem(key).catch(() => null);
      return [key, value] as const;
    }),
  );
  const progressRecords: Partial<Record<ProgressStorageKey, string>> = {};
  for (const [key, value] of entries) {
    if (typeof value === 'string') {
      progressRecords[key] = value;
    }
  }
  return progressRecords;
}

async function buildPayload(): Promise<NafsiBackupPayload> {
  const p = useAppPrefsStore.getState();
  const q = useQuranStore.getState();
  const d = useDhikrStore.getState();
  const n = useNafsiStore.getState();
  const f = useFastingStore.getState();
  const m = useMajalisStatsStore.getState();
  const ps = usePrayerStreakStore.getState();
  const progressRecords = await readProgressRecordsAsync();
  return {
    schemaVersion: 3,
    exportedAtIso: new Date().toISOString(),
    quran: {
      lastPage: q.lastPage, lastSurah: q.lastSurah, lastAyah: q.lastAyah,
      bookmarks: q.bookmarks, ayahBookmarks: q.ayahBookmarks, fontSize: q.fontSize,
      mushafTheme: q.mushafTheme, keepScreenAwake: q.keepScreenAwake, tafsirSource: q.tafsirSource,
    },
    dhikr: {
      totalTasbeehCount: d.totalTasbeehCount,
      afterPrayerRotationIndex: d.afterPrayerRotationIndex,
      leftForAllahCount: d.leftForAllahCount,
    },
    nafsi: {
      selectedCityId: n.selectedCityId, characterGender: n.characterGender,
      completedWindowsByDate: n.completedWindowsByDate, completedSunanByDate: n.completedSunanByDate,
      shareGoodCount: n.shareGoodCount, muhasabahCount: n.muhasabahCount,
    },
    fasting: { qadaOwedCount: f.qadaOwedCount, qadaCompletedCount: f.qadaCompletedCount, fastedDates: f.fastedDates, excuseModeActive: f.excuseModeActive, excuseStartDateKey: f.excuseStartDateKey, excuseLoggedDates: f.excuseLoggedDates },
    majalisStats: {
      totalRounds: m.totalRounds,
      totalQuestions: m.totalQuestions,
      totalCorrect: m.totalCorrect,
      bestStreak: m.bestStreak,
      seenIds: m.seenIds,
      categoryStats: m.categoryStats,
      unlockedBadges: m.unlockedBadges,
      todayDateKey: m.todayDateKey,
      todayQuestionsCount: m.todayQuestionsCount,
      todayBestPct: m.todayBestPct,
    },
    prayerStreaks: { logsByDate: ps.logsByDate, excuseDates: ps.excuseDates, longestStreakDays: ps.longestStreakDays },
    prefs: {
      appThemeId: p.appThemeId, muezzin: p.muezzin, adhanEnabled: p.adhanEnabled,
      preReminderMinutes: p.preReminderMinutes, iqamahReminderMinutes: p.iqamahReminderMinutes,
      calculationMethod: p.calculationMethod, asrJuristic: p.asrJuristic,
      manualMinuteOffsets: p.manualMinuteOffsets, nafilahReminders: p.nafilahReminders,
      graphicsQuality: p.graphicsQuality, dailyWirdTargetPages: p.dailyWirdTargetPages,
      quranLineHeightMultiplier: p.quranLineHeightMultiplier,
    },
    progressRecords,
  };
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveBackupKey(passphrase: string, salt: Uint8Array): Promise<Crypto.AESEncryptionKey> {
  if (passphrase.trim().length < 6) {
    throw new Error('أدخل كلمة مرور من 6 أحرف على الأقل لحماية النسخة الاحتياطية.');
  }
  const passBytes = new TextEncoder().encode(passphrase.trim());
  let state = new Uint8Array(salt.length + passBytes.length);
  state.set(salt, 0);
  state.set(passBytes, salt.length);
  for (let i = 0; i < 400; i += 1) {
    state = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, state));
  }
  return Crypto.AESEncryptionKey.import(state);
}

async function clearDorarCacheAsync(): Promise<void> {
  let db: SQLite.SQLiteDatabase | null = null;
  try {
    db = await SQLite.openDatabaseAsync('nafsi_verify_v1.db');
    const row = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'dorar_cache';",
    );
    if (row?.name === 'dorar_cache') {
      await db.execAsync('DELETE FROM dorar_cache;');
    }
  } catch {
    // Database or dorar_cache table may not exist yet
  } finally {
    if (db) {
      await db.closeAsync().catch(() => {});
    }
  }
}

async function clearSecureStoreKeysAsync(): Promise<void> {
  if (typeof SecureStore?.deleteItemAsync !== 'function') return;
  await Promise.allSettled(
    SECURE_STORE_KEYS.map((key) => SecureStore.deleteItemAsync(key)),
  );
}

async function cancelAllAlarmsAndNotificationsAsync(): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  if (typeof Notifications?.cancelAllScheduledNotificationsAsync === 'function') {
    tasks.push(Notifications.cancelAllScheduledNotificationsAsync());
  }
  if (typeof Notifications?.dismissAllNotificationsAsync === 'function') {
    tasks.push(Notifications.dismissAllNotificationsAsync());
  }

  const adhanMod = adhanNotifications as Record<string, unknown>;
  const cancelAdhanFn =
    typeof adhanMod.cancelAllNativeAdhanAlarmsAsync === 'function'
      ? (adhanMod.cancelAllNativeAdhanAlarmsAsync as () => Promise<unknown>)
      : typeof adhanMod.cancelAllAdhanNotificationsAsync === 'function'
        ? (adhanMod.cancelAllAdhanNotificationsAsync as () => Promise<unknown>)
        : typeof adhanMod.cancelAllScheduledAdhanAsync === 'function'
          ? (adhanMod.cancelAllScheduledAdhanAsync as () => Promise<unknown>)
          : null;

  if (cancelAdhanFn) {
    tasks.push(Promise.resolve(cancelAdhanFn()));
  }

  const expoModules = (
    globalThis as { expo?: { modules?: Record<string, Record<string, unknown>> } }
  ).expo?.modules;

  const nativeCandidates: (Record<string, unknown> | undefined)[] = [
    NativeModules?.NafsiAdhanAlarmModule as Record<string, unknown> | undefined,
    NativeModules?.NafsiAdhanAlarm as Record<string, unknown> | undefined,
    expoModules?.NafsiAdhanAlarmModule,
    expoModules?.NafsiAdhanAlarm,
  ];

  for (const candidate of nativeCandidates) {
    if (!candidate) continue;
    const cancelNativeFn =
      candidate.cancelAllAlarmsAsync ??
      candidate.cancelAllAlarms ??
      candidate.cancelAllNativeAdhanAlarmsAsync ??
      candidate.cancelAll;
    if (typeof cancelNativeFn === 'function') {
      tasks.push(Promise.resolve((cancelNativeFn as () => unknown)()));
    }
  }

  await Promise.allSettled(tasks);
}

export async function exportEncryptedBackupAsync(passphrase: string): Promise<boolean> {
  const salt = Crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveBackupKey(passphrase, salt);
  const payload = await buildPayload();
  const plainBytes = new TextEncoder().encode(JSON.stringify(payload));
  const sealed = await Crypto.aesEncryptAsync(plainBytes, key);
  const envelope: EncryptedEnvelope = {
    format: ENCRYPTED_MAGIC,
    saltB64: bytesToB64(salt),
    payloadB64: await sealed.combined('base64'),
  };
  const file = new File(Paths.cache, `nafsi-backup-${Date.now()}.nafsibak`);
  file.create({ overwrite: true });
  file.write(JSON.stringify(envelope));
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, { dialogTitle: 'حفظ النسخة المشفرة — صحبة القرآن' });
  return true;
}

export async function exportLocalBackupAsync(): Promise<boolean> {
  const file = new File(Paths.cache, `nafsi-backup-${Date.now()}.json`);
  file.create({ overwrite: true });
  const payload = await buildPayload();
  file.write(JSON.stringify(payload, null, 2));
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'حفظ نسخة صحبة القرآن الاحتياطية' });
  return true;
}

export async function importLocalBackupAsync(passphrase?: string): Promise<NafsiBackupPayload | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]?.uri) return null;
  const content = await new File(picked.assets[0].uri).text();
  let rawObj: Partial<NafsiBackupPayload & EncryptedEnvelope>;
  try {
    rawObj = JSON.parse(content) as Partial<NafsiBackupPayload & EncryptedEnvelope>;
  } catch {
    throw new Error('الملف المختار غير صالح أو لا يطابق صيغة النسخة الاحتياطية.');
  }

  let parsed: Partial<NafsiBackupPayload>;
  if (rawObj.format === ENCRYPTED_MAGIC && rawObj.saltB64 && rawObj.payloadB64) {
    if (!passphrase || passphrase.trim().length < 6) {
      throw new Error('هذه النسخة مشفرة؛ أدخل كلمة مرور فك التشفير أولاً.');
    }
    try {
      const key = await deriveBackupKey(passphrase, b64ToBytes(rawObj.saltB64));
      const sealed = Crypto.AESSealedData.fromCombined(rawObj.payloadB64);
      const plain = await Crypto.aesDecryptAsync(sealed, key);
      parsed = JSON.parse(new TextDecoder().decode(plain).replace(/\0+$/, '')) as Partial<NafsiBackupPayload>;
    } catch {
      throw new Error('كلمة مرور فك التشفير غير صحيحة أو الملف تالف.');
    }
  } else {
    parsed = rawObj;
  }

  if (parsed.schemaVersion !== 3 || !parsed.quran || !parsed.dhikr || !parsed.nafsi || !parsed.prefs) {
    throw new Error('ملف النسخة الاحتياطية غير متوافق أو كلمة المرور غير صحيحة.');
  }
  useQuranStore.setState({ ...parsed.quran });
  useDhikrStore.setState({ ...parsed.dhikr });
  useNafsiStore.setState({ ...parsed.nafsi });
  if (parsed.fasting) {
    useFastingStore.setState({
      qadaOwedCount: Number(parsed.fasting.qadaOwedCount) || 0,
      qadaCompletedCount: Number(parsed.fasting.qadaCompletedCount) || 0,
      fastedDates: parsed.fasting.fastedDates ?? {},
      excuseModeActive: Boolean(parsed.fasting.excuseModeActive),
      excuseStartDateKey: parsed.fasting.excuseStartDateKey ?? null,
      excuseLoggedDates: parsed.fasting.excuseLoggedDates ?? {},
    });
  }
  if (parsed.majalisStats) {
    useMajalisStatsStore.setState({
      totalRounds: Number(parsed.majalisStats.totalRounds) || 0,
      totalQuestions: Number(parsed.majalisStats.totalQuestions) || 0,
      totalCorrect: Number(parsed.majalisStats.totalCorrect) || 0,
      bestStreak: Number(parsed.majalisStats.bestStreak) || 0,
      seenIds: Array.isArray(parsed.majalisStats.seenIds) ? parsed.majalisStats.seenIds : [],
      categoryStats: parsed.majalisStats.categoryStats ?? {},
      unlockedBadges: Array.isArray(parsed.majalisStats.unlockedBadges) ? parsed.majalisStats.unlockedBadges : [],
      todayDateKey: parsed.majalisStats.todayDateKey || formatGregorianDateKey(new Date()),
      todayQuestionsCount: Number(parsed.majalisStats.todayQuestionsCount) || 0,
      todayBestPct: Number(parsed.majalisStats.todayBestPct) || 0,
    });
  }
  if (parsed.prayerStreaks) {
    const restoredLogs = (parsed.prayerStreaks.logsByDate ?? {}) as Record<string, DailyPrayerLogRecord>;
    usePrayerStreakStore.setState({
      logsByDate: restoredLogs,
      excuseDates: parsed.prayerStreaks.excuseDates ?? {},
      longestStreakDays: parsed.prayerStreaks.longestStreakDays ?? 0,
    });
    for (const [dateKey, rec] of Object.entries(restoredLogs)) {
      if (!rec?.prayers) continue;
      for (const pKey of FIVE_PRAYER_KEYS) {
        if (rec.prayers[pKey]) {
          savePrayerLogSync(dateKey, pKey, true, rec.onTime?.[pKey] !== false);
        }
      }
    }
    usePrayerStreakStore.getState().recomputePrayerStreak();
  }
  if (parsed.progressRecords && typeof parsed.progressRecords === 'object') {
    const importedRecords = parsed.progressRecords as Record<string, unknown>;
    await Promise.all(
      PROGRESS_STORAGE_KEYS.map(async (key) => {
        if (Object.prototype.hasOwnProperty.call(importedRecords, key)) {
          const rawValue = importedRecords[key];
          if (typeof rawValue === 'string') {
            await AsyncStorage.setItem(key, rawValue);
            return;
          }
          if (rawValue !== null && rawValue !== undefined) {
            await AsyncStorage.setItem(key, JSON.stringify(rawValue));
            return;
          }
        }
        await AsyncStorage.removeItem(key).catch(() => {});
      }),
    );
  }
  useAppPrefsStore.getState().updatePrefs(parsed.prefs as Partial<AppPrefsState>);
  return parsed as NafsiBackupPayload;
}

export async function resetAllLocalUserDataAsync(): Promise<void> {
  const today = formatGregorianDateKey(new Date());
  requestCancelSurahDownload();
  resetPrayerPromptDbSync();

  await Promise.allSettled([
    clearOfflineAudioCacheAsync(),
    clearExtraTafsirCacheAsync(),
    resetWirdPlannerToFreshAsync(),
    clearDorarCacheAsync(),
    clearSecureStoreKeysAsync(),
  ]);

  const existingKeys = await AsyncStorage.getAllKeys().catch(() => [] as readonly string[]);
  const keysToRemove = Array.from(
    new Set<string>([
      ...existingKeys,
      'nafsi_answered_prompts_v1',
      'nafsi-salafi-tafsir-v1',
      ...PROGRESS_STORAGE_KEYS,
    ]),
  );
  if (keysToRemove.length > 0) {
    await AsyncStorage.multiRemove(keysToRemove).catch(() => {});
  }
  await AsyncStorage.clear().catch(() => {});

  usePrayerStreakStore.getState().resetAllStreakState();
  useNafsiStore.setState({
    selectedCityId: 'riyadh',
    characterGender: 'male',
    completedWindowsByDate: {},
    completedSunanByDate: {},
    shareGoodCount: 0,
    muhasabahCount: 0,
    customGlbUrl: '',
    lastActivityFeedback: null,
    lastActiveDateKey: today,
  });
  useDhikrStore.setState({
    totalTasbeehCount: 0,
    afterPrayerRotationIndex: 0,
    leftForAllahCount: 0,
    lastLeftForAllahDate: null,
    completedPresetIdsToday: [],
    lastCompletedDateKey: today,
  });
  useFastingStore.setState({
    qadaOwedCount: 0,
    qadaCompletedCount: 0,
    fastedDates: {},
    excuseModeActive: false,
    excuseStartDateKey: null,
    excuseLoggedDates: {},
  });

  // Reset all Quran reading & display preferences (fontSize, mushafTheme, tajweedEnabled, reciterId, hidePlayerBar, etc.)
  const quranStoreApi = useQuranStore as unknown as {
    getInitialState?: () => ReturnType<typeof useQuranStore.getState>;
    persist?: { clearStorage?: () => Promise<void> | void };
  };
  if (typeof quranStoreApi.getInitialState === 'function') {
    useQuranStore.setState(quranStoreApi.getInitialState(), true);
  } else {
    useQuranStore.setState({
      lastPage: 1,
      lastSurah: 1,
      lastAyah: 1,
      bookmarks: [],
      ayahBookmarks: [],
    });
  }
  if (typeof quranStoreApi.persist?.clearStorage === 'function') {
    await Promise.resolve(quranStoreApi.persist.clearStorage()).catch(() => {});
  }

  useMajalisStatsStore.setState({
    totalRounds: 0,
    totalQuestions: 0,
    totalCorrect: 0,
    bestStreak: 0,
    seenIds: [],
    categoryStats: {},
    unlockedBadges: [],
    todayDateKey: today,
    todayQuestionsCount: 0,
    todayBestPct: 0,
  });
  useEncyclopediaStore.setState({
    favoriteAsmaIds: [],
    favoriteDuaIds: [],
    favoriteHadithIds: [],
    dailyDhikrCounts: {},
    dailyDhikrDateKey: today,
  });
  useTravelStore.setState({ homeCoords: null, lastDistanceKm: 0, stayIntent: 'unknown' });
  useAppPrefsStore.getState().resetPrefsToDefaults();
  useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true });

  // Cancel all scheduled/displayed notifications and native adhan alarms after resetting prefs
  await cancelAllAlarmsAndNotificationsAsync();
}

export const wipeAllUserData = resetAllLocalUserDataAsync;