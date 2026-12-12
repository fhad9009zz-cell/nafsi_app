import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, MapPin, Moon, Share2, Sparkles } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiBottomDock } from '@/components/nafsi/NafsiBottomDock';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { TravelStatusBanner } from '@/components/nafsi/TravelStatusBanner';
import { OemAdhanGuideModal } from '@/components/settings/OemAdhanGuideModal';
import { StartupPermissionsModal } from '@/components/settings/StartupPermissionsModal';
import { Nafsi3DStage, type Nafsi3DStageHandle } from '@/components/stage/Nafsi3DStage';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { getSunnahForToday } from '@/data/propheticSunan';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import { consumeNativeCompletedTaskIdsAsync } from '@/modules/nafsi-adhan-alarm';
import { getOrCreateDeviceId } from '@/lib/device';
import { shareAppReferralAsync } from '@/lib/externalShare';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { computePropheticDaySnapshot, getDaysUntilRamadan, getTaskCompletionPraiseAr } from '@/lib/propheticTimeEngine';
import { getHijriOccasionTheme } from '@/lib/seasonAtmosphere';
import { completeTodayWirdManuallyAsync, getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { computeEnvironmentEvolution, useNafsiStore } from '@/store/useNafsiStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { evaluateTravelStatus } from '@/lib/travelFiqh';
import { useTravelStore } from '@/store/useTravelStore';
import type { SmartActionWindow } from '@/types/phase2';

function softTap() {
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const stageRef = useRef<Nafsi3DStageHandle>(null);

  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const calculationMethod = useAppPrefsStore((s) => s.calculationMethod);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const asrJuristic = useAppPrefsStore((s) => s.asrJuristic);
  const manualMinuteOffsets = useAppPrefsStore((s) => s.manualMinuteOffsets);
  const contributeUmmahPulse = useAppPrefsStore((s) => s.contributeUmmahPulse);
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const startupPermissionsDone = useAppPrefsStore((s) => s.startupPermissionsDone);
  const { notificationsGranted, exactAlarmGranted } = useAndroidAlarmReadiness();

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const characterGender = useNafsiStore((s) => s.characterGender);
  const completedWindowsByDate = useNafsiStore((s) => s.completedWindowsByDate);
  const completedSunanByDate = useNafsiStore((s) => s.completedSunanByDate);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const lastActivityFeedback = useNafsiStore((s) => s.lastActivityFeedback);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const toggleSunnahCompletion = useNafsiStore((s) => s.toggleSunnahCompletion);
  const clearFeedback = useNafsiStore((s) => s.clearFeedback);

  const [now, setNow] = useState<Date>(() => new Date());
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [oemAdhanOpen, setOemAdhanOpen] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(false);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const isQActive = useQuranAudioStore((s) => s.isActive);
  const isQPlaying = useQuranAudioStore((s) => s.isPlaying);
  const isQuranPlaying = isQActive && isQPlaying;
  const qadaOwed = useFastingStore((s) => s.qadaOwedCount);
  const excuseModeActive = useFastingStore((s) => s.excuseModeActive);
  const travelDistanceKm = useTravelStore((s) => s.lastDistanceKm);
  const travelStayIntent = useTravelStore((s) => s.stayIntent);
  const travelEval = useMemo(() => evaluateTravelStatus(travelDistanceKm, travelStayIntent), [travelDistanceKm, travelStayIntent]);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState('');
  useEffect(() => { void getOrCreateDeviceId().then(setDeviceId).catch(() => {}); }, []);
  const ummahPulse = useUmmahPulse(deviceId, contributeUmmahPulse);
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);

  const syncPendingNotificationTasks = useCallback(() => {
    void consumeNativeCompletedTaskIdsAsync().then((entries) => {
      for (const entry of entries) {
        const [dKey, winId] = entry.split('|');
        if (dKey && winId) toggleWindowCompletion(dKey, winId as never, 'مهمة من الإشعار');
      }
    }).catch(() => {});
  }, [toggleWindowCompletion]);

  const refreshWird = useCallback(() => {
    void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {});
  }, []);

  useFocusEffect(useCallback(() => { setNow(new Date()); refreshWird(); syncPendingNotificationTasks(); }, [refreshWird, syncPendingNotificationTasks]));
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!lastActivityFeedback) return; const t = setTimeout(clearFeedback, 4000); return () => clearTimeout(t); }, [clearFeedback, lastActivityFeedback]);
  useEffect(() => { if (!whisperText) return; const t = setTimeout(() => setWhisperText(null), 3800); return () => clearTimeout(t); }, [whisperText]);

  const snapshot = useMemo(() => computePropheticDaySnapshot(selectedCityId, now, {
    customCoords: locationMode === 'auto_once' ? customCoords : null, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset, isTraveler: travelEval.canShortenAndJoin, isExcuseMode: excuseModeActive,
  }), [selectedCityId, now, locationMode, customCoords, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset, travelEval.canShortenAndJoin, excuseModeActive]);
  const cityPreset = useMemo(() => getCityPresetById(selectedCityId), [selectedCityId]);
  const daysToRamadan = useMemo(() => getDaysUntilRamadan(now, hijriDayOffset), [now, hijriDayOffset]);
  const hijriOccasion = useMemo(() => getHijriOccasionTheme(now, hijriDayOffset), [now, hijriDayOffset]);
  const todaySunnah = useMemo(() => getSunnahForToday(now), [now]);
  const completedWindowIds = completedWindowsByDate[snapshot.gregorianDateKey] ?? [];
  const completedSunnahIds = completedSunanByDate[snapshot.gregorianDateKey] ?? [];
  const isTodaySunnahDone = completedSunnahIds.includes(todaySunnah.id);
  const evolution = useMemo(() => computeEnvironmentEvolution({
    completedWindowsCount: completedWindowIds.length + (wirdSummary?.isCompletedToday ? 1 : 0),
    completedSunanCount: completedSunnahIds.length, shareGoodCount, muhasabahCount,
  }), [completedWindowIds.length, completedSunnahIds.length, muhasabahCount, shareGoodCount, wirdSummary?.isCompletedToday]);

  const handleToggleWindow = (win: SmartActionWindow) => {
    softTap();
    if (toggleWindowCompletion(snapshot.gregorianDateKey, win.id, win.titleAr)) {
      const isDhikr = /adhkar|adhan|last_third/.test(win.id);
      const isQuran = /wird|kahf|tajweed/.test(win.id);
      stageRef.current?.playAction(isDhikr ? 'Tasbeeh' : isQuran ? 'FloraBloom' : 'Jump');
      setWhisperText(getTaskCompletionPraiseAr(win.titleAr, completedWindowIds.length));
    }
  };
  const handleToggleSunnah = () => {
    softTap();
    if (toggleSunnahCompletion(snapshot.gregorianDateKey, todaySunnah.id, todaySunnah.titleAr)) {
      stageRef.current?.playAction('Jump');
      setWhisperText(getTaskCompletionPraiseAr(todaySunnah.titleAr, completedSunnahIds.length + 1));
    }
  };
  const handleShareGood = async () => {
    softTap();
    const res = await shareAppReferralAsync();
    if (res.shared) {
      stageRef.current?.playAction('LanternGlow');
      setWhisperText('بارك الله فيك! الدالّ على الخير كفاعله — أضأتَ نجمة أثر جديدة');
    }
  };
  const handleCompleteWird = () => {
    softTap();
    void completeTodayWirdManuallyAsync().then((s) => {
      setWirdSummary(s);
      stageRef.current?.playAction('Jump');
      setWhisperText('بارك الله فيك وتقبّل وردك اليومي! ارتقى نورك في الواحة');
    }).catch(() => {});
  };
  const glassBg = theme.isDark ? 'rgba(14, 19, 25, 0.88)' : 'rgba(255, 255, 255, 0.92)';
  const pillBg = theme.isDark ? 'rgba(11, 15, 20, 0.56)' : 'rgba(255, 255, 255, 0.86)';
  const pillBorder = theme.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(184, 146, 74, 0.34)';
  const pillText = theme.isDark ? '#FFFFFF' : theme.textPrimary;
  const pillGold = theme.isDark ? '#F8E3A3' : theme.gold;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Nafsi3DStage ref={stageRef} gender={characterGender} phase={snapshot.atmospherePhase} posture={snapshot.characterPosture} evolutionLevel={evolution.level} auraBoost={evolution.auraBoost} transitiveStarsCount={evolution.transitiveStarsCount} latitude={customCoords?.latitude ?? cityPreset.latitude} isQuranPlaying={isQuranPlaying} isDuaWindow={Boolean(snapshot.answerWindow)} sunnahDone={isTodaySunnahDone} glbUrl="" onSceneTap={(target, msg) => { softTap(); if (target === 'hero') setWhisperText(wirdSummary?.isCompletedToday ? `بارك الله فيك! أتممت وردك ومستواك ${evolution.level + 1} • ${msg ?? ''}` : `أهلاً بك • مستواك ${evolution.level + 1} • ${msg ?? 'بارك الله في يومك'}`); else setWhisperText(msg ?? 'سبحان الله وبحمده'); }} />
      <SafeAreaView pointerEvents="box-none" style={{ flex: 1, justifyContent: 'space-between' }} edges={['top', 'left', 'right']}>
        <View pointerEvents="box-none" className="px-4 pt-2 gap-2">
          <View pointerEvents="box-none" className="flex-row items-center justify-between gap-2">
            <View style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5">
              <Sparkles size={13} color={pillGold} />
              <Text style={{ color: pillText }} className="text-[11px] font-bold" numberOfLines={1}>{hijriOccasion?.labelAr ?? snapshot.specialDayBadges[0] ?? `نور اليوم • مستوى ${evolution.level + 1}`}</Text>
            </View>
            <Pressable onPress={() => setCityModalOpen(true)} style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5">
              <Text style={{ color: pillText }} className="text-[11px] font-bold">{cityPreset.nameAr} • {snapshot.hijriFormattedAr}</Text>
              <MapPin size={13} color={pillGold} />
            </Pressable>
          </View>
          <View pointerEvents="box-none" className="flex-row items-center justify-between gap-2">
            <Pressable onPress={() => { void handleShareGood(); }} style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1">
              <Share2 size={12} color={pillGold} /><Text style={{ color: pillText }} className="text-[11px] font-bold">الدال على الخير كفاعله</Text>
            </Pressable>
            {contributeUmmahPulse ? (
              <View style={{ backgroundColor: pillBg, borderColor: 'rgba(156, 224, 183, 0.42)' }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1">
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: ummahPulse.isLiveConnected ? '#34D399' : '#94A3B8' }} />
                <Text style={{ color: pillText }} className="text-[11px] font-bold">{ummahPulse.isLiveConnected ? `نبض الأمة: ${ummahPulse.activeCount} يذكرون الله` : 'نبض الأمة متصل'}</Text>
              </View>
            ) : null}
          </View>
          <View pointerEvents="box-none" className="flex-row items-center justify-between gap-2">
            <Pressable onPress={() => router.push({ pathname: '/dreams', params: { tab: 'emergency' } })} style={{ backgroundColor: pillBg, borderColor: 'rgba(194, 109, 91, 0.5)' }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1">
              <Moon size={12} color={pillGold} /><Text style={{ color: pillText }} className="text-[11px] font-bold">أفزعتني رؤيا</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/fasting' as never)} style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1">
              <Calendar size={12} color={pillGold} /><Text style={{ color: pillText }} className="text-[11px] font-bold">{daysToRamadan === 0 ? 'رمضان مبارك' : `لرمضان ${daysToRamadan} ي`}{qadaOwed > 0 ? ` • قضاء ${qadaOwed}` : ''}</Text>
            </Pressable>
          </View>
          <TravelStatusBanner />
          {whisperText || lastActivityFeedback ? <View pointerEvents="none" style={{ backgroundColor: glassBg, borderColor: theme.sage }} className="rounded-2xl border px-3.5 py-2"><Text style={{ color: theme.sage }} className="text-xs font-bold text-right">{whisperText ?? lastActivityFeedback}</Text></View> : null}
          {Platform.OS === 'android' && startupPermissionsDone && adhanEnabled && (!notificationsGranted || !exactAlarmGranted) ? <Pressable onPress={() => setOemAdhanOpen(true)} style={{ backgroundColor: glassBg, borderColor: theme.gold }} className="rounded-2xl border px-3.5 py-2"><Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">تنبيه الأذان: اضغط لمراجعة إعدادات البطارية في هاتفك</Text></Pressable> : null}
        </View>
        <View pointerEvents="box-none" className="flex-1" />
        <NafsiBottomDock theme={theme} snapshot={snapshot} todaySunnah={todaySunnah} completedWindowIds={completedWindowIds} isTodaySunnahDone={isTodaySunnahDone} dockExpanded={dockExpanded} wirdSummary={wirdSummary} onToggleDock={() => { softTap(); setDockExpanded((v) => !v); }} onToggleWindow={handleToggleWindow} onToggleSunnah={handleToggleSunnah} onResumeWird={() => { if (wirdSummary) router.push({ pathname: '/quran', params: { page: String(wirdSummary.resumePage), ...(wirdSummary.pausedSurah && wirdSummary.pausedAyah ? { surah: String(wirdSummary.pausedSurah), ayah: String(wirdSummary.pausedAyah) } : {}), wirdMin: String(wirdSummary.startPage), wirdMax: String(wirdSummary.targetEndPage) } }); }} onCompleteWird={handleCompleteWird} onChangeWird={() => setWirdPickerOpen(true)} onPausedWird={setWirdSummary} onShowEvidence={setEvidencePayload} />
      </SafeAreaView>
      <CitySelectorModal visible={cityModalOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { softTap(); setSelectedCityId(id); void rescheduleIfPermittedSilentAsync().catch(() => {}); }} onClose={() => setCityModalOpen(false)} />
      <OemAdhanGuideModal visible={oemAdhanOpen} onClose={() => setOemAdhanOpen(false)} />
      <StartupPermissionsModal visible={!startupPermissionsDone} onDone={() => useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true })} />
      <EvidenceModal visible={Boolean(evidencePayload)} payload={evidencePayload} onClose={() => setEvidencePayload(null)} />
      <QuickWirdPickerModal visible={wirdPickerOpen} currentPages={wirdSummary?.dailyPages ?? 4} onUpdated={setWirdSummary} onClose={() => setWirdPickerOpen(false)} />
    </View>
  );
}
