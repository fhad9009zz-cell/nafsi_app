import {
  BlurMask,
  Canvas,
  Circle,
  LinearGradient,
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
  const haloRadius = Math.max(85, width * (0.32 + auraBoost * 0.24));
  const haloAlpha = Math.min(
    0.75,
    0.22 + evolutionLevel * 0.09 + auraBoost * 0.32
  );
  const haloColor =
    palette.glow === '#C8A45D'
      ? `rgba(200, 164, 93, ${haloAlpha.toFixed(2)})`
      : palette.glow === '#6BA3BE'
        ? `rgba(107, 163, 190, ${haloAlpha.toFixed(2)})`
        : palette.glow === '#F7D488'
          ? `rgba(247, 212, 136, ${haloAlpha.toFixed(2)})`
          : `rgba(242, 193, 133, ${haloAlpha.toFixed(2)})`;

  const horizonCenter = vec(width * 0.5, height * 0.44);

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

        <Circle cx={horizonCenter.x} cy={horizonCenter.y} r={haloRadius}>
          <RadialGradient
            c={horizonCenter}
            r={haloRadius}
            colors={[haloColor, 'rgba(255,255,255,0)']}
          />
          <BlurMask blur={32} style="normal" />
        </Circle>

        {evolutionLevel >= 2 || auraBoost > 0.1 ? (
          <Circle
            cx={width * 0.5}
            cy={height * 0.68}
            r={width * (0.28 + auraBoost * 0.16)}
            color={`rgba(110, 168, 136, ${(0.1 + auraBoost * 0.18).toFixed(2)})`}
          >
            <BlurMask blur={36} style="normal" />
          </Circle>
        ) : null}
      </Canvas>
    </View>
  );
}
