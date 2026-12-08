import React, { memo, useEffect, useMemo } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  Rect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

export type SoulState = 'ammara' | 'lawwama' | 'mutmainna';
export type PrayerPeriod = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface NafsiHeroSceneProps {
  width: number;
  height: number;
  soulState: SoulState;
  prayerPeriod: PrayerPeriod;
  commitmentLevel: number;
  onTapTasbeeh: () => void;
}

const SKY_PALETTES: Record<PrayerPeriod, [string, string, string]> = {
  fajr: ['#19243B', '#455D7A', '#E7B183'],
  dhuhr: ['#2E6F95', '#74A5BD', '#EAE2CC'],
  asr: ['#3B5E75', '#B98E5C', '#F2D096'],
  maghrib: ['#1E223A', '#7A4E6D', '#D98A6C'],
  isha: ['#0C1220', '#19263D', '#2A3F59'],
};

const STAR_COORDS = [
  { x: 0.14, y: 0.12, r: 1.6 },
  { x: 0.28, y: 0.2, r: 1.2 },
  { x: 0.45, y: 0.09, r: 1.8 },
  { x: 0.68, y: 0.16, r: 1.4 },
  { x: 0.84, y: 0.11, r: 1.7 },
  { x: 0.77, y: 0.25, r: 1.1 },
];

export const NafsiHeroScene = memo(function NafsiHeroScene({
  width,
  height,
  soulState,
  prayerPeriod,
  commitmentLevel,
  onTapTasbeeh,
}: NafsiHeroSceneProps) {
  const breathe = useSharedValue(0);
  const pulseRadius = useSharedValue(0);
  const pulseOpacity = useSharedValue(0);
  const growthProgress = useSharedValue(Math.max(0, Math.min(1, commitmentLevel)));

  const paths = useMemo(() => {
    const horizonY = height * 0.68;

    const backHill = Skia.Path.MakeFromSVGString(
      `M 0 ${horizonY} Q ${width * 0.3} ${horizonY - 46} ${width * 0.62} ${
        horizonY - 12
      } T ${width} ${horizonY - 24} L ${width} ${height} L 0 ${height} Z`
    );

    const frontHill = Skia.Path.MakeFromSVGString(
      `M 0 ${horizonY + 18} Q ${width * 0.45} ${horizonY - 18} ${width} ${
        horizonY + 12
      } L ${width} ${height} L 0 ${height} Z`
    );

    const cx = width * 0.5;
    const baseY = horizonY + 14;
    const silhouette = Skia.Path.MakeFromSVGString(
      `M ${cx - 11} ${baseY - 58} ` +
        `C ${cx - 11} ${baseY - 72}, ${cx + 11} ${baseY - 72}, ${cx + 11} ${baseY - 58} ` +
        `C ${cx + 11} ${baseY - 49}, ${cx + 5} ${baseY - 45}, ${cx + 16} ${baseY - 42} ` +
        `L ${cx + 23} ${baseY} ` +
        `L ${cx - 23} ${baseY} ` +
        `L ${cx - 16} ${baseY - 42} ` +
        `C ${cx - 5} ${baseY - 45}, ${cx - 11} ${baseY - 49}, ${cx - 11} ${baseY - 58} Z`
    );

    return { backHill, frontHill, silhouette };
  }, [width, height]);

  useEffect(() => {
    growthProgress.value = withTiming(Math.max(0, Math.min(1, commitmentLevel)), {
      duration: 750,
      easing: Easing.out(Easing.cubic),
    });
  }, [commitmentLevel, growthProgress]);

  useEffect(() => {
    const startAmbient = () => {
      breathe.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    };

    startAmbient();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        startAmbient();
      } else {
        cancelAnimation(breathe);
      }
    });

    return () => {
      sub.remove();
      cancelAnimation(breathe);
      cancelAnimation(pulseRadius);
      cancelAnimation(pulseOpacity);
    };
  }, [breathe, pulseOpacity, pulseRadius]);

  const handlePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    pulseRadius.value = 18;
    pulseOpacity.value = 0.7;
    pulseRadius.value = withTiming(110, { duration: 680, easing: Easing.out(Easing.quad) });
    pulseOpacity.value = withTiming(0, { duration: 680, easing: Easing.out(Easing.quad) });
    onTapTasbeeh();
  };

  const skyColors = SKY_PALETTES[prayerPeriod];
  const isNight = prayerPeriod === 'isha' || prayerPeriod === 'fajr';

  const auraRadius = useDerivedValue(() => {
    const base = soulState === 'mutmainna' ? 46 : soulState === 'lawwama' ? 32 : 20;
    return base + breathe.value * 7 + growthProgress.value * 16;
  }, [soulState]);

  const silhouetteTransform = useDerivedValue(() => [
    { scaleY: 1 + breathe.value * 0.016 },
  ]);

  const floraTransform = useDerivedValue(() => [
    { scale: 0.35 + growthProgress.value * 0.65 },
  ]);

  const groundColor =
    commitmentLevel > 0.65 ? '#355E4B' : commitmentLevel > 0.3 ? '#4C6450' : '#7C6D58';
  const hillBackColor =
    commitmentLevel > 0.65 ? '#264638' : commitmentLevel > 0.3 ? '#3A4F41' : '#5E5345';

  return (
    <View style={[styles.container, { width, height }]}>
      <Pressable onPress={handlePress} style={styles.flex} accessibilityLabel="المس المشهد للتسبيح الصامت">
        <Canvas style={styles.flex}>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, height * 0.75)}
              colors={skyColors}
            />
          </Rect>

          {isNight &&
            STAR_COORDS.map((star, idx) => (
              <Circle
                key={idx}
                cx={width * star.x}
                cy={height * star.y}
                r={star.r}
                color="rgba(255, 248, 225, 0.72)"
              />
            ))}

          <Circle
            cx={width * 0.5}
            cy={height * 0.62}
            r={auraRadius}
            color={
              soulState === 'mutmainna'
                ? 'rgba(130, 196, 155, 0.34)'
                : soulState === 'lawwama'
                ? 'rgba(214, 184, 118, 0.25)'
                : 'rgba(170, 165, 150, 0.16)'
            }
          >
            <BlurMask blur={18} style="normal" />
          </Circle>

          {paths.backHill && <Path path={paths.backHill} color={hillBackColor} />}
          {paths.frontHill && <Path path={paths.frontHill} color={groundColor} />}

          <Group
            origin={vec(width * 0.24, height * 0.72)}
            transform={floraTransform}
          >
            <Circle cx={width * 0.24} cy={height * 0.68} r={16} color="#5E8C72" />
            <Circle cx={width * 0.21} cy={height * 0.695} r={11} color="#4A745C" />
            <Circle cx={width * 0.27} cy={height * 0.695} r={12} color="#6EA888" />
          </Group>

          <Group
            origin={vec(width * 0.76, height * 0.72)}
            transform={floraTransform}
          >
            <Circle cx={width * 0.76} cy={height * 0.675} r={18} color="#5E8C72" />
            <Circle cx={width * 0.72} cy={height * 0.695} r={12} color="#4A745C" />
          </Group>

          {paths.silhouette && (
            <Group
              origin={vec(width * 0.5, height * 0.68 + 14)}
              transform={silhouetteTransform}
            >
              <Path path={paths.silhouette} color="#1E292B" />
            </Group>
          )}

          <Circle
            cx={width * 0.5}
            cy={height * 0.61}
            r={pulseRadius}
            style="stroke"
            strokeWidth={2.5}
            color="rgba(255, 244, 214, 0.85)"
            opacity={pulseOpacity}
          />
        </Canvas>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 24,
  },
  flex: {
    flex: 1,
  },
});
