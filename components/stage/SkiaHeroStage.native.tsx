import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, useWindowDimensions, View, type AppStateStatus, type LayoutChangeEvent } from 'react-native';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SkiaOasisDecor } from '@/components/stage/SkiaOasisDecor.native';
import { getSkyPalette } from '@/components/stage/skyPalette';
import type { CameraPresetMode, SceneInteractionTarget, StageActionType } from '@/components/stage/threeSceneHtml';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { CharacterGender, CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

export interface SkiaHeroStageProps {
  gender: CharacterGender; phase: DayAtmospherePhase; posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number; transitiveStarsCount: number;
  cameraPreset: CameraPresetMode; actionTrigger: { type: StageActionType; seq: number } | null;
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}

const STARS = [[0.09, 0.1], [0.18, 0.16], [0.27, 0.08], [0.36, 0.14], [0.46, 0.09], [0.56, 0.13], [0.66, 0.08], [0.75, 0.15], [0.85, 0.09], [0.92, 0.17], [0.22, 0.24], [0.79, 0.23]];

export const SkiaHeroStage = memo(function SkiaHeroStage({
  phase, evolutionLevel, auraBoost, transitiveStarsCount, actionTrigger, onSceneTap,
}: SkiaHeroStageProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const [boxSize, setBoxSize] = useState({ width: winW || 390, height: winH || 800 });
  const [isFocused, setIsFocused] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const sway = useSharedValue(0);
  const rippleProg = useSharedValue(0);
  const rippleX = useSharedValue(boxSize.width * 0.5);
  const rippleY = useSharedValue(boxSize.height * 0.58);

  useFocusEffect(useCallback(() => { setIsFocused(true); return () => setIsFocused(false); }, []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => setIsActive(s === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (isFocused && isActive && !reduceMotion) {
      sway.value = withRepeat(withSequence(withTiming(4, { duration: 3600, easing: Easing.inOut(Easing.sin) }), withTiming(-4, { duration: 3600, easing: Easing.inOut(Easing.sin) })), -1, false);
    } else { cancelAnimation(sway); }
    return () => cancelAnimation(sway);
  }, [isActive, isFocused, reduceMotion, sway]);

  const fireRipple = useCallback((x: number, y: number) => {
    rippleX.value = x; rippleY.value = y; rippleProg.value = 0;
    rippleProg.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) });
  }, [rippleProg, rippleX, rippleY]);

  useEffect(() => {
    if (actionTrigger) fireRipple(boxSize.width * 0.52, boxSize.height * 0.58);
  }, [actionTrigger, boxSize.height, boxSize.width, fireRipple]);

  const w = boxSize.width; const h = boxSize.height; const groundY = h * 0.61;
  const isNight = phase === 'night' || phase === 'last_third_night' || phase === 'fajr_dawn';
  const palette = useMemo(() => getSkyPalette(phase, evolutionLevel), [phase, evolutionLevel]);

  const geo = useMemo(() => ({
    ridgeFar: Skia.Path.MakeFromSVGString(`M 0 ${groundY - 24} Q ${w * 0.24} ${groundY - 82} ${w * 0.5} ${groundY - 38} Q ${w * 0.78} ${groundY - 90} ${w} ${groundY - 40} L ${w} ${h} L 0 ${h} Z`),
    ridgeMid: Skia.Path.MakeFromSVGString(`M 0 ${groundY - 8} Q ${w * 0.3} ${groundY - 46} ${w * 0.62} ${groundY - 14} T ${w} ${groundY - 22} L ${w} ${h} L 0 ${h} Z`),
    hillFront: Skia.Path.MakeFromSVGString(`M 0 ${groundY + 6} Q ${w * 0.38} ${groundY - 18} ${w * 0.72} ${groundY + 6} T ${w} ${groundY - 4} L ${w} ${h} L 0 ${h} Z`),
    stream: Skia.Path.MakeFromSVGString(`M ${w * 0.36} ${groundY + 2} Q ${w * 0.25} ${groundY + 46} ${w * 0.34} ${groundY + 94} Q ${w * 0.44} ${groundY + 150} ${w * 0.22} ${h} L ${w * 0.04} ${h} Q ${w * 0.22} ${groundY + 132} ${w * 0.2} ${groundY + 72} Q ${w * 0.18} ${groundY + 34} ${w * 0.32} ${groundY + 2} Z`),
  }), [groundY, h, w]);

  const foliageTx = useDerivedValue(() => [{ translateX: sway.value * 0.6 }]);
  const ripR = useDerivedValue(() => 14 + rippleProg.value * 90);
  const ripOp = useDerivedValue(() => (1 - rippleProg.value) * 0.65);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setBoxSize({ width, height });
  };

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      <Canvas style={{ width: w, height: h }}>
        <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[palette.top, palette.mid, palette.bottom]} /></Rect>
        <Circle cx={w * 0.5} cy={h * 0.48} r={Math.max(120, w * 0.42)}>
          <RadialGradient c={vec(w * 0.5, h * 0.48)} r={Math.max(120, w * 0.42)} colors={[palette.glow + '55', 'rgba(255,255,255,0)']} />
          <BlurMask blur={30} style="normal" />
        </Circle>
        {STARS.slice(0, isNight ? Math.max(8, Math.min(STARS.length, transitiveStarsCount)) : Math.min(6, transitiveStarsCount)).map(([xp, yp], idx) => (
          <Circle key={idx} cx={w * xp} cy={h * yp} r={1.6 + (idx % 2) * 0.5} color={isNight ? '#FBE7A6' : '#FFFDF7'} opacity={isNight ? 0.88 : 0.45} />
        ))}
        <Circle cx={w * 0.2} cy={h * 0.19} r={34} color={palette.glow + '33'}><BlurMask blur={16} style="normal" /></Circle>
        <Circle cx={w * 0.2} cy={h * 0.19} r={17} color={isNight ? '#F7E4A6' : '#FFF2BA'} />
        {isNight ? <Circle cx={w * 0.2 + 7} cy={h * 0.19 - 3} r={14.5} color={palette.top} /> : null}
        {geo.ridgeFar && <Path path={geo.ridgeFar} color={isNight ? '#142030' : '#6E8C9A'} />}
        {geo.ridgeMid && <Path path={geo.ridgeMid} color={evolutionLevel === 0 ? (isNight ? '#19222B' : '#7C7568') : (isNight ? '#183430' : '#538667')} />}
        {geo.hillFront && <Path path={geo.hillFront} color={evolutionLevel === 0 ? (isNight ? '#121820' : '#655D4F') : (isNight ? '#112924' : '#386C4F')} />}
        {geo.stream && <Path path={geo.stream}><LinearGradient start={vec(w * 0.2, groundY)} end={vec(w * 0.2, h)} colors={[isNight ? '#3A748F' : '#7BC4D4', isNight ? '#122E42' : '#2E6C84']} /></Path>}
        <Group transform={foliageTx}>
          <SkiaOasisDecor w={w} h={h} groundY={groundY} isNight={isNight} evolutionLevel={evolutionLevel} auraBoost={auraBoost} glowHex={palette.glow} />
        </Group>
        <Circle cx={rippleX} cy={rippleY} r={ripR} style="stroke" strokeWidth={2} color="#FDE68A" opacity={ripOp} />
      </Canvas>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          fireRipple(w * 0.5, groundY - 24);
          onSceneTap('sky', 'سبحان الله وبحمده، سبحان الله العظيم');
        }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
});
