import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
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

interface TawakkulGoldenThreadSceneProps {
  onStepRecorded?: (isComplete: boolean) => void;
  hapticsEnabled?: boolean;
}

interface DelegationStep {
  title: string;
  ayahOrDhikr: string;
  meaning: string;
  source: string;
}

const DELEGATION_STEPS: DelegationStep[] = [
  {
    title: '1. تسليم التدبير لله',
    ayahOrDhikr: '﴿وَأُفَوِّضُ أَمْرِي إِلَى اللَّهِ﴾',
    meaning: 'إلقاء ثقل التخطيط والقلق عن عاتقك وتسليمه للعليم الحكيم.',
    source: 'سورة غافر • الآية 44',
  },
  {
    title: '2. استحضار بصر الله بحالك',
    ayahOrDhikr: '﴿إِنَّ اللَّهَ بَصِيرٌ بِالْعِبَادِ﴾',
    meaning: 'الله يرى ضعفك ودمعتك وصبرك، ولن يضيعك وأنت تلجأ إليه.',
    source: 'سورة غافر • الآية 44',
  },
  {
    title: '3. اليقين بكفاية الله',
    ayahOrDhikr: '﴿وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ﴾',
    meaning: 'من صدق في الاعتماد على الله كفاه همّه ويسّر له المخرج.',
    source: 'سورة الطلاق • الآية 3',
  },
  {
    title: '4. الرضا بالله وكيلاً',
    ayahOrDhikr: '«حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ»',
    meaning: 'سكينةٌ تامة تُغني القلب وتطفئ الخوف؛ لأن الوكيل هو الله.',
    source: 'سورة آل عمران (173) • صحيح البخاري (4563)',
  },
];

const NIGHT_STARS = [
  { x: 38, y: 32, size: 4.5 },
  { x: 84, y: 54, size: 3.5 },
  { x: 118, y: 24, size: 4 },
  { x: 204, y: 26, size: 4 },
  { x: 242, y: 52, size: 3.5 },
  { x: 282, y: 34, size: 4.5 },
  { x: 58, y: 88, size: 3.5 },
  { x: 264, y: 92, size: 3.5 },
];

const WORRY_KNOTS = [
  { cx: 88, cy: 132 },
  { cx: 232, cy: 132 },
  { cx: 102, cy: 168 },
  { cx: 218, cy: 168 },
];

export const TawakkulGoldenThreadScene: React.FC<TawakkulGoldenThreadSceneProps> = ({
  onStepRecorded,
  hapticsEnabled = true,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const totalSteps = DELEGATION_STEPS.length;
  const [step, setStep] = useState<number>(0);

  const isComplete = step >= totalSteps;
  const progress = step / totalSteps;
  const currentStepInfo = DELEGATION_STEPS[Math.min(step, totalSteps - 1)];

  const threadPulse = useSharedValue(0.85);
  const figureLift = useSharedValue(4);

  useEffect(() => {
    figureLift.value = withSpring((1 - progress) * 4, { damping: 14 });
    threadPulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.86, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(threadPulse);
      cancelAnimation(figureLift);
    };
  }, [progress, figureLift, threadPulse]);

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

  const handleDelegatePress = (): void => {
    if (isComplete) {
      setStep(0);
      void triggerHaptic('reset');
      return;
    }

    const nextStep = Math.min(totalSteps, step + 1);
    const completedNow = nextStep >= totalSteps;
    setStep(nextStep);
    void triggerHaptic(completedNow ? 'complete' : 'step');

    if (onStepRecorded) {
      onStepRecorded(completedNow);
    }
  };

  const handleReset = (): void => {
    setStep(0);
    void triggerHaptic('reset');
  };

  const animatedPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: threadPulse.value }],
  }));

  const animatedFigureStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: figureLift.value }],
  }));

  const skyTop = isDark ? '#040B18' : '#1E293B';
  const skyBottom = isDark ? '#0D213B' : '#334155';
  const goldThreadColor = '#FCD34D';
  const starColor = isComplete ? '#FDE68A' : '#93C5FD';
  const threadReachY = step === 0 ? 44 : 44 + step * 33;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: '#60A5FA' }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: isDark ? '#93C5FD' : '#1D4ED8', fontSize: moderateScale(18) }]}>
          ✦ التفويض والخيط الذهبي في سماء الليل ✦
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isComplete
            ? '❖ اتّصل القلب بالتوكّل وسكن الليل بنور الكفاية ❖'
            : 'تأمّل السماء واربط قلبك بتدبير الله خطوةً بخطوة'}
        </Text>
      </View>

      <View
        style={[
          styles.skyFrame,
          { height: moderateScale(240), borderColor: isComplete ? goldThreadColor : '#3B82F6' },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="tawakkulNightGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={skyBottom} />
            </LinearGradient>
            <RadialGradient id="goldenSkySource" cx="50%" cy="6%" r="55%">
              <Stop offset="0%" stopColor={goldThreadColor} stopOpacity={String(0.25 + progress * 0.5)} />
              <Stop offset="100%" stopColor={skyTop} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Rect x="0" y="0" width="320" height="220" fill="url(#tawakkulNightGrad)" />
          <Circle cx="160" cy="14" r={56 + progress * 44} fill="url(#goldenSkySource)" />

          {/* نجوم السماء الليلية تزداد ضياءً مع التوكّل */}
          {NIGHT_STARS.map((star, idx) => (
            <Polygon
              key={`star-${idx}`}
              points={`${star.x},${star.y - star.size} ${star.x + star.size * 0.6},${star.y} ${star.x},${star.y + star.size} ${star.x - star.size * 0.6},${star.y}`}
              fill={starColor}
              fillOpacity={0.35 + progress * 0.65}
            />
          ))}

          {/* أفق الجبال الليلية الهادئة */}
          <Path
            d="M 0 184 Q 72 152 152 178 T 320 168 L 320 220 L 0 220 Z"
            fill="#0A1628"
            fillOpacity="0.9"
          />

          {/* مسار التوجيه المنقط ثم الخيط الذهبي الممتد من السماء */}
          <Line
            x1="160"
            y1="8"
            x2="160"
            y2="174"
            stroke="#60A5FA"
            strokeWidth="1.2"
            strokeDasharray="4 5"
            strokeOpacity="0.35"
          />
          <Line
            x1="160"
            y1="8"
            x2="160"
            y2={threadReachY}
            stroke={goldThreadColor}
            strokeWidth={isComplete ? '3.4' : '2.6'}
            strokeOpacity={0.6 + progress * 0.4}
          />
          <Circle cx="160" cy={threadReachY} r={isComplete ? '6.5' : '5'} fill={goldThreadColor} />

          {/* عقد القلق الجانبية التي تنفك مع كل خطوة تفويض */}
          {WORRY_KNOTS.map((knot, idx) => {
            const untied = idx < step;
            return (
              <Circle
                key={`knot-${idx}`}
                cx={knot.cx}
                cy={knot.cy}
                r={untied ? '5' : '9'}
                fill={untied ? 'none' : '#1E293B'}
                stroke={untied ? goldThreadColor : '#64748B'}
                strokeWidth="1.4"
                strokeOpacity={untied ? 0.35 : 0.85}
              />
            );
          })}
        </Svg>

        {/* هالة طرف الخيط الذهبي النابضة */}
        <Animated.View style={[styles.svgOverlay, animatedPulseStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 220">
            <Circle
              cx="160"
              cy={threadReachY}
              r="14"
              fill="none"
              stroke={goldThreadColor}
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />
          </Svg>
        </Animated.View>

        {/* الشكل الإنساني المجرد تماماً من الملامح والعيون */}
        <Animated.View style={[styles.svgOverlay, animatedFigureStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 220">
            <Circle
              cx="160"
              cy="144"
              r="12"
              fill={isComplete ? goldThreadColor : '#93C5FD'}
              fillOpacity={0.6 + progress * 0.4}
              stroke={goldThreadColor}
              strokeWidth="1.4"
            />
            <Path
              d="M 136 204 C 136 171, 145 160, 160 160 C 175 160, 184 171, 184 204 Q 160 210 136 204 Z"
              fill={isComplete ? goldThreadColor : '#93C5FD'}
              fillOpacity={0.55 + progress * 0.45}
              stroke={goldThreadColor}
              strokeWidth="1.4"
            />
            {isComplete && (
              <Polygon
                points="160,168 166,176 160,184 154,176"
                fill="#040B18"
                fillOpacity="0.85"
              />
            )}
          </Svg>
        </Animated.View>
      </View>
      <View
        style={[
          styles.stepCard,
          { backgroundColor: colors.surfaceCard, borderColor: isComplete ? goldThreadColor : '#60A5FA' },
        ]}
      >
        <Text style={[styles.stepBadge, { color: isDark ? '#93C5FD' : '#1D4ED8' }]}>
          {isComplete ? '❖ تمّ التفويض واليقين بالله ❖' : currentStepInfo.title}
        </Text>
        <Text style={[styles.stepAyah, { color: colors.textPrimary, fontSize: moderateScale(16) }]}>
          {currentStepInfo.ayahOrDhikr}
        </Text>
        <Text style={[styles.stepMeaning, { color: colors.textSecondary }]}>
          {currentStepInfo.meaning}
        </Text>
        <Text style={[styles.stepSource, { color: colors.secondary }]}>
          {currentStepInfo.source}
        </Text>
      </View>

      <View style={[styles.counterPill, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
        <Text style={[styles.counterText, { color: colors.textPrimary }]}>
          {`✦ خطوات التفويض: ${step} / ${totalSteps}  •  المتبقي ${totalSteps - step} ✦`}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.actionButton,
          { backgroundColor: isComplete ? colors.secondary : (isDark ? goldThreadColor : '#1D4ED8') },
        ]}
        onPress={handleDelegatePress}
        activeOpacity={0.84}
      >
        <Text
          style={[
            styles.actionButtonText,
            { color: isComplete ? '#FFFFFF' : (isDark ? '#040B18' : '#FFFFFF') },
          ]}
        >
          {isComplete ? '❖ أعد تأمل التفويض والسكينة ❖' : '✦ أُفوِّضُ أَمْرِي إِلَى اللَّهِ ✦'}
        </Text>
      </TouchableOpacity>

      {step > 0 && !isComplete && (
        <TouchableOpacity
          style={[styles.resetButton, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={handleReset}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetButtonText, { color: colors.textSecondary }]}>◈ تصفير الخطوات</Text>
        </TouchableOpacity>
      )}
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
  subtitle: { fontSize: 12, textAlign: 'center', lineHeight: 19 },
  skyFrame: {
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
  stepCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginTop: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  stepBadge: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  stepAyah: { fontWeight: '700', textAlign: 'center', lineHeight: 26, marginBottom: 4 },
  stepMeaning: { fontSize: 12, textAlign: 'center', lineHeight: 19, marginBottom: 4 },
  stepSource: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  counterPill: {
    width: '100%',
    paddingVertical: 8,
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
  actionButtonText: { fontSize: 15, fontWeight: '700' },
  resetButton: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
  },
  resetButtonText: { fontSize: 12, fontWeight: '600' },
});
