import React from 'react';
import { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { TasbihVisualSceneId } from '@/types/phase4';

interface ExtraProps { sceneId: TasbihVisualSceneId; progress: number; w: number; h: number; }
const DROPS = [0.16, 0.28, 0.42, 0.56, 0.7, 0.84];
const STARS = [[0.14, 0.16], [0.28, 0.24], [0.44, 0.14], [0.64, 0.2], [0.8, 0.15], [0.88, 0.28]];

export function CosmicDhikrExtraSvg({ sceneId, progress: p, w, h }: ExtraProps) {
  if (sceneId === 'rain_bloom') {
    return (
      <G>
        <Defs>
          <LinearGradient id="rainSkyG" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={p > 0.5 ? '#1B495E' : '#2C3540'} />
            <Stop offset="100%" stopColor={p > 0.5 ? '#84B7C2' : '#737D87'} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={h} fill="url(#rainSkyG)" />
        <Ellipse cx={w * 0.34} cy={h * 0.24} rx={w * 0.22} ry={18} fill="#46586B" opacity={0.85} />
        <Ellipse cx={w * 0.64} cy={h * 0.26} rx={w * 0.2} ry={16} fill="#56697D" opacity={0.85} />
        {DROPS.map((xp, i) => (
          <Line key={i} x1={w * xp} y1={h * (0.34 + ((i % 2) * 0.08)) + p * 28} x2={w * xp - 4} y2={h * (0.43 + ((i % 2) * 0.08)) + p * 28} stroke="#D5F1FA" strokeWidth={2} strokeLinecap="round" opacity={0.35 + p * 0.55} />
        ))}
        <Path d={`M 0 ${h * 0.68} Q ${w * 0.5} ${h * 0.6}, ${w} ${h * 0.68} L ${w} ${h} L 0 ${h} Z`} fill={p > 0.35 ? '#3D7E57' : '#8A7053'} />
        {DROPS.map((xp, i) => {
          const g = Math.max(0, Math.min(1, (p - i * 0.1) / 0.35));
          return g > 0.05 ? <G key={i}><Line x1={w * xp} y1={h * 0.84} x2={w * xp} y2={h * 0.84 - 28 * g} stroke="#72C488" strokeWidth={3} /><Circle cx={w * xp} cy={h * 0.84 - 30 * g} r={5 * g} fill="#9EE6AC" /></G> : null;
        })}
      </G>
    );
  }
  if (sceneId === 'salawat_lanterns') {
    const rRing = Math.min(w, h) * 0.33;
    return (
      <G>
        <Rect x={0} y={0} width={w} height={h} fill="#0D1624" />
        <Circle cx={w * 0.5} cy={h * 0.5} r={22 + p * 44} fill="#F5D076" opacity={0.14 + p * 0.28} />
        <Circle cx={w * 0.5} cy={h * 0.5} r={14} fill="#F5D076" stroke="#FFF2C6" strokeWidth={2} />
        {Array.from({ length: 10 }, (_, i) => {
          const ang = (i * Math.PI * 2) / 10 - Math.PI / 2;
          const on = p >= (i + 1) / 10 - 0.05;
          const cx = w * 0.5 + Math.cos(ang) * rRing;
          const cy = h * 0.5 + Math.sin(ang) * rRing;
          return <G key={i}><Line x1={w * 0.5} y1={h * 0.5} x2={cx} y2={cy} stroke="#F5D076" strokeWidth={1} opacity={on ? 0.45 : 0.12} /><Circle cx={cx} cy={cy} r={on ? 8.5 : 5} fill={on ? '#FBE399' : '#314155'} opacity={on ? 0.95 : 0.45} /></G>;
        })}
      </G>
    );
  }
  if (sceneId === 'dawn_horizon') {
    return (
      <G>
        <Defs><LinearGradient id="dawnSkyG" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="#101B38" /><Stop offset="100%" stopColor={p > 0.4 ? '#E5A375' : '#31426E'} /></LinearGradient></Defs>
        <Rect x={0} y={0} width={w} height={h} fill="url(#dawnSkyG)" />
        <Ellipse cx={w * 0.5} cy={h * 0.64} rx={w * (0.25 + p * 0.3)} ry={18 + p * 18} fill="#FFE2A3" opacity={0.2 + p * 0.65} />
        <Path d={`M 0 ${h * 0.78} L ${w * 0.25} ${h * 0.58} L ${w * 0.52} ${h * 0.72} L ${w * 0.78} ${h * 0.54} L ${w} ${h * 0.74} L ${w} ${h} L 0 ${h} Z`} fill="#1B2233" />
      </G>
    );
  }
  if (sceneId === 'dusk_sanctuary') {
    return (
      <G>
        <Defs><LinearGradient id="duskSkyG" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="#1F1836" /><Stop offset="100%" stopColor="#5D4273" /></LinearGradient></Defs>
        <Rect x={0} y={0} width={w} height={h} fill="url(#duskSkyG)" />
        <Circle cx={w * 0.5} cy={h * 0.56} r={24 + p * 36} fill="#F9CF85" opacity={0.22 + p * 0.48} />
        <Path d={`M 0 ${h * 0.48} L ${w * 0.28} ${h * 0.48} Q ${w * 0.5} ${h * 0.16} ${w * 0.72} ${h * 0.48} L ${w} ${h * 0.48} L ${w} 0 L 0 0 Z`} fill="#272136" />
        <Rect x={0} y={h * 0.48} width={w * 0.28} height={h * 0.52} fill="#272136" />
        <Rect x={w * 0.72} y={h * 0.48} width={w * 0.28} height={h * 0.52} fill="#272136" />
        <Circle cx={w * 0.5} cy={h * 0.54} r={9} fill="#FFE4A1" />
      </G>
    );
  }
  if (sceneId === 'still_lake') {
    return (
      <G>
        <Defs><LinearGradient id="lakeSkyG" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="#080F1E" /><Stop offset="100%" stopColor="#172A47" /></LinearGradient></Defs>
        <Rect x={0} y={0} width={w} height={h} fill="url(#lakeSkyG)" />
        {STARS.map(([xp, yp], i) => <Circle key={i} cx={w * xp} cy={h * yp} r={1.8 + (i % 2)} fill="#E6EEF9" opacity={0.45 + p * 0.5} />)}
        <Circle cx={w * 0.76} cy={h * 0.24} r={13} fill="#F7E4A6" />
        <Circle cx={w * 0.79} cy={h * 0.22} r={11.5} fill="#0D192E" />
        <Rect x={0} y={h * 0.58} width={w} height={h * 0.42} fill="#0B182C" />
        <Line x1={w * 0.22} y1={h * 0.72} x2={w * 0.78} y2={h * 0.72} stroke="#8FB2D9" strokeWidth={1.5} opacity={0.35 + p * 0.45} />
        <Line x1={w * 0.34} y1={h * 0.82} x2={w * 0.66} y2={h * 0.82} stroke="#F7E4A6" strokeWidth={1.5} opacity={0.3 + p * 0.5} />
      </G>
    );
  }
  if (sceneId === 'card_scale') {
    const tilt = p * 15;
    return (
      <G>
        <Rect x={0} y={0} width={w} height={h} fill="#141C25" />
        <Rect x={w * 0.36} y={h * 0.82} width={w * 0.28} height={10} rx={5} fill="#9C7834" />
        <Path d={`M ${w * 0.486} ${h * 0.82} L ${w * 0.493} ${h * 0.24} L ${w * 0.507} ${h * 0.24} L ${w * 0.514} ${h * 0.82} Z`} fill="#E4BE6A" />
        <Path d={`M ${w * 0.22} ${h * 0.28 - tilt} Q ${w * 0.5} ${h * 0.2} ${w * 0.78} ${h * 0.28 + tilt}`} stroke="#F5D786" strokeWidth={5} fill="none" />
        <Path d={`M ${w * 0.15} ${h * 0.54 - tilt} Q ${w * 0.22} ${h * 0.64 - tilt} ${w * 0.29} ${h * 0.54 - tilt} Z`} fill="#7A8694" />
        <Rect x={w * 0.17} y={h * 0.44 - tilt} width={w * 0.1} height={14} rx={3} fill="#C2B59B" />
        <Circle cx={w * 0.78} cy={h * 0.5 + tilt} r={12 + p * 16} fill="#FBE295" opacity={0.28 + p * 0.55} />
        <Path d={`M ${w * 0.7} ${h * 0.54 + tilt} Q ${w * 0.78} ${h * 0.65 + tilt} ${w * 0.86} ${h * 0.54 + tilt} Z`} fill="#D4AA52" />
        <Rect x={w * 0.73} y={h * 0.45 + tilt} width={w * 0.1} height={14} rx={3} fill="#FFF3C6" stroke="#E5BD67" strokeWidth={1.5} />
      </G>
    );
  }
  return null;
}
