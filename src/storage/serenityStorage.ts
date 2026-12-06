import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_CITY_ID, PrayerKey } from '../utils/nafsiTimeEngine';

export type UserMoodState = 'resting' | 'heavy' | 'steady' | 'serene';
export type CharacterGender = 'boy' | 'girl';

export interface NotificationPreferences {
  prayersEnabled: boolean;
  prayerLeadMinutes: 0 | 5 | 10 | 15;
  timeLinkedDhikrEnabled: boolean;
  lastThirdEnabled: boolean;
  dailyHarvestReminderEnabled: boolean;
  harvestReminderHour: number;
}

export interface DailyRoutineSettings {
  autoTimeSync: boolean;
  sleepStartHour: number;
  wakeHour: number;
}

export interface ContinuityInfo {
  lastActiveDateKey: string;
  consecutiveDays: number;
  status: 'new' | 'steady' | 'returning';
}

export interface DailySerenityRecord {
  dateKey: string;
  serenityIndex: number;
  clearedWeightsCount: number;
  completedRoundsToday: number;
  totalClearedToday: number;
  dhikrCountToday: number;
  breathSessionsToday: number;
  completedDhikrSlots: string[];
  completedPrayers: PrayerKey[];
  userMood: UserMoodState;
  updatedAt: string;
}

const SERENITY_STORAGE_KEY = '@nafsi/daily_serenity_v1';
const CITY_PREF_STORAGE_KEY = '@nafsi/selected_city_v1';
const GENDER_PREF_STORAGE_KEY = '@nafsi/character_gender_v1';
const NOTIFICATION_PREFS_KEY = '@nafsi/notification_prefs_v1';
const ROUTINE_SETTINGS_KEY = '@nafsi/routine_settings_v1';
const CONTINUITY_STORAGE_KEY = '@nafsi/continuity_v1';

const MAX_WEIGHTS_PER_ROUND = 7;
const VALID_PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  prayersEnabled: true,
  prayerLeadMinutes: 5,
  timeLinkedDhikrEnabled: true,
  lastThirdEnabled: false,
  dailyHarvestReminderEnabled: true,
  harvestReminderHour: 21,
};

export const DEFAULT_ROUTINE_SETTINGS: DailyRoutineSettings = {
  autoTimeSync: true,
  sleepStartHour: 22,
  wakeHour: 4,
};

async function safeGetItem(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function safeSetItem(key: string, value: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

async function safeRemoveItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // تجاهل صامت عند تعذر الحذف
  }
}

function isValidPrayerKey(value: unknown): value is PrayerKey {
  return typeof value === 'string' && VALID_PRAYERS.includes(value as PrayerKey);
}

function isValidMoodState(value: unknown): value is UserMoodState {
  return value === 'resting' || value === 'heavy' || value === 'steady' || value === 'serene';
}

function isValidLeadMinutes(value: unknown): value is 0 | 5 | 10 | 15 {
  return value === 0 || value === 5 || value === 10 || value === 15;
}

export function deriveMoodFromSerenity(serenityIndex: number): UserMoodState {
  if (serenityIndex >= 65) {
    return 'serene';
  }
  if (serenityIndex >= 25) {
    return 'steady';
  }
  return 'heavy';
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function clampSerenityIndex(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampClearedWeights(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(MAX_WEIGHTS_PER_ROUND, Math.round(value)));
}

function normalizeNonNegativeInt(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

export function createDefaultSerenityRecord(dateKey: string = getLocalDateKey()): DailySerenityRecord {
  return {
    dateKey,
    serenityIndex: 0,
    clearedWeightsCount: 0,
    completedRoundsToday: 0,
    totalClearedToday: 0,
    dhikrCountToday: 0,
    breathSessionsToday: 0,
    completedDhikrSlots: [],
    completedPrayers: [],
    userMood: 'steady',
    updatedAt: new Date().toISOString(),
  };
}

export async function loadTodaySerenity(): Promise<DailySerenityRecord> {
  const todayKey = getLocalDateKey();
  const defaultRecord = createDefaultSerenityRecord(todayKey);

  try {
    const raw = await safeGetItem(SERENITY_STORAGE_KEY);
    if (!raw) {
      return defaultRecord;
    }

    const parsed = JSON.parse(raw) as Partial<DailySerenityRecord>;
    if (!parsed || parsed.dateKey !== todayKey) {
      await safeSetItem(SERENITY_STORAGE_KEY, JSON.stringify(defaultRecord));
      return defaultRecord;
    }

    const sanitizedPrayers = Array.isArray(parsed.completedPrayers)
      ? Array.from(new Set(parsed.completedPrayers.filter(isValidPrayerKey)))
      : [];
    const sanitizedSlots = Array.isArray(parsed.completedDhikrSlots)
      ? Array.from(
          new Set(parsed.completedDhikrSlots.filter((item): item is string => typeof item === 'string'))
        )
      : [];

    const serenityIndex = clampSerenityIndex(parsed.serenityIndex ?? 0);
    const totalClearedToday = normalizeNonNegativeInt(parsed.totalClearedToday ?? 0);

    return {
      dateKey: todayKey,
      serenityIndex,
      clearedWeightsCount: clampClearedWeights(parsed.clearedWeightsCount ?? 0),
      completedRoundsToday: normalizeNonNegativeInt(parsed.completedRoundsToday ?? 0),
      totalClearedToday,
      dhikrCountToday: normalizeNonNegativeInt(parsed.dhikrCountToday ?? totalClearedToday),
      breathSessionsToday: normalizeNonNegativeInt(parsed.breathSessionsToday ?? 0),
      completedDhikrSlots: sanitizedSlots,
      completedPrayers: sanitizedPrayers,
      userMood: isValidMoodState(parsed.userMood)
        ? parsed.userMood
        : deriveMoodFromSerenity(serenityIndex),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaultRecord;
  }
}

export async function saveTodaySerenity(
  serenityIndex: number,
  clearedWeightsCount: number,
  completedRoundsToday?: number,
  totalClearedToday?: number,
  completedPrayers?: PrayerKey[],
  userMood?: UserMoodState,
  dhikrCountToday?: number,
  breathSessionsToday?: number,
  completedDhikrSlots?: string[]
): Promise<DailySerenityRecord> {
  const todayKey = getLocalDateKey();
  const existing = await loadTodaySerenity();
  const clampedIndex = clampSerenityIndex(serenityIndex);

  const record: DailySerenityRecord = {
    dateKey: todayKey,
    serenityIndex: clampedIndex,
    clearedWeightsCount: clampClearedWeights(clearedWeightsCount),
    completedRoundsToday: normalizeNonNegativeInt(
      completedRoundsToday !== undefined ? completedRoundsToday : existing.completedRoundsToday
    ),
    totalClearedToday: normalizeNonNegativeInt(
      totalClearedToday !== undefined ? totalClearedToday : existing.totalClearedToday
    ),
    dhikrCountToday: normalizeNonNegativeInt(
      dhikrCountToday !== undefined ? dhikrCountToday : existing.dhikrCountToday
    ),
    breathSessionsToday: normalizeNonNegativeInt(
      breathSessionsToday !== undefined ? breathSessionsToday : existing.breathSessionsToday
    ),
    completedDhikrSlots:
      completedDhikrSlots !== undefined
        ? Array.from(new Set(completedDhikrSlots))
        : existing.completedDhikrSlots,
    completedPrayers:
      completedPrayers !== undefined
        ? Array.from(new Set(completedPrayers.filter(isValidPrayerKey)))
        : existing.completedPrayers,
    userMood: userMood !== undefined ? userMood : existing.userMood,
    updatedAt: new Date().toISOString(),
  };

  await safeSetItem(SERENITY_STORAGE_KEY, JSON.stringify(record));
  return record;
}

export async function loadContinuityInfo(): Promise<ContinuityInfo> {
  const todayKey = getLocalDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  try {
    const raw = await safeGetItem(CONTINUITY_STORAGE_KEY);
    if (!raw) {
      return { lastActiveDateKey: '', consecutiveDays: 0, status: 'new' };
    }
    const parsed = JSON.parse(raw) as Partial<ContinuityInfo>;
    const lastKey = typeof parsed.lastActiveDateKey === 'string' ? parsed.lastActiveDateKey : '';
    const days = normalizeNonNegativeInt(parsed.consecutiveDays ?? 0);

    if (!lastKey) {
      return { lastActiveDateKey: '', consecutiveDays: 0, status: 'new' };
    }
    if (lastKey === todayKey || lastKey === yesterdayKey) {
      return { lastActiveDateKey: lastKey, consecutiveDays: Math.max(1, days), status: 'steady' };
    }
    return { lastActiveDateKey: lastKey, consecutiveDays: 0, status: 'returning' };
  } catch {
    return { lastActiveDateKey: '', consecutiveDays: 0, status: 'new' };
  }
}

export async function recordActivityForContinuity(): Promise<ContinuityInfo> {
  const todayKey = getLocalDateKey();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  const current = await loadContinuityInfo();
  let nextDays = 1;
  if (current.lastActiveDateKey === todayKey) {
    nextDays = Math.max(1, current.consecutiveDays);
  } else if (current.lastActiveDateKey === yesterdayKey) {
    nextDays = Math.max(1, current.consecutiveDays) + 1;
  }

  const next: ContinuityInfo = {
    lastActiveDateKey: todayKey,
    consecutiveDays: nextDays,
    status: 'steady',
  };
  await safeSetItem(CONTINUITY_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function togglePrayerCompletionToday(prayerKey: PrayerKey): Promise<DailySerenityRecord> {
  const existing = await loadTodaySerenity();
  const alreadyDone = existing.completedPrayers.includes(prayerKey);
  const nextPrayers = alreadyDone
    ? existing.completedPrayers.filter((item) => item !== prayerKey)
    : [...existing.completedPrayers, prayerKey];
  const nextSerenity = clampSerenityIndex(existing.serenityIndex + (alreadyDone ? -8 : 8));
  if (!alreadyDone) {
    await recordActivityForContinuity();
  }
  return saveTodaySerenity(
    nextSerenity,
    existing.clearedWeightsCount,
    existing.completedRoundsToday,
    existing.totalClearedToday + (alreadyDone ? 0 : 1),
    nextPrayers,
    existing.userMood,
    existing.dhikrCountToday,
    existing.breathSessionsToday,
    existing.completedDhikrSlots
  );
}

export async function saveUserMoodToday(mood: UserMoodState): Promise<DailySerenityRecord> {
  const existing = await loadTodaySerenity();
  return saveTodaySerenity(
    existing.serenityIndex,
    existing.clearedWeightsCount,
    existing.completedRoundsToday,
    existing.totalClearedToday,
    existing.completedPrayers,
    mood,
    existing.dhikrCountToday,
    existing.breathSessionsToday,
    existing.completedDhikrSlots
  );
}

export async function recordNafsiDhikrPulse(boostAmount: number = 4): Promise<DailySerenityRecord> {
  const existing = await loadTodaySerenity();
  const nextSerenity = clampSerenityIndex(existing.serenityIndex + boostAmount);
  await recordActivityForContinuity();
  return saveTodaySerenity(
    nextSerenity,
    existing.clearedWeightsCount,
    existing.completedRoundsToday,
    existing.totalClearedToday + 1,
    existing.completedPrayers,
    existing.userMood === 'resting' ? 'steady' : existing.userMood,
    existing.dhikrCountToday + 1,
    existing.breathSessionsToday,
    existing.completedDhikrSlots
  );
}

export async function recordTimeLinkedDhikrDone(slotKey: string): Promise<DailySerenityRecord> {
  const existing = await loadTodaySerenity();
  const nextSlots = existing.completedDhikrSlots.includes(slotKey)
    ? existing.completedDhikrSlots
    : [...existing.completedDhikrSlots, slotKey];
  const nextSerenity = clampSerenityIndex(existing.serenityIndex + 6);
  await recordActivityForContinuity();
  return saveTodaySerenity(
    nextSerenity,
    existing.clearedWeightsCount,
    existing.completedRoundsToday,
    existing.totalClearedToday + 1,
    existing.completedPrayers,
    existing.userMood,
    existing.dhikrCountToday + 1,
    existing.breathSessionsToday,
    nextSlots
  );
}

export async function loadSelectedCityId(): Promise<string> {
  const saved = await safeGetItem(CITY_PREF_STORAGE_KEY);
  return saved && saved.trim().length > 0 ? saved : DEFAULT_CITY_ID;
}

export async function saveSelectedCityId(cityId: string): Promise<void> {
  await safeSetItem(CITY_PREF_STORAGE_KEY, cityId);
}

export async function loadCharacterGender(): Promise<CharacterGender> {
  const saved = await safeGetItem(GENDER_PREF_STORAGE_KEY);
  return saved === 'girl' ? 'girl' : 'boy';
}

export async function saveCharacterGender(gender: CharacterGender): Promise<void> {
  await safeSetItem(GENDER_PREF_STORAGE_KEY, gender);
}

export async function loadNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    const raw = await safeGetItem(NOTIFICATION_PREFS_KEY);
    if (!raw) {
      return DEFAULT_NOTIFICATION_PREFS;
    }
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      prayersEnabled:
        typeof parsed.prayersEnabled === 'boolean'
          ? parsed.prayersEnabled
          : DEFAULT_NOTIFICATION_PREFS.prayersEnabled,
      prayerLeadMinutes: isValidLeadMinutes(parsed.prayerLeadMinutes)
        ? parsed.prayerLeadMinutes
        : DEFAULT_NOTIFICATION_PREFS.prayerLeadMinutes,
      timeLinkedDhikrEnabled:
        typeof parsed.timeLinkedDhikrEnabled === 'boolean'
          ? parsed.timeLinkedDhikrEnabled
          : DEFAULT_NOTIFICATION_PREFS.timeLinkedDhikrEnabled,
      lastThirdEnabled:
        typeof parsed.lastThirdEnabled === 'boolean'
          ? parsed.lastThirdEnabled
          : DEFAULT_NOTIFICATION_PREFS.lastThirdEnabled,
      dailyHarvestReminderEnabled:
        typeof parsed.dailyHarvestReminderEnabled === 'boolean'
          ? parsed.dailyHarvestReminderEnabled
          : DEFAULT_NOTIFICATION_PREFS.dailyHarvestReminderEnabled,
      harvestReminderHour:
        typeof parsed.harvestReminderHour === 'number' &&
        parsed.harvestReminderHour >= 0 &&
        parsed.harvestReminderHour <= 23
          ? Math.floor(parsed.harvestReminderHour)
          : DEFAULT_NOTIFICATION_PREFS.harvestReminderHour,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export async function saveNotificationPreferences(prefs: NotificationPreferences): Promise<void> {
  await safeSetItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
}

export async function loadDailyRoutineSettings(): Promise<DailyRoutineSettings> {
  try {
    const raw = await safeGetItem(ROUTINE_SETTINGS_KEY);
    if (!raw) {
      return DEFAULT_ROUTINE_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<DailyRoutineSettings>;
    return {
      autoTimeSync:
        typeof parsed.autoTimeSync === 'boolean'
          ? parsed.autoTimeSync
          : DEFAULT_ROUTINE_SETTINGS.autoTimeSync,
      sleepStartHour:
        typeof parsed.sleepStartHour === 'number' &&
        (parsed.sleepStartHour === 0 ||
          (parsed.sleepStartHour >= 18 && parsed.sleepStartHour <= 23))
          ? Math.floor(parsed.sleepStartHour)
          : DEFAULT_ROUTINE_SETTINGS.sleepStartHour,
      wakeHour:
        typeof parsed.wakeHour === 'number' &&
        parsed.wakeHour >= 2 &&
        parsed.wakeHour <= 8
          ? Math.floor(parsed.wakeHour)
          : DEFAULT_ROUTINE_SETTINGS.wakeHour,
    };
  } catch {
    return DEFAULT_ROUTINE_SETTINGS;
  }
}

export async function saveDailyRoutineSettings(settings: DailyRoutineSettings): Promise<void> {
  await safeSetItem(ROUTINE_SETTINGS_KEY, JSON.stringify(settings));
}

export async function clearSerenityStorageKeys(): Promise<void> {
  await Promise.all([
    safeRemoveItem(SERENITY_STORAGE_KEY),
    safeRemoveItem(CONTINUITY_STORAGE_KEY),
  ]);
}
