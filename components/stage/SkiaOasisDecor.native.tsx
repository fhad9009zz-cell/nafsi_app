import { BlurMask, Circle, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';

interface OasisDecorProps { w: number; h: number; groundY: number; isNight: boolean; evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number; glowHex: string; }

function makePalmPath(x: number, base: number, hTree: number, lean: number) {
  const tx = x + lean; const ty = base - hTree;
  const trunk = Skia.Path.MakeFromSVGString(`M ${x - 4.5} ${base} Q ${x + lean * 0.45} ${base - hTree * 0.55} ${tx - 1.8} ${ty} L ${tx + 1.8} ${ty} Q ${x + lean * 0.45 + 3} ${base - hTree * 0.55} ${x + 4.5} ${base} Z`);
  const f = [
    `M ${tx} ${ty} Q ${tx - hTree * 0.28} ${ty - 24} ${tx - hTree * 0.5} ${ty + 6} Q ${tx - hTree * 0.26} ${ty - 10} ${tx} ${ty + 2}`,
    `M ${tx} ${ty} Q ${tx - hTree * 0.34} ${ty - 6} ${tx - hTree * 0.42} ${ty + 24} Q ${tx - hTree * 0.22} ${ty + 6} ${tx} ${ty + 3}`,
    `M ${tx} ${ty} Q ${tx - hTree * 0.16} ${ty - 32} ${tx - hTree * 0.22} ${ty - 42} Q ${tx - 8} ${ty - 20} ${tx} ${ty + 1}`,
    `M ${tx} ${ty} Q ${tx + hTree * 0.04} ${ty - 36} ${tx + hTree * 0.14} ${ty - 44} Q ${tx + 4} ${ty - 22} ${tx} ${ty + 1}`,
    `M ${tx} ${ty} Q ${tx + hTree * 0.28} ${ty - 24} ${tx + hTree * 0.48} ${ty + 4} Q ${tx + hTree * 0.24} ${ty - 10} ${tx} ${ty + 2}`,
    `M ${tx} ${ty} Q ${tx + hTree * 0.34} ${ty - 5} ${tx + hTree * 0.42} ${ty + 22} Q ${tx + hTree * 0.22} ${ty + 6} ${tx} ${ty + 3} Z`,
  ].join(' ');
  return { trunk, fronds: Skia.Path.MakeFromSVGString(f) };
}

export function SkiaOasisDecor({ w, groundY, isNight, evolutionLevel, auraBoost, glowHex }: OasisDecorProps) {
  const paths = useMemo(() => {
    const mx = w * 0.64; const my = groundY + 4;
    const dome = Skia.Path.MakeFromSVGString(`M ${mx - 38} ${my} L ${mx - 38} ${my - 26} Q ${mx} ${my - 70} ${mx + 38} ${my - 26} L ${mx + 38} ${my} Z`);
    const sideArchL = Skia.Path.MakeFromSVGString(`M ${mx - 68} ${my} L ${mx - 68} ${my - 18} Q ${mx - 53} ${my - 32} ${mx - 38} ${my - 18} L ${mx - 38} ${my} Z`);
    const sideArchR = Skia.Path.MakeFromSVGString(`M ${mx + 38} ${my} L ${mx + 38} ${my - 18} Q ${mx + 53} ${my - 32} ${mx + 68} ${my - 18} L ${mx + 68} ${my} Z`);
    const minaret = Skia.Path.MakeFromSVGString(`M ${mx - 54} ${my - 20} L ${mx - 51} ${my - 92} L ${mx - 46} ${my - 106} L ${mx - 41} ${my - 92} L ${mx - 38} ${my - 20} Z`);
    const mihrabGlow = Skia.Path.MakeFromSVGString(`M ${mx - 9} ${my - 3} L ${mx - 9} ${my - 22} Q ${mx} ${my - 33} ${mx + 9} ${my - 22} L ${mx + 9} ${my - 3} Z`);
    const reeds = Skia.Path.MakeFromSVGString(`M ${w * 0.08} ${groundY + 34} Q ${w * 0.06} ${groundY + 14} ${w * 0.03} ${groundY + 10} M ${w * 0.09} ${groundY + 34} Q ${w * 0.11} ${groundY + 10} ${w * 0.13} ${groundY + 6} M ${w * 0.90} ${groundY + 26} Q ${w * 0.88} ${groundY + 8} ${w * 0.85} ${groundY + 4} M ${w * 0.92} ${groundY + 26} Q ${w * 0.94} ${groundY + 10} ${w * 0.96} ${groundY + 6}`);
    return { dome, sideArchL, sideArchR, minaret, mihrabGlow, reeds, palmR: makePalmPath(w * 0.88, groundY + 14, 92 + evolutionLevel * 6, -12), palmL: makePalmPath(w * 0.12, groundY + 12, 68 + evolutionLevel * 5, 9), palmMid: makePalmPath(w * 0.78, groundY + 20, 52 + evolutionLevel * 4, -6) };
  }, [evolutionLevel, groundY, w]);
  const silColor = isNight ? '#0F1A26' : '#263D47';
  const trunkCol = isNight ? '#3D2B1F' : '#65462E';
  const leafCol = evolutionLevel === 0 ? (isNight ? '#1E3C34' : '#4C7A60') : (isNight ? '#225948' : '#357D57');
  const winAlpha = Math.min(0.95, 0.3 + evolutionLevel * 0.16 + auraBoost * 0.18);
  const lanterns = [w * 0.48, w * 0.60, w * 0.72, w * 0.82];
  return (
    <Group>
      {paths.minaret && <Path path={paths.minaret} color={silColor} />}
      {paths.sideArchL && <Path path={paths.sideArchL} color={silColor} />}
      {paths.sideArchR && <Path path={paths.sideArchR} color={silColor} />}
      {paths.dome && <Path path={paths.dome} color={silColor} />}
      {paths.mihrabGlow && <Path path={paths.mihrabGlow} color={glowHex} opacity={winAlpha} />}
      {[-22, 22].map((dx) => <RoundedRect key={dx} x={w * 0.64 + dx - 3.5} y={groundY - 20} width={7} height={13} r={3.5} color={glowHex} opacity={evolutionLevel >= 1 ? winAlpha : 0.2} />)}
      {[paths.palmL, paths.palmR, evolutionLevel >= 1 ? paths.palmMid : null].map((p, i) => p ? <Group key={i}>{p.trunk && <Path path={p.trunk} color={trunkCol} />}{p.fronds && <Path path={p.fronds} color={leafCol} />}</Group> : null)}
      {paths.reeds && <Path path={paths.reeds} style="stroke" strokeWidth={2.2} strokeCap="round" color={leafCol} />}
      {lanterns.slice(0, 1 + evolutionLevel).map((lx, idx) => (
        <Group key={idx}><Rect x={lx - 1.2} y={groundY - 12} width={2.4} height={14} color={trunkCol} /><Circle cx={lx} cy={groundY - 15} r={12 + auraBoost * 6} color={glowHex} opacity={0.2 + evolutionLevel * 0.08}><BlurMask blur={7} style="normal" /></Circle><Circle cx={lx} cy={groundY - 15} r={3.4} color="#FFF4CC" /></Group>
      ))}
    </Group>
  );
}
