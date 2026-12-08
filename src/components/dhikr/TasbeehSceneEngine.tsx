import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Canvas,
  Circle,
  LinearGradient,
  Path,
  Rect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

export type PostPrayerFormulaId = 'tens' | 'quarters' | 'sea_foam' | 'muaqqibat';

interface DhikrStep {
  phrase: string;
  target: number;
}

export interface PostPrayerFormula {
  id: PostPrayerFormulaId;
  title: string;
  reference: string;
  sceneLabel: string;
  steps: DhikrStep[];
}

// الصيغ الأربع الصحيحة دبر الصلاة فقط (مع منع الجمع بين 34 والتهليل واستبعاد 11×3)
export const POST_PRAYER_FORMULAS: PostPrayerFormula[] = [
  {
    id: 'sea_foam',
    title: 'التسع والتسعون وختم المئة (زبد البحر)',
    reference: 'صحيح مسلم (597): غُفرت خطاياه وإن كانت مثل زبد البحر',
    sceneLabel: 'ينحسر زبد البحر مع كل تسبيحة حتى يصفو الماء تماماً',
    steps: [
      { phrase: 'سُبْحَانَ اللَّهِ', target: 33 },
      { phrase: 'الْحَمْدُ لِلَّهِ', target: 33 },
      { phrase: 'اللَّهُ أَكْبَرُ', target: 33 },
      {
        phrase: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
        target: 1,
      },
    ],
  },
  {
    id: 'tens',
    title: 'الصيغة العشرية (من السنن المهجورة)',
    reference: 'صحيح البخاري ومسلم/أبو داود: خصلتان لا يحافظ عليهما عبد مسلم إلا دخل الجنة',
    sceneLabel: 'تمتلئ الكفة نوراً عشر أمثالها مع كل تسبيحة',
    steps: [
      { phrase: 'سُبْحَانَ اللَّهِ', target: 10 },
      { phrase: 'الْحَمْدُ لِلَّهِ', target: 10 },
      { phrase: 'اللَّهُ أَكْبَرُ', target: 10 },
    ],
  },
  {
    id: 'quarters',
    title: 'صيغة الخمس والعشرين (أربعة أقواس)',
    reference: 'سنن النسائي والترمذي بإسناد صحيح: خمس وعشرون في كل ذكر (100 كلمة)',
    sceneLabel: 'يكتمل نور الغراس الأربعة عند تمام المئة',
    steps: [
      { phrase: 'سُبْحَانَ اللَّهِ', target: 25 },
      { phrase: 'الْحَمْدُ لِلَّهِ', target: 25 },
      { phrase: 'لَا إِلَهَ إِلَّا اللَّهُ', target: 25 },
      { phrase: 'اللَّهُ أَكْبَرُ', target: 25 },
    ],
  },
  {
    id: 'muaqqibat',
    title: 'صيغة المعقبات (33 + 33 + 34)',
    reference: 'صحيح مسلم عن كعب بن عجرة: معقبات لا يخيب قائلهن',
    sceneLabel: 'تتسع حلقات السكينة وتغلق بالتكبيرة الرابعة والثلاثين',
    steps: [
      { phrase: 'سُبْحَانَ اللَّهِ', target: 33 },
      { phrase: 'الْحَمْدُ لِلَّهِ', target: 33 },
      { phrase: 'اللَّهُ أَكْبَرُ', target: 34 },
    ],
  },
];

// تمثيل العقد بالأنامل الخمس لليد (بديل شرعي للسبحة)
const FINGER_TIPS = [
  { id: 1, label: 'الخنصر', xOffset: -52, yOffset: 10 },
  { id: 2, label: 'البنصر', xOffset: -26, yOffset: -6 },
  { id: 3, label: 'الوسطى', xOffset: 0, yOffset: -14 },
  { id: 4, label: 'السبابة', xOffset: 26, yOffset: -6 },
  { id: 5, label: 'الإبهام', xOffset: 50, yOffset: 14 },
];

const FOAM_BUBBLES = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  cxRatio: 0.08 + ((idx * 17) % 84) / 100,
  cyRatio: 0.42 + ((idx * 23) % 36) / 100,
  baseR: 10 + (idx % 4) * 5,
  threshold: (idx + 1) / 14,
}));

interface SkiaSeaCanvasProps {
  width: number;
  height: number;
  progress: ReturnType<typeof useSharedValue<number>>;
}

// لوحة Skia معزولة لا يعاد تصييرها إطلاقاً عند تغيير العداد النصي
const SkiaSeaCanvas = memo(function SkiaSeaCanvas({
  width,
  height,
  progress,
}: SkiaSeaCanvasProps) {
  const wavePath = useMemo(() => {
    const y = height * 0.42;
    return Skia.Path.MakeFromSVGString(
      `M 0 ${y} Q ${width * 0.25} ${y - 16} ${width * 0.5} ${y} T ${width} ${y} L ${width} ${height} L 0 ${height} Z`
    );
  }, [width, height]);

  return (
    <Canvas style={styles.canvas}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, height)}
          colors={['#EBF4F5', '#93C5CE', '#2C6E7F']}
        />
      </Rect>
      {wavePath && <Path path={wavePath} color="#215B6C" />}
      {FOAM_BUBBLES.map((bubble) => (
        <FoamBubble
          key={bubble.id}
          cx={width * bubble.cxRatio}
          cy={height * bubble.cyRatio}
          baseR={bubble.baseR}
          threshold={bubble.threshold}
          progress={progress}
        />
      ))}
    </Canvas>
  );
});

const FoamBubble = memo(function FoamBubble({
  cx,
  cy,
  baseR,
  threshold,
  progress,
}: {
  cx: number;
  cy: number;
  baseR: number;
  threshold: number;
  progress: ReturnType<typeof useSharedValue<number>>;
}) {
  const r = useDerivedValue(() => {
    if (progress.value >= threshold) return 0;
    const remain = (threshold - progress.value) / threshold;
    return baseR * Math.max(0, Math.min(1, remain));
  });

  const opacity = useDerivedValue(() => {
    return progress.value >= threshold ? 0 : 0.78;
  });

  return <Circle cx={cx} cy={cy} r={r} color="#F7F9FA" opacity={opacity} />;
});

interface TasbeehSceneEngineProps {
  formulaIndex?: number;
  onCompleteFormula: (formulaId: PostPrayerFormulaId) => void;
}

export const TasbeehSceneEngine = memo(function TasbeehSceneEngine({
  formulaIndex = 0,
  onCompleteFormula,
}: TasbeehSceneEngineProps) {
  const [activeIdx, setActiveIdx] = useState(formulaIndex % POST_PRAYER_FORMULAS.length);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [canvasSize, setCanvasSize] = useState({ width: 320, height: 190 });
  const isCompletedRef = useRef(false);

  const formula = POST_PRAYER_FORMULAS[activeIdx];
  const currentStep = formula.steps[stepIndex];
  const totalTarget = useMemo(
    () => formula.steps.reduce((acc, item) => acc + item.target, 0),
    [formula]
  );

  const completedBeforeCurrent = useMemo(
    () => formula.steps.slice(0, stepIndex).reduce((acc, item) => acc + item.target, 0),
    [formula, stepIndex]
  );

  const totalCount = completedBeforeCurrent + stepCount;
  const gpuProgress = useSharedValue(0);

  useEffect(() => {
    gpuProgress.value = withTiming(totalCount / totalTarget, {
      duration: 240,
      easing: Easing.out(Easing.quad),
    });
  }, [totalCount, totalTarget, gpuProgress]);

  const handleTapAnamel = useCallback(() => {
    if (isCompletedRef.current) return;

    const nextStepCount = stepCount + 1;
    const isLastOfStep = nextStepCount >= currentStep.target;
    const isLastStep = stepIndex >= formula.steps.length - 1;

    if (isLastOfStep && isLastStep) {
      isCompletedRef.current = true;
      setStepCount(currentStep.target);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onCompleteFormula(formula.id);
      return;
    }

    if (isLastOfStep) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setStepIndex((prev) => prev + 1);
      setStepCount(0);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStepCount(nextStepCount);
    }
  }, [currentStep.target, formula.id, formula.steps.length, onCompleteFormula, stepCount, stepIndex]);

  const handleRotateSunnah = useCallback(() => {
    isCompletedRef.current = false;
    setStepIndex(0);
    setStepCount(0);
    setActiveIdx((prev) => (prev + 1) % POST_PRAYER_FORMULAS.length);
  }, []);

  const activeFinger = (totalCount % 5) + 1;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.formulaTitle}>{formula.title}</Text>
        <Pressable onPress={handleRotateSunnah} style={styles.rotateBtn}>
          <Text style={styles.rotateText}>تدوير السنة</Text>
        </Pressable>
      </View>

      <Text style={styles.referenceText}>{formula.reference}</Text>

      <View
        style={styles.sceneBox}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setCanvasSize({ width, height });
        }}
      >
        <SkiaSeaCanvas
          width={canvasSize.width}
          height={canvasSize.height}
          progress={gpuProgress}
        />
        <View style={styles.sceneBadge}>
          <Text style={styles.sceneBadgeText}>{formula.sceneLabel}</Text>
        </View>
      </View>

      {/* منطقة الضغط للتسبيح بالعقد بالأنامل */}
      <Pressable
        onPress={handleTapAnamel}
        style={({ pressed }) => [styles.tapZone, pressed && styles.tapZonePressed]}
        accessibilityRole="button"
        accessibilityLabel="اعقد التسبيح بالأنامل"
      >
        <Text style={styles.phraseText}>{currentStep.phrase}</Text>
        <Text style={styles.counterText}>
          {stepCount} / {currentStep.target}
        </Text>

        {/* مؤشر الأنامل الخمس */}
        <View style={styles.fingersRow}>
          {FINGER_TIPS.map((finger) => {
            const highlighted = totalCount > 0 && activeFinger === finger.id;
            return (
              <View
                key={finger.id}
                style={[styles.fingerPill, highlighted && styles.fingerPillActive]}
              >
                <Text style={[styles.fingerLabel, highlighted && styles.fingerLabelActive]}>
                  {finger.label}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.anamelHint}>
          «اعقدن بالأنامل فإنهن مسؤولات مستنطقات» — المجموع: {totalCount} / {totalTarget}
        </Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FBF8F1',
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  formulaTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E292B',
    flex: 1,
    textAlign: 'right',
  },
  rotateBtn: {
    backgroundColor: '#E5EFE9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  rotateText: {
    color: '#2E5E47',
    fontSize: 13,
    fontWeight: '600',
  },
  referenceText: {
    fontSize: 12,
    color: '#5A6668',
    textAlign: 'right',
  },
  sceneBox: {
    height: 190,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  canvas: {
    flex: 1,
  },
  sceneBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(18, 30, 34, 0.68)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  sceneBadgeText: {
    color: '#FBF8F1',
    fontSize: 12,
    textAlign: 'center',
  },
  tapZone: {
    backgroundColor: '#F2EDE2',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 10,
  },
  tapZonePressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  phraseText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#182426',
    textAlign: 'center',
    lineHeight: 32,
  },
  counterText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#3B7057',
  },
  fingersRow: {
    flexDirection: 'row-reverse',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  fingerPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#E4DDD0',
  },
  fingerPillActive: {
    backgroundColor: '#5E8C72',
  },
  fingerLabel: {
    fontSize: 12,
    color: '#465254',
  },
  fingerLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  anamelHint: {
    fontSize: 12,
    color: '#636D6F',
    textAlign: 'center',
  },
});
