import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { InteractiveSceneInfo } from '../data/scenesData';
import { AbstractSoulFigure } from './AbstractSoulFigure';
import { SCENE_BACKDROP_META, SceneBackdropCanvas } from './SceneBackdropCanvas';

interface StageVisualizerProps {
  scene: InteractiveSceneInfo;
  count: number;
  onDhikrPress: () => void;
  onResetPress?: () => void;
  isComplete: boolean;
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

export const StageVisualizer: React.FC<StageVisualizerProps> = ({
  scene,
  count,
  onDhikrPress,
  onResetPress,
  isComplete,
  hapticsEnabled = true,
}) => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();
  const stageColors = colors.stages[scene.id];
  const backdropMeta = SCENE_BACKDROP_META[scene.id];

  const safeTarget = Math.max(1, scene.targetCount);
  const progress = Math.max(0, Math.min(1, count / safeTarget));
  const remaining = Math.max(0, safeTarget - count);

  const auraScale = useSharedValue(0.95);
  const noticeOpacity = useSharedValue(0);

  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const prevStageIdRef = useRef<string>(scene.id);
  const prevCountRef = useRef<number>(count);
  const prevCompleteRef = useRef<boolean>(isComplete);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerCalmHaptic = async (type: 'step' | 'complete' | 'reset'): Promise<void> => {
    if (!hapticsEnabled || Platform.OS === 'web') {
      return;
    }
    try {
      if (type === 'complete') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (type === 'step') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await Haptics.selectionAsync();
      }
    } catch {
      // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
    }
  };

  const revealNotice = (message: string): void => {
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
    auraScale.value = withSpring(0.95 + progress * 0.16, { damping: 13 });
  }, [progress, auraScale]);

  useEffect(() => {
    if (prevStageIdRef.current !== scene.id) {
      prevStageIdRef.current = scene.id;
      prevCountRef.current = count;
      prevCompleteRef.current = isComplete;
      noticeOpacity.value = 0;
      return;
    }

    const prevCount = prevCountRef.current;
    const prevComplete = prevCompleteRef.current;

    if (isComplete && !prevComplete) {
      void triggerCalmHaptic('complete');
      revealNotice(`❖ اكتملت مرحلة «${scene.shortLabel}» • استقرّت السكينة ❖`);
    } else if (count > prevCount) {
      void triggerCalmHaptic('step');
      revealNotice(`${scene.icon} ${count} من ${safeTarget} (${scene.counterUnitLabel}) • المتبقي ${remaining} ${scene.icon}`);
    } else if (count === 0 && prevCount > 0) {
      void triggerCalmHaptic('reset');
      revealNotice(`✦ جولةٌ جديدة في «${scene.shortLabel}» ✦`);
    }

    prevCountRef.current = count;
    prevCompleteRef.current = isComplete;
  }, [scene.id, scene.shortLabel, scene.icon, scene.counterUnitLabel, count, isComplete, safeTarget, remaining]);

  useEffect(() => {
    return () => {
      cancelAnimation(auraScale);
      cancelAnimation(noticeOpacity);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, [auraScale, noticeOpacity]);

  const animatedAuraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: auraScale.value }],
  }));

  const animatedNoticeStyle = useAnimatedStyle(() => ({
    opacity: noticeOpacity.value,
  }));

  const svgSize = moderateScale(226);
  const renderStageGeometry = (): React.ReactElement => {
    if (scene.id === 'unburden') {
      return (
        <G>
          <Circle
            cx="100"
            cy="100"
            r="49"
            fill="none"
            stroke={stageColors.ringStroke}
            strokeWidth="1.4"
            strokeDasharray="4 4"
            strokeOpacity={0.45 + progress * 0.45}
          />
          {Array.from({ length: safeTarget }).map((_, index) => {
            const angle = (index * (360 / safeTarget) * Math.PI) / 180;
            const radius = 70;
            const cx = 100 + radius * Math.cos(angle);
            const cy = 100 + radius * Math.sin(angle);
            const isCleared = index < count;
            return (
              <G key={index} opacity={isCleared ? 0.14 : 1}>
                <Circle
                  cx={cx}
                  cy={cy}
                  r="13"
                  fill={isCleared ? stageColors.auraSecondary : stageColors.weightFill}
                  stroke={isCleared ? stageColors.auraPrimary : stageColors.cardBorder}
                  strokeWidth="1.8"
                />
              </G>
            );
          })}
        </G>
      );
    }

    if (scene.id === 'living-heart') {
      const outerPath = buildWaveRingPath(100, 100, 80, (1 - progress) * 7.5);
      const innerPath = buildWaveRingPath(100, 100, 58, (1 - progress) * 4.5);
      return (
        <G>
          <Path
            d={outerPath}
            fill="none"
            stroke={stageColors.ringStroke}
            strokeWidth="1.7"
            strokeOpacity={0.35 + progress * 0.55}
          />
          <Path
            d={innerPath}
            fill="none"
            stroke={stageColors.auraPrimary}
            strokeWidth="1.9"
            strokeOpacity={0.4 + progress * 0.55}
          />
        </G>
      );
    }

    if (scene.id === 'night-guardian') {
      return (
        <G>
          {[56, 70, 84].map((r, idx) => {
            const lit = idx < count;
            return (
              <Circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={lit ? stageColors.auraPrimary : stageColors.weightFill}
                strokeWidth={lit ? '2.2' : '1.4'}
                strokeDasharray={lit ? undefined : '5 5'}
                strokeOpacity={lit ? 0.9 : 0.45}
              />
            );
          })}
          <Polygon
            points="100,46 154,100 100,154 46,100"
            fill="none"
            stroke={stageColors.ringStroke}
            strokeWidth="1.6"
            strokeOpacity={0.35 + progress * 0.55}
          />
        </G>
      );
    }

    if (scene.id === 'sufficiency-shield') {
      const firstLit = count >= 1;
      const secondLit = count >= 2;
      return (
        <G>
          <Polygon
            points="100,24 166,62 166,138 100,176 34,138 34,62"
            fill={secondLit ? stageColors.auraPrimary : 'none'}
            fillOpacity={secondLit ? 0.14 : 0}
            stroke={firstLit ? stageColors.auraPrimary : stageColors.weightFill}
            strokeWidth={firstLit ? '2.4' : '1.5'}
          />
          <Polygon
            points="100,44 148,72 148,128 100,156 52,128 52,72"
            fill="none"
            stroke={secondLit ? stageColors.auraSecondary : stageColors.ringStroke}
            strokeWidth={secondLit ? '2.4' : '1.4'}
            strokeOpacity={secondLit ? 0.95 : 0.4}
          />
        </G>
      );
    }

    if (scene.id === 'distress-relief') {
      return (
        <G>
          {[84, 68, 52].map((r, idx) => {
            const clearedLayer = idx < count;
            return (
              <Circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                fill={clearedLayer ? 'none' : stageColors.weightFill}
                fillOpacity={clearedLayer ? 0 : 0.45}
                stroke={clearedLayer ? stageColors.auraPrimary : stageColors.ringStroke}
                strokeWidth={clearedLayer ? '2' : '1.4'}
                strokeOpacity={clearedLayer ? 0.9 : 0.45}
              />
            );
          })}
        </G>
      );
    }

    return (
      <G>
        {[
          { cx: 80, cy: 82, r: 42 },
          { cx: 120, cy: 82, r: 42 },
          { cx: 80, cy: 118, r: 42 },
          { cx: 120, cy: 118, r: 42 },
        ].map((cloudRing, idx) => {
          const lit = idx < count;
          return (
            <Circle
              key={idx}
              cx={cloudRing.cx}
              cy={cloudRing.cy}
              r={cloudRing.r}
              fill={lit ? stageColors.auraPrimary : 'none'}
              fillOpacity={lit ? 0.14 : 0}
              stroke={lit ? stageColors.ringStroke : stageColors.weightFill}
              strokeWidth={lit ? '2' : '1.3'}
              strokeOpacity={lit ? 0.85 : 0.4}
            />
          );
        })}
      </G>
    );
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.noticePill,
          {
            backgroundColor: stageColors.counterBg,
            borderColor: stageColors.cardBorder,
          },
          animatedNoticeStyle,
        ]}
        pointerEvents="none"
      >
        <Text style={[styles.noticeText, { color: stageColors.counterText }]}>
          {noticeMessage || scene.icon}
        </Text>
      </Animated.View>

      <View
        style={[
          styles.landscapeFrame,
          {
            height: moderateScale(262),
            borderColor: stageColors.cardBorder,
            backgroundColor: stageColors.cardBg,
          },
        ]}
      >
        <SceneBackdropCanvas
          sceneId={scene.id}
          progress={progress}
          isComplete={isComplete}
        />

        <View
          style={[
            styles.contextBadgePill,
            { backgroundColor: stageColors.counterBg, borderColor: stageColors.cardBorder },
          ]}
        >
          <Text style={[styles.contextBadgeText, { color: stageColors.counterText }]}>
            {backdropMeta.contextBadge}
          </Text>
        </View>

        <View style={[styles.visualStage, { width: svgSize, height: svgSize }]}>
          <Animated.View style={[styles.centeredLayer, animatedAuraStyle]}>
            <Svg width={svgSize} height={svgSize} viewBox="0 0 200 200">
              <Defs>
                <RadialGradient id="stageAuraGlow" cx="50%" cy="50%" r="50%">
                  <Stop
                    offset="0%"
                    stopColor={stageColors.auraPrimary}
                    stopOpacity={String(0.24 + progress * 0.46)}
                  />
                  <Stop
                    offset="65%"
                    stopColor={stageColors.auraSecondary}
                    stopOpacity={String(0.08 + progress * 0.16)}
                  />
                  <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
                </RadialGradient>
              </Defs>

              <Circle cx="100" cy="100" r={66 + progress * 24} fill="url(#stageAuraGlow)" />
              {renderStageGeometry()}
              <Circle
                cx="100"
                cy="100"
                r="36"
                fill={colors.surface}
                fillOpacity="0.92"
                stroke={stageColors.auraPrimary}
                strokeWidth="2.2"
              />
            </Svg>
          </Animated.View>

          <View style={styles.centerOverlay} pointerEvents="none">
            <AbstractSoulFigure
              progress={progress}
              isComplete={isComplete}
              auraPrimary={stageColors.auraPrimary}
              auraSecondary={stageColors.auraSecondary}
              shadowColor={stageColors.weightFill}
              surfaceColor={colors.surface}
              size={moderateScale(80)}
            />
          </View>
        </View>
      </View>

      <View
        style={[
          styles.counterPill,
          { backgroundColor: stageColors.counterBg, borderColor: stageColors.cardBorder },
        ]}
      >
        <Text style={[styles.counterPillText, { color: stageColors.counterText }]}>
          {`${scene.icon} العداد المأثور: ${count} / ${safeTarget} (${scene.counterUnitLabel})  •  المتبقي ${remaining}`}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.dhikrButton,
          {
            backgroundColor: isComplete ? stageColors.exampleAccent : stageColors.buttonBg,
          },
        ]}
        onPress={onDhikrPress}
        activeOpacity={0.82}
      >
        <Text
          style={[
            styles.dhikrBtnText,
            { color: isComplete ? '#FFFFFF' : stageColors.buttonText },
          ]}
        >
          {isComplete
            ? `❖ أعد مرحلة «${scene.shortLabel}» واستحضر السكينة ❖`
            : `${scene.icon} اضغط للذكر والارتقاء (${count + 1} من ${safeTarget}) ${scene.icon}`}
        </Text>
      </TouchableOpacity>

      {onResetPress && count > 0 && !isComplete && (
        <TouchableOpacity
          style={[
            styles.resetButton,
            { borderColor: stageColors.cardBorder, backgroundColor: stageColors.cardBg },
          ]}
          onPress={onResetPress}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>
            ◈ تصفير الجولة الحالية
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 8, width: '100%' },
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
  landscapeFrame: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 22,
  },
  contextBadgePill: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 5,
  },
  contextBadgeText: { fontSize: 11, fontWeight: '700' },
  visualStage: { justifyContent: 'center', alignItems: 'center' },
  centeredLayer: { justifyContent: 'center', alignItems: 'center' },
  centerOverlay: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  counterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
  },
  counterPillText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  dhikrButton: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 12,
    elevation: 3,
  },
  dhikrBtnText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  resetButton: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
  },
  resetBtnText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
