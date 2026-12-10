import { BlurMask, Canvas, Circle, Fill, LinearGradient, RadialGradient, Rect, Shader, vec } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SKY_ATMOSPHERE_EFFECT, hexToRgba } from '@/components/stage/skiaShaders';
import { getSkyPalette, type SkiaAtmosphereProps } from '@/components/stage/skyPalette';

export function SkiaAtmosphere({ width, height, phase, evolutionLevel, auraBoost }: SkiaAtmosphereProps) {
  const palette = getSkyPalette(phase, evolutionLevel);
  const haloRadius = Math.max(100, width * (0.36 + auraBoost * 0.25));
  const skyUniforms = useMemo(() => ({
    resolution: vec(width || 390, height || 800), time: 1.5, evolution: evolutionLevel, aura: auraBoost,
    colTop: hexToRgba(palette.top), colMid: hexToRgba(palette.mid), colBot: hexToRgba(palette.bottom), colGlow: hexToRgba(palette.glow),
  }), [auraBoost, evolutionLevel, height, palette, width]);

  return (
    <View style={[StyleSheet.absoluteFill, { width, height }]} pointerEvents="none">
      <Canvas style={{ width, height }}>
        {SKY_ATMOSPHERE_EFFECT ? <Fill><Shader source={SKY_ATMOSPHERE_EFFECT} uniforms={skyUniforms} /></Fill>
          : <Rect x={0} y={0} width={width} height={height}><LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[palette.top, palette.mid, palette.bottom]} /></Rect>}
        <Circle cx={width * 0.5} cy={height * 0.54} r={haloRadius}>
          <RadialGradient c={vec(width * 0.5, height * 0.54)} r={haloRadius} colors={[palette.glow + '55', 'rgba(255,255,255,0)']} />
          <BlurMask blur={36} style="normal" />
        </Circle>
      </Canvas>
    </View>
  );
}
