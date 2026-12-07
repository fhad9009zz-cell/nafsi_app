import * as Haptics from 'expo-haptics';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Globe2,
  MapPin,
  Rotate3d,
  Share2,
  Sparkles,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import {
  EvidenceModal,
  getGradeBadgeStyle,
  type EvidencePayload,
} from '@/components/nafsi/EvidenceModal';
import { NafsCompassModal } from '@/components/nafsi/NafsCompassModal';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import {
  Nafsi3DStage,
  type Nafsi3DStageHandle,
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
import {
  computeEnvironmentEvolution,
  useNafsiStore,
} from '@/store/useNafsiStore';
import type { SmartActionWindow } from '@/types/phase2';

const INTERACTIVE_DHIKR_WHISPERS = [
  'سبحان الله وبحمده',
  'لا إله إلا الله وحده لا شريك له',
  'لا حول ولا قوة إلا بالله',
  'أستغفر الله وأتوب إليه',
  'الحمد لله حمداً كثيراً طيباً مباركاً فيه',
] as const;

function triggerSoftHaptic() {
  if (Platform.OS !== 'web') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
  const { height: screenHeight } = useWindowDimensions();
  const stageRef = useRef<Nafsi3DStageHandle>(null);

  const deviceId = useAuthStore((s) => s.deviceId);
  const ummahPulse = useUmmahPulse(deviceId);

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const completedWindowsByDate = useNafsiStore(
    (s) => s.completedWindowsByDate
  );
  const completedSunanByDate = useNafsiStore((s) => s.completedSunanByDate);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const lastActivityFeedback = useNafsiStore((s) => s.lastActivityFeedback);

  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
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
  const [dockExpanded, setDockExpanded] = useState(false);
  const [whisperIndex, setWhisperIndex] = useState(0);
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const [evidencePayload, setEvidencePayload] =
    useState<EvidencePayload | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!lastActivityFeedback) return;
    const hideTimer = setTimeout(() => {
      clearFeedback();
    }, 4200);
    return () => clearTimeout(hideTimer);
  }, [lastActivityFeedback, clearFeedback]);

  useEffect(() => {
    if (!whisperText) return;
    const hideTimer = setTimeout(() => {
      setWhisperText(null);
    }, 2600);
    return () => clearTimeout(hideTimer);
  }, [whisperText]);

  const snapshot = useMemo(
    () => computePropheticDaySnapshot(selectedCityId, now),
    [selectedCityId, now]
  );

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
  const todaySunnahBadge = getGradeBadgeStyle(todaySunnah.grade);
  const priorityWindow = snapshot.activeWindows[0] ?? null;

  const handleStageTap = useCallback(() => {
    triggerSoftHaptic();
    setWhisperIndex((prev) => {
      const next = prev + 1;
      setWhisperText(
        INTERACTIVE_DHIKR_WHISPERS[prev % INTERACTIVE_DHIKR_WHISPERS.length]
      );
      return next;
    });
  }, []);

  const handleManualTasbeehTap = () => {
    stageRef.current?.playAction('Tasbeeh');
    handleStageTap();
  };

  const handleShareGood = async () => {
    triggerSoftHaptic();
    const messageText = `🌿 تذكير هادئ من تطبيق «نفسي»:\n«الدال على الخير كفاعله»\n\nاذكر الله الآن واملأ يومك بالسكينة والأذكار الصحيحة والسنن المهجورة.`;
    try {
      await Share.share({
        message: messageText,
        title: 'الدال على الخير كفاعله — نفسي',
      });
    } catch {
      // المتصفحات التي لا تدعم المشاركة تحتسب النشر بأمان
    }
    recordShareGood();
    stageRef.current?.playAction('Jump');
  };

  const handleToggleWindow = (win: SmartActionWindow) => {
    triggerSoftHaptic();
    const completedNow = toggleWindowCompletion(
      snapshot.gregorianDateKey,
      win.id,
      win.titleAr
    );
    if (completedNow) {
      stageRef.current?.playAction('Jump');
    }
  };

  const handleToggleSunnah = () => {
    triggerSoftHaptic();
    const completedNow = toggleSunnahCompletion(
      snapshot.gregorianDateKey,
      todaySunnah.id,
      todaySunnah.titleAr
    );
    if (completedNow) {
      stageRef.current?.playAction('Jump');
    }
  };

  const getAccentPalette = (tone: SmartActionWindow['accentTone']) => {
    switch (tone) {
      case 'gold':
        return { fg: theme.gold, bg: theme.goldSoftBg };
      case 'sky':
        return { fg: theme.sky, bg: 'rgba(78, 128, 152, 0.14)' };
      case 'violet':
        return { fg: theme.violet, bg: 'rgba(126, 107, 158, 0.14)' };
      default:
        return { fg: theme.sage, bg: theme.sageSoftBg };
    }
  };

  const glassDockBg = theme.isDark
    ? 'rgba(14, 19, 25, 0.88)'
    : 'rgba(251, 248, 241, 0.92)';
  const glassDockBorder = theme.isDark
    ? 'rgba(255, 255, 255, 0.12)'
    : 'rgba(184, 146, 74, 0.28)';

  const specialDayLabel =
    snapshot.specialDayBadges.length > 0
      ? snapshot.specialDayBadges.join(' • ')
      : 'اليوم النبوي الحي';

  return (
    <View style={{ flex: 1, backgroundColor: '#0B0F14' }}>
      {/* المسرح الثلاثي الأبعاد الحقيقي (Three.js + GLB Ready + Fallback محلي) */}
      <Nafsi3DStage
        ref={stageRef}
        phase={snapshot.atmospherePhase}
        posture={snapshot.characterPosture}
        evolutionLevel={evolution.level}
        auraBoost={evolution.auraBoost}
        transitiveStarsCount={evolution.transitiveStarsCount}
        onSceneTap={handleStageTap}
      />

      {/* طبقة الواجهة العائمة مع تمرير اللمس مباشرة إلى الكاميرا 3D في المنتصف */}
      <SafeAreaView
        pointerEvents="box-none"
        style={{ flex: 1, justifyContent: 'space-between' }}
        edges={['top', 'left', 'right']}
      >
        <View pointerEvents="box-none" className="px-4 pt-2">
          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between mb-2.5"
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
            className="flex-row items-center justify-between"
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

          <View pointerEvents="none" className="items-center mt-2.5">
            {whisperText ? (
              <View className="rounded-full bg-black/55 border border-amber-200/40 px-4 py-1.5">
                <Text className="text-xs font-bold text-amber-100 text-center">
                  {whisperText}
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center gap-1.5 rounded-full bg-black/30 border border-white/15 px-3 py-1">
                <Rotate3d size={12} color="#FDE68A" />
                <Text className="text-[10px] font-medium text-white/90">
                  {specialDayLabel} • اسحب لتدوير 3D أو المس الشخصية للتسبيح
                </Text>
              </View>
            )}
          </View>

          {lastActivityFeedback ? (
            <View
              pointerEvents="none"
              style={{
                backgroundColor: glassDockBg,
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

        {/* منتصف الشاشة مفتوح تماماً لتدوير المشهد 3D والمس الشخصيّة بدون أي حاجز */}
        <View pointerEvents="box-none" className="flex-1" />

        {/* الشريط السفلي القابل للطي والفتح */}
        <View pointerEvents="box-none" className="px-3.5 pb-3">
          <View className="items-start mb-2">
            <Pressable
              onPress={handleManualTasbeehTap}
              className="flex-row items-center gap-1.5 rounded-full bg-black/45 border border-amber-200/35 px-3.5 py-1.5 active:opacity-80"
            >
              <Sparkles size={13} color="#F8E3A3" />
              <Text className="text-[11px] font-bold text-amber-100">
                المس للتسبيح الصامت ({whisperIndex})
              </Text>
            </Pressable>
          </View>

          <View
            style={{
              backgroundColor: glassDockBg,
              borderColor: glassDockBorder,
              maxHeight: dockExpanded ? Math.round(screenHeight * 0.56) : undefined,
            }}
            className="rounded-3xl border overflow-hidden"
          >
            <Pressable
              onPress={() => {
                triggerSoftHaptic();
                setDockExpanded((prev) => !prev);
              }}
              className="flex-row items-center justify-between px-4 py-3 active:opacity-80"
            >
              <View className="flex-row items-center gap-1.5">
                {dockExpanded ? (
                  <ChevronDown size={18} color={theme.textPrimary} />
                ) : (
                  <ChevronUp size={18} color={theme.textPrimary} />
                )}
                <Text
                  style={{ color: theme.sage }}
                  className="text-xs font-bold"
                >
                  {dockExpanded ? 'إخفاء القائمة' : 'أوراد ومواقيت اليوم'}
                </Text>
              </View>

              <View className="flex-row items-center gap-1.5">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold"
                >
                  {snapshot.nextPrayerNameAr} • {snapshot.nextPrayerCountdownAr}
                </Text>
                <Clock size={14} color={theme.gold} />
              </View>
            </Pressable>

            {!dockExpanded && priorityWindow ? (
              <View
                style={{ borderTopColor: theme.border }}
                className="flex-row items-center justify-between px-4 py-2.5 border-t gap-2"
              >
                <Pressable
                  onPress={() => handleToggleWindow(priorityWindow)}
                  style={{
                    backgroundColor: completedWindowIds.includes(
                      priorityWindow.id
                    )
                      ? theme.sage
                      : theme.sageSoftBg,
                  }}
                  className="rounded-xl px-3 py-1.5 flex-row items-center gap-1 active:opacity-80"
                >
                  {completedWindowIds.includes(priorityWindow.id) ? (
                    <>
                      <Check size={13} color="#FFFFFF" />
                      <Text className="text-[11px] font-bold text-white">
                        تم
                      </Text>
                    </>
                  ) : (
                    <Text
                      style={{ color: theme.sage }}
                      className="text-[11px] font-bold"
                    >
                      أتممته
                    </Text>
                  )}
                </Pressable>

                <Text
                  style={{ color: theme.textPrimary }}
                  className="flex-1 text-xs font-bold text-right"
                  numberOfLines={1}
                >
                  {priorityWindow.titleAr}
                </Text>
              </View>
            ) : null}

            {dockExpanded ? (
              <ScrollView
                style={{ borderTopColor: theme.border }}
                className="border-t"
                contentContainerStyle={{ padding: 14, paddingBottom: 18 }}
                showsVerticalScrollIndicator={false}
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold text-right mb-2.5"
                >
                  المتاح في وقتك الآن
                </Text>

                <View className="gap-2 mb-4">
                  {snapshot.activeWindows.map((win) => {
                    const isDone = completedWindowIds.includes(win.id);
                    const accent = getAccentPalette(win.accentTone);

                    return (
                      <View
                        key={win.id}
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: isDone ? theme.sage : theme.border,
                        }}
                        className="rounded-2xl border p-3"
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <View className="flex-row items-center gap-1.5">
                            <Pressable
                              onPress={() => handleToggleWindow(win)}
                              style={{
                                backgroundColor: isDone
                                  ? theme.sage
                                  : accent.bg,
                              }}
                              className="rounded-xl px-3 py-1.5 flex-row items-center gap-1 active:opacity-80"
                            >
                              {isDone ? (
                                <>
                                  <Check size={13} color="#FFFFFF" />
                                  <Text className="text-[11px] font-bold text-white">
                                    تم
                                  </Text>
                                </>
                              ) : (
                                <Text
                                  style={{ color: accent.fg }}
                                  className="text-[11px] font-bold"
                                >
                                  أتممته
                                </Text>
                              )}
                            </Pressable>

                            <Pressable
                              onPress={() =>
                                setEvidencePayload({
                                  titleAr: win.titleAr,
                                  authenticText: win.hadithText,
                                  whyEvidenceAr: `${win.subtitleAr}\nالوقت الشرعي: ${win.timeRangeLabel}.`,
                                  sourceCitation: win.sourceCitation,
                                  grade: win.grade,
                                  disputeNote: win.disputeNote,
                                })
                              }
                              style={{ backgroundColor: theme.surfaceElevated }}
                              className="rounded-xl px-2.5 py-1.5 active:opacity-80"
                            >
                              <Text
                                style={{ color: theme.textSecondary }}
                                className="text-[11px] font-semibold"
                              >
                                لماذا؟
                              </Text>
                            </Pressable>
                          </View>

                          <View className="flex-1 items-end">
                            <Text
                              style={{ color: theme.textPrimary }}
                              className="text-xs font-bold text-right"
                            >
                              {win.titleAr}
                            </Text>
                            <Text
                              style={{ color: theme.textMuted }}
                              className="text-[10px] text-right mt-0.5"
                            >
                              {win.timeRangeLabel}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>

                <PrayerStripCard snapshot={snapshot} />

                <View
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: isTodaySunnahDone ? theme.sage : theme.border,
                  }}
                  className="rounded-2xl border p-4"
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View
                      style={{ backgroundColor: todaySunnahBadge.bg }}
                      className="rounded-full px-2.5 py-0.5"
                    >
                      <Text
                        style={{ color: todaySunnahBadge.color }}
                        className="text-[10px] font-bold"
                      >
                        {todaySunnah.categoryLabel}
                      </Text>
                    </View>
                    <Text
                      style={{ color: theme.gold }}
                      className="text-xs font-bold"
                    >
                      سنة مهجورة لليوم
                    </Text>
                  </View>

                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-sm font-bold text-right mb-1"
                  >
                    {todaySunnah.titleAr}
                  </Text>

                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-xs text-right leading-5 mb-3"
                  >
                    {todaySunnah.shortActionAr}
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() =>
                        setEvidencePayload({
                          titleAr: todaySunnah.titleAr,
                          authenticText: todaySunnah.authenticText,
                          whyEvidenceAr: todaySunnah.whyEvidenceAr,
                          sourceCitation: todaySunnah.sourceCitation,
                          grade: todaySunnah.grade,
                          disputeNote: todaySunnah.disputeNote,
                        })
                      }
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      }}
                      className="flex-row items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 active:opacity-80"
                    >
                      <BookOpen size={14} color={theme.textPrimary} />
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-xs font-bold"
                      >
                        لماذا؟ (الدليل)
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleToggleSunnah}
                      style={{
                        backgroundColor: isTodaySunnahDone
                          ? theme.sageSoftBg
                          : theme.sage,
                      }}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 active:opacity-85"
                    >
                      <CheckCircle2
                        size={15}
                        color={isTodaySunnahDone ? theme.sage : '#FFFFFF'}
                      />
                      <Text
                        style={{
                          color: isTodaySunnahDone ? theme.sage : '#FFFFFF',
                        }}
                        className="text-xs font-bold"
                      >
                        {isTodaySunnahDone
                          ? 'أحييت هذه السنة اليوم'
                          : 'تطبيق وإحياء السنة'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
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

      <EvidenceModal
        visible={Boolean(evidencePayload)}
        payload={evidencePayload}
        onClose={() => setEvidencePayload(null)}
      />
    </View>
  );
}
