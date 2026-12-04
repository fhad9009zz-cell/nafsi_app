import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';

interface IstighfarUnburdenSceneProps {
  targetCount?: number;
  onProgressChange?: (count: number, isComplete: boolean) => void;
  hapticsEnabled?: boolean;
}

interface StoneItem {
  id: string;
  points: string;
  sparkX: number;
  sparkY: number;
}

const SYMBOLIC_STONES: StoneItem[] = [
  { id: 'stone-1', points: '118,104 131,97 137,110 124,116', sparkX: 128, sparkY: 94 },
  { id: 'stone-2', points: '183,110 189,97 202,104 196,116', sparkX: 192, sparkY: 94 },
  { id: 'stone-3', points: '103,119 117,112 123,126 109,132', sparkX: 114, sparkY: 108 },
  { id: 'stone-4', points: '197,126 203,112 217,119 211,132', sparkX: 206, sparkY: 108 },
  { id: 'stone-5', points: '111,139 127,134 131,148 115,152', sparkX: 121, sparkY: 128 },
  { id: 'stone-6', points: '189,148 193,134 209,139 205,152', sparkX: 199, sparkY: 128 },
  { id: 'stone-7', points: '93,155 111,149 117,164 97,168', sparkX: 106, sparkY: 144 },
  { id: 'stone-8', points: '203,164 209,149 227,155 223,168', sparkX: 214, sparkY: 144 },
  { id: 'stone-9', points: '122,158 140,154 144,168 126,170', sparkX: 133, sparkY: 146 },
  { id: 'stone-10', points: '176,168 180,154 198,158 194,170', sparkX: 187, sparkY: 146 },
];

function buildSeismicGroundPath(turbulence: number): string {
  const startX = 34;
  const endX = 286;
  const baseY = 178;
  const steps = 36;
  const segments: string[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const ratio = i / steps;
    const x = startX + (endX - startX) * ratio;
    const envelope = Math.sin(ratio * Math.PI);
    const wave =
      turbulence > 0.05
        ? Math.sin(ratio * Math.PI * 10) * turbulence * envelope
        : 0;
    const y = baseY + wave;
    segments.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  return segments.join(' ');
}

export const IstighfarUnburdenScene: React.FC<IstighfarUnburdenSceneProps> = ({
  targetCount = SYMBOLIC_STONES.length,
  onProgressChange,
  hapticsEnabled = true,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const totalSteps = Math.max(1, Math.min(SYMBOLIC_STONES.length, targetCount));
  const [count, setCount] = useState<number>(0);
  const [statusNote, setStatusNote] = useState<string>(
    '✦ مثقلٌ بالهمّ والضيق • ابدأ بالاستغفار لتتخفّف ✦'
  );

  const isComplete = count >= totalSteps;
  const progress = Math.max(0, Math.min(1, count / totalSteps));
  const remaining = Math.max(0, totalSteps - count);

  const tremorX = useSharedValue(0);
  const postureY = useSharedValue(6);
  const particleLiftY = useSharedValue(0);
  const particleOpacity = useSharedValue(0);
  const glowScale = useSharedValue(0.9);
  const prevCountRef = useRef<number>(0);

  const getStageTone = (): {
    label: string;
    primaryTone: string;
    secondaryTone: string;
    skyTop: string;
    skyBottom: string;
    stoneColor: string;
    buttonBg: string;
    buttonText: string;
  } => {
    if (isComplete) {
      return {
        label: '❖ زالت الأثقال • انشراحٌ وطمأنينة بالاستغفار ❖',
        primaryTone: colors.primary,
        secondaryTone: colors.secondary,
        skyTop: isDark ? '#0B241A' : '#ECFDF5',
        skyBottom: isDark ? '#183D2C' : '#FEF3C7',
        stoneColor: colors.secondary,
        buttonBg: colors.secondary,
        buttonText: isDark ? '#06140E' : '#FFFFFF',
      };
    }
    if (progress >= 0.65) {
      return {
        label: '✦ صفاءٌ يتسع • بقي القليل من الثقل ✦',
        primaryTone: colors.secondary,
        secondaryTone: colors.accentCalm,
        skyTop: isDark ? '#0C201B' : '#F0FDF4',
        skyBottom: isDark ? '#16352E' : '#DCFCE7',
        stoneColor: isDark ? '#334155' : '#94A3B8',
        buttonBg: colors.secondary,
        buttonText: isDark ? '#06140E' : '#FFFFFF',
      };
    }
    if (progress >= 0.3) {
      return {
        label: '◈ تخفّفٌ وتبدّد • الذبذبة تهدأ مع الاستغفار ◈',
        primaryTone: colors.accentCalm,
        secondaryTone: colors.primary,
        skyTop: isDark ? '#121E24' : '#F0F9FF',
        skyBottom: isDark ? '#1B3038' : '#E0F2FE',
        stoneColor: isDark ? '#3F3F46' : '#9CA3AF',
        buttonBg: colors.accentCalm,
        buttonText: isDark ? '#06140E' : '#FFFFFF',
      };
    }
    return {
      label: '✦ ثقلُ الهمّ والضيق • استعن بالاستغفار ✦',
      primaryTone: isDark ? '#A8A29E' : '#64748B',
      secondaryTone: colors.primary,
      skyTop: isDark ? '#141312' : '#F8FAFC',
      skyBottom: isDark ? '#23201E' : '#E2E8F0',
      stoneColor: isDark ? '#44403C' : '#64748B',
      buttonBg: colors.primary,
      buttonText: isDark ? '#06140E' : '#FFFFFF',
    };
  };

  const tone = getStageTone();
  const triggerHaptic = async (kind: 'step' | 'complete' | 'reset'): Promise<void> => {
    if (!hapticsEnabled || Platform.OS === 'web') {
      return;
    }
    try {
      if (kind === 'complete') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (kind === 'step') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await Haptics.selectionAsync();
      }
    } catch {
      // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
    }
  };

  useEffect(() => {
    postureY.value = withSpring((1 - progress) * 6, { damping: 14 });
    glowScale.value = withSpring(0.9 + progress * 0.25, { damping: 13 });

    const jitter = isComplete ? 0 : (1 - progress) * 3.4;
    cancelAnimation(tremorX);
    if (jitter > 0.25) {
      tremorX.value = withRepeat(
        withSequence(
          withTiming(jitter, { duration: 105, easing: Easing.inOut(Easing.ease) }),
          withTiming(-jitter, { duration: 105, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      tremorX.value = withTiming(0, { duration: 240 });
    }

    return () => {
      cancelAnimation(tremorX);
    };
  }, [progress, isComplete, postureY, glowScale, tremorX]);

  useEffect(() => {
    if (count > prevCountRef.current) {
      particleLiftY.value = 0;
      particleOpacity.value = 0.95;
      particleLiftY.value = withTiming(-36, { duration: 750, easing: Easing.out(Easing.ease) });
      particleOpacity.value = withTiming(0, { duration: 780, easing: Easing.out(Easing.ease) });
    }
    prevCountRef.current = count;
  }, [count, particleLiftY, particleOpacity]);

  useEffect(() => {
    return () => {
      cancelAnimation(tremorX);
      cancelAnimation(postureY);
      cancelAnimation(particleLiftY);
      cancelAnimation(particleOpacity);
      cancelAnimation(glowScale);
    };
  }, [tremorX, postureY, particleLiftY, particleOpacity, glowScale]);

  const animatedFigureStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tremorX.value }, { translateY: postureY.value }],
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  const animatedParticlesStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: particleLiftY.value }],
    opacity: particleOpacity.value,
  }));

  const handleIstighfarPress = (): void => {
    if (isComplete) {
      setCount(0);
      setStatusNote('✦ جولةُ استغفارٍ جديدة • تخلّص من أثقال القلب ✦');
      void triggerHaptic('reset');
      if (onProgressChange) {
        onProgressChange(0, false);
      }
      return;
    }

    const nextCount = Math.min(totalSteps, count + 1);
    const completedNow = nextCount >= totalSteps;
    setCount(nextCount);

    if (completedNow) {
      setStatusNote('❖ انقشعت الأثقال بالاستغفار واستقرت الطمأنينة ❖');
      void triggerHaptic('complete');
    } else {
      const left = totalSteps - nextCount;
      setStatusNote(`✦ تخفّف ثقلٌ وتصاعد نورٌ • المتبقي ${left} من ${totalSteps} ✦`);
      void triggerHaptic('step');
    }

    if (onProgressChange) {
      onProgressChange(nextCount, completedNow);
    }
  };

  const handleReset = (): void => {
    setCount(0);
    setStatusNote('✦ أُعيد ضبط العداد لجولة استغفارٍ جديدة ✦');
    void triggerHaptic('reset');
    if (onProgressChange) {
      onProgressChange(0, false);
    }
  };

  const groundPath = buildSeismicGroundPath(isComplete ? 0 : (1 - progress) * 6.5);
  const frameHeight = moderateScale(240);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: tone.primaryTone }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: tone.primaryTone, fontSize: moderateScale(18) }]}>
          ✦ الاستغفار وتخفيف الأثقال ✦
        </Text>
        <Text style={[styles.stageLabel, { color: colors.textSecondary }]}>{tone.label}</Text>
      </View>

      <View style={[styles.sceneFrame, { height: frameHeight, borderColor: tone.primaryTone }]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="istighfarSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={tone.skyTop} />
              <Stop offset="100%" stopColor={tone.skyBottom} />
            </LinearGradient>
            <RadialGradient id="istighfarCoreGlow" cx="50%" cy="54%" r="48%">
              <Stop
                offset="0%"
                stopColor={tone.primaryTone}
                stopOpacity={String(0.16 + progress * 0.56)}
              />
              <Stop
                offset="65%"
                stopColor={tone.secondaryTone}
                stopOpacity={String(0.06 + progress * 0.2)}
              />
              <Stop offset="100%" stopColor={tone.skyBottom} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Rect x="0" y="0" width="320" height="220" fill="url(#istighfarSkyGrad)" />
          <Circle cx="160" cy="120" r={54 + progress * 46} fill="url(#istighfarCoreGlow)" />

          <Path
            d={groundPath}
            fill="none"
            stroke={tone.primaryTone}
            strokeWidth={isComplete ? '2.2' : '1.6'}
            strokeOpacity={0.45 + progress * 0.5}
          />
        </Svg>

        <Animated.View style={[styles.svgOverlay, animatedGlowStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 220">
            <Circle
              cx="160"
              cy="122"
              r={46 + progress * 24}
              fill="none"
              stroke={tone.secondaryTone}
              strokeWidth="1.2"
              strokeDasharray={isComplete ? undefined : '5 5'}
              strokeOpacity={0.25 + progress * 0.6}
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.svgOverlay, animatedParticlesStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 220">
            {SYMBOLIC_STONES.slice(0, count).map((stone, idx) => (
              <Polygon
                key={`spark-${stone.id}`}
                points={`${stone.sparkX},${stone.sparkY - 5} ${stone.sparkX + 3.5},${stone.sparkY} ${stone.sparkX},${stone.sparkY + 5} ${stone.sparkX - 3.5},${stone.sparkY}`}
                fill={idx % 2 === 0 ? colors.primary : colors.secondary}
                fillOpacity="0.92"
              />
            ))}
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.svgOverlay, animatedFigureStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 220">
            <Circle
              cx="160"
              cy="82"
              r="14"
              fill={isComplete ? colors.primary : tone.primaryTone}
              fillOpacity={0.62 + progress * 0.38}
              stroke={tone.secondaryTone}
              strokeWidth="1.6"
            />
            <Path
              d="M 131 158 C 131 118, 142 103, 160 103 C 178 103, 189 118, 189 158 Q 160 166 131 158 Z"
              fill={isComplete ? colors.primary : tone.primaryTone}
              fillOpacity={0.58 + progress * 0.42}
              stroke={tone.secondaryTone}
              strokeWidth="1.6"
            />

            {SYMBOLIC_STONES.slice(0, totalSteps).map((stone, index) => {
              const isRemoved = index < count;
              if (isRemoved) {
                return null;
              }
              return (
                <Polygon
                  key={stone.id}
                  points={stone.points}
                  fill={tone.stoneColor}
                  stroke={colors.border}
                  strokeWidth="1.3"
                  fillOpacity="0.94"
                />
              );
            })}
          </Svg>
        </Animated.View>
      </View>
      <Text style={[styles.statusNote, { color: tone.primaryTone }]}>{statusNote}</Text>

      <View
        style={[
          styles.counterBox,
          { backgroundColor: colors.surfaceCard, borderColor: tone.primaryTone },
        ]}
      >
        <Text style={[styles.counterText, { color: colors.textPrimary }]}>
          {`✦ الاستغفار: ${count} / ${totalSteps}  •  الأثقال المتبقية: ${remaining} ✦`}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: tone.buttonBg }]}
        onPress={handleIstighfarPress}
        activeOpacity={0.82}
      >
        <Text style={[styles.actionButtonText, { color: tone.buttonText }]}>
          {isComplete ? '❖ أعد جولة الاستغفار ❖' : '✦ أستغفر الله ✦'}
        </Text>
      </TouchableOpacity>

      {count > 0 && !isComplete && (
        <TouchableOpacity
          style={[styles.resetButton, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={handleReset}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetButtonText, { color: colors.textSecondary }]}>
            ◈ تصفير العداد
          </Text>
        </TouchableOpacity>
      )}

      <View style={[styles.sourceBox, { backgroundColor: colors.surfaceCard, borderRightColor: colors.secondary }]}>
        <Text style={[styles.sourceTitle, { color: colors.secondary }]}>
          ❖ التأصيل الشرعي من الكتاب والسنة الصحيحة:
        </Text>
        <Text style={[styles.sourceBody, { color: colors.textPrimary }]}>
          ﴿فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا﴾ (سورة نوح: 10)، وقال ﷺ: «وَاللَّهِ إِنِّي لَأَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ فِي الْيَوْمِ أَكْثَرَ مِنْ سَبْعِينَ مَرَّةً» (صحيح البخاري رقم 6307).
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  header: { alignItems: 'center', marginBottom: 12 },
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  stageLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  sceneFrame: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  statusNote: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  counterBox: {
    width: '100%',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  counterText: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  actionButton: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 3,
  },
  actionButtonText: { fontSize: 16, fontWeight: '700' },
  resetButton: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
  },
  resetButtonText: { fontSize: 12, fontWeight: '600' },
  sourceBox: {
    width: '100%',
    borderRadius: 12,
    borderRightWidth: 3,
    padding: 12,
    marginTop: 14,
  },
  sourceTitle: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  sourceBody: { fontSize: 12, textAlign: 'right', lineHeight: 20 },
});
