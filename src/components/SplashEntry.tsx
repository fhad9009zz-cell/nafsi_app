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
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

interface SplashEntryProps {
  onFinish: () => void;
}

const AUTO_ENTER_DELAY_MS = 2800;

const NAFSI_SPLASH_CONTENT = {
  verse: '﴿قَدْ أَفْلَحَ مَن زَكَّاهَا ۝ وَقَدْ خَابَ مَن دَسَّاهَا﴾',
  ref: 'سورة الشمس • الآيتان 9 - 10',
  note: 'لأن النفس إذا غفلت أو تكبرت كانت أخصم من الشيطان؛ هنا محطتك اليومية للذكر والمحاسبة والسكينة.',
} as const;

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
  const titleTranslateY = useSharedValue(12);
  const subtitleOpacity = useSharedValue(0);
  const outerWaveScale = useSharedValue(0.92);
  const outerWaveOpacity = useSharedValue(0.5);
  const emblemScale = useSharedValue(0.9);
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
      // تجاهل صامت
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
        void triggerNafsiSoundAndHaptic('success', 'journey');
      }
      containerOpacity.value = withTiming(0, { duration: 240, easing: Easing.out(Easing.ease) });
      exitTimerRef.current = setTimeout(() => {
        onFinish();
      }, 250);
    },
    [containerOpacity, onFinish]
  );

  useEffect(() => {
    emblemScale.value = withSpring(1, { damping: 14, stiffness: 120 });
    titleOpacity.value = withDelay(90, withTiming(1, { duration: 360 }));
    titleTranslateY.value = withDelay(90, withSpring(0, { damping: 15, stiffness: 130 }));
    subtitleOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));

    outerWaveScale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.92, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    outerWaveOpacity.value = withRepeat(
      withSequence(
        withTiming(0.26, { duration: 1800 }),
        withTiming(0.58, { duration: 1800 })
      ),
      -1,
      false
    );

    progressWidth.value = withTiming(1, { duration: AUTO_ENTER_DELAY_MS, easing: Easing.linear });
    autoTimerRef.current = setTimeout(() => finishEntry(false), AUTO_ENTER_DELAY_MS);

    return () => {
      cancelAnimation(containerOpacity);
      cancelAnimation(titleOpacity);
      cancelAnimation(titleTranslateY);
      cancelAnimation(subtitleOpacity);
      cancelAnimation(outerWaveScale);
      cancelAnimation(outerWaveOpacity);
      cancelAnimation(emblemScale);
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
    outerWaveOpacity,
    outerWaveScale,
    progressWidth,
    subtitleOpacity,
    titleOpacity,
    titleTranslateY,
  ]);

  const handleEmblemPress = (): void => {
    void triggerHaptic('tap');
    void triggerNafsiSoundAndHaptic('tap', 'morning');
    setTapCount((prev) => prev + 1);
    if (!isPausedByTouch) {
      setIsPausedByTouch(true);
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      cancelAnimation(progressWidth);
      progressWidth.value = withTiming(1, { duration: 200 });
    }
    emblemScale.value = withSequence(withSpring(1.08, { damping: 12 }), withSpring(1, { damping: 14 }));
  };

  const containerStyle = useAnimatedStyle(() => ({ opacity: containerOpacity.value }));
  const outerWaveStyle = useAnimatedStyle(() => ({
    transform: [{ scale: outerWaveScale.value }],
    opacity: outerWaveOpacity.value,
  }));
  const emblemStyle = useAnimatedStyle(() => ({ transform: [{ scale: emblemScale.value }] }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({ opacity: subtitleOpacity.value }));
  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progressWidth.value * 100)}%`,
  }));

  const stageSize = moderateScale(210);
  const accentCycle = [colors.primary, colors.secondary, colors.accentCalm, colors.accentGold];
  const activeAccent = accentCycle[tapCount % accentCycle.length];

  return (
    <Animated.View style={[styles.overlay, { backgroundColor: colors.background }, containerStyle]}>
      <View />

      <Pressable
        onPress={handleEmblemPress}
        style={[styles.stageWrapper, { width: stageSize, height: stageSize }]}
        accessibilityRole="button"
        accessibilityLabel="هالة نفسي الهادئة"
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, outerWaveStyle]}>
          <Svg width={stageSize} height={stageSize} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="splashOuterGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={activeAccent} stopOpacity="0.46" />
                <Stop offset="60%" stopColor={colors.secondary} stopOpacity="0.18" />
                <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="100" cy="100" r="92" fill="url(#splashOuterGlow)" />
            <Circle cx="100" cy="100" r="80" fill="none" stroke={colors.accentCalm} strokeWidth="1.2" strokeDasharray="6 6" />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.centered, emblemStyle]} pointerEvents="none">
          <Svg width={moderateScale(136)} height={moderateScale(136)} viewBox="0 0 200 200">
            <Circle cx="100" cy="100" r="52" fill={colors.surface} stroke={activeAccent} strokeWidth="2" />
            <Polygon points="100,60 140,100 100,140 60,100" fill="none" stroke={colors.primary} strokeWidth="1.8" />
            <Polygon
              points="71.7,71.7 128.3,71.7 128.3,128.3 71.7,128.3"
              fill={colors.surfaceCard}
              fillOpacity="0.55"
              stroke={colors.secondary}
              strokeWidth="1.6"
            />
            <Circle cx="100" cy="100" r="9" fill={activeAccent} />
          </Svg>
        </Animated.View>
      </Pressable>

      <Animated.View style={[styles.textBlock, titleStyle]}>
        <Text style={[styles.brandTitle, { color: colors.primary, fontSize: moderateScale(40) }]}>نَفْسِي</Text>
        <Text style={[styles.touchHint, { color: colors.textSecondary }]}>
          مراقبة النفس وتزكيتها، ومجاهدة غفلتها وتكبرها
        </Text>
      </Animated.View>

      <Animated.View style={[styles.verseCard, { backgroundColor: colors.surface, borderColor: colors.border }, subtitleStyle]}>
        <Text style={[styles.verseText, { color: colors.textPrimary, fontSize: moderateScale(16) }]}>
          {NAFSI_SPLASH_CONTENT.verse}
        </Text>
        <Text style={[styles.verseRef, { color: colors.secondary }]}>{NAFSI_SPLASH_CONTENT.ref}</Text>
        <Text style={[styles.subtitleText, { color: colors.textSecondary }]}>
          {NAFSI_SPLASH_CONTENT.note}
        </Text>
      </Animated.View>

      <View style={styles.footerActions}>
        <TouchableOpacity
          style={[styles.enterButton, { backgroundColor: activeAccent }]}
          onPress={() => finishEntry(true)}
          activeOpacity={0.85}
        >
          <Text style={[styles.enterButtonText, { color: colors.background }]}>ادخل بسكينة</Text>
        </TouchableOpacity>

        {!isPausedByTouch && (
          <View style={[styles.autoProgressTrack, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
            <Animated.View style={[styles.autoProgressFill, { backgroundColor: colors.secondary }, progressStyle]} />
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 44,
  },
  stageWrapper: { justifyContent: 'center', alignItems: 'center' },
  centered: { justifyContent: 'center', alignItems: 'center' },
  textBlock: { alignItems: 'center' },
  brandTitle: { fontWeight: '700', textAlign: 'center', letterSpacing: 1 },
  touchHint: { fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  verseCard: { width: '100%', borderRadius: 20, borderWidth: 1.2, paddingVertical: 16, paddingHorizontal: 18, alignItems: 'center' },
  verseText: { fontWeight: '700', textAlign: 'center', lineHeight: 28, marginBottom: 4 },
  verseRef: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  subtitleText: { fontSize: 12.5, textAlign: 'center', lineHeight: 20 },
  footerActions: { width: '100%', alignItems: 'center' },
  enterButton: { width: '100%', paddingVertical: 15, borderRadius: 16, alignItems: 'center', elevation: 3 },
  enterButtonText: { fontSize: 16, fontWeight: '700' },
  autoProgressTrack: { width: '65%', height: 5, borderRadius: 999, borderWidth: 1, overflow: 'hidden', marginTop: 12 },
  autoProgressFill: { height: '100%', borderRadius: 999 },
});
