import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Hand,
  HandHeart,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EvidenceModal,
  type EvidencePayload,
} from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import {
  AFTER_PRAYER_ROTATION_FORMULAS,
  TASBIH_VISUAL_SCENES,
} from '@/data/tasbihScenesData';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { useDhikrStore } from '@/store/useDhikrStore';
import { validateAfterPrayerCounts } from '@/store/useEncyclopediaStore';
import type { TasbihVisualSceneId } from '@/types/phase4';

const ANAMEL_JOINTS = [
  'السبابة ١', 'السبابة ٢', 'السبابة ٣',
  'الوسطى ٤', 'الوسطى ٥', 'الوسطى ٦',
  'البنصر ٧', 'البنصر ٨', 'البنصر ٩',
  'الخنصر ١٠', 'الخنصر ١١', 'الخنصر ١٢',
];

const SIMPLE_EXPLANATIONS: Record<TasbihVisualSceneId, string> = {
  sea_foam:
    'يعني تنزّه الله عن كل نقص وتحمده بقلبك، وفضله عظيم: حتى لو كانت ذنوبك كثيرة مثل رغوة البحر، الله يغفرها لك إذا داومت عليها بيقين وحضور قلب.',
  paradise_plants:
    'كل مرة تقول هذه الكلمات الأربع، كأنك تغرس لنفسك نخلة وشجرة في الجنة وأنت جالس في مكانك، فاجعل يومك عامراً بغراس الجنة.',
  autumn_tree:
    'الذنوب والهموم تثقل القلب مثل الأوراق اليابسة، ومع كل تسبيحة صادقة تتساقط عنك كما تنفض الشجرة ورقها اليابس فيرتاح صدرك.',
  heaven_treasure:
    'لما تحس بضيق أو عجز أو تعب، قولك «لا حول ولا قوة إلا بالله» يعني: يا رب ما أقدر أتغير من حال لحال أحسن إلا بقوتك وتوفيقك وحدك، وهي كنز من كنوز الجنة.',
  broken_chain:
    'كلمة التوحيد «لا إله إلا الله» أعظم ما في الوجود؛ تفتح الأبواب المغلقة وتقوي القلب وتربط العبد بخالقه وحده.',
  heavy_scale:
    'كلمتان خفيفتان جداً على اللسان ما تاخذ منك ثانيتين، لكنها ثقيلة جداً في ميزانك عند الله يوم القيامة وتجمع بين تنزيه الله وحمده.',
};

function hapticTap(isComplete: boolean) {
  if (Platform.OS !== 'web') {
    if (isComplete) {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }
}

export default function FingerTasbihScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();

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

  const formulaGuard = useMemo(() => {
    const findTarget = (kw: string) => activeFormula.steps.find((s) => s.phraseAr.includes(kw))?.targetCount ?? 0;
    const hasTahlil = activeFormula.steps.some((s) => s.phraseAr.includes('لا إله إلا الله وحده'));
    return validateAfterPrayerCounts(findTarget('سبحان'), findTarget('الحمد'), findTarget('أكبر'), hasTahlil);
  }, [activeFormula]);
  const activeSceneId =
    mode === 'after_prayer' ? activeFormula.sceneId : activePreset.sceneId;

  const isSessionDone =
    mode === 'cosmic'
      ? sessionCount >= currentStep.targetCount
      : stepIdx >= activeFormula.steps.length - 1 &&
        sessionCount >= currentStep.targetCount;

  const progressPct = Math.min(
    100,
    Math.round((sessionCount / Math.max(1, currentStep.targetCount)) * 100)
  );
  const activeJointIdx =
    sessionCount > 0 ? (sessionCount - 1) % ANAMEL_JOINTS.length : -1;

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
            التسبيح بعقد الأنامل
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

      <View className="px-4 pt-2.5 flex-row items-center gap-2">
        <Pressable
          onPress={() => router.push('/quran')}
          style={{
            backgroundColor: theme.sageSoftBg,
            borderColor: theme.sage,
            minHeight: 40,
          }}
          className="flex-1 rounded-2xl border py-2 px-3 flex-row items-center justify-center gap-1.5"
        >
          <BookOpen size={14} color={theme.sage} />
          <Text style={{ color: theme.sage }} className="text-xs font-bold">
            المصحف الشريف
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/duas', params: { tab: 'adhkar' } })}
          style={{
            backgroundColor: theme.goldSoftBg,
            borderColor: theme.gold,
            minHeight: 40,
          }}
          className="flex-1 rounded-2xl border py-2 px-3 flex-row items-center justify-center gap-1.5"
        >
          <HandHeart size={14} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-bold">
            الأذكار والموسوعة
          </Text>
        </Pressable>
      </View>
      {!formulaGuard.valid ? (
        <View
          style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }}
          className="mx-4 mt-2 rounded-2xl border p-2.5"
        >
          <Text style={{ color: theme.coral }} className="text-xs font-bold text-right">
            {formulaGuard.reasonAr}
          </Text>
        </View>
      ) : null}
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
              minHeight: 40,
            }}
            className="flex-1 rounded-xl py-2 px-2 items-center justify-center"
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
              minHeight: 40,
            }}
            className="flex-1 rounded-xl py-2 px-2 items-center justify-center"
          >
            <Text
              style={{
                color: mode === 'cosmic' ? theme.sage : theme.textMuted,
              }}
              className="text-xs font-bold text-center"
            >
              الأذكار والفضائل
            </Text>
          </Pressable>
        </View>
      </View>

      {mode === 'cosmic' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            gap: 8,
            paddingVertical: 6,
            alignItems: 'center',
          }}
          style={{ flexGrow: 0 }}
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
                  minHeight: 38,
                }}
                className="rounded-full border px-4 py-2 items-center justify-center"
              >
                <Text
                  style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                  className="text-xs font-bold leading-4"
                >
                  {item.titleAr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View className="px-4 py-2 flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
              {activeFormula.titleAr}
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
              {activeFormula.badgeAr}
            </Text>
          </View>
          <Pressable
            onPress={handleSwitchFormula}
            style={{ backgroundColor: theme.goldSoftBg, minHeight: 38 }}
            className="flex-row items-center justify-center gap-1.5 rounded-xl px-3 py-2 shrink-0"
          >
            <RefreshCw size={13} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              تدوير الصيغة
            </Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: theme.sageSoftBg,
            borderColor: theme.sage,
          }}
          className="rounded-3xl border p-4 mb-3"
        >
          <View className="flex-row items-center gap-1.5 mb-1.5">
            <Sparkles size={14} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-black text-right flex-1">
              وش معنى هذا الذكر ببساطة؟
            </Text>
          </View>
          <Text
            style={{ color: theme.textPrimary }}
            className="text-xs text-right leading-6 font-medium"
          >
            {SIMPLE_EXPLANATIONS[activeSceneId]}
          </Text>
        </View>

        <Pressable
          onPress={handleTasbihTap}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-5 mb-3 active:opacity-90"
        >
          <Text
            style={{ color: theme.textPrimary, lineHeight: 34 }}
            className="text-xl font-black text-center mb-3"
          >
            {currentStep.phraseAr}
          </Text>

          <View className="items-center mb-3">
            <Text style={{ color: theme.gold }} className="text-3xl font-black">
              {sessionCount} / {currentStep.targetCount}
            </Text>
            {isSessionDone ? (
              <View
                style={{ backgroundColor: theme.sage }}
                className="flex-row items-center gap-1 rounded-full px-3 py-1 mt-2"
              >
                <CheckCircle2 size={13} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">أتممت الورد!</Text>
              </View>
            ) : null}
          </View>

          <View
            style={{ backgroundColor: theme.surfaceElevated }}
            className="h-2.5 w-full rounded-full overflow-hidden mb-4"
          >
            <View
              style={{
                width: `${progressPct}%`,
                backgroundColor: theme.sage,
              }}
              className="h-full rounded-full"
            />
          </View>

          <View
            style={{ backgroundColor: theme.surfaceElevated }}
            className="rounded-2xl p-3.5"
          >
            <View className="flex-row items-center justify-center gap-1.5 mb-2.5">
              <Hand size={14} color={theme.gold} />
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                التسبيح بعقد الأنامل الـ 12 (بدلاً من السبحة)
              </Text>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-1.5">
              {ANAMEL_JOINTS.map((label, idx) => {
                const isCurrent = idx === activeJointIdx;
                const isPassed = activeJointIdx >= 0 && idx < activeJointIdx;
                return (
                  <View
                    key={label}
                    style={{
                      backgroundColor: isCurrent
                        ? theme.gold
                        : isPassed
                          ? theme.sageSoftBg
                          : theme.surface,
                      borderColor: isCurrent
                        ? theme.gold
                        : isPassed
                          ? theme.sage
                          : theme.border,
                    }}
                    className="w-[32%] rounded-xl border py-2 items-center justify-center"
                  >
                    <Text
                      style={{
                        color: isCurrent
                          ? '#FFFFFF'
                          : isPassed
                            ? theme.sage
                            : theme.textMuted,
                      }}
                      className="text-[10px] font-bold"
                    >
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] text-center mt-2.5"
            >
              المس أي مكان في البطاقة لعقد التسبيحة بالأنامل
            </Text>
          </View>
        </Pressable>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-2xl border p-3.5 flex-row items-center justify-between gap-2.5"
        >
          <Text
            style={{ color: theme.textSecondary }}
            className="flex-1 text-xs text-right leading-5"
          >
            {mode === 'cosmic'
              ? activePreset.promisedRewardAr
              : activeFormula.shariaRuleNoteAr}
          </Text>

          <Pressable
            onPress={() => {
              if (mode === 'cosmic') {
                setEvidencePayload({
                  titleAr: activePreset.titleAr,
                  authenticText: activePreset.promisedRewardAr,
                  whyEvidenceAr: SIMPLE_EXPLANATIONS[activePreset.sceneId],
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
            style={{ backgroundColor: theme.surfaceElevated, minHeight: 38 }}
            className="flex-row items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 shrink-0"
          >
            <BookOpen size={14} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-bold">
              الدليل
            </Text>
          </Pressable>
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
