import type { AppThemeId } from '@/constants/themePalettes';
import type { CharacterGender, PropheticWindowId } from '@/types/phase2';
import type { AyahBookmark, MushafThemeMode, SelectedTafsirSource } from '@/types/quran';
import type { MuezzinChoice } from '@/types/settings';

export interface NafsiBackupPayload {
  schemaVersion: 3;
  exportedAtIso: string;
  quran: { lastPage: number; lastSurah: number; lastAyah: number; bookmarks: number[]; ayahBookmarks: AyahBookmark[]; fontSize: number; mushafTheme: MushafThemeMode; keepScreenAwake: boolean; tafsirSource: SelectedTafsirSource; };
  dhikr: { totalTasbeehCount: number; afterPrayerRotationIndex: number; leftForAllahCount: number; };
  nafsi: { selectedCityId: string; characterGender: CharacterGender; completedWindowsByDate: Record<string, PropheticWindowId[]>; completedSunanByDate: Record<string, string[]>; shareGoodCount: number; muhasabahCount: number; };
  fasting?: { qadaOwedCount: number; qadaCompletedCount: number; fastedDates: Record<string, 'qada' | 'sunnah'>; excuseModeActive: boolean; excuseStartDateKey: string | null; excuseLoggedDates: Record<string, true>; };
  prayerStreaks?: { logsByDate: Record<string, unknown>; excuseDates?: Record<string, boolean>; longestStreakDays: number; };
  prefs: { appThemeId: AppThemeId; muezzin: MuezzinChoice; adhanEnabled: boolean; [k: string]: unknown; };
}
