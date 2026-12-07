import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EvidenceModal,
  type EvidencePayload,
} from '@/components/nafsi/EvidenceModal';
import { CosmicDhikrScene } from '@/components/tasbih/CosmicDhikrScene';
import { FingerTasbihHand } from '@/components/tasbih/FingerTasbihHand';
import { useNafsiTheme } from '@/constants/theme';
import {
  AFTER_PRAYER_ROTATION_FORMULAS,
  TASBIH_VISUAL_SCENES,
} from '@/data/tasbihScenesData';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { useDhikrStore } from '@/store/useDhikrStore';

function hapticTap(isComplete: boolean) {
  if (Platform.OS === 'web') return;
  if (isComplete) {
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    ).catch(() => {});
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export default function FingerTasbihScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const afterPrayerRotationIndex = useDhikrStore(
    (s) => s.afterPrayerRotationIndex
  );
  const incrementTotalTasbeeh = useDhikrStore((s) => s.incrementTotalTasbeeh);
  const advanceAfterPrayerRotation = useDhikrStore(
    (s) => s.advanceAfterPrayerRotation
  );
  const markPresetCompletedToday = useDhikrStore(
    (s) => s.markPresetCompletedToday
  );

  const [mode, setMode] = useState<'cosmic' | 'after_prayer'>('cosmic');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [evidencePayload, setEvidencePayload] =
    useState<EvidencePayload | null>(null);

  const activePreset = TASBIH_VISUAL_SCENES[selectedPresetIdx];
  const activeFormula =
    AFTER_PRAYER_ROTATION_FORMULAS[
      afterPrayerRotationIndex % AFTER_PRAYER_ROTATION_FORMULAS.length
    ];

  const currentStep = useMemo(() => {
    if (mode === 'after_prayer') {
      return activeFormula.steps[stepIdx] ?? activeFormula.steps[0];
    }
    return {
      phraseAr: activePreset.dhikrTextAr,
      targetCount: activePreset.targetCount,
    };
  }, [mode, activeFormula, stepIdx, activePreset]);

  const activeSceneId =
    mode === 'after_prayer' ? activeFormula.sceneId : activePreset.sceneId;

  const isSessionDone =
    mode === 'cosmic'
      ? sessionCount >= currentStep.targetCount
      : stepIdx >= activeFormula.steps.length - 1 &&
        sessionCount >= currentStep.targetCount;

  const handleTasbihTap = () => {
    if (isSessionDone) return;

    const nextCount = sessionCount + 1;
    incrementTotalTasbeeh(1);
    const hitStepTarget = nextCount >= currentStep.targetCount;

    if (mode === 'after_prayer' && hitStepTarget) {
      if (stepIdx < activeFormula.steps.length - 1) {
        hapticTap(false);
        setStepIdx((prev) => prev + 1);
        setSessionCount(0);
        return;
      }
      hapticTap(true);
      setSessionCount(nextCount);
      markPresetCompletedToday(
        activeFormula.id,
        formatGregorianDateKey(new Date())
      );
      return;
    }

    hapticTap(hitStepTarget);
    setSessionCount(nextCount);
    if (hitStepTarget) {
      markPresetCompletedToday(
        activePreset.id,
        formatGregorianDateKey(new Date())
      );
    }
  };

  const handleReset = () => {
    setSessionCount(0);
    setStepIdx(0);
  };

  const handleSwitchFormula = () => {
    advanceAfterPrayerRotation();
    setStepIdx(0);
    setSessionCount(0);
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      {/* الرأس العلوي */}
      <View
        style={{ borderBottomColor: theme.border }}
        className="flex-row items-center justify-between px-4 py-3 border-b"
      >
        <Pressable
          onPress={() => router.back()}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>

        <View className="items-center">
          <Text style={{ color: theme.textPrimary }} className="text-base font-bold">
            التسبيح بالأنامل
          </Text>
          <Text style={{ color: theme.sage }} className="text-xs font-bold">
            مجموع تسبيحاتك: {totalTasbeehCount}
          </Text>
        </View>

        <Pressable
          onPress={handleReset}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <RotateCcw size={16} color={theme.textPrimary} />
        </Pressable>
      </View>

      {/* مبدل الوضع */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: theme.surfaceElevated }}
          className="flex-row rounded-2xl p-1"
        >
          <Pressable
            onPress={() => {
              setMode('after_prayer');
              handleReset();
            }}
            style={{
              backgroundColor:
                mode === 'after_prayer' ? theme.surface : 'transparent',
            }}
            className="flex-1 rounded-xl py-2.5 px-2 items-center"
          >
            <Text
              style={{
                color: mode === 'after_prayer' ? theme.sage : theme.textMuted,
              }}
              className="text-xs font-bold text-center"
            >
              تدوير دبر الصلاة (4 صيغ)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setMode('cosmic');
              handleReset();
            }}
            style={{
              backgroundColor: mode === 'cosmic' ? theme.surface : 'transparent',
            }}
            className="flex-1 rounded-xl py-2.5 px-2 items-center"
          >
            <Text
              style={{
                color: mode === 'cosmic' ? theme.sage : theme.textMuted,
              }}
              className="text-xs font-bold text-center"
            >
              المشاهد الكونية (6)
            </Text>
          </Pressable>
        </View>
      </View>

      {/* اختيار المشهد أو الصيغة */}
      {mode === 'cosmic' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}
          style={{ maxHeight: 50 }}
        >
          {TASBIH_VISUAL_SCENES.map((item, idx) => {
            const active = idx === selectedPresetIdx;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setSelectedPresetIdx(idx);
                  handleReset();
                }}
                style={{
                  backgroundColor: active ? theme.sage : theme.surface,
                  borderColor: active ? theme.sage : theme.border,
                }}
                className="rounded-full border px-4 py-1.5 justify-center"
              >
                <Text
                  style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                  className="text-xs font-bold"
                >
                  {item.titleAr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View className="px-4 py-2 flex-row items-center justify-between gap-2">
          <Pressable
            onPress={handleSwitchFormula}
            style={{ backgroundColor: theme.goldSoftBg }}
            className="flex-row items-center gap-1 rounded-xl px-3 py-2"
          >
            <RefreshCw size={13} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              تدوير الصيغة
            </Text>
          </Pressable>
          <View className="items-end flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
              {activeFormula.titleAr}
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
              {activeFormula.badgeAr}
            </Text>
          </View>
        </View>
      )}

      {/* المحتوى المفصول تماماً: الذكر + المشهد الكوني في الأعلى + اليد المسبحة بالأسفل */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={handleTasbihTap}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border overflow-hidden mb-3"
        >
          {/* شريط الذكر والعداد الواضح */}
          <View
            style={{ borderBottomColor: theme.border }}
            className="px-4 py-3.5 items-center border-b"
          >
            <Text
              style={{
                color: theme.textPrimary,
                lineHeight: 32,
              }}
              className="text-lg font-bold text-center"
            >
              {currentStep.phraseAr}
            </Text>
            <View className="flex-row items-center gap-3 mt-1.5">
              <Text style={{ color: theme.gold }} className="text-xl font-bold">
                {sessionCount} من {currentStep.targetCount}
              </Text>
              {isSessionDone ? (
                <View
                  style={{ backgroundColor: theme.sage }}
                  className="flex-row items-center gap-1 rounded-full px-3 py-1"
                >
                  <CheckCircle2 size={13} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    أتممت الورد!
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* 1) المشهد الكوني في مساحة مستقلة واضحة */}
          <View style={{ height: 196, width: '100%', overflow: 'hidden' }}>
            <CosmicDhikrScene
              sceneId={activeSceneId}
              count={sessionCount}
              target={currentStep.targetCount}
              width={Math.max(300, width - 34)}
              height={196}
            />
          </View>

          {/* 2) اليد المسبحة بالأنامل في مساحة مستقلة تحت المشهد (لا تتقاطع معه أبداً) */}
          <View
            style={{ backgroundColor: theme.surfaceElevated }}
            className="pt-3 pb-4 items-center"
          >
            <FingerTasbihHand count={sessionCount} isNight={theme.isDark} />
            <View className="flex-row items-center gap-1 mt-1.5">
              <Sparkles size={12} color={theme.gold} />
              <Text style={{ color: theme.textMuted }} className="text-[11px] font-semibold">
                المس البطاقة في أي مكان للتسبيح بالأنامل
              </Text>
            </View>
          </View>
        </Pressable>

        {/* بطاقة الدليل */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-2xl border p-3.5 flex-row items-center justify-between gap-2"
        >
          <Pressable
            onPress={() => {
              if (mode === 'cosmic') {
                setEvidencePayload({
                  titleAr: activePreset.titleAr,
                  authenticText: activePreset.promisedRewardAr,
                  whyEvidenceAr: `${activePreset.sceneStartDescAr} ← ${activePreset.sceneEndDescAr}`,
                  sourceCitation: activePreset.sourceCitation,
                  grade: activePreset.grade,
                  disputeNote: activePreset.disputeNote,
                });
              } else {
                setEvidencePayload({
                  titleAr: activeFormula.titleAr,
                  authenticText: activeFormula.shariaRuleNoteAr,
                  whyEvidenceAr:
                    'ضابط التدوير: يُعمل بكل صيغة تارة وتارة أخرى لإحياء السنن المهجورة، ويُمنع الجمع بين 34 والتهليل في جلسة واحدة، كما لا تصح صيغة (11+11+11).',
                  sourceCitation: activeFormula.sourceCitation,
                  grade: 'sahih',
                });
              }
            }}
            style={{ backgroundColor: theme.surfaceElevated }}
            className="flex-row items-center gap-1 rounded-xl px-3.5 py-2"
          >
            <BookOpen size={14} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-bold">
              الدليل
            </Text>
          </Pressable>

          <Text
            style={{ color: theme.textSecondary }}
            className="flex-1 text-xs text-right leading-5"
          >
            {mode === 'cosmic'
              ? activePreset.promisedRewardAr
              : activeFormula.shariaRuleNoteAr}
          </Text>
        </View>
      </ScrollView>

      <EvidenceModal
        visible={Boolean(evidencePayload)}
        payload={evidencePayload}
        onClose={() => setEvidencePayload(null)}
      />
    </SafeAreaView>
  );
}
