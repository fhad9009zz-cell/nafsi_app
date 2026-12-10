import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  ArrowRight, BookOpen, CheckCircle2, Hand,
  HandHeart, RefreshCw, RotateCcw, Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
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
  const activeJointIdx = sessionCount > 0 ? (sessionCount - 1) % ANAMEL_JOINTS.length : -1;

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
        <Pressable onPress={() => router.back()} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
          <ArrowRight size={17} color={theme.textPrimary} />
        </Pressable>
        <View className="items-center">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">التسبيح بعقد الأنامل</Text>
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">مجموع تسبيحاتك: {totalTasbeehCount}</Text>
        </View>
        <Pressable onPress={handleReset} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
          <RotateCcw size={15} color={theme.textPrimary} />
        </Pressable>
      </View>

      <View className="px-3.5 pt-1.5 flex-row items-center gap-2">
        <Pressable
          onPress={() => router.push('/quran')}
          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage, minHeight: 34 }}
          className="flex-1 rounded-xl border py-1.5 px-2.5 flex-row items-center justify-center gap-1.5"
        >
          <BookOpen size={13} color={theme.sage} />
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">المصحف الشريف</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/duas', params: { tab: 'adhkar' } })}
          style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold, minHeight: 34 }}
          className="flex-1 rounded-xl border py-1.5 px-2.5 flex-row items-center justify-center gap-1.5"
        >
          <HandHeart size={13} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-[11px] font-bold">الأذكار والموسوعة</Text>
        </Pressable>
      </View>

      {!formulaGuard.valid ? (
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="mx-3.5 mt-1.5 rounded-xl border p-2">
          <Text style={{ color: theme.coral }} className="text-[11px] font-bold text-right">{formulaGuard.reasonAr}</Text>
        </View>
      ) : null}

      <View className="px-3.5 pt-1.5 pb-1">
        <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row rounded-xl p-1">
          <Pressable
            onPress={() => { setMode('after_prayer'); handleReset(); }}
            style={{ backgroundColor: mode === 'after_prayer' ? theme.surface : 'transparent', minHeight: 34 }}
            className="flex-1 rounded-lg py-1.5 px-2 items-center justify-center"
          >
            <Text style={{ color: mode === 'after_prayer' ? theme.sage : theme.textMuted }} className="text-[11px] font-bold text-center">
              تدوير دبر الصلاة (4 صيغ)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => { setMode('cosmic'); handleReset(); }}
            style={{ backgroundColor: mode === 'cosmic' ? theme.surface : 'transparent', minHeight: 34 }}
            className="flex-1 rounded-lg py-1.5 px-2 items-center justify-center"
          >
            <Text style={{ color: mode === 'cosmic' ? theme.sage : theme.textMuted }} className="text-[11px] font-bold text-center">
              الأذكار والفضائل
            </Text>
          </Pressable>
        </View>
      </View>

      {mode === 'cosmic' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 14, gap: 6, paddingVertical: 4, alignItems: 'center' }}>
          {TASBIH_VISUAL_SCENES.map((item, idx) => {
            const active = idx === selectedPresetIdx;
            return (
              <Pressable key={item.id} onPress={() => { setSelectedPresetIdx(idx); handleReset(); }} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border, minHeight: 32 }} className="rounded-full border px-3 py-1 items-center justify-center">
                <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-bold">{item.titleAr}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View className="px-3.5 py-1 flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{activeFormula.titleAr}</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{activeFormula.badgeAr} • المرحلة {stepIdx + 1} من {activeFormula.steps.length}</Text>
          </View>
          <Pressable onPress={handleSwitchFormula} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="flex-row items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 shrink-0">
            <RefreshCw size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تدوير الصيغة</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8, gap: 6 }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => setMeaningExpanded((v) => !v)}
          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
          className="rounded-2xl border px-3 py-2"
        >
          <View className="flex-row items-center justify-between gap-2 mb-0.5">
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={13} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-[11px] font-black">وش معنى هذا الذكر ببساطة؟</Text>
            </View>
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{meaningExpanded ? 'إخفاء' : 'المزيد'}</Text>
          </View>
          <Text numberOfLines={meaningExpanded ? undefined : 2} style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-4 font-medium">
            {SIMPLE_EXPLANATIONS[activeSceneId]}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleTasbihTap}
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className={`${cardShape} px-3.5 py-3 active:opacity-90`}
        >
          <View style={{ height: 150, borderColor: theme.border }} className="rounded-2xl overflow-hidden border mb-2.5 justify-end">
            <CosmicDhikrScene sceneId={activeSceneId} count={sessionCount} target={currentStep.targetCount} width={sceneWidth} height={150} />
            <View style={{ backgroundColor: 'rgba(11, 15, 20, 0.56)' }} className="px-2.5 py-1.5">
              <Text maxFontSizeMultiplier={1.3} numberOfLines={2} className="text-[10px] font-bold text-white text-right leading-4">
                {mode === 'cosmic'
                  ? (isSessionDone ? activePreset.sceneEndDescAr : activePreset.sceneStartDescAr)
                  : activeSceneMeta.titleAr}
              </Text>
            </View>
          </View>
          <Text maxFontSizeMultiplier={1.35} style={{ color: theme.textPrimary, lineHeight: 26 }} className="text-base font-black text-center mb-1.5">
            {currentStep.phraseAr}
          </Text>

          <View className="items-center mb-1.5">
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

          <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2 w-full rounded-full overflow-hidden mb-2.5">
            <View style={{ width: `${progressPct}%`, backgroundColor: theme.sage }} className="h-full rounded-full" />
          </View>

          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-2.5">
            {showPhalangesGuide ? <FingerTasbihHand count={sessionCount} /> : null}
            <View className="flex-row items-center justify-center gap-1.5 mb-1.5">
              <Hand size={13} color={theme.gold} />
              <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">
                التسبيح بعقد الأنامل الـ 12 (بدلاً من السبحة)
              </Text>
            </View>
            <View className="flex-row flex-wrap justify-between gap-y-1">
              {ANAMEL_JOINTS.map((label, idx) => {
                const isCurrent = idx === activeJointIdx;
                const isPassed = activeJointIdx >= 0 && idx < activeJointIdx;
                return (
                  <View
                    key={label}
                    style={{
                      backgroundColor: isCurrent ? theme.gold : isPassed ? theme.sageSoftBg : theme.surface,
                      borderColor: isCurrent ? theme.gold : isPassed ? theme.sage : theme.border,
                    }}
                    className="w-[32%] rounded-lg border py-1.5 items-center justify-center"
                  >
                    <Text style={{ color: isCurrent ? '#FFFFFF' : isPassed ? theme.sage : theme.textMuted }} className="text-[10px] font-bold">
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-center mt-1.5">
              المس أي مكان في البطاقة لعقد التسبيحة بالأنامل
            </Text>
          </View>
        </Pressable>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border px-3 py-2 flex-row items-center justify-between gap-2">
          <Text numberOfLines={2} style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-4">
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
      </ScrollView>

      <EvidenceModal visible={Boolean(evidencePayload)} payload={evidencePayload} onClose={() => setEvidencePayload(null)} />
    </SafeAreaView>
  );
}
