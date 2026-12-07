import {
  BlurMask,
  Canvas,
  Circle,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  vec,
} from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  getSkyPalette,
  type SkiaAtmosphereProps,
} from '@/components/stage/skyPalette';

export function SkiaAtmosphere({
  width,
  height,
  phase,
  evolutionLevel,
  auraBoost,
}: SkiaAtmosphereProps) {
  const palette = getSkyPalette(phase, evolutionLevel);
  const haloRadius = Math.max(100, width * (0.36 + auraBoost * 0.25));
  const haloAlpha = Math.min(
    0.78,
    0.26 + evolutionLevel * 0.09 + auraBoost * 0.32
  );

  const glowRgb =
    palette.glow === '#C8A45D'
      ? '200, 164, 93'
      : palette.glow === '#6BA3BE'
        ? '107, 163, 190'
        : palette.glow === '#F7D488'
          ? '247, 212, 136'
          : '242, 193, 133';

  const haloColor = `rgba(${glowRgb}, ${haloAlpha.toFixed(2)})`;
  const beamStartColor = `rgba(${glowRgb}, ${(0.18 + auraBoost * 0.2).toFixed(2)})`;
  const horizonCenter = vec(width * 0.5, height * 0.54);

  const beamPath = `M ${width * 0.15} ${height * 0.16} L ${width * 0.3} ${height * 0.16} L ${width * 0.74} ${height * 0.78} L ${width * 0.34} ${height * 0.78} Z`;

  return (
    <View
      style={[StyleSheet.absoluteFill, { width, height }]}
      pointerEvents="none"
    >
      <Canvas style={{ width, height }}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, height)}
            colors={[palette.top, palette.mid, palette.bottom]}
          />
        </Rect>

        {/* هالة الضوء الخلفية عند الأفق */}
        <Circle cx={horizonCenter.x} cy={horizonCenter.y} r={haloRadius}>
          <RadialGradient
            c={horizonCenter}
            r={haloRadius}
            colors={[haloColor, 'rgba(255,255,255,0)']}
          />
          <BlurMask blur={38} style="normal" />
        </Circle>

        {/* شعاع نور حجمي نازل من السماء نحو البيئة */}
        <Path path={beamPath}>
          <LinearGradient
            start={vec(width * 0.22, height * 0.16)}
            end={vec(width * 0.54, height * 0.76)}
            colors={[beamStartColor, 'rgba(255,255,255,0)']}
          />
          <BlurMask blur={24} style="normal" />
        </Path>

        {/* توهج أخضر ناعم عند تطور البيئة */}
        {evolutionLevel >= 2 || auraBoost > 0.1 ? (
          <Circle
            cx={width * 0.5}
            cy={height * 0.7}
            r={width * (0.34 + auraBoost * 0.16)}
            color={`rgba(110, 168, 136, ${(0.12 + auraBoost * 0.2).toFixed(2)})`}
          >
            <BlurMask blur={40} style="normal" />
          </Circle>
        ) : null}
      </Canvas>
    </View>
  );
}
