import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';
import Svg, { Circle, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';

interface UnburdenVisualizerProps {
  clearedCount: number; // من 0 إلى 7
  onDhikrPress: () => void;
  isComplete: boolean;
  onResetPress?: () => void;
  showDissolvedNotice?: boolean;
  hapticsEnabled?: boolean;
}

const TOTAL_WEIGHTS = 7;

export const UnburdenVisualizer: React.FC<UnburdenVisualizerProps> = ({
  clearedCount,
  onDhikrPress,
  isComplete,
  onResetPress,
  showDissolvedNotice = true,
  hapticsEnabled = true,
}) => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();
  const auraScale = useSharedValue(1);
  const noticeOpacity = useSharedValue(0);

  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const prevClearedRef = useRef<number>(clearedCount);
  const prevCompleteRef = useRef<boolean>(isComplete);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerCalmHaptic = async (type: 'weight' | 'complete' | 'reset'): Promise<void> => {
    if (!hapticsEnabled || Platform.OS === 'web') {
      return;
    }

    try {
      if (type === 'complete') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (type === 'weight') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await Haptics.selectionAsync();
      }
    } catch {
      // تجاهل صامت إذا كان الجهاز لا يدعم الاهتزاز اللمسي
    }
  };

  const revealNotice = (message: string): void => {
    if (!showDissolvedNotice) {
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
    auraScale.value = withSpring(1 + clearedCount * 0.08, { damping: 12 });
  }, [clearedCount, auraScale]);

  useEffect(() => {
    const prevCleared = prevClearedRef.current;
    const prevComplete = prevCompleteRef.current;

    if (isComplete && !prevComplete) {
      void triggerCalmHaptic('complete');
      revealNotice('❖ زالت الأثقال السبعة واتّسع نور السكينة ❖');
    } else if (clearedCount > prevCleared) {
      void triggerCalmHaptic('weight');
      const remainingAfter = Math.max(0, TOTAL_WEIGHTS - clearedCount);
      revealNotice(`✦ تفكّك ثقلٌ • المتبقي ${remainingAfter} من ${TOTAL_WEIGHTS} ✦`);
    } else if (clearedCount === 0 && prevCleared > 0) {
      void triggerCalmHaptic('reset');
      revealNotice('✦ بُدئت جولةٌ جديدة بسكينةٍ وحضور قلب ✦');
    }

    prevClearedRef.current = clearedCount;
    prevCompleteRef.current = isComplete;
  }, [clearedCount, isComplete]);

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

  const animatedNoticeStyle = useAnimatedStyle(() => ({
    opacity: noticeOpacity.value,
  }));

  const remaining = Math.max(0, TOTAL_WEIGHTS - clearedCount);
  const svgSize = moderateScale(240);

  return (
    <View style={styles.container}>
      {showDissolvedNotice && (
        <Animated.View
          style={[
            styles.noticePill,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: isComplete ? colors.secondary : colors.border,
            },
            animatedNoticeStyle,
          ]}
          pointerEvents="none"
        >
          <Text
            style={[
              styles.noticeText,
              { color: isComplete ? colors.secondary : colors.primary },
            ]}
          >
            {noticeMessage || '✦'}
          </Text>
        </Animated.View>
      )}

      <Animated.View style={[styles.visualArea, { width: svgSize, height: svgSize }, animatedAuraStyle]}>
        <Svg width={svgSize} height={svgSize} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="auraGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={colors.primary} stopOpacity={isComplete ? '0.6' : '0.35'} />
              <Stop offset="70%" stopColor={colors.secondary} stopOpacity="0.15" />
              <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Circle cx="100" cy="100" r={isComplete ? '90' : '75'} fill="url(#auraGlow)" />
          <Circle cx="100" cy="100" r="32" fill={colors.surface} stroke={colors.primary} strokeWidth="2" />

          {Array.from({ length: TOTAL_WEIGHTS }).map((_, index) => {
            const angle = (index * (360 / TOTAL_WEIGHTS) * Math.PI) / 180;
            const radius = 68;
            const cx = 100 + radius * Math.cos(angle);
            const cy = 100 + radius * Math.sin(angle);
            const isCleared = index < clearedCount;

            return (
              <G key={index} opacity={isCleared ? 0.08 : 1}>
                <Circle
                  cx={cx}
                  cy={cy}
                  r="13"
                  fill={isCleared ? colors.background : colors.surfaceCard}
                  stroke={isCleared ? 'transparent' : colors.border}
                  strokeWidth="1.5"
                />
              </G>
            );
          })}
        </Svg>

        <View style={styles.centerTextOverlay}>
          <Text style={[styles.centerSymbol, { color: colors.primary }]}>
            {isComplete ? '❖' : '✦'}
          </Text>
          <Text style={[styles.centerCount, { color: colors.textPrimary }]}>
            {isComplete ? 'سكينة' : `${remaining}`}
          </Text>
        </View>
      </Animated.View>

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
            ? '❖ أعد المشهد واستحضر السكينة ❖'
            : '✦ اضغط للاستعاذة وتفكيك ثقل ✦'}
        </Text>
      </TouchableOpacity>

      {onResetPress && clearedCount > 0 && !isComplete && (
        <TouchableOpacity
          style={[styles.resetButton, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={onResetPress}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>
            ❖ تصفير الجولة الحالية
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
  visualArea: { justifyContent: 'center', alignItems: 'center' },
  centerTextOverlay: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  centerSymbol: { fontSize: 24, marginBottom: 2 },
  centerCount: { fontSize: 13, fontWeight: '700' },
  dhikrButton: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 16, marginTop: 16, elevation: 3 },
  dhikrBtnText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  resetButton: { paddingVertical: 9, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, marginTop: 10 },
  resetBtnText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
