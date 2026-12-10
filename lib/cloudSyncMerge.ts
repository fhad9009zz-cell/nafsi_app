import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useQuranStore } from '@/store/useQuranStore';

export interface CloudSyncSnapshot {
  schemaVersion: 1;
  clientUpdatedAtMs: number;
  quran: Pick<ReturnType<typeof useQuranStore.getState>, 'lastPage' | 'lastSurah' | 'lastAyah' | 'bookmarks' | 'ayahBookmarks' | 'fontSize' | 'viewMode' | 'mushafTheme' | 'thematicColoringEnabled' | 'thematicScheme' | 'tajweedEnabled' | 'tajweedPalette' | 'tajweedUnderlines' | 'hasSeenTajweedNotice' | 'keepScreenAwake' | 'reciterId' | 'tafsirSource'>;
  dhikr: Pick<ReturnType<typeof useDhikrStore.getState>, 'totalTasbeehCount' | 'afterPrayerRotationIndex' | 'leftForAllahCount' | 'lastLeftForAllahDate' | 'completedPresetIdsToday' | 'lastCompletedDateKey'>;
  nafsi: Pick<ReturnType<typeof useNafsiStore.getState>, 'selectedCityId' | 'characterGender' | 'completedWindowsByDate' | 'completedSunanByDate' | 'shareGoodCount' | 'muhasabahCount' | 'customGlbUrl' | 'lastActiveDateKey'>;
  fasting: Pick<ReturnType<typeof useFastingStore.getState>, 'qadaOwedCount' | 'qadaCompletedCount' | 'fastedDates' | 'excuseModeActive' | 'excuseStartDateKey' | 'excuseLoggedDates'>;
  majalis: Pick<ReturnType<typeof useMajalisStatsStore.getState>, 'totalRounds' | 'totalQuestions' | 'totalCorrect'>;
  prefs: Pick<ReturnType<typeof useAppPrefsStore.getState>, 'preferredSoundEnabled' | 'adhanEnabled' | 'preReminderEnabled' | 'muezzin' | 'locationMode' | 'customCoords' | 'calculationMethod' | 'asrJuristic' | 'manualMinuteOffsets' | 'preReminderMinutes' | 'iqamahReminderMinutes' | 'nafilahReminders' | 'quietDuringPrayer' | 'quranLineHeightMultiplier' | 'dailyWirdTargetPages' | 'hapticOnEachTasbih' | 'hapticOnMilestone' | 'rotateAfterPrayerFormulas' | 'showPhalangesGuide' | 'discreetHideCounters' | 'contributeUmmahPulse' | 'appThemeId' | 'cardShapePreset' | 'syncMushafWithAppTheme' | 'graphicsQuality' | 'reduceMotion' | 'startupScreen'>;
}

export function captureLocalSyncSnapshot(clientUpdatedAtMs: number): CloudSyncSnapshot {
  const q = useQuranStore.getState(); const d = useDhikrStore.getState();
  const n = useNafsiStore.getState(); const f = useFastingStore.getState();
  const m = useMajalisStatsStore.getState(); const p = useAppPrefsStore.getState();
  return {
    schemaVersion: 1, clientUpdatedAtMs,
    quran: { lastPage: q.lastPage, lastSurah: q.lastSurah, lastAyah: q.lastAyah, bookmarks: [...q.bookmarks], ayahBookmarks: [...(q.ayahBookmarks ?? [])], fontSize: q.fontSize, viewMode: q.viewMode, mushafTheme: q.mushafTheme, thematicColoringEnabled: q.thematicColoringEnabled, thematicScheme: q.thematicScheme, tajweedEnabled: q.tajweedEnabled, tajweedPalette: q.tajweedPalette, tajweedUnderlines: q.tajweedUnderlines, hasSeenTajweedNotice: q.hasSeenTajweedNotice, keepScreenAwake: q.keepScreenAwake, reciterId: q.reciterId, tafsirSource: q.tafsirSource },
    dhikr: { totalTasbeehCount: d.totalTasbeehCount, afterPrayerRotationIndex: d.afterPrayerRotationIndex, leftForAllahCount: d.leftForAllahCount, lastLeftForAllahDate: d.lastLeftForAllahDate, completedPresetIdsToday: [...d.completedPresetIdsToday], lastCompletedDateKey: d.lastCompletedDateKey },
    nafsi: { selectedCityId: n.selectedCityId, characterGender: n.characterGender, completedWindowsByDate: { ...n.completedWindowsByDate }, completedSunanByDate: { ...n.completedSunanByDate }, shareGoodCount: n.shareGoodCount, muhasabahCount: n.muhasabahCount, customGlbUrl: n.customGlbUrl, lastActiveDateKey: n.lastActiveDateKey },
    fasting: { qadaOwedCount: f.qadaOwedCount, qadaCompletedCount: f.qadaCompletedCount, fastedDates: { ...f.fastedDates }, excuseModeActive: f.excuseModeActive, excuseStartDateKey: f.excuseStartDateKey, excuseLoggedDates: { ...f.excuseLoggedDates } },
    majalis: { totalRounds: m.totalRounds, totalQuestions: m.totalQuestions, totalCorrect: m.totalCorrect },
    prefs: { preferredSoundEnabled: p.preferredSoundEnabled, adhanEnabled: p.adhanEnabled, preReminderEnabled: p.preReminderEnabled, muezzin: p.muezzin, locationMode: p.locationMode, customCoords: p.customCoords, calculationMethod: p.calculationMethod, asrJuristic: p.asrJuristic, manualMinuteOffsets: { ...p.manualMinuteOffsets }, preReminderMinutes: p.preReminderMinutes, iqamahReminderMinutes: p.iqamahReminderMinutes, nafilahReminders: { ...p.nafilahReminders }, quietDuringPrayer: p.quietDuringPrayer, quranLineHeightMultiplier: p.quranLineHeightMultiplier, dailyWirdTargetPages: p.dailyWirdTargetPages, hapticOnEachTasbih: p.hapticOnEachTasbih, hapticOnMilestone: p.hapticOnMilestone, rotateAfterPrayerFormulas: p.rotateAfterPrayerFormulas, showPhalangesGuide: p.showPhalangesGuide, discreetHideCounters: p.discreetHideCounters, contributeUmmahPulse: p.contributeUmmahPulse, appThemeId: p.appThemeId, cardShapePreset: p.cardShapePreset, syncMushafWithAppTheme: p.syncMushafWithAppTheme, graphicsQuality: p.graphicsQuality, reduceMotion: p.reduceMotion, startupScreen: p.startupScreen },
  };
}

function mergeDateLists<T extends string>(a: Record<string, T[]>, b: Record<string, T[]>): Record<string, T[]> {
  const out: Record<string, T[]> = { ...a };
  for (const k of Object.keys(b)) out[k] = Array.from(new Set([...(out[k] ?? []), ...(b[k] ?? [])]));
  return out;
}

export function isFreshDefaultLocal(s: CloudSyncSnapshot): boolean {
  return s.quran.lastPage === 1 && s.quran.lastSurah === 1 && s.quran.lastAyah === 1
    && s.quran.bookmarks.length === 0 && s.quran.ayahBookmarks.length === 0
    && s.dhikr.totalTasbeehCount === 0 && Object.keys(s.nafsi.completedWindowsByDate).length === 0
    && Object.keys(s.fasting.fastedDates).length === 0 && s.majalis.totalRounds === 0;
}

export function mergeCloudSnapshots(local: CloudSyncSnapshot, remote: CloudSyncSnapshot | null): CloudSyncSnapshot {
  if (!remote || remote.schemaVersion !== 1) return local;
  const preferRemote = isFreshDefaultLocal(local) || remote.clientUpdatedAtMs > local.clientUpdatedAtMs;
  const primary = preferRemote ? remote : local;
  const ayahMap = new Map<string, CloudSyncSnapshot['quran']['ayahBookmarks'][number]>();
  for (const item of [...remote.quran.ayahBookmarks, ...local.quran.ayahBookmarks]) {
    const k = `${item.surah}:${item.ayah}`;
    const prev = ayahMap.get(k);
    if (!prev || item.createdAt >= prev.createdAt) ayahMap.set(k, item);
  }
  const sameDhikrDay = local.dhikr.lastCompletedDateKey === remote.dhikr.lastCompletedDateKey;
  return {
    schemaVersion: 1,
    clientUpdatedAtMs: Math.max(local.clientUpdatedAtMs, remote.clientUpdatedAtMs, Date.now()),
    quran: { ...primary.quran, bookmarks: Array.from(new Set([...local.quran.bookmarks, ...remote.quran.bookmarks])).sort((a, b) => a - b), ayahBookmarks: Array.from(ayahMap.values()).sort((a, b) => b.createdAt - a.createdAt), hasSeenTajweedNotice: local.quran.hasSeenTajweedNotice || remote.quran.hasSeenTajweedNotice },
    dhikr: { totalTasbeehCount: Math.max(local.dhikr.totalTasbeehCount, remote.dhikr.totalTasbeehCount), afterPrayerRotationIndex: primary.dhikr.afterPrayerRotationIndex, leftForAllahCount: Math.max(local.dhikr.leftForAllahCount, remote.dhikr.leftForAllahCount), lastLeftForAllahDate: primary.dhikr.lastLeftForAllahDate, completedPresetIdsToday: sameDhikrDay ? Array.from(new Set([...local.dhikr.completedPresetIdsToday, ...remote.dhikr.completedPresetIdsToday])) : primary.dhikr.completedPresetIdsToday, lastCompletedDateKey: primary.dhikr.lastCompletedDateKey },
    nafsi: { ...primary.nafsi, completedWindowsByDate: mergeDateLists(local.nafsi.completedWindowsByDate, remote.nafsi.completedWindowsByDate), completedSunanByDate: mergeDateLists(local.nafsi.completedSunanByDate, remote.nafsi.completedSunanByDate), shareGoodCount: Math.max(local.nafsi.shareGoodCount, remote.nafsi.shareGoodCount), muhasabahCount: Math.max(local.nafsi.muhasabahCount, remote.nafsi.muhasabahCount) },
    fasting: { qadaOwedCount: primary.fasting.qadaOwedCount, qadaCompletedCount: Math.max(local.fasting.qadaCompletedCount, remote.fasting.qadaCompletedCount), fastedDates: preferRemote ? { ...local.fasting.fastedDates, ...remote.fasting.fastedDates } : { ...remote.fasting.fastedDates, ...local.fasting.fastedDates }, excuseModeActive: primary.fasting.excuseModeActive, excuseStartDateKey: primary.fasting.excuseStartDateKey, excuseLoggedDates: { ...local.fasting.excuseLoggedDates, ...remote.fasting.excuseLoggedDates } },
    majalis: { totalRounds: Math.max(local.majalis.totalRounds, remote.majalis.totalRounds), totalQuestions: Math.max(local.majalis.totalQuestions, remote.majalis.totalQuestions), totalCorrect: Math.max(local.majalis.totalCorrect, remote.majalis.totalCorrect) },
    prefs: { ...primary.prefs, manualMinuteOffsets: { ...primary.prefs.manualMinuteOffsets }, nafilahReminders: { ...primary.prefs.nafilahReminders } },
  };
}

export function applySnapshotToLocalStores(snap: CloudSyncSnapshot): void {
  useQuranStore.setState({ ...snap.quran });
  useDhikrStore.setState({ ...snap.dhikr });
  useNafsiStore.setState({ ...snap.nafsi });
  useFastingStore.setState({ ...snap.fasting });
  useMajalisStatsStore.setState({ ...snap.majalis });
  useAppPrefsStore.getState().updatePrefs(snap.prefs);
  useAppPrefsStore.getState().setAppThemeId(snap.prefs.appThemeId);
}
