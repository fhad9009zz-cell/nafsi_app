import { BlurMask, Circle, Group, Path, RoundedRect, usePathValue } from '@shopify/react-native-skia';
import React, { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withSequence, withSpring, type SharedValue } from 'react-native-reanimated';
import type { StageActionType } from '@/components/stage/threeSceneHtml';
import type { CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

export interface SkiaStickmanProps {
  w: number; groundY: number; posture: CharacterPosture; phase: DayAtmospherePhase;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; isQuranPlaying: boolean; isDuaWindow: boolean;
  sunnahDone: boolean; isNight: boolean; shouldAnimate: boolean;
  actionTrigger: { type: StageActionType; seq: number } | null;
  shaderTime: SharedValue<number>; glowHex: string;
}

export function SkiaStickman({ w, groundY, posture, phase, evolutionLevel, isQuranPlaying, isDuaWindow, sunnahDone, isNight, shouldAnimate, actionTrigger, shaderTime, glowHex }: SkiaStickmanProps) {
  const sleepV = useSharedValue(0); const sitV = useSharedValue(0); const duaV = useSharedValue(0);
  const walkV = useSharedValue(0); const jumpY = useSharedValue(0); const cheerV = useSharedValue(0);
  const burstOp = useSharedValue(0);
  const baseX = w * 0.61; const baseY = groundY + 46;
  const xSV = useSharedValue(baseX); const ySV = useSharedValue(baseY);
  useEffect(() => { xSV.value = baseX; ySV.value = baseY; }, [baseX, baseY, xSV, ySV]);

  const mode = posture === 'sleeping' ? 'sleep'
    : isQuranPlaying || posture === 'sitting' ? 'quran'
    : isDuaWindow || actionTrigger?.type === 'Tasbeeh' || actionTrigger?.type === 'SkyGaze' ? 'dua'
    : phase === 'fajr_dawn' ? 'wake'
    : posture === 'walking' ? 'walk' : 'stand';

  useEffect(() => {
    const cfg = { damping: 14, stiffness: 105, mass: 0.9 };
    const go = (sv: SharedValue<number>, v: number) => { sv.value = shouldAnimate ? withSpring(v, cfg) : v; };
    go(sleepV, mode === 'sleep' ? 1 : 0);
    go(sitV, mode === 'quran' ? 1 : 0);
    go(duaV, mode === 'dua' || mode === 'wake' ? 1 : 0);
    go(walkV, mode === 'walk' ? 1 : 0);
  }, [duaV, mode, shouldAnimate, sitV, sleepV, walkV]);

  useEffect(() => {
    if (!actionTrigger || !shouldAnimate) return;
    cheerV.value = withSequence(withSpring(1, { damping: 8, stiffness: 185 }), withSpring(0, { damping: 12, stiffness: 110 }));
    burstOp.value = withSequence(withSpring(0.85, { damping: 10, stiffness: 200 }), withSpring(0, { damping: 14, stiffness: 90 }));
    if (actionTrigger.type === 'Jump' || actionTrigger.type === 'LanternGlow' || actionTrigger.type === 'FloraBloom') {
      jumpY.value = withSequence(withSpring(-22, { damping: 8, stiffness: 190 }), withSpring(0, { damping: 12, stiffness: 120 }));
    }
  }, [actionTrigger, burstOp, cheerV, jumpY, shouldAnimate]);

  const headX = useDerivedValue(() => { 'worklet'; return xSV.value - sleepV.value * 24 + Math.sin(shaderTime.value * 1.4) * (1 - sleepV.value) * 1.5; });
  const headY = useDerivedValue(() => { 'worklet'; return ySV.value + jumpY.value - 50 + sleepV.value * 40 + sitV.value * 16 + Math.sin(shaderTime.value * 1.8) * 1.2; });
  const burstR = useDerivedValue(() => { 'worklet'; return 18 + cheerV.value * 26; });

  const bodyPath = usePathValue((b) => {
    'worklet';
    const x = xSV.value; const y = ySV.value + jumpY.value; const t = shaderTime.value;
    const sp = sleepV.value; const st = sitV.value; const du = Math.min(1, duaV.value + cheerV.value * 0.9); const wk = walkV.value;
    const stride = wk * Math.sin(t * 3.2) * 8;
    const hx = x - sp * 24 + Math.sin(t * 1.4) * (1 - sp) * 1.5;
    const hy = y - 50 + sp * 40 + st * 16 + Math.sin(t * 1.8) * 1.2;
    const neckX = hx + sp * 6; const neckY = hy + 9 - sp * 7;
    const hipX = x + sp * 10; const hipY = y - 20 + sp * 15 + st * 12;
    b.moveTo(neckX, neckY); b.lineTo(hipX, hipY);
    const armWave = Math.sin(t * 2.1 + cheerV.value * 4) * (2.5 + cheerV.value * 5);
    const handLX = neckX - 11 * (1 - sp) - du * 8 + st * 15 + sp * 4 + stride * 0.5;
    const handLY = neckY + 14 * (1 - du) - du * 17 + st * 4 + sp * 2 + armWave;
    const handRX = neckX + 12 * (1 - sp) + du * 14 + st * 16 + sp * 12 - stride * 0.5;
    const handRY = neckY + 14 * (1 - du) - du * 19 + st * 4 + sp * 2 - armWave;
    b.moveTo(neckX, neckY + 3); b.quadTo(neckX - 6, neckY + 11, handLX, handLY);
    b.moveTo(neckX, neckY + 3); b.quadTo(neckX + 8, neckY + 11, handRX, handRY);
    const footLX = hipX - 6 - st * 10 + sp * 20 - stride; const footLY = y - sp * 3 - st * 3;
    const footRX = hipX + 6 + st * 12 + sp * 24 + stride; const footRY = y - sp * 3 - st * 3;
    b.moveTo(hipX, hipY); b.quadTo(hipX - 4 + st * 6, (hipY + footLY) * 0.5, footLX, footLY);
    b.moveTo(hipX, hipY); b.quadTo(hipX + 4 + st * 10, (hipY + footRY) * 0.5, footRX, footRY);
  });

  const silColor = isNight ? '#E8DEC8' : '#1E2D36';
  const auraOp = Math.min(0.9, 0.2 + evolutionLevel * 0.14 + (sunnahDone ? 0.12 : 0));
  return (
    <Group>
      {evolutionLevel >= 1 ? <RoundedRect x={baseX - 30} y={baseY - 1} width={60} height={5} r={2.5} color={glowHex} opacity={0.45} /> : null}
      {evolutionLevel >= 2 ? <Circle cx={headX} cy={headY} r={22 + evolutionLevel * 4} color={glowHex} opacity={auraOp * 0.35}><BlurMask blur={12} style="normal" /></Circle> : null}
      <Circle cx={headX} cy={headY} r={burstR} style="stroke" strokeWidth={2} color={glowHex} opacity={burstOp} />
      <Path path={bodyPath} style="stroke" strokeWidth={3.6} strokeCap="round" strokeJoin="round" color={silColor} />
      <Circle cx={headX} cy={headY} r={8.5} color={silColor} />
      <Circle cx={headX} cy={headY} r={10} style="stroke" strokeWidth={1.3} color={glowHex} opacity={auraOp} />
      {mode === 'quran' ? (
        <Group>
          <Path path={`M ${baseX + 12} ${baseY - 10} L ${baseX + 26} ${baseY - 16} L ${baseX + 34} ${baseY - 10} M ${baseX + 23} ${baseY - 14} L ${baseX + 23} ${baseY - 1}`} style="stroke" strokeWidth={2.2} strokeCap="round" color={glowHex} />
          <Circle cx={baseX + 23} cy={baseY - 18} r={9} color={glowHex} opacity={0.32}><BlurMask blur={6} style="normal" /></Circle>
        </Group>
      ) : null}
    </Group>
  );
}
