import React, { Component, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SkiaAtmosphere } from '@/components/stage/SkiaAtmosphere';
import {
  getSkyPalette,
  type SkiaAtmosphereProps,
} from '@/components/stage/skyPalette';

interface SafeState {
  failed: boolean;
}

class SkiaFallbackBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  SafeState
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError(): SafeState {
    return { failed: true };
  }

  render(): ReactNode {
    if (this.state.failed) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function SkiaSafeBox(props: SkiaAtmosphereProps) {
  const palette = getSkyPalette(props.phase, props.evolutionLevel);

  const svgFallback = (
    <View
      style={[
        StyleSheet.absoluteFill,
        { width: props.width, height: props.height },
      ]}
      pointerEvents="none"
    >
      <Svg width={props.width} height={props.height}>
        <Defs>
          <LinearGradient id="safeSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={palette.top} />
            <Stop offset="100%" stopColor={palette.bottom} />
          </LinearGradient>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={props.width}
          height={props.height}
          fill="url(#safeSky)"
        />
      </Svg>
    </View>
  );

  return (
    <SkiaFallbackBoundary fallback={svgFallback}>
      <SkiaAtmosphere {...props} />
    </SkiaFallbackBoundary>
  );
}
