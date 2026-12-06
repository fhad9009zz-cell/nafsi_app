import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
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
import { UserMoodState } from '../storage/serenityStorage';
import { DhikrEffectType } from '../data/stageDhikrPresets';

interface UseNafsiStageMotionParams {
  userMood: UserMoodState;
  effectType: DhikrEffectType;
  onTapDhikr: () => void;
}

export const useNafsiStageMotion = ({
  userMood,
  effectType,
  onTapDhikr,
}: UseNafsiStageMotionParams) => {
  const [pulseFeedback, setPulseFeedback] = useState<string>('');
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const calmFactor =
    userMood === 'serene'
      ? 0.92
      : userMood === 'resting'
        ? 0.76
        : userMood === 'steady'
          ? 0.64
          : 0.32;

  const cloudDriftX = useSharedValue(-10);
  const starPulse = useSharedValue(0.55);
  const breathScale = useSharedValue(1);
  const walkPhase = useSharedValue(0);
  const bodyBobY = useSharedValue(0);
  const tasbihHandY = useSharedValue(0);
  const tapHandPulse = useSharedValue(0);
  const duaLiftY = useSharedValue(0);
  const rippleScale = useSharedValue(0.45);
  const rippleOpacity = useSharedValue(0);
  const effectRiseY = useSharedValue(0);
  const effectOpacity = useSharedValue(0);
  const tapAuraPulse = useSharedValue(1);

  const showTransientFeedback = (msg: string): void => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setPulseFeedback(msg);
    feedbackTimerRef.current = setTimeout(() => {
      setPulseFeedback('');
    }, 1550);
  };

  useEffect(() => {
    cloudDriftX.value = withRepeat(
      withSequence(
        withTiming(12, { duration: 6400, easing: Easing.inOut(Easing.ease) }),
        withTiming(-12, { duration: 6400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    starPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.42, { duration: 1900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(cloudDriftX);
      cancelAnimation(starPulse);
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [cloudDriftX, starPulse]);

  useEffect(() => {
    cancelAnimation(breathScale);
    cancelAnimation(walkPhase);
    cancelAnimation(bodyBobY);
    cancelAnimation(tasbihHandY);
    cancelAnimation(duaLiftY);

    const halfCycleMs = Math.round(1400 + calmFactor * 1000);
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.04 + calmFactor * 0.04, {
          duration: halfCycleMs,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0.98, { duration: halfCycleMs, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    if (userMood === 'heavy') {
      walkPhase.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 540, easing: Easing.inOut(Easing.ease) }),
          withTiming(-1, { duration: 540, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      bodyBobY.value = withRepeat(
        withSequence(
          withTiming(-1.8, { duration: 270, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.1, { duration: 270, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      tasbihHandY.value = withTiming(0, { duration: 180 });
      duaLiftY.value = withTiming(0, { duration: 180 });
    } else if (userMood === 'resting') {
      walkPhase.value = withTiming(0, { duration: 220 });
      bodyBobY.value = withRepeat(
        withSequence(
          withTiming(-1.1, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.8, { duration: 2200, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      tasbihHandY.value = withTiming(0, { duration: 180 });
      duaLiftY.value = withTiming(0, { duration: 180 });
    } else if (userMood === 'steady') {
      walkPhase.value = withTiming(0, { duration: 220 });
      bodyBobY.value = withTiming(0, { duration: 220 });
      tasbihHandY.value = withRepeat(
        withSequence(
          withTiming(-2.8, { duration: 780, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.9, { duration: 780, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      duaLiftY.value = withTiming(0, { duration: 180 });
    } else {
      walkPhase.value = withTiming(0, { duration: 220 });
      bodyBobY.value = withTiming(0, { duration: 220 });
      tasbihHandY.value = withTiming(0, { duration: 180 });
      duaLiftY.value = withRepeat(
        withSequence(
          withTiming(-3.0, { duration: 1550, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.8, { duration: 1550, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    }

    return () => {
      cancelAnimation(breathScale);
      cancelAnimation(walkPhase);
      cancelAnimation(bodyBobY);
      cancelAnimation(tasbihHandY);
      cancelAnimation(duaLiftY);
    };
  }, [breathScale, calmFactor, duaLiftY, tasbihHandY, userMood, bodyBobY, walkPhase]);

  const getFeedbackLabel = (): string => {
    if (effectType === 'sea-ripple') {
      return 'صفاء وتنزيه بحمد الله';
    }
    if (effectType === 'mist-clear') {
      return 'تخفف وطمأنينة بالاستغفار';
    }
    if (effectType === 'shield-expand') {
      return 'ثبات وتوكل بالله';
    }
    if (effectType === 'golden-bloom') {
      return 'نور وبركة بالصلاة على النبي ﷺ';
    }
    if (effectType === 'ascending-light') {
      return 'دعاء ورجاء صاعد إلى الله';
    }
    return 'ذكر طيب في وقته';
  };

  const triggerTapHaptic = async (): Promise<void> => {
    if (Platform.OS === 'web') {
      return;
    }
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // تجاهل صامت
    }
  };

  const handlePress = (): void => {
    void triggerTapHaptic();

    rippleScale.value = 0.45;
    rippleOpacity.value = 0.9;
    rippleScale.value = withTiming(1.55, { duration: 680, easing: Easing.out(Easing.ease) });
    rippleOpacity.value = withTiming(0, { duration: 700, easing: Easing.out(Easing.ease) });

    effectRiseY.value = 4;
    effectOpacity.value = 0.95;
    effectRiseY.value = withTiming(-26, { duration: 760, easing: Easing.out(Easing.ease) });
    effectOpacity.value = withTiming(0, { duration: 780, easing: Easing.out(Easing.ease) });

    tapHandPulse.value = withSequence(
      withSpring(-5.2, { damping: 9 }),
      withSpring(0, { damping: 14 })
    );
    tapAuraPulse.value = withSequence(
      withSpring(1.08, { damping: 11 }),
      withSpring(1, { damping: 14 })
    );

    showTransientFeedback(getFeedbackLabel());
    onTapDhikr();
  };

  return {
    calmFactor,
    pulseFeedback,
    handlePress,
    cloudStyle: useAnimatedStyle(() => ({ transform: [{ translateX: cloudDriftX.value }] })),
    starStyle: useAnimatedStyle(() => ({ opacity: starPulse.value })),
    auraBreathStyle: useAnimatedStyle(() => ({
      transform: [{ scale: breathScale.value * tapAuraPulse.value }],
    })),
    rippleStyle: useAnimatedStyle(() => ({
      transform: [{ scale: rippleScale.value }],
      opacity: rippleOpacity.value,
    })),
    effectParticleStyle: useAnimatedStyle(() => ({
      transform: [{ translateY: effectRiseY.value }],
      opacity: effectOpacity.value,
    })),
    bodyMotionStyle: useAnimatedStyle(() => ({
      transform: [{ translateY: bodyBobY.value }],
    })),
    leftLegStyle: useAnimatedStyle(() => ({
      transform: [
        { translateX: walkPhase.value * 2.5 },
        { rotate: `${walkPhase.value * 3.2}deg` },
      ],
    })),
    rightLegStyle: useAnimatedStyle(() => ({
      transform: [
        { translateX: -walkPhase.value * 2.5 },
        { rotate: `${-walkPhase.value * 3.2}deg` },
      ],
    })),
    leftArmStyle: useAnimatedStyle(() => ({
      transform: [
        { translateX: -walkPhase.value * 1.9 },
        { rotate: `${-walkPhase.value * 4.0}deg` },
      ],
    })),
    rightArmStyle: useAnimatedStyle(() => ({
      transform: [
        { translateX: walkPhase.value * 1.9 },
        { rotate: `${walkPhase.value * 4.0}deg` },
      ],
    })),
    tasbihHandStyle: useAnimatedStyle(() => ({
      transform: [{ translateY: tasbihHandY.value + tapHandPulse.value }],
    })),
    duaArmsStyle: useAnimatedStyle(() => ({
      transform: [{ translateY: duaLiftY.value + tapHandPulse.value * 0.65 }],
    })),
    groundShadowStyle: useAnimatedStyle(() => ({
      transform: [{ scaleX: 1 + Math.abs(walkPhase.value) * 0.08 }],
    })),
  };
};
