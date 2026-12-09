import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { NafsiBackupPayload } from '@/lib/localBackupTypes';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { AppPrefsState } from '@/types/settings';

export type { NafsiBackupPayload };

export async function exportLocalBackupAsync(): Promise<boolean> {
  const p = useAppPrefsStore.getState();
  const q = useQuranStore.getState();
  const d = useDhikrStore.getState();
  const n = useNafsiStore.getState();
  const payload: NafsiBackupPayload = {
    schemaVersion: 3, exportedAtIso: new Date().toISOString(),
    quran: { lastPage: q.lastPage, lastSurah: q.lastSurah, lastAyah: q.lastAyah, bookmarks: q.bookmarks, ayahBookmarks: q.ayahBookmarks, fontSize: q.fontSize, mushafTheme: q.mushafTheme, keepScreenAwake: q.keepScreenAwake, tafsirSource: q.tafsirSource },
    dhikr: { totalTasbeehCount: d.totalTasbeehCount, afterPrayerRotationIndex: d.afterPrayerRotationIndex, leftForAllahCount: d.leftForAllahCount },
    nafsi: { selectedCityId: n.selectedCityId, characterGender: n.characterGender, completedWindowsByDate: n.completedWindowsByDate, completedSunanByDate: n.completedSunanByDate, shareGoodCount: n.shareGoodCount, muhasabahCount: n.muhasabahCount },
    prefs: { appThemeId: p.appThemeId, muezzin: p.muezzin, adhanEnabled: p.adhanEnabled, preReminderMinutes: p.preReminderMinutes, iqamahReminderMinutes: p.iqamahReminderMinutes, calculationMethod: p.calculationMethod, asrJuristic: p.asrJuristic, manualMinuteOffsets: p.manualMinuteOffsets, nafilahReminders: p.nafilahReminders, graphicsQuality: p.graphicsQuality, dailyWirdTargetPages: p.dailyWirdTargetPages, quranLineHeightMultiplier: p.quranLineHeightMultiplier },
  };
  const fileUri = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? ''}nafsi-backup-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2), { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(fileUri, { mimeType: 'application/json', dialogTitle: 'حفظ نسخة نفسي الاحتياطية (محلية 100%)' });
  return true;
}

export async function importLocalBackupAsync(): Promise<NafsiBackupPayload | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]?.uri) return null;
  const content = await FileSystem.readAsStringAsync(picked.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
  const parsed = JSON.parse(content) as Partial<NafsiBackupPayload>;
  if (parsed.schemaVersion !== 3 || !parsed.quran || !parsed.dhikr || !parsed.nafsi || !parsed.prefs) {
    throw new Error('ملف النسخة الاحتياطية غير متوافق مع نفسي.');
  }
  useQuranStore.setState({ ...parsed.quran });
  useDhikrStore.setState({ ...parsed.dhikr });
  useNafsiStore.setState({ ...parsed.nafsi });
  useAppPrefsStore.getState().updatePrefs(parsed.prefs as Partial<AppPrefsState>);
  return parsed as NafsiBackupPayload;
}
