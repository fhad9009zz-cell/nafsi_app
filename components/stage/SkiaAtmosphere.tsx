import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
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
    0.28 + evolutionLevel * 0.1 + auraBoost * 0.35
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
            <Stop offset="48%" stopColor={palette.mid} />
            <Stop offset="100%" stopColor={palette.bottom} />
          </LinearGradient>
          <RadialGradient id="auraHaloGrad" cx="50%" cy="48%" r="52%">
            <Stop
              offset="0%"
              stopColor={palette.glow}
              stopOpacity={glowOpacity}
            />
            <Stop offset="100%" stopColor={palette.glow} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="lightBeamGrad" x1="0" y1="0" x2="0.4" y2="1">
            <Stop
              offset="0%"
              stopColor={palette.glow}
              stopOpacity={0.22 + auraBoost * 0.18}
            />
            <Stop offset="100%" stopColor={palette.glow} stopOpacity={0} />
          </LinearGradient>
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
        <Path
          d={`M ${width * 0.16} ${height * 0.14} L ${width * 0.32} ${height * 0.14} L ${width * 0.72} ${height * 0.76} L ${width * 0.34} ${height * 0.76} Z`}
          fill="url(#lightBeamGrad)"
        />
      </Svg>
    </View>
  );
}
