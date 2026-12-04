import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Platform } from 'react-native';
import Svg, { Circle, Polygon, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';

interface SplashEntryProps {
  onFinish: () => void;
}

const AUTO_ENTER_DELAY_MS = 4800;

export const SplashEntry: React.FC<SplashEntryProps> = ({ onFinish }) => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();

  const [tapCount, setTapCount] = useState<number>(0);
  const [isPausedByTouch, setIsPausedByTouch] = useState<boolean>(false);

  const hasFinishedRef = useRef<boolean>(false);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const containerOpacity = useSharedValue(1);
  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(18);
  const subtitleOpacity = useSharedValue(0);
  const outerWaveScale = useSharedValue(0.88);
  const outerWaveOpacity = useSharedValue(0.55);
  const middleWaveScale = useSharedValue(0.94);
  const emblemScale = useSharedValue(0.85);
  const touchRippleScale = useSharedValue(0.7);
  const touchRippleOpacity = useSharedValue(0);
  const progressWidth = useSharedValue(0);

  const triggerHaptic = async (kind: 'tap' | 'enter'): Promise<void> => {
    if (Platform.OS === 'web') {
      return;
    }
    try {
      if (kind === 'enter') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {
      // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
    }
  };

  const finishEntry = useCallback(
    (withHaptic: boolean): void => {
      if (hasFinishedRef.current) {
        return;
      }
      hasFinishedRef.current = true;

      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }

      if (withHaptic) {
        void triggerHaptic('enter');
      }

      containerOpacity.value = withTiming(0, {
        duration: 380,
        easing: Easing.inOut(Easing.ease),
      });

      exitTimerRef.current = setTimeout(() => {
        onFinish();
      }, 390);
    },
    [containerOpacity, onFinish]
  );
  useEffect(() => {
    emblemScale.value = withSpring(1, { damping: 12, stiffness: 90 });

    titleOpacity.value = withDelay(
      180,
      withTiming(1, { duration: 650, easing: Easing.out(Easing.ease) })
    );
    titleTranslateY.value = withDelay(
      180,
      withSpring(0, { damping: 14, stiffness: 85 })
    );
    subtitleOpacity.value = withDelay(
      450,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.ease) })
    );

    outerWaveScale.value = withRepeat(
      withSequence(
        withTiming(1.16, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.88, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    outerWaveOpacity.value = withRepeat(
      withSequence(
        withTiming(0.22, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.65, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    middleWaveScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.94, { duration: 1700, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    progressWidth.value = withTiming(1, {
      duration: AUTO_ENTER_DELAY_MS,
      easing: Easing.linear,
    });

    autoTimerRef.current = setTimeout(() => {
      finishEntry(false);
    }, AUTO_ENTER_DELAY_MS);

    return () => {
      cancelAnimation(containerOpacity);
      cancelAnimation(titleOpacity);
      cancelAnimation(titleTranslateY);
      cancelAnimation(subtitleOpacity);
      cancelAnimation(outerWaveScale);
      cancelAnimation(outerWaveOpacity);
      cancelAnimation(middleWaveScale);
      cancelAnimation(emblemScale);
      cancelAnimation(touchRippleScale);
      cancelAnimation(touchRippleOpacity);
      cancelAnimation(progressWidth);
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
      }
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
    };
  }, [
    containerOpacity,
    emblemScale,
    finishEntry,
    middleWaveScale,
    outerWaveOpacity,
    outerWaveScale,
    progressWidth,
    subtitleOpacity,
    titleOpacity,
    titleTranslateY,
    touchRippleOpacity,
    touchRippleScale,
  ]);

  const handleEmblemPress = (): void => {
    void triggerHaptic('tap');
    setTapCount((prev) => prev + 1);

    if (!isPausedByTouch) {
      setIsPausedByTouch(true);
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      cancelAnimation(progressWidth);
      progressWidth.value = withTiming(1, { duration: 300 });
    }

    emblemScale.value = withSequence(
      withSpring(1.1, { damping: 10 }),
      withSpring(1, { damping: 12 })
    );

    touchRippleScale.value = 0.72;
    touchRippleOpacity.value = 0.85;
    touchRippleScale.value = withTiming(1.42, { duration: 650, easing: Easing.out(Easing.ease) });
    touchRippleOpacity.value = withTiming(0, { duration: 650, easing: Easing.out(Easing.ease) });
  };

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const outerWaveStyle = useAnimatedStyle(() => ({
    transform: [{ scale: outerWaveScale.value }],
    opacity: outerWaveOpacity.value,
  }));

  const middleWaveStyle = useAnimatedStyle(() => ({
    transform: [{ scale: middleWaveScale.value }],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: touchRippleScale.value }],
    opacity: touchRippleOpacity.value,
  }));

  const emblemStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emblemScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progressWidth.value * 100)}%`,
  }));

  const stageSize = moderateScale(230);
  const accentCycle = [colors.primary, colors.secondary, colors.accentCalm, colors.accentGold];
  const activeAccent = accentCycle[tapCount % accentCycle.length];
  return (
    <Animated.View
      style={[
        styles.overlay,
        { backgroundColor: colors.background },
        containerStyle,
      ]}
    >
      <View style={styles.topSymbolsRow}>
        <Text style={[styles.ornamentText, { color: colors.accentCalm }]}>◈</Text>
        <Text style={[styles.ornamentText, { color: colors.primary }]}>✦</Text>
        <Text style={[styles.ornamentText, { color: colors.secondary }]}>❖</Text>
      </View>

      <Pressable
        onPress={handleEmblemPress}
        style={[styles.stageWrapper, { width: stageSize, height: stageSize }]}
        accessibilityRole="button"
        accessibilityLabel="المس هالة السكينة"
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, outerWaveStyle]}>
          <Svg width={stageSize} height={stageSize} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="splashOuterGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={activeAccent} stopOpacity="0.48" />
                <Stop offset="55%" stopColor={colors.secondary} stopOpacity="0.2" />
                <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="100" cy="100" r="95" fill="url(#splashOuterGlow)" />
            <Circle
              cx="100"
              cy="100"
              r="84"
              fill="none"
              stroke={colors.accentCalm}
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, middleWaveStyle]}>
          <Svg width={stageSize} height={stageSize} viewBox="0 0 200 200">
            <Circle
              cx="100"
              cy="100"
              r="66"
              fill="none"
              stroke={colors.secondary}
              strokeWidth="1.5"
              strokeOpacity="0.55"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, rippleStyle]} pointerEvents="none">
          <Svg width={stageSize} height={stageSize} viewBox="0 0 200 200">
            <Circle
              cx="100"
              cy="100"
              r="62"
              fill="none"
              stroke={activeAccent}
              strokeWidth="2.5"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.centered, emblemStyle]} pointerEvents="none">
          <Svg width={moderateScale(140)} height={moderateScale(140)} viewBox="0 0 200 200">
            <Circle
              cx="100"
              cy="100"
              r="52"
              fill={colors.surface}
              stroke={activeAccent}
              strokeWidth="2"
            />
            <Polygon
              points="100,60 140,100 100,140 60,100"
              fill="none"
              stroke={colors.primary}
              strokeWidth="1.8"
            />
            <Polygon
              points="71.7,71.7 128.3,71.7 128.3,128.3 71.7,128.3"
              fill={colors.surfaceCard}
              fillOpacity="0.6"
              stroke={colors.secondary}
              strokeWidth="1.6"
            />
          </Svg>
          <View style={styles.emblemCoreOverlay}>
            <Text style={[styles.coreSymbol, { color: activeAccent }]}>✦</Text>
          </View>
        </Animated.View>
      </Pressable>

      <Animated.View style={[styles.textBlock, titleStyle]}>
        <Text style={[styles.brandTitle, { color: colors.primary, fontSize: moderateScale(38) }]}>
          نَفْسِي
        </Text>
        <Text style={[styles.touchHint, { color: colors.accentCalm }]}>
          {tapCount === 0
            ? '✦ المس الهالة لاستشعار نبض السكينة ✦'
            : `❖ نبضُ سكينةٍ متجدد (${tapCount}) ❖`}
        </Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.verseCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
          subtitleStyle,
        ]}
      >
        <Text style={[styles.verseText, { color: colors.textPrimary, fontSize: moderateScale(16) }]}>
          ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾
        </Text>
        <Text style={[styles.verseRef, { color: colors.secondary }]}>
          سورة الرعد • الآية 28
        </Text>
        <Text style={[styles.subtitleText, { color: colors.textSecondary }]}>
          مساحتك الهادئة لتزكية النفس وطمأنينة القلب على منهج الكتاب والسنة
        </Text>
      </Animated.View>

      <View style={styles.footerActions}>
        <TouchableOpacity
          style={[styles.enterButton, { backgroundColor: activeAccent }]}
          onPress={() => finishEntry(true)}
          activeOpacity={0.85}
        >
          <Text style={[styles.enterButtonText, { color: colors.background }]}>
            ✦ ادخل بسكينة ✦
          </Text>
        </TouchableOpacity>

        {!isPausedByTouch && (
          <View style={[styles.autoProgressTrack, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
            <Animated.View
              style={[styles.autoProgressFill, { backgroundColor: colors.secondary }, progressStyle]}
            />
          </View>
        )}
      </View>
    </Animated.View>
  );
};
const styles = StyleSheet.create({
  overlay: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    zIndex: 50,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  topSymbolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ornamentText: {
    fontSize: 16,
    fontWeight: '700',
  },
  stageWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emblemCoreOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coreSymbol: {
    fontSize: 28,
    fontWeight: '700',
  },
  textBlock: {
    alignItems: 'center',
  },
  brandTitle: {
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1,
  },
  touchHint: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
  verseCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1.5,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  verseText: {
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 4,
  },
  verseRef: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitleText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  footerActions: {
    width: '100%',
    alignItems: 'center',
  },
  enterButton: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 3,
  },
  enterButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  autoProgressTrack: {
    width: '65%',
    height: 5,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 12,
  },
  autoProgressFill: {
    height: '100%',
    borderRadius: 999,
  },
});
