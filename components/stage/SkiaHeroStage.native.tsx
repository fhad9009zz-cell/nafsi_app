import { Atlas, BlurMask, Canvas, Circle, Fill, Group, LinearGradient, Path, Rect, Shader, Skia, useClock, usePathValue, useRSXformBuffer, useTexture, vec } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, useWindowDimensions, View, type AppStateStatus, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { Easing, cancelAnimation, useDerivedValue, useSharedValue, withClamp, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SkiaOasisDecor } from '@/components/stage/SkiaOasisDecor.native';
import { SkiaStickman } from '@/components/stage/SkiaStickman.native';
import { buildArchAndLandscape } from '@/components/stage/skiaIslamicGeometry';
import { GOD_RAYS_EFFECT, SKY_ATMOSPHERE_EFFECT, hexToRgba } from '@/components/stage/skiaShaders';
import { getSkyPalette } from '@/components/stage/skyPalette';
import type { CameraPresetMode, SceneInteractionTarget, StageActionType } from '@/components/stage/threeSceneHtml';
import { shouldPreferLightSkia } from '@/lib/deviceCapability';
import { computeSeasonAtmosphere } from '@/lib/seasonAtmosphere';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { CharacterGender, CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

export interface SkiaHeroStageProps {
  gender: CharacterGender; phase: DayAtmospherePhase; posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number; transitiveStarsCount: number;
  cameraPreset: CameraPresetMode; actionTrigger: { type: StageActionType; seq: number } | null;
  latitude?: number; isQuranPlaying?: boolean; isDuaWindow?: boolean; sunnahDone?: boolean;
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}
const MOTE_SEEDS = Array.from({ length: 24 }, (_, i) => [((i * 37) % 94 + 3) / 100, ((i * 53) % 72 + 5) / 100, 0.35 + (i % 5) * 0.14, i * 0.7, 0.4 + (i % 3) * 0.2]);

export const SkiaHeroStage = memo(function SkiaHeroStage({
  phase, posture, evolutionLevel, auraBoost, transitiveStarsCount, actionTrigger,
  latitude = 24.71, isQuranPlaying = false, isDuaWindow = false, sunnahDone = false, onSceneTap,
}: SkiaHeroStageProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const lightMode = shouldPreferLightSkia(useAppPrefsStore((s) => s.graphicsQuality), reduceMotion);
  const [boxSize, setBoxSize] = useState({ width: winW || 390, height: winH || 800 });
  const [isFocused, setIsFocused] = useState(true); const [isActive, setIsActive] = useState(true);
  const [tapReact, setTapReact] = useState<{ type: StageActionType; seq: number } | null>(null);
  const activeTrigger = tapReact && (!actionTrigger || tapReact.seq >= actionTrigger.seq) ? tapReact : actionTrigger;
  const rawClock = useClock(); const animOn = useSharedValue(1); const frozenSec = useSharedValue(0);
  const sway = useSharedValue(0); const lanternRad = useSharedValue(0);
  const w = boxSize.width; const h = boxSize.height; const groundY = h * 0.49;
  const wSV = useSharedValue(w); const hSV = useSharedValue(h); const gSV = useSharedValue(groundY);
  useEffect(() => { wSV.value = w; hSV.value = h; gSV.value = groundY; }, [w, h, groundY, wSV, hSV, gSV]);
  useFocusEffect(useCallback(() => { setIsFocused(true); return () => setIsFocused(false); }, []));
  useEffect(() => { const s = AppState.addEventListener('change', (st: AppStateStatus) => setIsActive(st === 'active')); return () => s.remove(); }, []);

  const shouldAnimate = isFocused && isActive && !reduceMotion && !lightMode;
  useEffect(() => {
    animOn.value = shouldAnimate ? 1 : 0;
    if (!shouldAnimate) frozenSec.value = rawClock.value / 1000;
    if (shouldAnimate) {
      sway.value = withRepeat(withSequence(withTiming(5, { duration: 3400, easing: Easing.inOut(Easing.sin) }), withTiming(-5, { duration: 3400, easing: Easing.inOut(Easing.sin) })), -1, false);
      lanternRad.value = withClamp({ min: -0.11, max: 0.11 }, withRepeat(withSequence(withSpring(0.065, { mass: 1.4, stiffness: 40, damping: 4.5 }), withSpring(-0.065, { mass: 1.4, stiffness: 40, damping: 4.5 })), -1, true));
    } else { cancelAnimation(sway); cancelAnimation(lanternRad); }
    return () => { cancelAnimation(sway); cancelAnimation(lanternRad); };
  }, [animOn, frozenSec, lanternRad, rawClock, shouldAnimate, sway]);

  const isNight = phase === 'night' || phase === 'last_third_night' || phase === 'fajr_dawn';
  const palette = useMemo(() => getSkyPalette(phase, evolutionLevel), [phase, evolutionLevel]);
  const season = useMemo(() => computeSeasonAtmosphere(latitude, new Date(), phase), [latitude, phase]);
  const paletteRgba = useMemo(() => ({ top: hexToRgba(palette.top), mid: hexToRgba(palette.mid), bot: hexToRgba(palette.bottom), glow: hexToRgba(palette.glow) }), [palette]);
  const geo = useMemo(() => buildArchAndLandscape(w, h, groundY), [groundY, h, w]);
  const shaderTime = useDerivedValue(() => { 'worklet'; return animOn.value ? rawClock.value / 1000 : frozenSec.value; });
  const skyUniforms = useDerivedValue(() => ({ resolution: vec(wSV.value, hSV.value), time: shaderTime.value, evolution: evolutionLevel, aura: auraBoost, colTop: paletteRgba.top, colMid: paletteRgba.mid, colBot: paletteRgba.bot, colGlow: paletteRgba.glow }));
  const rayUniforms = useDerivedValue(() => {
    'worklet';
    const len = gSV.value - 84; const lx = wSV.value * 0.24 - Math.sin(lanternRad.value) * len; const ly = Math.cos(lanternRad.value) * len;
    return { resolution: vec(wSV.value, hSV.value), lightPos: vec(lx, ly), time: shaderTime.value, aura: auraBoost, isNight: isNight ? 1 : 0, rayColor: paletteRgba.glow, coreColor: [1, 0.96, 0.82, 1] };
  });
  const foliageTx = useDerivedValue(() => [{ translateX: sway.value * 0.7 }]);
  const lanternTransform = useDerivedValue(() => [{ perspective: 520 }, { rotateZ: lanternRad.value }, { rotateY: lanternRad.value * 1.4 }]);
  const flamePath = usePathValue((b) => {
    'worklet';
    const t = shaderTime.value; const fx = wSV.value * 0.24; const fy = gSV.value - 84;
    const tilt = Math.sin(t * 5.2) * 1.4; const fh = 9 + Math.sin(t * 7.1) * 1.4;
    b.moveTo(fx, fy + 4); b.quadTo(fx - 4, fy - 1, fx + tilt, fy - fh); b.quadTo(fx + 4, fy - 1, fx, fy + 4); b.close();
  });
  const waterGlintPath = usePathValue((b) => {
    'worklet';
    const t = shaderTime.value; const wx = wSV.value * 0.24; const gy = gSV.value;
    for (let i = 0; i < 4; i++) {
      const y = gy + 32 + i * 38; const dx = Math.sin(t * 1.8 + i) * 6;
      b.moveTo(wx - 12 + dx, y); b.lineTo(wx + 12 + dx, y);
    }
  });
  const isRain = season.particleKind === 'rain';
  const dustTex = useTexture(isRain ? <Rect x={11} y={2} width={1.8} height={18} color="rgba(195,225,255,0.45)" /> : <Group><Circle cx={12} cy={12} r={8.5} color={season.particleKind === 'petals' ? 'rgba(232,200,130,0.34)' : 'rgba(255,240,195,0.28)'}><BlurMask blur={4} style="normal" /></Circle><Circle cx={12} cy={12} r={2.4} color="#FFF8DF" /></Group>, { width: 24, height: 24 }, [isRain, season.particleKind]);
  const dustSprites = useMemo(() => MOTE_SEEDS.map(() => Skia.XYWHRect(0, 0, 24, 24)), []);
  const moteLimit = Math.min(MOTE_SEEDS.length, 12 + Math.min(12, transitiveStarsCount + evolutionLevel * 2));
  const dustTransforms = useRSXformBuffer(MOTE_SEEDS.length, (val, i) => {
    'worklet';
    if (i >= moteLimit) { val.set(0, 0, -50, -50); return; }
    const [xf, yf, spd, ph, sc] = MOTE_SEEDS[i]; const t = shaderTime.value;
    const tx = (isRain ? (xf - ((t * 0.04 * spd) % 0.18)) : (xf + Math.sin(t * spd + ph) * 0.025)) * wSV.value - 12 * sc;
    const ty = (isRain ? ((yf + t * 0.22 * spd) % 0.85) : (yf - ((t * 0.014 * spd) % 0.14))) * hSV.value - 12 * sc;
    val.set(sc, isRain ? sc * 0.18 : 0, tx, ty);
  });
  const onLayout = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (width > 0 && height > 0) setBoxSize({ width, height }); };

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      <Canvas style={{ width: w, height: h }}>
        {!lightMode && SKY_ATMOSPHERE_EFFECT ? <Fill><Shader source={SKY_ATMOSPHERE_EFFECT} uniforms={skyUniforms} /></Fill>
          : <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[palette.top, palette.mid, palette.bottom]} /></Rect>}
        <Rect x={0} y={0} width={w} height={h} color={season.tintHex} opacity={season.tintOpacity} />
        <Circle cx={w * 0.80} cy={h * 0.25} r={16} color={isNight ? '#F7E4A6' : '#FFF2BA'} />
        {isNight ? <Circle cx={w * 0.80 + 6} cy={h * 0.25 - 2.5} r={13.5} color={palette.top} /> : null}
        {geo.ridgeFar && <Path path={geo.ridgeFar}><LinearGradient start={vec(0, groundY - 84)} end={vec(0, h)} colors={[isNight ? '#1D2F42' : '#85A3B2', isNight ? '#0D1722' : '#4C6B78']} /></Path>}
        {geo.ridgeMid && <Path path={geo.ridgeMid}><LinearGradient start={vec(0, groundY - 42)} end={vec(0, h)} colors={[evolutionLevel === 0 ? (isNight ? '#21303A' : '#8B8373') : (isNight ? '#1C3F38' : '#5F9473'), isNight ? '#0C161D' : '#3C5B4D']} /></Path>}
        {geo.hillFront && <Path path={geo.hillFront}><LinearGradient start={vec(0, groundY - 10)} end={vec(0, h)} colors={[evolutionLevel === 0 ? (isNight ? '#152220' : '#6F6858') : (isNight ? '#123128' : '#3D7856'), isNight ? '#081214' : '#214034']} /></Path>}
        {geo.stream && <Path path={geo.stream} style="stroke" strokeWidth={5} color={isNight ? 'rgba(92,134,116,0.35)' : 'rgba(218,198,150,0.45)'} />}
        {geo.stream && <Path path={geo.stream}><LinearGradient start={vec(w * 0.22, groundY)} end={vec(w * 0.14, h)} colors={[isNight ? '#4B97B8' : '#87CEDD', isNight ? '#113347' : '#26657D']} /></Path>}
        <Path path={waterGlintPath} style="stroke" strokeWidth={2} strokeCap="round" color={palette.glow} opacity={0.45} />
        <Group transform={foliageTx}><SkiaOasisDecor w={w} h={h} groundY={groundY} isNight={isNight} evolutionLevel={evolutionLevel} auraBoost={auraBoost} glowHex={palette.glow} /></Group>
        <SkiaStickman w={w} groundY={groundY} posture={posture} phase={phase} evolutionLevel={evolutionLevel} isQuranPlaying={isQuranPlaying} isDuaWindow={isDuaWindow} sunnahDone={sunnahDone} isNight={isNight} shouldAnimate={shouldAnimate} actionTrigger={activeTrigger} shaderTime={shaderTime} glowHex={palette.glow} />
        {geo.spandrelFrame && <Path path={geo.spandrelFrame} fillType="evenOdd" color={isNight ? 'rgba(9,14,22,0.72)' : 'rgba(28,36,44,0.42)'} />}
        {geo.mashrabiya && <Path path={geo.mashrabiya} style="stroke" strokeWidth={1.35} color={isNight ? 'rgba(200,164,93,0.28)' : 'rgba(248,227,163,0.34)'} />}
        {geo.archHighlight && <Path path={geo.archHighlight} style="stroke" strokeWidth={2.2} color={palette.glow} opacity={0.65} />}
        <Group origin={vec(w * 0.24, 0)} transform={lanternTransform}>
          <Path path={`M ${w * 0.24} 0 L ${w * 0.24} ${groundY - 110}`} style="stroke" strokeWidth={2} color="#C8A45D" />
          {geo.lanternCage && <Path path={geo.lanternCage} color="rgba(248,227,163,0.32)" />}
          {geo.lanternCage && <Path path={geo.lanternCage} style="stroke" strokeWidth={2.2} color="#D8B468" />}
          {geo.lanternRibs && <Path path={geo.lanternRibs} style="stroke" strokeWidth={1.3} color="#A67E35" />}
          <Path path={flamePath} color="#FFF6CC" />
        </Group>
        {!lightMode && GOD_RAYS_EFFECT ? <Fill><Shader source={GOD_RAYS_EFFECT} uniforms={rayUniforms} /></Fill> : null}
        {!lightMode ? <Atlas image={dustTex} sprites={dustSprites} transforms={dustTransforms} /> : null}
      </Canvas>
      <Pressable onPress={(e: GestureResponderEvent) => {
        const { locationX, locationY } = e.nativeEvent;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        const nextSeq = (activeTrigger?.seq ?? 0) + 1;
        if (locationX < w * 0.38 && locationY < groundY) {
          setTapReact({ type: 'LanternGlow', seq: nextSeq });
          if (shouldAnimate) lanternRad.value = withClamp({ min: -0.14, max: 0.14 }, withSequence(withSpring(0.12, { mass: 1, stiffness: 85, damping: 4 }), withRepeat(withSequence(withSpring(-0.065, { mass: 1.4, stiffness: 40, damping: 4.5 }), withSpring(0.065, { mass: 1.4, stiffness: 40, damping: 4.5 })), -1, true)));
          onSceneTap('lantern', 'بارك الله فيك • اللهم اجعل في قلبي نوراً وفي بصري نوراً');
        } else if (locationX < w * 0.42 && locationY >= groundY) {
          setTapReact({ type: 'WaterRipple', seq: nextSeq });
          onSceneTap('water', 'ألا بذكر الله تطمئن القلوب — سبحان الله وبحمده');
        } else if (locationY >= groundY * 0.65 && locationX >= w * 0.42) {
          setTapReact({ type: 'Jump', seq: nextSeq });
          onSceneTap('hero', `${season.seasonLabelAr} • بارك الله فيك وثبّتك على طاعته`);
        } else {
          setTapReact({ type: 'SkyGaze', seq: nextSeq });
          onSceneTap('sky', `${season.seasonLabelAr} • سبحان الله وبحمده، سبحان الله العظيم`);
        }
      }} style={StyleSheet.absoluteFill} />
    </View>
  );
});
