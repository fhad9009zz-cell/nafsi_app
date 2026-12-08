import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type AppStateStatus,
  type LayoutChangeEvent,
} from 'react-native';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { getSkyPalette } from '@/components/stage/skyPalette';
import type {
  CameraPresetMode,
  SceneInteractionTarget,
  StageActionType,
} from '@/components/stage/threeSceneHtml';
import type {
  CharacterGender,
  CharacterPosture,
  DayAtmospherePhase,
} from '@/types/phase2';

export interface SkiaHeroStageProps {
  gender: CharacterGender;
  phase: DayAtmospherePhase;
  posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  transitiveStarsCount: number;
  cameraPreset: CameraPresetMode;
  actionTrigger: { type: StageActionType; seq: number } | null;
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}

const STAR_COORDINATES: readonly { xPct: number; yPct: number; r: number }[] = [
  { xPct: 0.09, yPct: 0.1, r: 1.7 },
  { xPct: 0.18, yPct: 0.16, r: 2.1 },
  { xPct: 0.27, yPct: 0.08, r: 1.5 },
  { xPct: 0.36, yPct: 0.14, r: 2.0 },
  { xPct: 0.45, yPct: 0.09, r: 1.6 },
  { xPct: 0.54, yPct: 0.12, r: 2.2 },
  { xPct: 0.64, yPct: 0.07, r: 1.5 },
  { xPct: 0.73, yPct: 0.15, r: 1.9 },
  { xPct: 0.83, yPct: 0.09, r: 2.3 },
  { xPct: 0.91, yPct: 0.17, r: 1.7 },
  { xPct: 0.15, yPct: 0.23, r: 1.5 },
  { xPct: 0.39, yPct: 0.21, r: 1.6 },
  { xPct: 0.61, yPct: 0.22, r: 1.8 },
  { xPct: 0.79, yPct: 0.24, r: 2.0 },
];

export const SkiaHeroStage = memo(function SkiaHeroStage({
  gender,
  phase,
  posture,
  evolutionLevel,
  auraBoost,
  transitiveStarsCount,
  cameraPreset,
  actionTrigger,
  onSceneTap,
}: SkiaHeroStageProps) {
  const windowDims = useWindowDimensions();
  const [boxSize, setBoxSize] = useState({
    width: windowDims.width || 390,
    height: windowDims.height || 800,
  });
  const [isFocused, setIsFocused] = useState(true);
  const [isAppActive, setIsAppActive] = useState(true);

  const breathe = useSharedValue(0);
  const sway = useSharedValue(0);
  const jumpOffset = useSharedValue(0);
  const cameraScale = useSharedValue(cameraPreset === 'hero' ? 1.08 : 1);
  const rippleProgress = useSharedValue(0);
  const rippleOriginX = useSharedValue(boxSize.width * 0.5);
  const rippleOriginY = useSharedValue(boxSize.height * 0.58);
  const lanternPulse = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      setIsAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const shouldAnimate = isFocused && isAppActive;
    if (shouldAnimate) {
      breathe.value = withRepeat(
        withSequence(
          withTiming(-3.2, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
      sway.value = withRepeat(
        withSequence(
          withTiming(4, { duration: 3400, easing: Easing.inOut(Easing.sin) }),
          withTiming(-4, { duration: 3400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(breathe);
      cancelAnimation(sway);
    }

    return () => {
      cancelAnimation(breathe);
      cancelAnimation(sway);
    };
  }, [breathe, isAppActive, isFocused, sway]);

  useEffect(() => {
    cameraScale.value = withTiming(cameraPreset === 'hero' ? 1.08 : 1.0, {
      duration: 520,
      easing: Easing.out(Easing.cubic),
    });
  }, [cameraPreset, cameraScale]);

  const fireRipple = useCallback(
    (x: number, y: number) => {
      rippleOriginX.value = x;
      rippleOriginY.value = y;
      rippleProgress.value = 0;
      rippleProgress.value = withTiming(1, {
        duration: 720,
        easing: Easing.out(Easing.cubic),
      });
    },
    [rippleOriginX, rippleOriginY, rippleProgress]
  );

  useEffect(() => {
    if (!actionTrigger) return;
    const { type } = actionTrigger;

    if (type === 'Jump') {
      jumpOffset.value = withSequence(
        withTiming(-24, { duration: 240, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 280, easing: Easing.bounce })
      );
      fireRipple(boxSize.width * 0.5, boxSize.height * 0.56);
    } else if (type === 'Tasbeeh') {
      jumpOffset.value = withSequence(
        withTiming(-6, { duration: 140, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 180, easing: Easing.inOut(Easing.quad) })
      );
      fireRipple(boxSize.width * 0.5, boxSize.height * 0.56);
    } else if (type === 'LanternGlow') {
      lanternPulse.value = withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0, { duration: 900 })
      );
      fireRipple(boxSize.width * 0.78, boxSize.height * 0.52);
    } else if (type === 'WaterRipple') {
      fireRipple(boxSize.width * 0.24, boxSize.height * 0.7);
    } else if (type === 'FloraBloom') {
      fireRipple(boxSize.width * 0.82, boxSize.height * 0.54);
    } else if (type === 'SkyGaze') {
      fireRipple(boxSize.width * 0.5, boxSize.height * 0.22);
    }
  }, [actionTrigger, boxSize.height, boxSize.width, fireRipple, jumpOffset, lanternPulse]);

  const w = boxSize.width;
  const h = boxSize.height;
  const groundY = h * 0.64;
  const isNight = phase === 'night' || phase === 'last_third_night' || phase === 'fajr_dawn';

  const palette = useMemo(
    () => getSkyPalette(phase, evolutionLevel),
    [phase, evolutionLevel]
  );

  const staticPaths = useMemo(() => {
    const beam = Skia.Path.MakeFromSVGString(
      `M ${w * 0.14} ${h * 0.14} L ${w * 0.3} ${h * 0.14} L ${w * 0.75} ${
        h * 0.78
      } L ${w * 0.34} ${h * 0.78} Z`
    );

    const mountainFar = Skia.Path.MakeFromSVGString(
      `M 0 ${groundY - 54} L ${w * 0.16} ${groundY - 108} L ${w * 0.34} ${
        groundY - 64
      } L ${w * 0.54} ${groundY - 118} L ${w * 0.76} ${groundY - 68} L ${
        w * 0.92
      } ${groundY - 98} L ${w} ${groundY - 74} L ${w} ${h} L 0 ${h} Z`
    );

    const mountainMid = Skia.Path.MakeFromSVGString(
      `M 0 ${groundY - 38} Q ${w * 0.18} ${groundY - 72} ${w * 0.36} ${
        groundY - 44
      } Q ${w * 0.58} ${groundY - 80} ${w * 0.82} ${groundY - 40} T ${w} ${
        groundY - 54
      } L ${w} ${h} L 0 ${h} Z`
    );

    const hillBack = Skia.Path.MakeFromSVGString(
      `M 0 ${groundY - 14} Q ${w * 0.3} ${groundY - 52} ${w * 0.6} ${
        groundY - 18
      } T ${w} ${groundY - 26} L ${w} ${h} L 0 ${h} Z`
    );

    const hillFront = Skia.Path.MakeFromSVGString(
      `M 0 ${groundY + 4} Q ${w * 0.34} ${groundY - 20} ${w * 0.66} ${
        groundY + 4
      } T ${w} ${groundY - 8} L ${w} ${h} L 0 ${h} Z`
    );

    const river = Skia.Path.MakeFromSVGString(
      `M ${w * 0.31} ${groundY - 10} Q ${w * 0.22} ${groundY + 28} ${w * 0.28} ${
        groundY + 68
      } Q ${w * 0.36} ${groundY + 125} ${w * 0.18} ${h} L ${w * 0.02} ${h} Q ${
        w * 0.18
      } ${groundY + 110} ${w * 0.16} ${groundY + 54} Q ${w * 0.14} ${
        groundY + 20
      } ${w * 0.28} ${groundY - 10} Z`
    );

    const palmTrunk = Skia.Path.MakeFromSVGString(
      `M ${w * 0.84} ${groundY + 8} Q ${w * 0.86} ${groundY - 46} ${w * 0.8} ${
        groundY - 96
      } L ${w * 0.785} ${groundY - 94} Q ${w * 0.84} ${groundY - 46} ${
        w * 0.82
      } ${groundY + 8} Z`
    );

    const palmFronds = Skia.Path.MakeFromSVGString(
      `M ${w * 0.8} ${groundY - 96} Q ${w * 0.67} ${groundY - 115} ${w * 0.61} ${
        groundY - 86
      } Q ${w * 0.71} ${groundY - 102} ${w * 0.795} ${groundY - 92} ` +
        `M ${w * 0.8} ${groundY - 96} Q ${w * 0.72} ${groundY - 130} ${w * 0.76} ${
          groundY - 136
        } Q ${w * 0.77} ${groundY - 116} ${w * 0.805} ${groundY - 94} ` +
        `M ${w * 0.8} ${groundY - 96} Q ${w * 0.92} ${groundY - 122} ${w * 0.96} ${
          groundY - 90
        } Q ${w * 0.88} ${groundY - 104} ${w * 0.8} ${groundY - 92} Z`
    );

    const dryBranch = Skia.Path.MakeFromSVGString(
      `M ${w * 0.83} ${groundY + 6} L ${w * 0.81} ${groundY - 44} L ${w * 0.79} ${
        groundY - 44
      } L ${w * 0.81} ${groundY + 6} Z`
    );

    // مسارات الشخصية المطموسة الملامح والأصابع
    const cx = w * 0.5;
    const base = groundY + 6;
    const scale = 1.24;

    let innerBodyPath = '';
    let outerCloakPath = '';
    let headWrapPath = '';

    if (posture === 'sleeping') {
      innerBodyPath = `M ${cx - 58} ${base - 10} Q ${cx - 20} ${base - 30} ${
        cx + 28
      } ${base - 20} L ${cx + 28} ${base - 8} Z`;
      outerCloakPath = `M ${cx - 56} ${base - 9} Q ${cx - 16} ${base - 34} ${
        cx + 24
      } ${base - 22} L ${cx + 24} ${base - 9} Z`;
      headWrapPath = `M ${cx + 26} ${base - 26} Q ${cx + 39} ${base - 39} ${
        cx + 50
      } ${base - 22} Q ${cx + 38} ${base - 14} ${cx + 26} ${base - 26} Z`;
    } else if (posture === 'sitting') {
      innerBodyPath = `M ${cx - 14 * scale} ${base - 66 * scale} L ${
        cx + 14 * scale
      } ${base - 66 * scale} L ${cx + 24 * scale} ${base - 8} Q ${cx} ${
        base + 4
      } ${cx - 24 * scale} ${base - 8} Z`;
      outerCloakPath = `M ${cx - 16 * scale} ${base - 68 * scale} Q ${
        cx - 32 * scale
      } ${base - 38 * scale} ${cx - 34 * scale} ${base - 4} L ${
        cx + 34 * scale
      } ${base - 4} Q ${cx + 32 * scale} ${base - 38 * scale} ${
        cx + 16 * scale
      } ${base - 68 * scale} Z`;
      headWrapPath = `M ${cx - 13 * scale} ${base - 80 * scale} Q ${cx} ${
        base - 98 * scale
      } ${cx + 13 * scale} ${base - 80 * scale} Q ${cx + 16 * scale} ${
        base - 62 * scale
      } ${cx + 10 * scale} ${base - 60 * scale} L ${cx - 10 * scale} ${
        base - 60 * scale
      } Q ${cx - 16 * scale} ${base - 62 * scale} ${cx - 13 * scale} ${
        base - 80 * scale
      } Z`;
    } else {
      innerBodyPath = `M ${cx - 13 * scale} ${base - 76 * scale} L ${
        cx + 13 * scale
      } ${base - 76 * scale} L ${cx + 19 * scale} ${base} Q ${cx} ${
        base + 5
      } ${cx - 19 * scale} ${base} Z`;
      outerCloakPath =
        gender === 'female'
          ? `M ${cx - 15 * scale} ${base - 78 * scale} Q ${cx} ${
              base - 83 * scale
            } ${cx + 15 * scale} ${base - 78 * scale} Q ${cx + 25 * scale} ${
              base - 38 * scale
            } ${cx + 24 * scale} ${base} L ${cx - 24 * scale} ${base} Q ${
              cx - 25 * scale
            } ${base - 38 * scale} ${cx - 15 * scale} ${base - 78 * scale} Z`
          : `M ${cx - 15 * scale} ${base - 78 * scale} Q ${cx} ${
              base - 82 * scale
            } ${cx + 15 * scale} ${base - 78 * scale} Q ${cx + 22 * scale} ${
              base - 46 * scale
            } ${cx + 20 * scale} ${base - 4} L ${cx + 7 * scale} ${
              base - 4
            } L ${cx + 7 * scale} ${base - 66 * scale} L ${cx - 7 * scale} ${
              base - 66 * scale
            } L ${cx - 7 * scale} ${base - 4} L ${cx - 20 * scale} ${
              base - 4
            } Q ${cx - 22 * scale} ${base - 46 * scale} ${cx - 15 * scale} ${
              base - 78 * scale
            } Z`;

      headWrapPath =
        gender === 'female'
          ? `M ${cx - 14 * scale} ${base - 92 * scale} Q ${cx} ${
              base - 110 * scale
            } ${cx + 14 * scale} ${base - 92 * scale} Q ${cx + 18 * scale} ${
              base - 72 * scale
            } ${cx + 15 * scale} ${base - 60 * scale} Q ${cx} ${
              base - 56 * scale
            } ${cx - 15 * scale} ${base - 60 * scale} Q ${cx - 18 * scale} ${
              base - 72 * scale
            } ${cx - 14 * scale} ${base - 92 * scale} Z`
          : `M ${cx - 13 * scale} ${base - 93 * scale} Q ${cx} ${
              base - 109 * scale
            } ${cx + 13 * scale} ${base - 93 * scale} Q ${cx + 15 * scale} ${
              base - 78 * scale
            } ${cx + 11 * scale} ${base - 74 * scale} Q ${cx} ${
              base - 83 * scale
            } ${cx - 11 * scale} ${base - 74 * scale} Q ${cx - 15 * scale} ${
              base - 78 * scale
            } ${cx - 13 * scale} ${base - 93 * scale} Z`;
    }

    return {
      beam,
      mountainFar,
      mountainMid,
      hillBack,
      hillFront,
      river,
      palmTrunk,
      palmFronds,
      dryBranch,
      innerBody: Skia.Path.MakeFromSVGString(innerBodyPath),
      outerCloak: Skia.Path.MakeFromSVGString(outerCloakPath),
      headWrap: Skia.Path.MakeFromSVGString(headWrapPath),
    };
  }, [gender, groundY, h, posture, w]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setBoxSize({ width, height });
  };

  const triggerZoneTap = (
    target: SceneInteractionTarget,
    whisper: string,
    x: number,
    y: number
  ) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    fireRipple(x, y);
    onSceneTap(target, whisper);
  };

  const cameraTransform = useDerivedValue(() => [{ scale: cameraScale.value }]);
  const figureTransform = useDerivedValue(() => [
    { translateY: breathe.value + jumpOffset.value },
  ]);
  const foliageTransform = useDerivedValue(() => [
    { translateX: sway.value * 0.65 },
  ]);
  const cloudTransform = useDerivedValue(() => [
    { translateX: sway.value * 1.4 },
  ]);
  const rippleRadius = useDerivedValue(() => 14 + rippleProgress.value * 84);
  const rippleOpacity = useDerivedValue(
    () => (1 - rippleProgress.value) * 0.72
  );
  const lanternGlowRadius = useDerivedValue(
    () => (isNight ? 38 : 22) + lanternPulse.value * 26 + auraBoost * 16
  );

  const haloRadius = Math.max(110, w * (0.36 + auraBoost * 0.24));
  const haloAlpha = Math.min(0.75, 0.24 + evolutionLevel * 0.08 + auraBoost * 0.3);
  const glowRgb =
    palette.glow === '#C8A45D'
      ? '200, 164, 93'
      : palette.glow === '#6BA3BE'
        ? '107, 163, 190'
        : palette.glow === '#F7D488'
          ? '247, 212, 136'
          : '242, 193, 133';
  const haloColor = `rgba(${glowRgb}, ${haloAlpha.toFixed(2)})`;
  const beamColor = `rgba(${glowRgb}, ${(0.16 + auraBoost * 0.18).toFixed(2)})`;

  const mountainFarColor = isNight ? '#162130' : '#7995A3';
  const mountainMidColor = isNight ? '#1A2B36' : '#61828A';
  const hillBackColor =
    evolutionLevel === 0
      ? isNight
        ? '#1A1E24'
        : '#8B7D6B'
      : isNight
        ? '#1A3630'
        : '#5E916F';
  const hillFrontColor =
    evolutionLevel === 0
      ? isNight
        ? '#12151A'
        : '#6F6251'
      : isNight
        ? '#132B25'
        : '#3F7355';

  const visibleStarsCount = isNight
    ? Math.max(10, Math.min(STAR_COORDINATES.length, transitiveStarsCount))
    : Math.min(STAR_COORDINATES.length, transitiveStarsCount);

  const headY =
    posture === 'sleeping'
      ? groundY - 22
      : posture === 'sitting'
        ? groundY - 76 * 1.24
        : groundY - 92 * 1.24;
  const headX = posture === 'sleeping' ? w * 0.5 + 38 : w * 0.5;

  return (
    <View onLayout={handleLayout} style={StyleSheet.absoluteFill}>
      <Canvas style={{ width: w, height: h }}>
        {/* تدرج السماء */}
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, h)}
            colors={[palette.top, palette.mid, palette.bottom]}
          />
        </Rect>

        {/* هالة الضوء الخلفية وشعاع السكينة */}
        <Circle cx={w * 0.5} cy={h * 0.54} r={haloRadius}>
          <RadialGradient
            c={vec(w * 0.5, h * 0.54)}
            r={haloRadius}
            colors={[haloColor, 'rgba(255,255,255,0)']}
          />
          <BlurMask blur={36} style="normal" />
        </Circle>

        {staticPaths.beam && (
          <Path path={staticPaths.beam}>
            <LinearGradient
              start={vec(w * 0.22, h * 0.16)}
              end={vec(w * 0.54, h * 0.76)}
              colors={[beamColor, 'rgba(255,255,255,0)']}
            />
            <BlurMask blur={22} style="normal" />
          </Path>
        )}

        <Group origin={vec(w * 0.5, groundY)} transform={cameraTransform}>
          {/* نجوم الأجر المتعدي */}
          {STAR_COORDINATES.slice(0, visibleStarsCount).map((star, idx) => (
            <Circle
              key={idx}
              cx={w * star.xPct}
              cy={h * (star.yPct + 0.04)}
              r={star.r}
              color={isNight ? 'rgba(251, 231, 166, 0.9)' : 'rgba(255, 253, 247, 0.65)'}
            />
          ))}

          {/* الهلال أو الشمس */}
          {isNight ? (
            <Group>
              <Circle
                cx={w * 0.22}
                cy={h * 0.2}
                r={30}
                color="rgba(244, 223, 158, 0.16)"
              >
                <BlurMask blur={12} style="normal" />
              </Circle>
              <Circle cx={w * 0.22} cy={h * 0.2} r={18} color="#F7E4A6" />
              <Circle cx={w * 0.22 + 7} cy={h * 0.2 - 3} r={15} color={palette.top} />
            </Group>
          ) : (
            <Group>
              <Circle
                cx={w * 0.22}
                cy={h * 0.2}
                r={40}
                color="rgba(245, 207, 123, 0.32)"
              >
                <BlurMask blur={18} style="normal" />
              </Circle>
              <Circle cx={w * 0.22} cy={h * 0.2} r={18} color="#FFF2BA" />
            </Group>
          )}

          {/* سحب هادئة */}
          <Group transform={cloudTransform}>
            <RoundedRect
              x={w * 0.64}
              y={h * 0.19}
              width={78}
              height={22}
              r={11}
              color={isNight ? 'rgba(51, 69, 92, 0.55)' : 'rgba(255, 255, 255, 0.62)'}
            />
            <RoundedRect
              x={w * 0.69}
              y={h * 0.175}
              width={46}
              height={18}
              r={9}
              color={isNight ? 'rgba(62, 83, 110, 0.5)' : 'rgba(255, 253, 248, 0.72)'}
            />
          </Group>

          {/* الجبال والسهل */}
          {staticPaths.mountainFar && (
            <Path path={staticPaths.mountainFar} color={mountainFarColor} opacity={0.7} />
          )}
          {staticPaths.mountainMid && (
            <Path path={staticPaths.mountainMid} color={mountainMidColor} opacity={0.85} />
          )}
          {staticPaths.hillBack && (
            <Path path={staticPaths.hillBack} color={hillBackColor} />
          )}
          {staticPaths.hillFront && (
            <Path path={staticPaths.hillFront} color={hillFrontColor} />
          )}

          {/* النهر المتدرج عند التطور */}
          {evolutionLevel >= 1 && staticPaths.river && (
            <Path path={staticPaths.river}>
              <LinearGradient
                start={vec(w * 0.28, groundY)}
                end={vec(w * 0.12, h)}
                colors={['#A9E3EC', '#5AA9BA', '#2F6E80']}
              />
            </Path>
          )}

          {/* النخيل والشجر المتمايل */}
          <Group transform={foliageTransform}>
            {evolutionLevel === 0 ? (
              staticPaths.dryBranch && (
                <Path
                  path={staticPaths.dryBranch}
                  color={isNight ? '#3D352E' : '#5E4D3B'}
                />
              )
            ) : (
              <Group>
                {staticPaths.palmTrunk && (
                  <Path
                    path={staticPaths.palmTrunk}
                    color={isNight ? '#3B2F24' : '#6F5239'}
                  />
                )}
                {staticPaths.palmFronds && (
                  <Path
                    path={staticPaths.palmFronds}
                    color={isNight ? '#2B5B4A' : '#4E9468'}
                  />
                )}
                {evolutionLevel >= 2 && (
                  <Group>
                    <RoundedRect
                      x={w * 0.145}
                      y={groundY - 40}
                      width={7}
                      height={44}
                      r={3.5}
                      color={isNight ? '#382C22' : '#5E4632'}
                    />
                    <Circle
                      cx={w * 0.15}
                      cy={groundY - 52}
                      r={23}
                      color={isNight ? '#265342' : '#45835E'}
                    />
                    <Circle
                      cx={w * 0.11}
                      cy={groundY - 42}
                      r={15}
                      color={isNight ? '#1E4537' : '#37704E'}
                    />
                    <Circle
                      cx={w * 0.2}
                      cy={groundY - 44}
                      r={15}
                      color={isNight ? '#316A55' : '#5B9D74'}
                    />
                  </Group>
                )}
              </Group>
            )}
          </Group>

          {/* الفانوس الدافئ */}
          <Group>
            <Circle
              cx={w * 0.72}
              cy={groundY - 18}
              r={lanternGlowRadius}
              color="rgba(248, 212, 120, 0.36)"
            >
              <BlurMask blur={16} style="normal" />
            </Circle>
            <RoundedRect
              x={w * 0.72 - 6}
              y={groundY - 26}
              width={12}
              height={16}
              r={3}
              color="#F8E3A3"
            />
            <RoundedRect
              x={w * 0.72 - 2}
              y={groundY - 10}
              width={4}
              height={16}
              r={2}
              color={isNight ? '#2D3748' : '#4A3F35'}
            />
          </Group>

          {/* الشخصية المطموسة الملامح بالكامل */}
          <Group transform={figureTransform}>
            {staticPaths.innerBody && (
              <Path
                path={staticPaths.innerBody}
                color={
                  gender === 'female'
                    ? isNight
                      ? '#252F3D'
                      : '#364152'
                    : isNight
                      ? '#D8D2C5'
                      : '#EFE9DA'
                }
              />
            )}
            {staticPaths.outerCloak && (
              <Path
                path={staticPaths.outerCloak}
                color={
                  gender === 'female'
                    ? isNight
                      ? '#19212C'
                      : '#253040'
                    : isNight
                      ? '#1C2836'
                      : '#253545'
                }
              />
            )}
            <Circle
              cx={headX}
              cy={headY}
              r={13}
              color={isNight ? '#C2A88E' : '#D5BA9D'}
            />
            {staticPaths.headWrap && (
              <Path
                path={staticPaths.headWrap}
                color={
                  gender === 'female'
                    ? isNight
                      ? '#34495E'
                      : '#4B6584'
                    : isNight
                      ? '#2D3E50'
                      : '#F4EFE4'
                }
              />
            )}
            {gender === 'male' && posture !== 'sleeping' && (
              <RoundedRect
                x={headX - 10}
                y={headY - 13}
                width={20}
                height={3.5}
                r={1.7}
                color="#14191F"
              />
            )}
          </Group>

          {/* هالة التسبيح التفاعلية عند اللمس */}
          <Circle
            cx={rippleOriginX}
            cy={rippleOriginY}
            r={rippleRadius}
            style="stroke"
            strokeWidth={2.5}
            color={isNight ? '#F8E3A3' : '#FFFDF2'}
            opacity={rippleOpacity}
          />
        </Group>
      </Canvas>

      {/* مناطق التفاعل باللمس المباشر لكل عناصر المشهد */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Pressable
          style={{ position: 'absolute', top: '12%', left: '10%', width: '80%', height: '28%' }}
          onPress={() =>
            triggerZoneTap(
              'sky',
              '﴿أَفَلَا يَنظُرُونَ إِلَى السَّمَاءِ كَيْفَ رُفِعَتْ﴾ — سبحان الله',
              w * 0.5,
              h * 0.22
            )
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '42%', left: '66%', width: '28%', height: '24%' }}
          onPress={() =>
            triggerZoneTap(
              'flora',
              'غراس الجنة: سبحان الله والحمد لله ولا إله إلا الله والله أكبر',
              w * 0.8,
              groundY - 40
            )
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '52%', left: '62%', width: '20%', height: '16%' }}
          onPress={() =>
            triggerZoneTap(
              'lantern',
              'اللهم اجعل في قلبي نوراً وفي بصري نوراً',
              w * 0.72,
              groundY - 18
            )
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '58%', left: '4%', width: '32%', height: '24%' }}
          onPress={() =>
            triggerZoneTap(
              'water',
              'ألا بذكر الله تطمئن القلوب — سبحان الله وبحمده',
              w * 0.22,
              groundY + 42
            )
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '40%', left: '34%', width: '32%', height: '34%' }}
          onPress={() =>
            triggerZoneTap(
              'hero',
              'سبحان الله وبحمده، سبحان الله العظيم',
              w * 0.5,
              groundY - 45
            )
          }
        />
      </View>
    </View>
  );
});
