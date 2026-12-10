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
import React, { Component, memo, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { CosmicDhikrExtraNative } from '@/components/tasbih/CosmicDhikrExtraNative';
import { CosmicDhikrSceneSvg } from '@/components/tasbih/CosmicDhikrSceneSvg';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { TasbihVisualSceneId } from '@/types/phase4';

class DhikrSkiaBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

interface CosmicDhikrSceneProps {
  sceneId: TasbihVisualSceneId;
  count: number;
  target: number;
  width: number;
  height: number;
}

const FOAM_NODES = [0.12, 0.25, 0.39, 0.53, 0.67, 0.8, 0.9];
const PALM_X = [0.18, 0.34, 0.5, 0.66, 0.82];
const LEAF_X = [0.2, 0.34, 0.48, 0.6, 0.74, 0.84];

export const CosmicDhikrScene = memo(function CosmicDhikrScene({
  sceneId,
  count,
  target,
  width,
  height,
}: CosmicDhikrSceneProps) {
  const w = Math.max(280, width);
  const h = Math.max(145, height);
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const progress = Math.max(0, Math.min(1, count / Math.max(1, target)));

  const tapPop = useSharedValue(1);
  const smoothProgress = useSharedValue(progress);

  useEffect(() => {
    smoothProgress.value = withTiming(progress, {
      duration: 200,
      easing: Easing.out(Easing.quad),
    });
    if (count > 0 && !reduceMotion) {
      tapPop.value = withSequence(
        withTiming(1.018, { duration: 65 }),
        withTiming(1, { duration: 120 })
      );
    }
  }, [count, progress, reduceMotion, smoothProgress, tapPop]);

  const animatedWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapPop.value }],
  }));

  const paths = useMemo(() => {
    const seaWave = Skia.Path.MakeFromSVGString(
      `M 0 ${h * 0.54} Q ${w * 0.25} ${h * 0.49} ${w * 0.5} ${
        h * 0.54
      } T ${w} ${h * 0.54} L ${w} ${h} L 0 ${h} Z`
    );
    const paradiseHill = Skia.Path.MakeFromSVGString(
      `M 0 ${h * 0.62} Q ${w * 0.5} ${h * 0.54} ${w} ${
        h * 0.62
      } L ${w} ${h} L 0 ${h} Z`
    );
    const branchMain = Skia.Path.MakeFromSVGString(
      `M ${w * 0.05} ${h * 0.58} Q ${w * 0.42} ${h * 0.44} ${w * 0.88} ${
        h * 0.52
      } L ${w * 0.88} ${h * 0.56} Q ${w * 0.42} ${h * 0.48} ${w * 0.05} ${
        h * 0.62
      } Z`
    );
    const treasurePortal = Skia.Path.MakeFromSVGString(
      `M ${w * 0.36} ${h * 0.88} L ${w * 0.36} ${h * 0.44} Q ${w * 0.5} ${
        h * 0.16
      } ${w * 0.64} ${h * 0.44} L ${w * 0.64} ${h * 0.88} Z`
    );
    const cr = Math.min(68, Math.round(h * 0.41));
    const chainLeft = Skia.Path.MakeFromSVGString(`M ${w * 0.5} ${h * 0.5 - cr} A ${cr} ${cr} 0 0 0 ${w * 0.5} ${h * 0.5 + cr}`);
    const chainRight = Skia.Path.MakeFromSVGString(`M ${w * 0.5} ${h * 0.5 - cr} A ${cr} ${cr} 0 0 1 ${w * 0.5} ${h * 0.5 + cr}`);
    const scalePillar = Skia.Path.MakeFromSVGString(
      `M ${w * 0.486} ${h * 0.76} L ${w * 0.493} ${h * 0.26} L ${
        w * 0.507
      } ${h * 0.26} L ${w * 0.514} ${h * 0.76} Z`
    );
    return {
      seaWave,
      paradiseHill,
      branchMain,
      treasurePortal,
      chainLeft,
      chainRight,
      scalePillar,
    };
  }, [h, w]);

  const seaSunRadius = useDerivedValue(() => 26 + smoothProgress.value * 26);
  const foamOpacity = useDerivedValue(() =>
    Math.max(0, 1 - smoothProgress.value * 1.05)
  );
  const chainGlowRadius = useDerivedValue(() => 24 + smoothProgress.value * 64);
  const leftMistTransform = useDerivedValue(() => [
    { translateX: -smoothProgress.value * w * 0.34 },
  ]);
  const rightMistTransform = useDerivedValue(() => [
    { translateX: smoothProgress.value * w * 0.34 },
  ]);
  const brokenLeftTransform = useDerivedValue(() => [
    { translateX: -smoothProgress.value * 24 },
  ]);
  const brokenRightTransform = useDerivedValue(() => [
    { translateX: smoothProgress.value * 24 },
  ]);
  const scaleTilt = progress * 14;

  const scaleBeamPath = useMemo(
    () =>
      Skia.Path.MakeFromSVGString(
        `M ${w * 0.22} ${h * 0.3 - scaleTilt} Q ${w * 0.5} ${h * 0.22} ${
          w * 0.78
        } ${h * 0.3 + scaleTilt}`
      ),
    [h, scaleTilt, w]
  );
  const leftPanPath = useMemo(
    () =>
      Skia.Path.MakeFromSVGString(
        `M ${w * 0.15} ${h * 0.56 - scaleTilt} Q ${w * 0.22} ${
          h * 0.66 - scaleTilt
        } ${w * 0.29} ${h * 0.56 - scaleTilt} Z`
      ),
    [h, scaleTilt, w]
  );
  const rightPanPath = useMemo(
    () =>
      Skia.Path.MakeFromSVGString(
        `M ${w * 0.7} ${h * 0.56 + scaleTilt} Q ${w * 0.78} ${
          h * 0.67 + scaleTilt
        } ${w * 0.86} ${h * 0.56 + scaleTilt} Z`
      ),
    [h, scaleTilt, w]
  );
  const scaleRopesPath = useMemo(
    () =>
      Skia.Path.MakeFromSVGString(
        `M ${w * 0.22} ${h * 0.3 - scaleTilt} L ${w * 0.16} ${
          h * 0.56 - scaleTilt
        } M ${w * 0.22} ${h * 0.3 - scaleTilt} L ${w * 0.28} ${
          h * 0.56 - scaleTilt
        } M ${w * 0.78} ${h * 0.3 + scaleTilt} L ${w * 0.71} ${
          h * 0.56 + scaleTilt
        } M ${w * 0.78} ${h * 0.3 + scaleTilt} L ${w * 0.85} ${
          h * 0.56 + scaleTilt
        }`
      ),
    [h, scaleTilt, w]
  );

  const svgFallback = <CosmicDhikrSceneSvg sceneId={sceneId} count={count} target={target} width={w} height={h} />;
  if (graphicsQuality === 'battery_saver') return svgFallback;

  return (
    <DhikrSkiaBoundary fallback={svgFallback}>
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, animatedWrapStyle]}
    >
      <Canvas style={{ width: w, height: h }}>
        {sceneId === 'sea_foam' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={[
                  progress > 0.6 ? '#205F7A' : '#314453',
                  progress > 0.6 ? '#B6E3EC' : '#7E95A0',
                ]}
              />
            </Rect>
            <Circle
              cx={w * 0.5}
              cy={h * 0.42}
              r={seaSunRadius}
              color="rgba(255, 233, 163, 0.65)"
            >
              <BlurMask blur={14} style="normal" />
            </Circle>
            {paths.seaWave && (
              <Path path={paths.seaWave}>
                <LinearGradient
                  start={vec(0, h * 0.5)}
                  end={vec(0, h)}
                  colors={[
                    progress > 0.5 ? '#268CA6' : '#3B5866',
                    '#103647',
                  ]}
                />
              </Path>
            )}
            <Group opacity={foamOpacity}>
              {FOAM_NODES.map((xp, idx) => (
                <Circle
                  key={idx}
                  cx={w * xp}
                  cy={h * (0.56 + (idx % 3) * 0.06) - progress * 22}
                  r={14 * (1 - progress * 0.65)}
                  color="#F4F8FA"
                />
              ))}
            </Group>
          </Group>
        ) : null}

        {sceneId === 'paradise_plants' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={['#265A70', '#F3DFB5']}
              />
            </Rect>
            {paths.paradiseHill && (
              <Path path={paths.paradiseHill}>
                <LinearGradient
                  start={vec(0, h * 0.55)}
                  end={vec(0, h)}
                  colors={[
                    progress > 0.3 ? '#4C8E64' : '#D1B177',
                    progress > 0.3 ? '#295D3E' : '#9B7A47',
                  ]}
                />
              </Path>
            )}
            {PALM_X.map((xp, idx) => {
              const g = Math.max(0, Math.min(1, (progress - idx * 0.15) / 0.35));
              if (g <= 0.04) return null;
              const baseY = h * 0.74 + (idx % 2) * 12;
              const topY = baseY - 76 * g;
              return (
                <Group key={idx}>
                  <RoundedRect
                    x={w * xp - 3}
                    y={topY}
                    width={6}
                    height={baseY - topY}
                    r={3}
                    color="#6E4E34"
                  />
                  <Circle cx={w * xp} cy={topY} r={16 * g} color="#4B9465" />
                  <Circle
                    cx={w * xp - 12 * g}
                    cy={topY + 4 * g}
                    r={11 * g}
                    color="#61AB7B"
                  />
                  <Circle
                    cx={w * xp + 12 * g}
                    cy={topY + 4 * g}
                    r={11 * g}
                    color="#3C7D53"
                  />
                </Group>
              );
            })}
          </Group>
        ) : null}

        {sceneId === 'autumn_tree' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={[
                  progress > 0.6 ? '#35747B' : '#534642',
                  progress > 0.6 ? '#D9EAD6' : '#C7AC92',
                ]}
              />
            </Rect>
            {paths.branchMain && <Path path={paths.branchMain} color="#5C4433" />}
            {LEAF_X.map((xp, idx) => {
              const fall = Math.max(0, progress - idx * 0.1) * 95;
              const alpha = Math.max(0, 1 - progress * (1.1 + idx * 0.12));
              return (
                <Circle
                  key={idx}
                  cx={w * xp}
                  cy={h * 0.45 + fall}
                  r={7}
                  color="#8C593A"
                  opacity={alpha}
                />
              );
            })}
            {progress > 0.3 && (
              <Group opacity={Math.min(1, (progress - 0.3) * 1.5)}>
                <Circle cx={w * 0.35} cy={h * 0.44} r={8.5} color="#6AB47A" />
                <Circle cx={w * 0.56} cy={h * 0.42} r={9.5} color="#7EC98E" />
                <Circle cx={w * 0.74} cy={h * 0.47} r={8.5} color="#6AB47A" />
                <Circle cx={w * 0.84} cy={h * 0.5} r={8} color="#7EC98E" />
              </Group>
            )}
          </Group>
        ) : null}

        {sceneId === 'heaven_treasure' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={['#0B1124', '#1D2B4F']}
              />
            </Rect>
            <Circle cx={w * 0.5} cy={h * 0.54} r={w * 0.48}>
              <RadialGradient
                c={vec(w * 0.5, h * 0.54)}
                r={w * 0.48}
                colors={[
                  `rgba(255, 233, 155, ${(0.28 + progress * 0.68).toFixed(2)})`,
                  'rgba(255, 233, 155, 0)',
                ]}
              />
            </Circle>
            {paths.treasurePortal && (
              <Path
                path={paths.treasurePortal}
                color={`rgba(255, 224, 140, ${(0.24 + progress * 0.66).toFixed(2)})`}
              />
            )}
            <Group transform={leftMistTransform}>
              <Circle
                cx={w * 0.34}
                cy={h * 0.52}
                r={w * 0.28}
                color="rgba(18, 25, 48, 0.86)"
              >
                <BlurMask blur={18} style="normal" />
              </Circle>
            </Group>
            <Group transform={rightMistTransform}>
              <Circle
                cx={w * 0.66}
                cy={h * 0.52}
                r={w * 0.28}
                color="rgba(18, 25, 48, 0.86)"
              >
                <BlurMask blur={18} style="normal" />
              </Circle>
            </Group>
          </Group>
        ) : null}

        {sceneId === 'broken_chain' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h} color="#0F151E" />
            <Circle
              cx={w * 0.5}
              cy={h * 0.5}
              r={chainGlowRadius}
              color={`rgba(255, 252, 235, ${(0.16 + progress * 0.54).toFixed(2)})`}
            >
              <BlurMask blur={18} style="normal" />
            </Circle>
            {[16, 25, 34, 43, 52, 61, 70].map((r, i) => (
              <Circle
                key={i}
                cx={w * 0.5}
                cy={h * 0.5}
                r={r}
                style="stroke"
                strokeWidth={1.6}
                color={progress >= 0.98 ? '#FFF3C4' : '#3C4B5E'}
              />
            ))}
            {paths.chainLeft && (
              <Group transform={brokenLeftTransform}>
                <Path
                  path={paths.chainLeft}
                  style="stroke"
                  strokeWidth={8}
                  color="#9AA6B4"
                />
              </Group>
            )}
            {paths.chainRight && (
              <Group transform={brokenRightTransform}>
                <Path
                  path={paths.chainRight}
                  style="stroke"
                  strokeWidth={8}
                  color="#9AA6B4"
                />
              </Group>
            )}
          </Group>
        ) : null}

        {sceneId === 'heavy_scale' ? (
          <Group>
            <Rect x={0} y={0} width={w} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={['#141C24', '#222E3A']}
              />
            </Rect>
            <RoundedRect
              x={w * 0.36}
              y={h * 0.82}
              width={w * 0.28}
              height={11}
              r={5.5}
              color="#9C7834"
            />
            <RoundedRect
              x={w * 0.41}
              y={h * 0.76}
              width={w * 0.18}
              height={9}
              r={4}
              color="#C69D4B"
            />
            {paths.scalePillar && (
              <Path path={paths.scalePillar} color="#E4BE6A" />
            )}
            {scaleRopesPath && (
              <Path
                path={scaleRopesPath}
                style="stroke"
                strokeWidth={1.4}
                color="#E5C87B"
              />
            )}
            {scaleBeamPath && (
              <Path
                path={scaleBeamPath}
                style="stroke"
                strokeWidth={5.5}
                strokeCap="round"
                color="#F5D786"
              />
            )}
            <Circle cx={w * 0.5} cy={h * 0.26} r={7} color="#FCE49C" />
            {leftPanPath && <Path path={leftPanPath} color="#7A8694" />}
            <Circle
              cx={w * 0.78}
              cy={h * 0.52 + scaleTilt}
              r={10 + progress * 15}
              color="#FBE295"
              opacity={0.38 + progress * 0.52}
            >
              <BlurMask blur={8} style="normal" />
            </Circle>
            {rightPanPath && <Path path={rightPanPath} color="#D4AA52" />}
          </Group>
        ) : null}
              <CosmicDhikrExtraNative sceneId={sceneId} progress={progress} w={w} h={h} />
      </Canvas>
    </Animated.View>
    </DhikrSkiaBoundary>
  );
});
