import React, { useEffect } from 'react';
import { View, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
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
  withTiming,
} from 'react-native-reanimated';
import { StageThemeKey, useTheme } from '../theme';

export const SCENE_BACKDROP_META: Record<
  StageThemeKey,
  { contextBadge: string; assetPath: string }
> = {
  unburden: {
    contextBadge: '✦ فجر الانشراح • تفريغ الهم',
    assetPath: 'assets/scenes/unburden_dawn.png',
  },
  'living-heart': {
    contextBadge: '❖ واحة الذكر • حياة القلب',
    assetPath: 'assets/scenes/living_heart_meadow.png',
  },
  'night-guardian': {
    contextBadge: '◈ سكون الليل • آية الكرسي',
    assetPath: 'assets/scenes/night_guardian_sky.png',
  },
  'sufficiency-shield': {
    contextBadge: '❖ شفق المساء • درع الكفاية',
    assetPath: 'assets/scenes/sufficiency_dusk.png',
  },
  'distress-relief': {
    contextBadge: '✦ انقشاع العتمة • فرج الكرب',
    assetPath: 'assets/scenes/distress_horizon.png',
  },
  'serenity-cloud': {
    contextBadge: '◈ غمام الرحمة • تدارس القرآن',
    assetPath: 'assets/scenes/serenity_clouds.png',
  },
};

interface SceneBackdropCanvasProps {
  sceneId: StageThemeKey;
  progress: number;
  isComplete: boolean;
  customImage?: ImageSourcePropType;
}

export const SceneBackdropCanvas: React.FC<SceneBackdropCanvasProps> = ({
  sceneId,
  progress,
  isComplete,
  customImage,
}) => {
  const { colors, isDark } = useTheme();
  const stageColors = colors.stages[sceneId];
  const clamped = Math.max(0, Math.min(1, progress));

  const driftX = useSharedValue(-6);
  const glowPulse = useSharedValue(0.85);

  useEffect(() => {
    driftX.value = withRepeat(
      withSequence(
        withTiming(6, { duration: 4200, easing: Easing.inOut(Easing.ease) }),
        withTiming(-6, { duration: 4200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    glowPulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 2600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.88, { duration: 2600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(driftX);
      cancelAnimation(glowPulse);
    };
  }, [driftX, glowPulse]);

  const animatedDriftStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: driftX.value }],
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowPulse.value }],
  }));

  if (customImage) {
    return (
      <View style={styles.fullFill} pointerEvents="none">
        <Image source={customImage} style={styles.fullFill} resizeMode="cover" />
        <View
          style={[
            styles.fullFill,
            {
              backgroundColor: isComplete ? stageColors.auraPrimary : stageColors.cardBg,
              opacity: isDark ? 0.42 - clamped * 0.14 : 0.28 - clamped * 0.1,
            },
          ]}
        />
      </View>
    );
  }

  const skyTop = isDark ? colors.background : stageColors.cardBg;
  const skyBottom = isDark ? stageColors.cardBg : stageColors.exampleBg;
  const hillBack = stageColors.weightFill;
  const hillFront = stageColors.counterBg;

  const renderLandscape = (): React.ReactElement => {
    if (sceneId === 'unburden') {
      return (
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="unburdenSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={skyBottom} />
            </LinearGradient>
            <RadialGradient id="dawnSun" cx="50%" cy="62%" r="48%">
              <Stop offset="0%" stopColor={stageColors.auraPrimary} stopOpacity={String(0.22 + clamped * 0.55)} />
              <Stop offset="100%" stopColor={skyBottom} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="220" fill="url(#unburdenSky)" />
          <Circle cx="160" cy="136" r={62 + clamped * 40} fill="url(#dawnSun)" />
          <Path
            d="M 0 164 Q 72 118 156 148 T 320 138 L 320 220 L 0 220 Z"
            fill={hillBack}
            fillOpacity="0.72"
          />
          <Path
            d="M 0 182 Q 110 150 212 176 T 320 166 L 320 220 L 0 220 Z"
            fill={hillFront}
            fillOpacity="0.92"
          />
        </Svg>
      );
    }

    if (sceneId === 'living-heart') {
      return (
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="meadowSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={skyBottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="220" fill="url(#meadowSky)" />
          <Path
            d="M 0 155 Q 85 126 165 148 T 320 142 L 320 220 L 0 220 Z"
            fill={hillBack}
            fillOpacity="0.65"
          />
          <Ellipse
            cx="160"
            cy="192"
            rx="150"
            ry="22"
            fill={stageColors.auraSecondary}
            fillOpacity={0.18 + clamped * 0.25}
          />
          <Path
            d="M 28 190 Q 94 182 160 190 T 292 190"
            fill="none"
            stroke={stageColors.auraPrimary}
            strokeWidth="1.6"
            strokeOpacity={0.3 + clamped * 0.45}
          />
        </Svg>
      );
    }
    if (sceneId === 'night-guardian') {
      return (
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="nightSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={isDark ? '#050D1A' : skyTop} />
              <Stop offset="100%" stopColor={skyBottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="220" fill="url(#nightSky)" />
          {[
            { x: 42, y: 38, s: 5 },
            { x: 96, y: 26, s: 4 },
            { x: 224, y: 30, s: 5 },
            { x: 278, y: 48, s: 4 },
            { x: 64, y: 74, s: 3.5 },
            { x: 256, y: 84, s: 3.5 },
          ].map((star, idx) => (
            <Polygon
              key={idx}
              points={`${star.x},${star.y - star.s} ${star.x + star.s * 0.6},${star.y} ${star.x},${star.y + star.s} ${star.x - star.s * 0.6},${star.y}`}
              fill={stageColors.auraPrimary}
              fillOpacity={0.35 + clamped * 0.6}
            />
          ))}
          <Path
            d="M 0 176 Q 90 144 176 168 T 320 156 L 320 220 L 0 220 Z"
            fill={hillBack}
            fillOpacity="0.85"
          />
        </Svg>
      );
    }

    if (sceneId === 'sufficiency-shield') {
      return (
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="duskSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={stageColors.exampleBg} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="220" fill="url(#duskSky)" />
          <Path
            d="M 0 166 Q 74 134 156 164 L 164 164 Q 246 134 320 166 L 320 220 L 0 220 Z"
            fill={hillBack}
            fillOpacity="0.72"
          />
          <Ellipse
            cx="160"
            cy="192"
            rx="115"
            ry="18"
            fill={stageColors.auraPrimary}
            fillOpacity={0.22 + clamped * 0.28}
          />
        </Svg>
      );
    }

    if (sceneId === 'distress-relief') {
      return (
        <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="seaSky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={hillBack} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="220" fill="url(#seaSky)" />
          <Path
            d="M 0 150 Q 80 132 160 150 T 320 150 L 320 220 L 0 220 Z"
            fill={stageColors.weightFill}
            fillOpacity="0.75"
          />
          <Path
            d="M 0 176 Q 80 160 160 176 T 320 176 L 320 220 L 0 220 Z"
            fill={stageColors.auraSecondary}
            fillOpacity={0.25 + clamped * 0.35}
          />
        </Svg>
      );
    }

    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="cloudSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="320" height="220" fill="url(#cloudSky)" />
        <Path
          d="M 0 178 Q 95 152 190 174 T 320 168 L 320 220 L 0 220 Z"
          fill={hillFront}
          fillOpacity="0.75"
        />
      </Svg>
    );
  };

  return (
    <View style={styles.fullFill} pointerEvents="none">
      {renderLandscape()}

      {/* طبقة السحب المتجهة الهادئة تتحرك بنعومة مع الألوان المتناغمة */}
      <Animated.View style={[styles.cloudLayer, animatedDriftStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
          <Path
            d="M 30 58 Q 38 42 56 44 Q 68 30 88 38 Q 106 38 112 54 Q 124 58 118 68 L 28 68 Q 20 62 30 58 Z"
            fill={stageColors.auraPrimary}
            fillOpacity={0.14 + clamped * 0.22}
          />
          <Path
            d="M 206 46 Q 214 32 232 34 Q 244 22 264 30 Q 280 32 286 46 Q 296 50 288 60 L 204 60 Q 196 52 206 46 Z"
            fill={stageColors.auraSecondary}
            fillOpacity={0.14 + clamped * 0.22}
          />
        </Svg>
      </Animated.View>

      {/* هالة نورانية علوية تتنفس مع تقدم الذكر */}
      <Animated.View style={[styles.ambientGlowLayer, animatedGlowStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="ambientTopGlow" cx="50%" cy="46%" r="50%">
              <Stop
                offset="0%"
                stopColor={isComplete ? stageColors.auraPrimary : stageColors.auraSecondary}
                stopOpacity={String(0.1 + clamped * 0.24)}
              />
              <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="100" cy="92" r="88" fill="url(#ambientTopGlow)" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  cloudLayer: {
    position: 'absolute',
    top: 6,
    right: -12,
    left: -12,
    height: 115,
  },
  ambientGlowLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
