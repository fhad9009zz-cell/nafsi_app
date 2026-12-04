import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';
import Svg, { Circle, Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation,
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

interface LivingHeartVisualizerProps {
  pulseCount: number;
  targetCount: number;
  onDhikrPress: () => void;
  isComplete: boolean;
  onResetPress?: () => void;
  showNotice?: boolean;
  hapticsEnabled?: boolean;
}

function buildWaveRingPath(
  centerX: number,
  centerY: number,
  baseRadius: number,
  amplitude: number,
  points: number = 72
): string {
  const segments: string[] = [];

  for (let i = 0; i <= points; i += 1) {
    const theta = (i / points) * Math.PI * 2;
    const disturbance =
      amplitude > 0
        ? Math.sin(theta * 7) * amplitude + Math.cos(theta * 11) * (amplitude * 0.45)
        : 0;
    const r = baseRadius + disturbance;
    const x = centerX + r * Math.cos(theta);
    const y = centerY + r * Math.sin(theta);
    segments.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  segments.push('Z');
  return segments.join(' ');
}

export const LivingHeartVisualizer: React.FC<LivingHeartVisualizerProps> = ({
  pulseCount,
  targetCount,
  onDhikrPress,
  isComplete,
  onResetPress,
  showNotice = true,
  hapticsEnabled = true,
}) => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();

  const safeTarget = Math.max(1, targetCount);
  const progress = Math.max(0, Math.min(1, pulseCount / safeTarget));

  const heartBeatScale = useSharedValue(1);
  const auraScale = useSharedValue(0.92);
  const noticeOpacity = useSharedValue(0);

  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const prevCountRef = useRef<number>(pulseCount);
  const prevCompleteRef = useRef<boolean>(isComplete);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerCalmHaptic = async (type: 'pulse' | 'complete' | 'reset'): Promise<void> => {
    if (!hapticsEnabled || Platform.OS === 'web') {
      return;
    }

    try {
      if (type === 'complete') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (type === 'pulse') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await Haptics.selectionAsync();
      }
    } catch {
      // تجاهل صامت إذا كان الجهاز لا يدعم الاهتزاز اللمسي
    }
  };

  const revealNotice = (message: string): void => {
    if (!showNotice) {
      return;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setNoticeMessage(message);
    noticeOpacity.value = withTiming(1, { duration: 220 });
    hideTimerRef.current = setTimeout(() => {
      noticeOpacity.value = withTiming(0, { duration: 350 });
    }, 2200);
  };

  useEffect(() => {
    auraScale.value = withSpring(0.92 + progress * 0.24, { damping: 14 });

    const beatDuration = Math.round(1350 - progress * 450);
    const peakScale = 1.04 + progress * 0.08;

    cancelAnimation(heartBeatScale);
    heartBeatScale.value = withRepeat(
      withSequence(
        withTiming(peakScale, { duration: Math.round(beatDuration * 0.42) }),
        withTiming(1, { duration: Math.round(beatDuration * 0.58) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(heartBeatScale);
    };
  }, [progress, auraScale, heartBeatScale]);

  useEffect(() => {
    const prevCount = prevCountRef.current;
    const prevComplete = prevCompleteRef.current;

    if (isComplete && !prevComplete) {
      void triggerCalmHaptic('complete');
      revealNotice('❖ أَلا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ • استقرّت السكينة ❖');
    } else if (pulseCount > prevCount) {
      void triggerCalmHaptic('pulse');
      const remaining = Math.max(0, safeTarget - pulseCount);
      revealNotice(`✦ نبض القلب بالذكر • المتبقي ${remaining} من ${safeTarget} ✦`);
    } else if (pulseCount === 0 && prevCount > 0) {
      void triggerCalmHaptic('reset');
      revealNotice('✦ بُدئت جلسة ذكرٍ جديدة بحضور قلب ✦');
    }

    prevCountRef.current = pulseCount;
    prevCompleteRef.current = isComplete;
  }, [pulseCount, isComplete, safeTarget]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const animatedAuraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: auraScale.value }],
  }));

  const animatedHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartBeatScale.value }],
  }));

  const animatedNoticeStyle = useAnimatedStyle(() => ({
    opacity: noticeOpacity.value,
  }));

  const svgSize = moderateScale(240);
  const remaining = Math.max(0, safeTarget - pulseCount);

  const outerAmplitude = (1 - progress) * 7.5;
  const innerAmplitude = (1 - progress) * 4.5;
  const outerWavePath = buildWaveRingPath(100, 100, 78, outerAmplitude);
  const innerWavePath = buildWaveRingPath(100, 100, 56, innerAmplitude);

  const activeColor = isComplete
    ? colors.primary
    : progress >= 0.4
      ? colors.secondary
      : colors.textMuted;

  return (
    <View style={styles.container}>
      {showNotice && (
        <Animated.View
          style={[
            styles.noticePill,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: isComplete ? colors.primary : colors.border,
            },
            animatedNoticeStyle,
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.noticeText, { color: isComplete ? colors.primary : colors.secondary }]}>
            {noticeMessage || '✦'}
          </Text>
        </Animated.View>
      )}

      <View style={[styles.visualStage, { width: svgSize, height: svgSize }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.centeredLayer, animatedAuraStyle]}>
          <Svg width={svgSize} height={svgSize} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="heartAuraGlow" cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={isComplete ? colors.primary : colors.secondary}
                  stopOpacity={String(0.18 + progress * 0.44)}
                />
                <Stop
                  offset="65%"
                  stopColor={colors.secondary}
                  stopOpacity={String(0.06 + progress * 0.14)}
                />
                <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Circle cx="100" cy="100" r={62 + progress * 28} fill="url(#heartAuraGlow)" />

            <Path
              d={outerWavePath}
              fill="none"
              stroke={isComplete ? colors.primary : colors.border}
              strokeWidth={isComplete ? '1.8' : '1.4'}
              strokeOpacity={0.35 + progress * 0.5}
            />
            <Path
              d={innerWavePath}
              fill="none"
              stroke={activeColor}
              strokeWidth="1.6"
              strokeOpacity={0.3 + progress * 0.55}
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.centeredLayer, animatedHeartStyle]} pointerEvents="none">
          <Svg width={moderateScale(130)} height={moderateScale(130)} viewBox="0 0 200 200">
            <Circle
              cx="100"
              cy="100"
              r="42"
              fill={colors.surface}
              stroke={activeColor}
              strokeWidth="2"
            />
            <Path
              d="M 100 124 C 100 124 72 106 72 88 C 72 78 80 72 88 72 C 94 72 98 76 100 80 C 102 76 106 72 112 72 C 120 72 128 78 128 88 C 128 106 100 124 100 124 Z"
              fill={activeColor}
              fillOpacity={0.22 + progress * 0.65}
              stroke={activeColor}
              strokeWidth="2.2"
            />
          </Svg>
        </Animated.View>
      </View>

      <Text style={[styles.pulseStatusText, { color: isComplete ? colors.primary : colors.textSecondary }]}>
        {isComplete
          ? '❖ قلبٌ حيٌّ مطمئنٌ بذكر الله ❖'
          : `✦ نبض السكينة: ${pulseCount} / ${safeTarget} (المتبقي ${remaining}) ✦`}
      </Text>

      <TouchableOpacity
        style={[
          styles.dhikrButton,
          { backgroundColor: isComplete ? colors.secondary : colors.primary },
        ]}
        onPress={onDhikrPress}
        activeOpacity={0.8}
      >
        <Text style={[styles.dhikrBtnText, { color: colors.background }]}>
          {isComplete
            ? '❖ أعد جلسة الذكر واستحضر الحياة ❖'
            : '✦ اضغط للتسبيح وإحياء القلب ✦'}
        </Text>
      </TouchableOpacity>

      {onResetPress && pulseCount > 0 && !isComplete && (
        <TouchableOpacity
          style={[styles.resetButton, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={onResetPress}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>
            ❖ تصفير الجلسة الحالية
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 10 },
  noticePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
    minHeight: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noticeText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  visualStage: { justifyContent: 'center', alignItems: 'center' },
  centeredLayer: { justifyContent: 'center', alignItems: 'center' },
  pulseStatusText: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  dhikrButton: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 16, marginTop: 14, elevation: 3 },
  dhikrBtnText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  resetButton: { paddingVertical: 9, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, marginTop: 10 },
  resetBtnText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
