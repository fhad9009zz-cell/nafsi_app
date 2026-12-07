import * as Haptics from 'expo-haptics';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Globe2,
  MapPin,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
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
import { NafsiEnvironmentScene } from '@/components/stage/NafsiEnvironmentScene';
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

function triggerSoftHaptic() {
  if (Platform.OS !== 'web') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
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
    }, 4500);
    return () => clearTimeout(hideTimer);
  }, [lastActivityFeedback, clearFeedback]);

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

  const handleShareGood = async () => {
    triggerSoftHaptic();
    const messageText = `🌿 تذكير هادئ من تطبيق «نفسي»:\n«الدال على الخير كفاعله»\n\nاذكر الله الآن واملأ يومك بالسكينة والأذكار الصحيحة والسنن المهجورة.`;
    try {
      await Share.share({
        message: messageText,
        title: 'الدال على الخير كفاعله — نفسي',
      });
    } catch {
      // المتصفحات التي لا تدعم Web Share تحتسب نية النشر والمشاركة بأمان
    }
    recordShareGood();
  };

  const handleToggleWindow = (win: SmartActionWindow) => {
    triggerSoftHaptic();
    toggleWindowCompletion(snapshot.gregorianDateKey, win.id, win.titleAr);
  };

  const handleToggleSunnah = () => {
    triggerSoftHaptic();
    toggleSunnahCompletion(
      snapshot.gregorianDateKey,
      todaySunnah.id,
      todaySunnah.titleAr
    );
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

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 34 }}
        showsVerticalScrollIndicator={false}
      >
        {/* الشريط العلوي الهادئ: نبض الأمة + التاريخ الهجري + المدينة */}
        <View className="flex-row items-center justify-between mb-3.5">
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
          >
            <Globe2
              size={13}
              color={ummahPulse.isLiveConnected ? theme.sage : theme.textMuted}
            />
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[11px] font-semibold"
            >
              {ummahPulse.isLiveConnected
                ? `${ummahPulse.activeCount} يذكرون الله الآن`
                : 'تآنس بالذاكرين الآن'}
            </Text>
          </View>

          <Pressable
            onPress={() => setCityModalOpen(true)}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-80"
          >
            <Text
              style={{ color: theme.textPrimary }}
              className="text-[11px] font-bold"
            >
              {cityPreset.nameAr} • {snapshot.hijriFormattedAr}
            </Text>
            <MapPin size={13} color={theme.gold} />
          </Pressable>
        </View>

        {/* رسالة تغذية راجعة لطيفة */}
        {lastActivityFeedback ? (
          <View
            style={{
              backgroundColor: theme.sageSoftBg,
              borderColor: theme.sage,
            }}
            className="rounded-2xl border px-4 py-2.5 mb-3.5"
          >
            <Text
              style={{ color: theme.sage }}
              className="text-xs font-bold text-right leading-5"
            >
              {lastActivityFeedback}
            </Text>
          </View>
        ) : null}

        {/* المشهد الرسومي العميق للشخصية وتطور البيئة */}
        <NafsiEnvironmentScene
          phase={snapshot.atmospherePhase}
          posture={snapshot.characterPosture}
          evolutionLevel={evolution.level}
          auraBoost={evolution.auraBoost}
          transitiveStarsCount={evolution.transitiveStarsCount}
          specialDayBadges={snapshot.specialDayBadges}
          nafsTitleAr={nafsMeta.titleAr}
          onShareGoodPress={() => {
            void handleShareGood();
          }}
          onNafsPillPress={() => setNafsModalOpen(true)}
        />

        {/* الأوراد والأعمال الذكية (تظهر فقط في وقتها الشرعي الفعلي) */}
        <View className="mb-5">
          <View className="flex-row items-center justify-between mb-3">
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] font-semibold"
            >
              تظهر حسب الوقت الشرعي
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                المتاح في وقتك الآن
              </Text>
              <Sparkles size={16} color={theme.sage} />
            </View>
          </View>

          <View className="gap-2.5">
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
                  className="rounded-2xl border p-3.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => handleToggleWindow(win)}
                        style={{
                          backgroundColor: isDone ? theme.sage : accent.bg,
                        }}
                        className="rounded-xl px-3 py-2 flex-row items-center gap-1.5 active:opacity-80"
                      >
                        {isDone ? (
                          <>
                            <Check size={14} color="#FFFFFF" />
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
                        className="rounded-xl px-2.5 py-2 active:opacity-80"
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
                        className="text-sm font-bold text-right"
                      >
                        {win.titleAr}
                      </Text>
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[11px] text-right mt-0.5"
                      >
                        {win.timeRangeLabel}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* شريط المواقيت الدقيقة */}
        <PrayerStripCard snapshot={snapshot} />

        {/* بطاقة السنة المهجورة اليومية + زر لماذا (الدليل) */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: isTodaySunnahDone ? theme.sage : theme.border,
          }}
          className="rounded-3xl border p-5"
        >
          <View className="flex-row items-center justify-between mb-2.5">
            <View
              style={{ backgroundColor: todaySunnahBadge.bg }}
              className="rounded-full px-2.5 py-1"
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
            className="text-base font-bold text-right mb-1.5"
          >
            {todaySunnah.titleAr}
          </Text>

          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs text-right leading-5 mb-4"
          >
            {todaySunnah.shortActionAr}
          </Text>

          <View className="flex-row items-center gap-2.5">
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
              className="flex-row items-center justify-center gap-1.5 rounded-2xl border px-4 py-3 active:opacity-80"
            >
              <BookOpen size={15} color={theme.textPrimary} />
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
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-3 active:opacity-85"
            >
              <CheckCircle2
                size={16}
                color={isTodaySunnahDone ? theme.sage : '#FFFFFF'}
              />
              <Text
                style={{
                  color: isTodaySunnahDone ? theme.sage : '#FFFFFF',
                }}
                className="text-xs font-bold"
              >
                {isTodaySunnahDone ? 'أحييت هذه السنة اليوم' : 'تطبيق وإحياء السنة'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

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
    </SafeAreaView>
  );
}
