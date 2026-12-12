import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, MapPin, Share2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { OemAdhanGuideModal } from '@/components/settings/OemAdhanGuideModal';
import { StartupPermissionsModal } from '@/components/settings/StartupPermissionsModal';
import { Nafsi3DStage, type Nafsi3DStageHandle } from '@/components/stage/Nafsi3DStage';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import { getOrCreateDeviceId } from '@/lib/device';
import { shareAppReferralAsync } from '@/lib/externalShare';
import { computePropheticDaySnapshot, getDaysUntilRamadan } from '@/lib/propheticTimeEngine';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { computeEnvironmentEvolution, useNafsiStore } from '@/store/useNafsiStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';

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
  const { notificationsGranted, exactAlarmGranted, batteryOptimizationIgnored } = useAndroidAlarmReadiness();

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const characterGender = useNafsiStore((s) => s.characterGender);
  const completedWindowsByDate = useNafsiStore((s) => s.completedWindowsByDate);
  const completedSunanByDate = useNafsiStore((s) => s.completedSunanByDate);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);

  const [now, setNow] = useState<Date>(() => new Date());
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [oemAdhanOpen, setOemAdhanOpen] = useState(false);
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState('');
  const isQActive = useQuranAudioStore((s) => s.isActive);
  const isQPlaying = useQuranAudioStore((s) => s.isPlaying);

  useEffect(() => { void getOrCreateDeviceId().then(setDeviceId).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { setNow(new Date()); }, []));
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!whisperText) return; const t = setTimeout(() => setWhisperText(null), 3500); return () => clearTimeout(t); }, [whisperText]);

  const ummahPulse = useUmmahPulse(deviceId, contributeUmmahPulse);
  const snapshot = useMemo(() => computePropheticDaySnapshot(selectedCityId, now, { customCoords: locationMode === 'auto_once' ? customCoords : null, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset }), [selectedCityId, now, locationMode, customCoords, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset]);
  const cityPreset = useMemo(() => getCityPresetById(selectedCityId), [selectedCityId]);
  const daysToRamadan = useMemo(() => getDaysUntilRamadan(now, hijriDayOffset), [now, hijriDayOffset]);
  const evolution = useMemo(() => computeEnvironmentEvolution({ completedWindowsCount: (completedWindowsByDate[snapshot.gregorianDateKey] ?? []).length, completedSunanCount: (completedSunanByDate[snapshot.gregorianDateKey] ?? []).length, shareGoodCount, muhasabahCount }), [completedSunanByDate, completedWindowsByDate, muhasabahCount, shareGoodCount, snapshot.gregorianDateKey]);

  const glassBg = theme.isDark ? 'rgba(14, 19, 25, 0.88)' : 'rgba(255, 255, 255, 0.92)';
  const pillBg = theme.isDark ? 'rgba(11, 15, 20, 0.56)' : 'rgba(255, 255, 255, 0.86)';
  const pillBorder = theme.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(184, 146, 74, 0.34)';
  const pillText = theme.isDark ? '#FFFFFF' : theme.textPrimary;
  const pillGold = theme.isDark ? '#F8E3A3' : theme.gold;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Nafsi3DStage ref={stageRef} gender={characterGender} phase={snapshot.atmospherePhase} posture={snapshot.characterPosture} evolutionLevel={evolution.level} auraBoost={evolution.auraBoost} transitiveStarsCount={evolution.transitiveStarsCount} latitude={customCoords?.latitude ?? cityPreset.latitude} isQuranPlaying={isQActive && isQPlaying} isDuaWindow={Boolean(snapshot.answerWindow)} sunnahDone={false} glbUrl="" onSceneTap={(_, msg) => { if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setWhisperText(msg ?? 'سبحان الله وبحمده، سبحان الله العظيم'); }} />
      <SafeAreaView pointerEvents="box-none" style={{ flex: 1, justifyContent: 'space-between' }} edges={['top', 'left', 'right']}>
        <View pointerEvents="box-none" className="px-4 pt-2 gap-2">
          <View pointerEvents="box-none" className="flex-row items-center justify-between gap-2">
            <Pressable onPress={() => router.push('/fasting' as never)} style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"><Calendar size={12} color={pillGold} /><Text style={{ color: pillText }} className="text-[11px] font-bold">{daysToRamadan === 0 ? 'رمضان مبارك' : `لرمضان ${daysToRamadan} ي`}</Text></Pressable>
            <Pressable onPress={() => setCityModalOpen(true)} style={{ backgroundColor: pillBg, borderColor: pillBorder }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"><Text style={{ color: pillText }} className="text-[11px] font-bold">{cityPreset.nameAr} • {snapshot.hijriFormattedAr}</Text><MapPin size={13} color={pillGold} /></Pressable>
          </View>
          {contributeUmmahPulse ? <View pointerEvents="box-none" className="items-end"><View style={{ backgroundColor: pillBg, borderColor: 'rgba(156, 224, 183, 0.42)' }} className="flex-row items-center gap-1.5 rounded-full border px-3 py-1"><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: ummahPulse.isLiveConnected ? '#34D399' : '#94A3B8' }} /><Text style={{ color: pillText }} className="text-[11px] font-bold">{ummahPulse.isLiveConnected ? `نبض الأمة: ${ummahPulse.activeCount} يذكرون الله` : 'نبض الأمة متصل'}</Text></View></View> : null}
          {whisperText ? <View pointerEvents="none" style={{ backgroundColor: glassBg, borderColor: theme.sage }} className="rounded-2xl border px-3.5 py-2"><Text style={{ color: theme.sage }} className="text-xs font-bold text-right">{whisperText}</Text></View> : null}
          {Platform.OS === 'android' && startupPermissionsDone && adhanEnabled && (!notificationsGranted || !exactAlarmGranted || !batteryOptimizationIgnored) ? <Pressable onPress={() => setOemAdhanOpen(true)} style={{ backgroundColor: glassBg, borderColor: theme.gold }} className="rounded-2xl border px-3.5 py-2"><Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">تنبيه الأذان: اضغط لمراجعة الأذونات واستثناء البطارية في هاتفك</Text></Pressable> : null}
        </View>
        <View pointerEvents="box-none" className="flex-1" />
        <View pointerEvents="box-none" className="px-4 pb-4">
          <Pressable onPress={() => { void shareAppReferralAsync().then((r) => { if (r.shared) { stageRef.current?.playAction('LanternGlow'); setWhisperText('بارك الله فيك! الدالّ على الخير كفاعله'); } }); }} style={{ backgroundColor: glassBg, borderColor: theme.gold }} className="rounded-3xl border p-4 flex-row-reverse items-center justify-between gap-3 active:opacity-90">
            <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">الدال على الخير كفاعله</Text><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5">شارك «أفق التزكية» مع من تحب ليكون صدقةً جاريةً لك في الخير</Text></View>
            <View style={{ backgroundColor: theme.goldSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center"><Share2 size={18} color={theme.gold} /></View>
          </Pressable>
        </View>
      </SafeAreaView>
      <CitySelectorModal visible={cityModalOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); void rescheduleIfPermittedSilentAsync().catch(() => {}); }} onClose={() => setCityModalOpen(false)} />
      <OemAdhanGuideModal visible={oemAdhanOpen} onClose={() => setOemAdhanOpen(false)} />
      <StartupPermissionsModal visible={!startupPermissionsDone} onDone={() => useAppPrefsStore.getState().updatePrefs({ startupPermissionsDone: true })} />
    </View>
  );
}
