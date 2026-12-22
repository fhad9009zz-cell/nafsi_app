import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  ArrowRight, BookOpen, CheckCircle2, Hand,
  RefreshCw, RotateCcw, Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  FadeIn, FadeOut, useAnimatedStyle, useSharedValue,
  withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { CosmicDhikrScene } from '@/components/tasbih/CosmicDhikrScene';
import { FingerTasbihHand } from '@/components/tasbih/FingerTasbihHand';
import { useNafsiCardShapeClass, useNafsiTheme } from '@/constants/theme';
import { AFTER_PRAYER_ROTATION_FORMULAS, TASBIH_VISUAL_SCENES, getEncyclopediaSceneMeta } from '@/data/tasbihScenesData';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { validateAfterPrayerCounts } from '@/store/useEncyclopediaStore';
import type { TasbihVisualSceneId } from '@/types/phase4';

const SIMPLE_EXPLANATIONS: Record<TasbihVisualSceneId, string> = {
  sea_foam:
    'تنزيهٌ لله تعالى عن كل نقصٍ وحمدٌ له بقلبٍ حاضر؛ ومن فضله العظيم غفرانُ الذنوب وإن كثُرت مثل زبد البحر بالمداومة واليقين.',
  paradise_plants:
    'كل تسبيحةٍ من هذه الكلمات الأربع غرسٌ طيّبٌ لك في الجنة بإذن الله، فاجعل يومك عامراً بذكر الله وغراس الآخرة.',
  autumn_tree:
    'الخطايا تثقل القلب كما يثقل الورقُ اليابس الغصنَ، وبالذكر الصادق تتساقط الذنوب كما تنفض الشجرةُ ورقَها فينشرح الصدر.',
  heaven_treasure:
    'إقرارٌ صادقٌ بالتبرؤ من الحول والقوة إلا بالله؛ أي لا تحوّل عن المعصية أو العجز والضيق إلى الطاعة والفرج إلا بعون الله، وهي كنزٌ من كنوز الجنة.',
  broken_chain:
    'كلمة التوحيد «لا إله إلا الله» أعظم ما في الوجود؛ تفتح الأبواب المغلقة وتقوي القلب وتربط العبد بخالقه وحده.',
  heavy_scale:
    'كلمتان يسيرتان على اللسان لا تستغرقان لحظات، لكنهما عظيمتان في ميزان الحسنات يوم القيامة وتجمعان تنزيه الله وحمده.',
  rain_bloom: 'الاستغفار يفتح أبواب الرحمة والغيث ويبدّل جفاف القلب إلى حياة وطمأنينة.',
  salawat_lanterns: 'كل صلاة على النبي ﷺ يردّ الله بها عليك عشراً من الرحمة والبركة والنور.',
  dawn_horizon: 'أذكار الصباح تملأ بداية يومك بنور التوكل والحفظ قبل أن تبدأ أعمالك.',
  dusk_sanctuary: 'أذكار المساء حصن رباني يحوطك بالسكينة والأمان طوال الليل.',
  still_lake: 'أذكار النوم تسلّم قلبك وجسدك إلى الله فتنام مطمئناً في حفظه.',
  card_scale: 'كلمة التوحيد المخلصة من القلب ترجح أمام كل السجلات في ميزان الآخرة.',
};

function hapticTap(isComplete: boolean, countNow?: number) {
  if (Platform.OS === 'web') return;
  const prefs = useAppPrefsStore.getState();
  if ((isComplete || countNow === 33 || countNow === 100) && prefs.hapticOnMilestone) {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    return;
  }
  if (prefs.hapticOnEachTasbih) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export default function FingerTasbihScreen() {
  const theme = useNafsiTheme();
  const cardShape = useNafsiCardShapeClass();
  const { width: winWidth } = useWindowDimensions();
  const showPhalangesGuide = useAppPrefsStore((s) => s.showPhalangesGuide);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const sceneWidth = Math.max(250, Math.min(440, winWidth - 58));
  const router = useRouter();

  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const afterPrayerRotationIndex = useDhikrStore((s) => s.afterPrayerRotationIndex);
  const incrementTotalTasbeeh = useDhikrStore((s) => s.incrementTotalTasbeeh);
  const advanceAfterPrayerRotation = useDhikrStore((s) => s.advanceAfterPrayerRotation);
  const markPresetCompletedToday = useDhikrStore((s) => s.markPresetCompletedToday);

  const [mode, setMode] = useState<'cosmic' | 'after_prayer'>('cosmic');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [meaningExpanded, setMeaningExpanded] = useState(false);
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);

  const activePreset = TASBIH_VISUAL_SCENES[selectedPresetIdx] ?? TASBIH_VISUAL_SCENES[0];
  const activeFormula =
    AFTER_PRAYER_ROTATION_FORMULAS[afterPrayerRotationIndex % AFTER_PRAYER_ROTATION_FORMULAS.length];

  const currentStep = useMemo(() => {
    if (mode === 'after_prayer') return activeFormula.steps[stepIdx] ?? activeFormula.steps[0];
    return { phraseAr: activePreset.dhikrTextAr, targetCount: activePreset.targetCount };
  }, [mode, activeFormula, stepIdx, activePreset]);

  const formulaGuard = useMemo(() => {
    const findTarget = (kw: string) =>
      activeFormula.steps.find((s) => s.phraseAr.includes(kw))?.targetCount ?? 0;
    const hasTahlil = activeFormula.steps.some((s) =>
      s.phraseAr.includes('لا إله إلا الله وحده')
    );
    return validateAfterPrayerCounts(findTarget('سبحان'), findTarget('الحمد'), findTarget('أكبر'), hasTahlil);
  }, [activeFormula]);

  const activeSceneId = mode === 'after_prayer' ? activeFormula.sceneId : activePreset.sceneId;
  const activeSceneMeta = getEncyclopediaSceneMeta(activeSceneId);
  const isSessionDone =
    mode === 'cosmic'
      ? sessionCount >= currentStep.targetCount
      : stepIdx >= activeFormula.steps.length - 1 && sessionCount >= currentStep.targetCount;

  const progressPct = Math.min(
    100,
    Math.round((sessionCount / Math.max(1, currentStep.targetCount)) * 100)
  );

  const showTapHint = !isSessionDone && (sessionCount === 0 || totalTasbeehCount < 3);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion || !showTapHint) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.84, { duration: 750 }),
        withTiming(1, { duration: 750 })
      ),
      -1,
      false
    );
  }, [reduceMotion, showTapHint, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 0.7 + 0.3 * pulse.value,
  }));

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
      markPresetCompletedToday(activeFormula.id, formatGregorianDateKey(new Date()));
      return;
    }
    hapticTap(hitStepTarget, nextCount);
    setSessionCount(nextCount);
    if (hitStepTarget) markPresetCompletedToday(activePreset.id, formatGregorianDateKey(new Date()));
  };

  const handleReset = () => { setSessionCount(0); setStepIdx(0); };
  const handleSwitchFormula = () => { advanceAfterPrayerRotation(); setStepIdx(0); setSessionCount(0); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-2 border-b">
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }}
          hitSlop={8}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center active:opacity-80"
        >
          <ArrowRight size={17} color={theme.textPrimary} />
        </Pressable>
        <View className="items-center">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">التسبيح بعقد الأنامل</Text>
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">مجموع تسبيحاتك: {totalTasbeehCount}</Text>
        </View>
        <Pressable
          onPress={handleReset}
          hitSlop={8}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center active:opacity-80"
        >
          <RotateCcw size={15} color={theme.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingBottom: 14,
          gap: 8,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          {!formulaGuard.valid ? (
            <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="mx-3.5 mt-2 rounded-xl border p-2">
              <Text style={{ color: theme.coral }} className="text-[11px] font-bold text-right">{formulaGuard.reasonAr}</Text>
            </View>
          ) : null}

          <View className="px-3.5 pt-2 pb-1">
            <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row rounded-xl p-1">
              <Pressable
                onPress={() => { setMode('after_prayer'); handleReset(); }}
                style={{ backgroundColor: mode === 'after_prayer' ? theme.surface : 'transparent', minHeight: 36 }}
                className="flex-1 rounded-lg py-1.5 px-2 items-center justify-center"
              >
                <Text style={{ color: mode === 'after_prayer' ? theme.sage : theme.textMuted }} className="text-[11px] font-bold text-center">
                  تدوير دبر الصلاة (4 صيغ)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => { setMode('cosmic'); handleReset(); }}
                style={{ backgroundColor: mode === 'cosmic' ? theme.surface : 'transparent', minHeight: 36 }}
                className="flex-1 rounded-lg py-1.5 px-2 items-center justify-center"
              >
                <Text style={{ color: mode === 'cosmic' ? theme.sage : theme.textMuted }} className="text-[11px] font-bold text-center">
                  الأذكار والفضائل
                </Text>
              </Pressable>
            </View>
          </View>

          {mode === 'cosmic' ? (
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 14, gap: 6, paddingVertical: 4, alignItems: 'center' }}
            >
              {TASBIH_VISUAL_SCENES.map((item, idx) => {
                const active = idx === selectedPresetIdx;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => { setSelectedPresetIdx(idx); handleReset(); }}
                    style={{
                      backgroundColor: active ? theme.sage : theme.surface,
                      borderColor: active ? theme.sage : theme.border,
                      minHeight: 34,
                    }}
                    className="rounded-full border px-3 py-1.5 items-center justify-center"
                  >
                    <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-bold">
                      {item.titleAr}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <View className="px-3.5 py-1.5 flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{activeFormula.titleAr}</Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{activeFormula.badgeAr} • المرحلة {stepIdx + 1} من {activeFormula.steps.length}</Text>
              </View>
              <Pressable onPress={handleSwitchFormula} style={{ backgroundColor: theme.goldSoftBg, minHeight: 34 }} className="flex-row items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 shrink-0">
                <RefreshCw size={12} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تدوير الصيغة</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View className="flex-1 justify-between px-3.5 pt-1 gap-2.5">
          <Pressable
            onPress={() => setMeaningExpanded((v) => !v)}
            style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
            className="rounded-2xl border px-3 py-2 active:opacity-85"
          >
            <View className="flex-row items-center justify-between gap-2 mb-0.5">
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={13} color={theme.sage} />
                <Text style={{ color: theme.sage }} className="text-[11px] font-black">معنى هذا الذكر وفضله:</Text>
              </View>
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{meaningExpanded ? 'إخفاء' : 'المزيد'}</Text>
            </View>
            <Text numberOfLines={meaningExpanded ? undefined : 2} style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-4 font-medium">
              {SIMPLE_EXPLANATIONS[activeSceneId]}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleTasbihTap}
            accessibilityRole="button"
            accessibilityLabel="اضغط للتسبيح"
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            className={`${cardShape} px-3.5 py-3 active:opacity-90`}
          >
            <View style={{ height: 156, borderColor: theme.border }} className="rounded-2xl overflow-hidden border mb-2">
              <CosmicDhikrScene sceneId={activeSceneId} count={sessionCount} target={currentStep.targetCount} width={sceneWidth} height={156} />
            </View>

            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border px-3 py-1.5 mb-2">
              <Text maxFontSizeMultiplier={1.3} style={{ color: theme.textSecondary }} className="text-[11px] font-semibold text-right leading-4">
                {mode === 'cosmic' ? (isSessionDone ? activePreset.sceneEndDescAr : activePreset.sceneStartDescAr) : activeSceneMeta.titleAr}
              </Text>
            </View>

            <Text maxFontSizeMultiplier={1.35} style={{ color: theme.textPrimary, lineHeight: 28 }} className="text-sm font-black text-center mb-1.5">
              {currentStep.phraseAr}
            </Text>

            <View className="items-center mb-2">
              <View style={{ direction: 'ltr' }} className="flex-row items-baseline justify-center gap-1.5">
                <Text style={{ color: theme.gold }} className="text-2xl font-black">{sessionCount}</Text>
                <Text style={{ color: theme.textMuted }} className="text-base font-bold">/</Text>
                <Text style={{ color: theme.textMuted }} className="text-lg font-bold">{currentStep.targetCount}</Text>
              </View>
              {isSessionDone ? (
                <View style={{ backgroundColor: theme.sage }} className="flex-row items-center gap-1 rounded-full px-2.5 py-0.5 mt-1">
                  <CheckCircle2 size={12} color="#FFFFFF" />
                  <Text className="text-[11px] font-bold text-white">أتممت الورد!</Text>
                </View>
              ) : null}
            </View>

            <View style={{ backgroundColor: theme.surfaceElevated }} className="h-1.5 w-full rounded-full overflow-hidden mb-2">
              <View style={{ width: `${progressPct}%`, backgroundColor: theme.sage }} className="h-full rounded-full" />
            </View>

            {showTapHint ? (
              <Animated.View
                entering={!reduceMotion ? FadeIn.duration(240) : undefined}
                exiting={!reduceMotion ? FadeOut.duration(200) : undefined}
                style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                className="rounded-xl border px-3 py-1.5 mb-2 flex-row-reverse items-center justify-center gap-2"
              >
                <Animated.View style={pulseStyle}>
                  <Hand size={14} color={theme.gold} />
                </Animated.View>
                <Text
                  maxFontSizeMultiplier={1.25}
                  style={{ color: theme.gold }}
                  className="text-[11px] font-bold text-center flex-shrink"
                >
                  {showPhalangesGuide
                    ? 'اضغط في أي مكان داخل البطاقة لحساب التسبيحة وتحريك الأنامل'
                    : 'اضغط في أي مكان داخل البطاقة لحساب التسبيحة'}
                </Text>
              </Animated.View>
            ) : null}

            {showPhalangesGuide ? (
              <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl py-1.5 px-2">
                <FingerTasbihHand count={sessionCount} />
              </View>
            ) : null}
          </Pressable>

          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border px-3 py-2 flex-row items-center justify-between gap-2">
            <Text numberOfLines={3} style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-4">
              {mode === 'cosmic' ? activePreset.promisedRewardAr : activeFormula.shariaRuleNoteAr}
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
              style={{ backgroundColor: theme.surfaceElevated, minHeight: 34 }}
              className="flex-row items-center justify-center gap-1 rounded-xl px-3 py-1.5 shrink-0"
            >
              <BookOpen size={13} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-[11px] font-bold">الدليل</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <EvidenceModal visible={Boolean(evidencePayload)} payload={evidencePayload} onClose={() => setEvidencePayload(null)} />
    </SafeAreaView>
  );
}