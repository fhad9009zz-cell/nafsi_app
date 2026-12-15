import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { NafsiBackupPayload } from '@/lib/localBackupTypes';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useFastingStore } from '@/store/useFastingStore';
import { usePrayerStreakStore, type DailyPrayerLogRecord } from '@/store/usePrayerStreakStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resetPrayerPromptDbSync } from '@/lib/prayerPromptDb';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { resetWirdPlannerToFreshAsync } from '@/lib/quranPlannerDb';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useQuranStore } from '@/store/useQuranStore';
import { useTravelStore } from '@/store/useTravelStore';
import type { AppPrefsState } from '@/types/settings';

export type { NafsiBackupPayload };

const ENCRYPTED_MAGIC = 'nafsi-backup-v1';

interface EncryptedEnvelope {
  format: typeof ENCRYPTED_MAGIC;
  saltB64: string;
  payloadB64: string;
}

function buildPayload(): NafsiBackupPayload {
  const p = useAppPrefsStore.getState();
  const q = useQuranStore.getState();
  const d = useDhikrStore.getState();
  const n = useNafsiStore.getState();
  const f = useFastingStore.getState();
  const ps = usePrayerStreakStore.getState();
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
    prayerStreaks: { logsByDate: ps.logsByDate, excuseDates: ps.excuseDates, longestStreakDays: ps.longestStreakDays },
    prefs: {
      appThemeId: p.appThemeId, muezzin: p.muezzin, adhanEnabled: p.adhanEnabled,
      preReminderMinutes: p.preReminderMinutes, iqamahReminderMinutes: p.iqamahReminderMinutes,
      calculationMethod: p.calculationMethod, asrJuristic: p.asrJuristic,
      manualMinuteOffsets: p.manualMinuteOffsets, nafilahReminders: p.nafilahReminders,
      graphicsQuality: p.graphicsQuality, dailyWirdTargetPages: p.dailyWirdTargetPages,
      quranLineHeightMultiplier: p.quranLineHeightMultiplier,
    },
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

export async function exportEncryptedBackupAsync(passphrase: string): Promise<boolean> {
  const salt = Crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveBackupKey(passphrase, salt);
  const plainBytes = new TextEncoder().encode(JSON.stringify(buildPayload()));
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
  file.write(JSON.stringify(buildPayload(), null, 2));
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'حفظ نسخة صحبة القرآن الاحتياطية' });
  return true;
}

export async function importLocalBackupAsync(passphrase?: string): Promise<NafsiBackupPayload | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]?.uri) return null;
  const content = await new File(picked.assets[0].uri).text();
  const rawObj = JSON.parse(content) as Partial<NafsiBackupPayload & EncryptedEnvelope>;

  let parsed: Partial<NafsiBackupPayload>;
  if (rawObj.format === ENCRYPTED_MAGIC && rawObj.saltB64 && rawObj.payloadB64) {
    if (!passphrase || passphrase.trim().length < 6) {
      throw new Error('هذه النسخة مشفرة؛ أدخل كلمة مرور فك التشفير أولاً.');
    }
    const key = await deriveBackupKey(passphrase, b64ToBytes(rawObj.saltB64));
    const sealed = Crypto.AESSealedData.fromCombined(rawObj.payloadB64);
    const plain = await Crypto.aesDecryptAsync(sealed, key);
    parsed = JSON.parse(new TextDecoder().decode(plain).replace(/\0+$/, '')) as Partial<NafsiBackupPayload>;
  } else {
    parsed = rawObj;
  }

  if (parsed.schemaVersion !== 3 || !parsed.quran || !parsed.dhikr || !parsed.nafsi || !parsed.prefs) {
    throw new Error('ملف النسخة الاحتياطية غير متوافق أو كلمة المرور غير صحيحة.');
  }
  useQuranStore.setState({ ...parsed.quran });
  useDhikrStore.setState({ ...parsed.dhikr });
  useNafsiStore.setState({ ...parsed.nafsi });
  if (parsed.fasting) useFastingStore.setState({ ...parsed.fasting });
  if (parsed.prayerStreaks) {
    usePrayerStreakStore.setState({ logsByDate: (parsed.prayerStreaks.logsByDate ?? {}) as Record<string, DailyPrayerLogRecord>, excuseDates: parsed.prayerStreaks.excuseDates ?? {}, longestStreakDays: parsed.prayerStreaks.longestStreakDays ?? 0 });
    usePrayerStreakStore.getState().recomputePrayerStreak();
  }
  useAppPrefsStore.getState().updatePrefs(parsed.prefs as Partial<AppPrefsState>);
  return parsed as NafsiBackupPayload;
}

export async function resetAllLocalUserDataAsync(): Promise<void> {
  const today = formatGregorianDateKey(new Date());
  resetPrayerPromptDbSync();
  usePrayerStreakStore.getState().resetAllStreakState();
  useNafsiStore.setState({ selectedCityId: 'riyadh', characterGender: 'male', completedWindowsByDate: {}, completedSunanByDate: {}, shareGoodCount: 0, muhasabahCount: 0, customGlbUrl: '', lastActivityFeedback: null, lastActiveDateKey: today });
  useDhikrStore.setState({ totalTasbeehCount: 0, afterPrayerRotationIndex: 0, leftForAllahCount: 0, lastLeftForAllahDate: null, completedPresetIdsToday: [], lastCompletedDateKey: today });
  useFastingStore.setState({ qadaOwedCount: 0, qadaCompletedCount: 0, fastedDates: {}, excuseModeActive: false, excuseStartDateKey: null, excuseLoggedDates: {} });
  useQuranStore.setState({ lastPage: 1, lastSurah: 1, lastAyah: 1, bookmarks: [], ayahBookmarks: [] });
  useMajalisStatsStore.setState({ totalRounds: 0, totalQuestions: 0, totalCorrect: 0, bestStreak: 0, seenIds: [], categoryStats: {}, unlockedBadges: [], todayDateKey: today, todayQuestionsCount: 0, todayBestPct: 0 });
  useEncyclopediaStore.setState({ favoriteAsmaIds: [], favoriteDuaIds: [], favoriteHadithIds: [], dailyDhikrCounts: {}, dailyDhikrDateKey: today });
  useTravelStore.setState({ homeCoords: null, lastDistanceKm: 0, stayIntent: 'unknown' });
  useAppPrefsStore.getState().resetPrefsToDefaults();
  useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true });
  await AsyncStorage.removeItem('nafsi_answered_prompts_v1').catch(() => {});
  await resetWirdPlannerToFreshAsync();
}
