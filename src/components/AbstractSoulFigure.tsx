import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Polygon, Defs, RadialGradient, Stop } from 'react-native-svg';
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

interface AbstractSoulFigureProps {
  progress: number; // من 0 إلى 1
  isComplete: boolean;
  auraPrimary: string;
  auraSecondary: string;
  shadowColor: string;
  surfaceColor: string;
  size?: number;
}

function buildVibrationRingPath(
  cx: number,
  cy: number,
  radius: number,
  turbulence: number,
  points: number = 48
): string {
  const parts: string[] = [];
  for (let i = 0; i <= points; i += 1) {
    const theta = (i / points) * Math.PI * 2;
    const wave =
      turbulence > 0.05
        ? Math.sin(theta * 6) * turbulence + Math.cos(theta * 9) * (turbulence * 0.45)
        : 0;
    const r = radius + wave;
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

export const AbstractSoulFigure: React.FC<AbstractSoulFigureProps> = ({
  progress,
  isComplete,
  auraPrimary,
  auraSecondary,
  shadowColor,
  surfaceColor,
  size = 92,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const jitterAmplitude = isComplete ? 0 : (1 - clamped) * 2.6;

  const tremorX = useSharedValue(0);
  const postureY = useSharedValue(4);
  const breathScale = useSharedValue(1);

  useEffect(() => {
    postureY.value = withSpring((1 - clamped) * 4.5, { damping: 14 });

    cancelAnimation(tremorX);
    if (jitterAmplitude > 0.25) {
      tremorX.value = withRepeat(
        withSequence(
          withTiming(jitterAmplitude, { duration: 110, easing: Easing.inOut(Easing.ease) }),
          withTiming(-jitterAmplitude, { duration: 110, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      tremorX.value = withTiming(0, { duration: 240 });
    }

    cancelAnimation(breathScale);
    const breathDuration = Math.round(1450 + clamped * 650);
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.03 + clamped * 0.03, {
          duration: breathDuration,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0.98, {
          duration: breathDuration,
          easing: Easing.inOut(Easing.ease),
        })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(tremorX);
      cancelAnimation(postureY);
      cancelAnimation(breathScale);
    };
  }, [clamped, jitterAmplitude, tremorX, postureY, breathScale]);

  const figureMotionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tremorX.value },
      { translateY: postureY.value },
      { scale: breathScale.value },
    ],
  }));

  const haloTurbulence = isComplete ? 0 : (1 - clamped) * 3.4;
  const haloPath = buildVibrationRingPath(60, 60, 42, haloTurbulence);

  const figureFill = isComplete
    ? auraPrimary
    : clamped >= 0.45
      ? auraSecondary
      : shadowColor;
  const figureStroke = clamped >= 0.25 ? auraPrimary : auraSecondary;
  const coreSparkOpacity = 0.15 + clamped * 0.85;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]} pointerEvents="none">
      <Animated.View style={[styles.centered, figureMotionStyle]}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Defs>
            <RadialGradient id="soulFigureGlow" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0%"
                stopColor={clamped >= 0.5 ? auraPrimary : auraSecondary}
                stopOpacity={String(0.18 + clamped * 0.55)}
              />
              <Stop offset="70%" stopColor={auraSecondary} stopOpacity={String(0.08 + clamped * 0.16)} />
              <Stop offset="100%" stopColor={surfaceColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Circle cx="60" cy="60" r={42 + clamped * 12} fill="url(#soulFigureGlow)" />

          <Path
            d={haloPath}
            fill="none"
            stroke={figureStroke}
            strokeWidth={isComplete ? '1.8' : '1.3'}
            strokeOpacity={0.35 + clamped * 0.55}
          />

          {/* شكل إنساني مجرد تماماً: رأس كروي وجذع مقوّس بدون عيون أو ملامح */}
          <Circle
            cx="60"
            cy="39"
            r="10.5"
            fill={figureFill}
            fillOpacity={0.55 + clamped * 0.45}
            stroke={figureStroke}
            strokeWidth="1.6"
          />
          <Path
            d="M 38 83 C 38 61, 46 53, 60 53 C 74 53, 82 61, 82 83 Q 60 89 38 83 Z"
            fill={figureFill}
            fillOpacity={0.5 + clamped * 0.5}
            stroke={figureStroke}
            strokeWidth="1.6"
          />

          {/* ومضة نورانية مجردة في المنتصف تشتد مع الطمأنينة */}
          <Polygon
            points="60,60 65,67 60,74 55,67"
            fill={isComplete ? surfaceColor : auraPrimary}
            fillOpacity={coreSparkOpacity}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
