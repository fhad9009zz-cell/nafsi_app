import * as Haptics from 'expo-haptics';
import {
  Box,
  Camera,
  Globe2,
  MapPin,
  Share2,
  Sparkles,
  User,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import {
  EvidenceModal,
  type EvidencePayload,
} from '@/components/nafsi/EvidenceModal';
import { GlbStudioModal } from '@/components/nafsi/GlbStudioModal';
import { NafsiBottomDock } from '@/components/nafsi/NafsiBottomDock';
import { NafsCompassModal } from '@/components/nafsi/NafsCompassModal';
import {
  Nafsi3DStage,
  type CameraPresetMode,
  type Nafsi3DStageHandle,
  type SceneInteractionTarget,
  type StageActionType,
} from '@/components/stage/Nafsi3DStage';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import {
  getSunnahForToday,
  NAFS_THREE_STATES_META,
} from '@/data/propheticSunan';
import { computePropheticDaySnapshot } from '@/lib/propheticTimeEngine';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { useAuthStore } from '@/store/useAuthStore';
import { OemAdhanGuideModal } from '@/components/settings/OemAdhanGuideModal';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import {
  computeEnvironmentEvolution,
  useNafsiStore,
} from '@/store/useNafsiStore';
import type { SmartActionWindow } from '@/types/phase2';

function triggerSoftHaptic() {
  if (Platform.OS !== 'web') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
  const stageRef = useRef<Nafsi3DStageHandle>(null);

  const deviceId = useAuthStore((s) => s.deviceId);
  const contributeUmmahPulse = useAppPrefsStore((s) => s.contributeUmmahPulse);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const calculationMethod = useAppPrefsStore((s) => s.calculationMethod);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const { notificationsGranted, exactAlarmGranted } = useAndroidAlarmReadiness();
  const asrJuristic = useAppPrefsStore((s) => s.asrJuristic);
  const manualMinuteOffsets = useAppPrefsStore((s) => s.manualMinuteOffsets);
  const ummahPulse = useUmmahPulse(deviceId, contributeUmmahPulse);

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const characterGender = useNafsiStore((s) => s.characterGender);
  const completedWindowsByDate = useNafsiStore(
    (s) => s.completedWindowsByDate
  );
  const completedSunanByDate = useNafsiStore((s) => s.completedSunanByDate);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const customGlbUrl = useNafsiStore((s) => s.customGlbUrl);
  const lastActivityFeedback = useNafsiStore((s) => s.lastActivityFeedback);

  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const setCharacterGender = useNafsiStore((s) => s.setCharacterGender);
  const setCustomGlbUrl = useNafsiStore((s) => s.setCustomGlbUrl);
  const toggleWindowCompletion = useNafsiStore(
    (s) => s.toggleWindowCompletion
  );
  const toggleSunnahCompletion = useNafsiStore(
    (s) => s.toggleSunnahCompletion
  );
  const recordShareGood = useNafsiStore((s) => s.recordShareGood);
  const recordMuhasabahReset = useNafsiStore((s) => s.recordMuhasabahReset);
  const clearFeedback = useNafsiStore((s) => s.clearFeedback);

  const [now, setNow] = useState<Date>(() => new Date());
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [nafsModalOpen, setNafsModalOpen] = useState(false);
  const [glbModalOpen, setGlbModalOpen] = useState(false);
  const [oemAdhanOpen, setOemAdhanOpen] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetMode>('hero');
  const [tasbeehTapCount, setTasbeehTapCount] = useState(0);
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const [evidencePayload, setEvidencePayload] =
    useState<EvidencePayload | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!lastActivityFeedback) return;
    const t = setTimeout(() => clearFeedback(), 4200);
    return () => clearTimeout(t);
  }, [lastActivityFeedback, clearFeedback]);

  useEffect(() => {
    if (!whisperText) return;
    const t = setTimeout(() => setWhisperText(null), 2800);
    return () => clearTimeout(t);
  }, [whisperText]);

  const snapshot = useMemo(() => computePropheticDaySnapshot(selectedCityId, now, {
    customCoords: locationMode === 'auto_once' ? customCoords : null, calculationMethod, asrJuristic, manualMinuteOffsets,
  }), [selectedCityId, now, locationMode, customCoords, calculationMethod, asrJuristic, manualMinuteOffsets]);
  const cityPreset = useMemo(
    () => getCityPresetById(selectedCityId),
    [selectedCityId]
  );
  const todaySunnah = useMemo(() => getSunnahForToday(now), [now]);

  const completedWindowIds =
    completedWindowsByDate[snapshot.gregorianDateKey] ?? [];
  const completedSunnahIds =
    completedSunanByDate[snapshot.gregorianDateKey] ?? [];

  const evolution = useMemo(
    () =>
      computeEnvironmentEvolution({
        completedWindowsCount: completedWindowIds.length,
        completedSunanCount: completedSunnahIds.length,
        shareGoodCount,
        muhasabahCount,
      }),
    [
      completedWindowIds.length,
      completedSunnahIds.length,
      shareGoodCount,
      muhasabahCount,
    ]
  );

  const nafsMeta = NAFS_THREE_STATES_META[evolution.nafsState];
  const isTodaySunnahDone = completedSunnahIds.includes(todaySunnah.id);

  const handleStageTap = useCallback(
    (_target?: SceneInteractionTarget, whisper?: string) => {
      triggerSoftHaptic();
      setTasbeehTapCount((prev) => prev + 1);
      setWhisperText(whisper ?? 'سبحان الله وبحمده');
    },
    []
  );

  const triggerInteractiveMoment = (
    action: StageActionType,
    whisper: string
  ) => {
    triggerSoftHaptic();
    setTasbeehTapCount((prev) => prev + 1);
    setWhisperText(whisper);
    stageRef.current?.playAction(action);
  };

  const toggleCameraPreset = () => {
    triggerSoftHaptic();
    const next: CameraPresetMode =
      cameraPreset === 'hero' ? 'panorama' : 'hero';
    setCameraPreset(next);
    stageRef.current?.setCameraPreset(next);
  };

  const handleShareGood = async () => {
    triggerSoftHaptic();
    try {
      await Share.share({
        message:
          '🌿 تذكير هادئ من تطبيق «نفسي»:\n«الدال على الخير كفاعله»\n\nاذكر الله الآن واملأ يومك بالسكينة.',
        title: 'الدال على الخير كفاعله — نفسي',
      });
    } catch {
      // متصفح لا يدعم Share
    }
    recordShareGood();
    stageRef.current?.playAction('Jump');
  };

  const handleToggleWindow = (win: SmartActionWindow) => {
    triggerSoftHaptic();
    const doneNow = toggleWindowCompletion(
      snapshot.gregorianDateKey,
      win.id,
      win.titleAr
    );
    if (doneNow) stageRef.current?.playAction('Jump');
  };

  const handleToggleSunnah = () => {
    triggerSoftHaptic();
    const doneNow = toggleSunnahCompletion(
      snapshot.gregorianDateKey,
      todaySunnah.id,
      todaySunnah.titleAr
    );
    if (doneNow) stageRef.current?.playAction('Jump');
  };

  const glassNoticeBg = theme.isDark
    ? 'rgba(14, 19, 25, 0.88)'
    : 'rgba(251, 248, 241, 0.92)';

  const specialDayLabel =
    snapshot.specialDayBadges.length > 0
      ? snapshot.specialDayBadges.join(' • ')
      : 'اليوم النبوي الحي';

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Nafsi3DStage
        ref={stageRef}
        gender={characterGender}
        phase={snapshot.atmospherePhase}
        posture={snapshot.characterPosture}
        evolutionLevel={evolution.level}
        auraBoost={evolution.auraBoost}
        transitiveStarsCount={evolution.transitiveStarsCount}
        glbUrl={customGlbUrl}
        onSceneTap={handleStageTap}
      />

      <SafeAreaView
        pointerEvents="box-none"
        style={{ flex: 1, justifyContent: 'space-between' }}
        edges={['top', 'left', 'right']}
      >
        <View pointerEvents="box-none" className="px-4 pt-2">
          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between mb-2"
          >
            <View className="flex-row items-center gap-1.5 rounded-full bg-black/40 border border-white/20 px-3 py-1.5">
              <Globe2
                size={13}
                color={ummahPulse.isLiveConnected ? '#9CE0B7' : '#E2E8F0'}
              />
              <Text className="text-[11px] font-semibold text-white">
                {ummahPulse.isLiveConnected
                  ? `${ummahPulse.activeCount} يذكرون الله الآن`
                  : 'تآنس بالذاكرين الآن'}
              </Text>
            </View>

            <Pressable
              onPress={() => setCityModalOpen(true)}
              className="flex-row items-center gap-1.5 rounded-full bg-black/40 border border-white/20 px-3 py-1.5 active:opacity-80"
            >
              <Text className="text-[11px] font-bold text-white">
                {cityPreset.nameAr} • {snapshot.hijriFormattedAr}
              </Text>
              <MapPin size={13} color="#F8E3A3" />
            </Pressable>
          </View>

          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between mb-2"
          >
            <Pressable
              onPress={() => {
                void handleShareGood();
              }}
              className="flex-row items-center gap-1.5 rounded-full bg-black/40 border border-white/20 px-3 py-1.5 active:opacity-80"
            >
              <Share2 size={13} color="#F8E3A3" />
              <Text className="text-[11px] font-bold text-white">
                الدال على الخير كفاعله
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setNafsModalOpen(true)}
              className="flex-row items-center gap-1.5 rounded-full bg-black/40 border border-white/20 px-3 py-1.5 active:opacity-80"
            >
              <Text className="text-[11px] font-bold text-white">
                {nafsMeta.titleAr}
              </Text>
              <Sparkles size={13} color="#9CE0B7" />
            </Pressable>
          </View>

          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between gap-1.5"
          >
            <Pressable
              onPress={() => {
                triggerSoftHaptic();
                setCharacterGender(
                  characterGender === 'male' ? 'female' : 'male'
                );
              }}
              className="flex-row items-center gap-1 rounded-full bg-black/45 border border-amber-200/35 px-3 py-1 active:opacity-80"
            >
              <User size={12} color="#F8E3A3" />
              <Text className="text-[10px] font-bold text-amber-100">
                الشخصية: {characterGender === 'male' ? 'شاب' : 'فتاة'}
              </Text>
            </Pressable>

            <View className="flex-row items-center gap-1.5">
              <Pressable
                onPress={() => setGlbModalOpen(true)}
                className="flex-row items-center gap-1 rounded-full bg-black/40 border border-white/20 px-2.5 py-1 active:opacity-80"
              >
                <Box size={12} color="#F8E3A3" />
                <Text className="text-[10px] font-bold text-white">
                  {customGlbUrl ? 'مشهد مخصص' : 'مظهر المشهد'}
                </Text>
              </Pressable>

              <Pressable
                onPress={toggleCameraPreset}
                className="flex-row items-center gap-1 rounded-full bg-black/40 border border-white/20 px-2.5 py-1 active:opacity-80"
              >
                <Camera size={12} color="#9CE0B7" />
                <Text className="text-[10px] font-bold text-white">
                  {cameraPreset === 'hero' ? 'قريب' : 'بانوراما'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View pointerEvents="none" className="items-center mt-2">
            {whisperText ? (
              <View className="rounded-full bg-black/60 border border-amber-200/50 px-4 py-1.5">
                <Text className="text-xs font-bold text-amber-100 text-center">
                  {whisperText}
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-black/25 border border-white/15 px-3 py-1">
                <Text className="text-[10px] font-medium text-white/90">
                  {specialDayLabel} • المس الشخصية أو النهر أو النخيل أو الفانوس
                </Text>
              </View>
            )}
          </View>

          {Platform.OS === 'android' && adhanEnabled && (!notificationsGranted || !exactAlarmGranted) ? (
            <Pressable onPress={() => setOemAdhanOpen(true)} style={{ backgroundColor: glassNoticeBg, borderColor: theme.gold }} className="rounded-2xl border px-3.5 py-2 mt-2">
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">تنبيه مهم لهاتفك: اضغط لضمان وصول الأذان في الخلفية</Text>
            </Pressable>
          ) : null}

          {lastActivityFeedback ? (
            <View
              pointerEvents="none"
              style={{
                backgroundColor: glassNoticeBg,
                borderColor: theme.sage,
              }}
              className="rounded-2xl border px-3.5 py-2 mt-2"
            >
              <Text
                style={{ color: theme.sage }}
                className="text-xs font-bold text-right leading-5"
              >
                {lastActivityFeedback}
              </Text>
            </View>
          ) : null}
        </View>

        <View pointerEvents="box-none" className="flex-1" />

        <NafsiBottomDock
          theme={theme}
          snapshot={snapshot}
          todaySunnah={todaySunnah}
          completedWindowIds={completedWindowIds}
          isTodaySunnahDone={isTodaySunnahDone}
          dockExpanded={dockExpanded}
          tasbeehTapCount={tasbeehTapCount}
          onToggleDock={() => {
            triggerSoftHaptic();
            setDockExpanded((prev) => !prev);
          }}
          onToggleWindow={handleToggleWindow}
          onToggleSunnah={handleToggleSunnah}
          onShowEvidence={(payload) => setEvidencePayload(payload)}
          onTriggerInteraction={triggerInteractiveMoment}
        />
      </SafeAreaView>

      <CitySelectorModal
        visible={cityModalOpen}
        selectedCityId={selectedCityId}
        onSelectCity={(id) => {
          triggerSoftHaptic();
          setSelectedCityId(id);
        }}
        onClose={() => setCityModalOpen(false)}
      />

      <NafsCompassModal
        visible={nafsModalOpen}
        currentNafsState={evolution.nafsState}
        onTriggerMuhasabah={() => {
          triggerSoftHaptic();
          recordMuhasabahReset();
        }}
        onClose={() => setNafsModalOpen(false)}
      />

      <GlbStudioModal
        visible={glbModalOpen}
        currentGlbUrl={customGlbUrl}
        characterGender={characterGender}
        onSaveGlbUrl={(url) => {
          triggerSoftHaptic();
          setCustomGlbUrl(url);
        }}
        onClose={() => setGlbModalOpen(false)}
      />

      <OemAdhanGuideModal visible={oemAdhanOpen} onClose={() => setOemAdhanOpen(false)} />

      <EvidenceModal
        visible={Boolean(evidencePayload)}
        payload={evidencePayload}
        onClose={() => setEvidencePayload(null)}
      />
    </View>
  );
}
