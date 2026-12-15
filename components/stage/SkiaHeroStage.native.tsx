import { Atlas, BlurMask, Canvas, Circle, Fill, Group, LinearGradient, Path, Rect, Shader, Skia, useClock, useRSXformBuffer, useTexture, vec } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, useWindowDimensions, View, type AppStateStatus, type LayoutChangeEvent } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { GOD_RAYS_EFFECT, SKY_ATMOSPHERE_EFFECT, hexToRgba } from '@/components/stage/skiaShaders';
import { getSkyPalette } from '@/components/stage/skyPalette';
import type { CameraPresetMode, SceneInteractionTarget, StageActionType } from '@/components/stage/stageTypes';
import { shouldPreferLightSkia } from '@/lib/deviceCapability';
import { computeSeasonAtmosphere, type SeasonAtmosphereInfo } from '@/lib/seasonAtmosphere';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { CharacterGender, CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

export interface SkiaHeroStageProps {
  gender: CharacterGender; phase: DayAtmospherePhase; posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number; transitiveStarsCount: number;
  cameraPreset: CameraPresetMode; actionTrigger: { type: StageActionType; seq: number } | null;
  latitude?: number; isQuranPlaying?: boolean; isDuaWindow?: boolean; sunnahDone?: boolean;
  dayProgressRatio?: number; isRaining?: boolean;
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}

interface OrbGeometry {
  x: number;
  y: number;
  horizonY: number;
  horizonLine: string;
}

interface SkyPaletteColors {
  top: string;
  mid: string;
  bottom: string;
  glow: string;
}

const MOTE_SEEDS = Array.from({ length: 12 }, (_, i) => [((i * 41) % 90 + 5) / 100, ((i * 59) % 70 + 8) / 100, 0.30 + (i % 4) * 0.12, i * 0.8, 0.35 + (i % 3) * 0.16]);
const STAR_SEEDS = Array.from({ length: 20 }, (_, i) => [((i * 47 + 13) % 92 + 4) / 100, ((i * 31 + 7) % 38 + 5) / 100, 0.85 + (i % 3) * 0.45]);

interface StaticStageCanvasProps {
  w: number;
  h: number;
  isNight: boolean;
  palette: SkyPaletteColors;
  season: SeasonAtmosphereInfo;
  orb: OrbGeometry;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  isDuaWindow: boolean;
  sunnahDone: boolean;
}

const StaticStageCanvas = memo(function StaticStageCanvas({
  w,
  h,
  isNight,
  palette,
  season,
  orb,
  evolutionLevel,
  auraBoost,
  isDuaWindow,
  sunnahDone,
}: StaticStageCanvasProps) {
  const staticAuraRadius = 56 + evolutionLevel * 5 + auraBoost * 18 + (isDuaWindow || sunnahDone ? 10 : 0);
  const staticAuraOpacity = Math.min(0.32, 0.14 + evolutionLevel * 0.03 + auraBoost * 0.12);

  return (
    <Canvas style={{ width: w, height: h }}>
      <Rect x={0} y={0} width={w} height={h}>
        <LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[palette.top, palette.mid, palette.bottom]} />
      </Rect>
      <Rect x={0} y={0} width={w} height={h} color={season.tintHex} opacity={season.tintOpacity * 0.7} />
      {isNight ? STAR_SEEDS.map(([sx, sy, sr], idx) => <Circle key={idx} cx={w * sx} cy={h * sy} r={sr} color="rgba(255,244,215,0.52)" />) : null}
      <Circle cx={orb.x} cy={orb.y} r={staticAuraRadius} color={palette.glow} opacity={staticAuraOpacity}>
        <BlurMask blur={28} style="normal" />
      </Circle>
      <Circle cx={orb.x} cy={orb.y} r={42} color={palette.glow} opacity={0.22}>
        <BlurMask blur={24} style="normal" />
      </Circle>
      <Circle cx={orb.x} cy={orb.y} r={isNight ? 13 : 15} color={isNight ? '#F8E9B8' : '#FFF6CF'} />
      {isNight ? <Circle cx={orb.x + 5.2} cy={orb.y - 2} r={11} color={palette.top} /> : null}
      <Path path={orb.horizonLine} style="stroke" strokeWidth={1.2} color={palette.glow} opacity={0.28}>
        <BlurMask blur={3} style="normal" />
      </Path>
    </Canvas>
  );
});

interface AnimatedStageCanvasProps {
  w: number;
  h: number;
  isNight: boolean;
  palette: SkyPaletteColors;
  season: SeasonAtmosphereInfo;
  orb: OrbGeometry;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  transitiveStarsCount: number;
  rainOn: boolean;
}

const AnimatedStageCanvas = memo(function AnimatedStageCanvas({
  w,
  h,
  isNight,
  palette,
  season,
  orb,
  evolutionLevel,
  auraBoost,
  transitiveStarsCount,
  rainOn,
}: AnimatedStageCanvasProps) {
  const rawClock = useClock();
  const wSV = useSharedValue(w);
  const hSV = useSharedValue(h);
  useEffect(() => {
    wSV.value = w;
    hSV.value = h;
  }, [w, h, wSV, hSV]);

  const paletteRgba = useMemo(
    () => ({
      top: hexToRgba(palette.top),
      mid: hexToRgba(palette.mid),
      bot: hexToRgba(palette.bottom),
      glow: hexToRgba(palette.glow),
    }),
    [palette]
  );

  // Quantize to ~24 FPS to cut GPU/CPU shader redraws by 60–80% on 60Hz/120Hz screens
  const shaderTime = useDerivedValue(() => {
    'worklet';
    return Math.floor(rawClock.value / 42) * 0.042;
  });

  const skyUniforms = useDerivedValue(() => ({
    resolution: vec(wSV.value, hSV.value),
    time: shaderTime.value,
    evolution: evolutionLevel,
    aura: auraBoost,
    colTop: paletteRgba.top,
    colMid: paletteRgba.mid,
    colBot: paletteRgba.bot,
    colGlow: paletteRgba.glow,
  }));

  const rayUniforms = useDerivedValue(() => ({
    resolution: vec(wSV.value, hSV.value),
    lightPos: vec(orb.x, orb.y),
    time: shaderTime.value,
    aura: auraBoost * 0.6,
    isNight: isNight ? 1 : 0,
    rayColor: paletteRgba.glow,
    coreColor: [1, 0.96, 0.88, 1],
  }));

  const dustTex = useTexture(
    rainOn
      ? <Rect x={11} y={3} width={1.5} height={16} color="rgba(195,228,255,0.40)" />
      : (
        <Group>
          <Circle cx={12} cy={12} r={7} color="rgba(255,235,190,0.16)">
            <BlurMask blur={4} style="normal" />
          </Circle>
          <Circle cx={12} cy={12} r={1.6} color="rgba(255,248,225,0.75)" />
        </Group>
      ),
    { width: 24, height: 24 },
    [rainOn]
  );

  const dustSprites = useMemo(() => MOTE_SEEDS.map(() => Skia.XYWHRect(0, 0, 24, 24)), []);
  const moteLimit = rainOn ? MOTE_SEEDS.length : Math.min(MOTE_SEEDS.length, 4 + Math.min(8, transitiveStarsCount + evolutionLevel * 2));
  const dustTransforms = useRSXformBuffer(MOTE_SEEDS.length, (val, i) => {
    'worklet';
    if (i >= moteLimit) {
      val.set(0, 0, -50, -50);
      return;
    }
    const [xf, yf, spd, ph, sc] = MOTE_SEEDS[i];
    const t = shaderTime.value;
    const tx = (rainOn ? (xf - ((t * 0.04 * spd) % 0.14)) : (xf + Math.sin(t * spd + ph) * 0.02)) * wSV.value - 12 * sc;
    const ty = (rainOn ? ((yf + t * 0.22 * spd) % 0.85) : (yf - ((t * 0.01 * spd) % 0.12))) * hSV.value - 12 * sc;
    val.set(sc, rainOn ? sc * 0.14 : 0, tx, ty);
  });

  return (
    <Canvas style={{ width: w, height: h }}>
      {SKY_ATMOSPHERE_EFFECT ? (
        <Fill>
          <Shader source={SKY_ATMOSPHERE_EFFECT} uniforms={skyUniforms} />
        </Fill>
      ) : (
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[palette.top, palette.mid, palette.bottom]} />
        </Rect>
      )}
      <Rect x={0} y={0} width={w} height={h} color={season.tintHex} opacity={season.tintOpacity * 0.7} />
      {isNight ? STAR_SEEDS.map(([sx, sy, sr], idx) => <Circle key={idx} cx={w * sx} cy={h * sy} r={sr} color="rgba(255,244,215,0.52)" />) : null}
      <Circle cx={orb.x} cy={orb.y} r={42} color={palette.glow} opacity={0.22}>
        <BlurMask blur={24} style="normal" />
      </Circle>
      <Circle cx={orb.x} cy={orb.y} r={isNight ? 13 : 15} color={isNight ? '#F8E9B8' : '#FFF6CF'} />
      {isNight ? <Circle cx={orb.x + 5.2} cy={orb.y - 2} r={11} color={palette.top} /> : null}
      <Path path={orb.horizonLine} style="stroke" strokeWidth={1.2} color={palette.glow} opacity={0.28}>
        <BlurMask blur={3} style="normal" />
      </Path>
      {GOD_RAYS_EFFECT ? (
        <Fill>
          <Shader source={GOD_RAYS_EFFECT} uniforms={rayUniforms} />
        </Fill>
      ) : null}
      <Atlas image={dustTex} sprites={dustSprites} transforms={dustTransforms} />
    </Canvas>
  );
});

export const SkiaHeroStage = memo(function SkiaHeroStage({
  phase,
  evolutionLevel,
  auraBoost,
  transitiveStarsCount,
  latitude = 24.71,
  isDuaWindow = false,
  sunnahDone = false,
  dayProgressRatio = 0.5,
  isRaining = false,
  onSceneTap,
}: SkiaHeroStageProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const lightMode = shouldPreferLightSkia(graphicsQuality, reduceMotion);
  const [boxSize, setBoxSize] = useState({ width: winW || 390, height: winH || 800 });
  const [isFocused, setIsFocused] = useState(true);
  const [isActive, setIsActive] = useState(() => AppState.currentState !== 'background' && AppState.currentState !== 'inactive');

  const w = boxSize.width;
  const h = boxSize.height;

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );

  useEffect(() => {
    const s = AppState.addEventListener('change', (st: AppStateStatus) => setIsActive(st === 'active'));
    return () => s.remove();
  }, []);

  // Only mount useClock and heavy Skia fragment shaders in foreground + focused + high_3d mode
  const isHighQuality = graphicsQuality === 'high_3d' && !lightMode;
  const shouldAnimate = isFocused && isActive && !reduceMotion && isHighQuality;

  const isNight = phase === 'night' || phase === 'last_third_night' || phase === 'fajr_dawn';
  const palette = useMemo(() => getSkyPalette(phase, evolutionLevel), [phase, evolutionLevel]);
  const season = useMemo(() => computeSeasonAtmosphere(latitude, new Date(), phase, hijriDayOffset), [latitude, phase, hijriDayOffset]);

  const orb = useMemo<OrbGeometry>(() => {
    const t = Math.max(0.12, Math.min(0.88, 1 - dayProgressRatio));
    const horizonY = h * 0.45;
    const x = w * (0.16 + 0.68 * t);
    const arcLift = Math.sin(t * Math.PI) * (h * 0.14);
    const y = h * 0.30 - arcLift;
    const horizonLine = `M ${w * 0.08} ${horizonY} Q ${w * 0.5} ${horizonY - 10} ${w * 0.92} ${horizonY}`;
    return { x, y, horizonY, horizonLine };
  }, [w, h, dayProgressRatio]);

  const rainOn = isRaining || season.particleKind === 'rain';
  const onLayout = (e: LayoutChangeEvent) => {
    const rw = Math.round(e.nativeEvent.layout.width);
    const rh = Math.round(e.nativeEvent.layout.height);
    if (rw > 0 && rh > 0) {
      setBoxSize((p) => (Math.abs(p.width - rw) < 2 && Math.abs(p.height - rh) < 2 ? p : { width: rw, height: rh }));
    }
  };

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {shouldAnimate ? (
        <AnimatedStageCanvas
          w={w}
          h={h}
          isNight={isNight}
          palette={palette}
          season={season}
          orb={orb}
          evolutionLevel={evolutionLevel}
          auraBoost={auraBoost}
          transitiveStarsCount={transitiveStarsCount}
          rainOn={rainOn}
        />
      ) : (
        <StaticStageCanvas
          w={w}
          h={h}
          isNight={isNight}
          palette={palette}
          season={season}
          orb={orb}
          evolutionLevel={evolutionLevel}
          auraBoost={auraBoost}
          isDuaWindow={isDuaWindow}
          sunnahDone={sunnahDone}
        />
      )}
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onSceneTap('sky', `${season.seasonLabelAr} • سبحان الله وبحمده، سبحان الله العظيم`);
        }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
});