import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DailySerenityRecord {
  dateKey: string;
  serenityIndex: number;
  clearedWeightsCount: number;
  completedRoundsToday: number;
  totalClearedToday: number;
  updatedAt: string;
}

const SERENITY_STORAGE_KEY = '@nafsi/daily_serenity_v1';
const MAX_WEIGHTS_PER_ROUND = 7;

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
    updatedAt: new Date().toISOString(),
  };
}

export async function loadTodaySerenity(): Promise<DailySerenityRecord> {
  const todayKey = getLocalDateKey();
  const defaultRecord = createDefaultSerenityRecord(todayKey);

  try {
    const raw = await AsyncStorage.getItem(SERENITY_STORAGE_KEY);
    if (!raw) {
      return defaultRecord;
    }

    const parsed = JSON.parse(raw) as Partial<DailySerenityRecord>;
    if (!parsed || parsed.dateKey !== todayKey) {
      await AsyncStorage.setItem(SERENITY_STORAGE_KEY, JSON.stringify(defaultRecord));
      return defaultRecord;
    }

    return {
      dateKey: todayKey,
      serenityIndex: clampSerenityIndex(parsed.serenityIndex ?? 0),
      clearedWeightsCount: clampClearedWeights(parsed.clearedWeightsCount ?? 0),
      completedRoundsToday: normalizeNonNegativeInt(parsed.completedRoundsToday ?? 0),
      totalClearedToday: normalizeNonNegativeInt(parsed.totalClearedToday ?? 0),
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
  totalClearedToday?: number
): Promise<DailySerenityRecord> {
  const todayKey = getLocalDateKey();
  const existing = await loadTodaySerenity();

  const record: DailySerenityRecord = {
    dateKey: todayKey,
    serenityIndex: clampSerenityIndex(serenityIndex),
    clearedWeightsCount: clampClearedWeights(clearedWeightsCount),
    completedRoundsToday: normalizeNonNegativeInt(
      completedRoundsToday !== undefined ? completedRoundsToday : existing.completedRoundsToday
    ),
    totalClearedToday: normalizeNonNegativeInt(
      totalClearedToday !== undefined ? totalClearedToday : existing.totalClearedToday
    ),
    updatedAt: new Date().toISOString(),
  };

  await AsyncStorage.setItem(SERENITY_STORAGE_KEY, JSON.stringify(record));
  return record;
}
