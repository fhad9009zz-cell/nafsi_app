import { BlurMask, Circle, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import type { TasbihVisualSceneId } from '@/types/phase4';

interface ExtraProps { sceneId: TasbihVisualSceneId; progress: number; w: number; h: number; }
const DROPS = [0.16, 0.28, 0.42, 0.56, 0.7, 0.84];
const STARS = [[0.14, 0.16], [0.28, 0.24], [0.44, 0.14], [0.64, 0.2], [0.8, 0.15], [0.88, 0.28]];

export function CosmicDhikrExtraNative({ sceneId, progress: p, w, h }: ExtraProps) {
  const tilt = p * 15;
  const paths = useMemo(() => ({
    rainHill: Skia.Path.MakeFromSVGString(`M 0 ${h * 0.68} Q ${w * 0.5} ${h * 0.6} ${w} ${h * 0.68} L ${w} ${h} L 0 ${h} Z`),
    mountain: Skia.Path.MakeFromSVGString(`M 0 ${h * 0.78} L ${w * 0.25} ${h * 0.58} L ${w * 0.52} ${h * 0.72} L ${w * 0.78} ${h * 0.54} L ${w} ${h * 0.74} L ${w} ${h} L 0 ${h} Z`),
    archTop: Skia.Path.MakeFromSVGString(`M 0 ${h * 0.48} L ${w * 0.28} ${h * 0.48} Q ${w * 0.5} ${h * 0.16} ${w * 0.72} ${h * 0.48} L ${w} ${h * 0.48} L ${w} 0 L 0 0 Z`),
    pillar: Skia.Path.MakeFromSVGString(`M ${w * 0.486} ${h * 0.82} L ${w * 0.493} ${h * 0.24} L ${w * 0.507} ${h * 0.24} L ${w * 0.514} ${h * 0.82} Z`),
    beam: Skia.Path.MakeFromSVGString(`M ${w * 0.22} ${h * 0.28 - tilt} Q ${w * 0.5} ${h * 0.2} ${w * 0.78} ${h * 0.28 + tilt}`),
    lPan: Skia.Path.MakeFromSVGString(`M ${w * 0.15} ${h * 0.54 - tilt} Q ${w * 0.22} ${h * 0.64 - tilt} ${w * 0.29} ${h * 0.54 - tilt} Z`),
    rPan: Skia.Path.MakeFromSVGString(`M ${w * 0.7} ${h * 0.54 + tilt} Q ${w * 0.78} ${h * 0.65 + tilt} ${w * 0.86} ${h * 0.54 + tilt} Z`),
  }), [h, tilt, w]);

  if (sceneId === 'rain_bloom') {
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[p > 0.5 ? '#1B495E' : '#2C3540', p > 0.5 ? '#84B7C2' : '#737D87']} /></Rect>
        <Circle cx={w * 0.35} cy={h * 0.24} r={22} color="#46586B" opacity={0.85} />
        <Circle cx={w * 0.65} cy={h * 0.25} r={20} color="#56697D" opacity={0.85} />
        {DROPS.map((xp, i) => <RoundedRect key={i} x={w * xp} y={h * (0.34 + (i % 2) * 0.08) + p * 26} width={2.5} height={13} r={1.2} color="#D5F1FA" opacity={0.35 + p * 0.55} />)}
        {paths.rainHill && <Path path={paths.rainHill} color={p > 0.35 ? '#3D7E57' : '#8A7053'} />}
        {DROPS.map((xp, i) => {
          const g = Math.max(0, Math.min(1, (p - i * 0.1) / 0.35));
          return g > 0.05 ? <Group key={i}><RoundedRect x={w * xp - 1.5} y={h * 0.84 - 28 * g} width={3} height={28 * g} r={1.5} color="#72C488" /><Circle cx={w * xp} cy={h * 0.84 - 30 * g} r={5.5 * g} color="#9EE6AC" /></Group> : null;
        })}
      </Group>
    );
  }
  if (sceneId === 'salawat_lanterns') {
    const rRing = Math.min(w, h) * 0.33;
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h} color="#0D1624" />
        <Circle cx={w * 0.5} cy={h * 0.5} r={24 + p * 46} color="#F5D076" opacity={0.16 + p * 0.32}><BlurMask blur={14} style="normal" /></Circle>
        <Circle cx={w * 0.5} cy={h * 0.5} r={14} color="#F5D076" />
        {Array.from({ length: 10 }, (_, i) => {
          const ang = (i * Math.PI * 2) / 10 - Math.PI / 2;
          const on = p >= (i + 1) / 10 - 0.05;
          return <Circle key={i} cx={w * 0.5 + Math.cos(ang) * rRing} cy={h * 0.5 + Math.sin(ang) * rRing} r={on ? 8.5 : 5} color={on ? '#FBE399' : '#314155'} opacity={on ? 0.95 : 0.45} />;
        })}
      </Group>
    );
  }
  if (sceneId === 'dawn_horizon') {
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={['#101B38', p > 0.4 ? '#E5A375' : '#31426E']} /></Rect>
        <Circle cx={w * 0.5} cy={h * 0.64} r={34 + p * 38} color="#FFE2A3" opacity={0.22 + p * 0.58}><BlurMask blur={16} style="normal" /></Circle>
        {paths.mountain && <Path path={paths.mountain} color="#1B2233" />}
      </Group>
    );
  }
  if (sceneId === 'dusk_sanctuary') {
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={['#1F1836', '#5D4273']} /></Rect>
        <Circle cx={w * 0.5} cy={h * 0.56} r={26 + p * 36} color="#F9CF85" opacity={0.24 + p * 0.48}><BlurMask blur={14} style="normal" /></Circle>
        {paths.archTop && <Path path={paths.archTop} color="#272136" />}
        <Rect x={0} y={h * 0.48} width={w * 0.28} height={h * 0.52} color="#272136" />
        <Rect x={w * 0.72} y={h * 0.48} width={w * 0.28} height={h * 0.52} color="#272136" />
        <Circle cx={w * 0.5} cy={h * 0.54} r={9} color="#FFE4A1" />
      </Group>
    );
  }
  if (sceneId === 'still_lake') {
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h}><LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={['#080F1E', '#172A47']} /></Rect>
        {STARS.map(([xp, yp], i) => <Circle key={i} cx={w * xp} cy={h * yp} r={1.8 + (i % 2)} color="#E6EEF9" opacity={0.45 + p * 0.5} />)}
        <Circle cx={w * 0.76} cy={h * 0.24} r={13} color="#F7E4A6" />
        <Circle cx={w * 0.79} cy={h * 0.22} r={11.5} color="#0D192E" />
        <Rect x={0} y={h * 0.58} width={w} height={h * 0.42} color="#0B182C" />
        <RoundedRect x={w * 0.22} y={h * 0.71} width={w * 0.56} height={2} r={1} color="#8FB2D9" opacity={0.35 + p * 0.45} />
        <RoundedRect x={w * 0.34} y={h * 0.81} width={w * 0.32} height={2} r={1} color="#F7E4A6" opacity={0.3 + p * 0.5} />
      </Group>
    );
  }
  if (sceneId === 'card_scale') {
    return (
      <Group>
        <Rect x={0} y={0} width={w} height={h} color="#141C25" />
        <RoundedRect x={w * 0.36} y={h * 0.82} width={w * 0.28} height={10} r={5} color="#9C7834" />
        {paths.pillar && <Path path={paths.pillar} color="#E4BE6A" />}
        {paths.beam && <Path path={paths.beam} style="stroke" strokeWidth={5} strokeCap="round" color="#F5D786" />}
        {paths.lPan && <Path path={paths.lPan} color="#7A8694" />}
        <RoundedRect x={w * 0.17} y={h * 0.44 - tilt} width={w * 0.1} height={14} r={3} color="#C2B59B" />
        <Circle cx={w * 0.78} cy={h * 0.5 + tilt} r={12 + p * 16} color="#FBE295" opacity={0.32 + p * 0.55}><BlurMask blur={8} style="normal" /></Circle>
        {paths.rPan && <Path path={paths.rPan} color="#D4AA52" />}
        <RoundedRect x={w * 0.73} y={h * 0.45 + tilt} width={w * 0.1} height={14} r={3} color="#FFF3C6" />
      </Group>
    );
  }
  return null;
}
