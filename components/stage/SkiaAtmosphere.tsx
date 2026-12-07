import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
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
  const glowOpacity = Math.min(
    0.85,
    0.25 + evolutionLevel * 0.1 + auraBoost * 0.35
  );

  return (
    <View
      style={[StyleSheet.absoluteFill, { width, height }]}
      pointerEvents="none"
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="skyBaseGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={palette.top} />
            <Stop offset="55%" stopColor={palette.mid} />
            <Stop offset="100%" stopColor={palette.bottom} />
          </LinearGradient>
          <RadialGradient id="auraHaloGrad" cx="50%" cy="42%" r="55%">
            <Stop
              offset="0%"
              stopColor={palette.glow}
              stopOpacity={glowOpacity}
            />
            <Stop offset="100%" stopColor={palette.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill="url(#skyBaseGrad)"
        />
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill="url(#auraHaloGrad)"
        />
      </Svg>
    </View>
  );
}
