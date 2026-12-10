import { BlurMask, Circle, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';

interface OasisDecorProps {
  w: number; h: number; groundY: number; isNight: boolean;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number; glowHex: string;
}

const MOTES = [
  [0.18, 0.44], [0.33, 0.38], [0.46, 0.48], [0.58, 0.36],
  [0.72, 0.43], [0.85, 0.49], [0.27, 0.56], [0.64, 0.54],
] as const;

function makePalmPath(x: number, base: number, hTree: number, lean: number) {
  const topX = x + lean;
  const topY = base - hTree;
  const trunk = Skia.Path.MakeFromSVGString(`M ${x - 4} ${base} Q ${x + lean * 0.5} ${base - hTree * 0.5} ${topX - 2} ${topY} L ${topX + 2} ${topY} Q ${x + lean * 0.5 + 4} ${base - hTree * 0.5} ${x + 4} ${base} Z`);
  const fronds = Skia.Path.MakeFromSVGString(
    `M ${topX} ${topY} Q ${topX - hTree * 0.36} ${topY - 18} ${topX - hTree * 0.48} ${topY + 14} Q ${topX - hTree * 0.25} ${topY - 4} ${topX} ${topY + 3} ` +
    `M ${topX} ${topY} Q ${topX - hTree * 0.14} ${topY - 34} ${topX - hTree * 0.08} ${topY - 42} Q ${topX - 4} ${topY - 22} ${topX + 2} ${topY} ` +
    `M ${topX} ${topY} Q ${topX + hTree * 0.36} ${topY - 20} ${topX + hTree * 0.46} ${topY + 12} Q ${topX + hTree * 0.24} ${topY - 5} ${topX} ${topY + 3} Z`
  );
  return { trunk, fronds };
}

export function SkiaOasisDecor({ w, h, groundY, isNight, evolutionLevel, auraBoost, glowHex }: OasisDecorProps) {
  const paths = useMemo(() => {
    const mx = w * 0.62;
    const my = groundY - 4;
    const dome = Skia.Path.MakeFromSVGString(`M ${mx - 42} ${my} L ${mx - 42} ${my - 28} Q ${mx} ${my - 76} ${mx + 42} ${my - 28} L ${mx + 42} ${my} Z`);
    const sideArchL = Skia.Path.MakeFromSVGString(`M ${mx - 74} ${my} L ${mx - 74} ${my - 20} Q ${mx - 58} ${my - 36} ${mx - 42} ${my - 20} L ${mx - 42} ${my} Z`);
    const sideArchR = Skia.Path.MakeFromSVGString(`M ${mx + 42} ${my} L ${mx + 42} ${my - 20} Q ${mx + 58} ${my - 36} ${mx + 74} ${my - 20} L ${mx + 74} ${my} Z`);
    const minaret = Skia.Path.MakeFromSVGString(`M ${mx - 58} ${my - 22} L ${mx - 55} ${my - 98} L ${mx - 49} ${my - 114} L ${mx - 43} ${my - 98} L ${mx - 40} ${my - 22} Z`);
    const mihrabGlow = Skia.Path.MakeFromSVGString(`M ${mx - 10} ${my - 4} L ${mx - 10} ${my - 24} Q ${mx} ${my - 36} ${mx + 10} ${my - 24} L ${mx + 10} ${my - 4} Z`);
    return {
      dome, sideArchL, sideArchR, minaret, mihrabGlow,
      palmR: makePalmPath(w * 0.87, groundY + 10, 96 + evolutionLevel * 8, -14),
      palmL: makePalmPath(w * 0.14, groundY + 8, 72 + evolutionLevel * 6, 10),
      palmMid: makePalmPath(w * 0.77, groundY + 18, 56 + evolutionLevel * 5, -7),
    };
  }, [evolutionLevel, groundY, w]);

  const silColor = isNight ? '#101C29' : '#2E4752';
  const trunkCol = isNight ? '#463326' : '#6F4E35';
  const leafCol = evolutionLevel === 0 ? (isNight ? '#26433A' : '#588269') : (isNight ? '#2E725A' : '#3C8862');
  const winAlpha = Math.min(0.95, 0.25 + evolutionLevel * 0.18 + auraBoost * 0.2);
  const lanterns = [w * 0.44, w * 0.56, w * 0.68, w * 0.8];

  return (
    <Group>
      {paths.minaret && <Path path={paths.minaret} color={silColor} />}
      {paths.sideArchL && <Path path={paths.sideArchL} color={silColor} />}
      {paths.sideArchR && <Path path={paths.sideArchR} color={silColor} />}
      {paths.dome && <Path path={paths.dome} color={silColor} />}
      <Circle cx={w * 0.62 - 49} cy={groundY - 122} r={2.5} color={glowHex} opacity={0.85} />
      <Circle cx={w * 0.62} cy={groundY - 62} r={3.5} color={glowHex} opacity={0.85} />
      {paths.mihrabGlow && <Path path={paths.mihrabGlow} color={glowHex} opacity={winAlpha} />}
      {[-24, 24].map((dx) => (
        <RoundedRect key={dx} x={w * 0.62 + dx - 4} y={groundY - 26} width={8} height={14} r={4} color={glowHex} opacity={evolutionLevel >= 1 ? winAlpha : 0.16} />
      ))}

      {[paths.palmL, paths.palmR, evolutionLevel >= 1 ? paths.palmMid : null].map((p, i) =>
        p ? (
          <Group key={i}>
            {p.trunk && <Path path={p.trunk} color={trunkCol} />}
            {p.fronds && <Path path={p.fronds} color={leafCol} />}
          </Group>
        ) : null
      )}

      {lanterns.slice(0, 1 + evolutionLevel).map((lx, idx) => (
        <Group key={idx}>
          <Rect x={lx - 1.5} y={groundY - 16} width={3} height={16} color={trunkCol} />
          <Circle cx={lx} cy={groundY - 19} r={14 + auraBoost * 8} color={glowHex} opacity={0.22 + evolutionLevel * 0.08}>
            <BlurMask blur={8} style="normal" />
          </Circle>
          <Circle cx={lx} cy={groundY - 19} r={4.2} color="#FFF4CC" />
        </Group>
      ))}

      {MOTES.slice(0, 3 + evolutionLevel).map(([xp, yp], idx) => (
        <Circle key={idx} cx={w * xp} cy={h * yp} r={2.2 + (idx % 2)} color={glowHex} opacity={0.35 + evolutionLevel * 0.12}>
          <BlurMask blur={3} style="normal" />
        </Circle>
      ))}
    </Group>
  );
}
