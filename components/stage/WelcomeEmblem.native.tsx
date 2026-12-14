import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, RadialGradient, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const MUSHAF_LEFT = 'M 90 122 C 74 114 54 114 38 119 L 38 72 C 54 67 74 68 90 77 Z';
const MUSHAF_RIGHT = 'M 90 122 C 106 114 126 114 142 119 L 142 72 C 126 67 106 68 90 77 Z';
const MUSHAF_LINES = 'M 48 83 Q 66 79 81 84 M 48 94 Q 66 90 81 95 M 48 105 Q 66 101 81 106 M 132 83 Q 114 79 99 84 M 132 94 Q 114 90 99 95 M 132 105 Q 114 101 99 106';
const ARCH_CREST = 'M 54 66 C 54 40 72 24 90 18 C 108 24 126 40 126 66';

export function WelcomeEmblem({ color, bg, reduceMotion }: { color: string; bg: string; reduceMotion?: boolean }) {
  const pulse = useSharedValue(1);
  const spin = useSharedValue(0);
  const paths = useMemo(() => ({
    left: Skia.Path.MakeFromSVGString(MUSHAF_LEFT),
    right: Skia.Path.MakeFromSVGString(MUSHAF_RIGHT),
    lines: Skia.Path.MakeFromSVGString(MUSHAF_LINES),
    arch: Skia.Path.MakeFromSVGString(ARCH_CREST),
  }), []);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 2200, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) })), -1, false);
    spin.value = withRepeat(withTiming(Math.PI * 2, { duration: 28000, easing: Easing.linear }), -1, false);
  }, [pulse, reduceMotion, spin]);

  const starTx = useDerivedValue(() => [{ rotate: spin.value }]);
  const haloTx = useDerivedValue(() => [{ scale: pulse.value }]);

  return (
    <View style={{ backgroundColor: bg, borderColor: color }} className="w-44 h-44 rounded-full border items-center justify-center overflow-hidden">
      <Canvas style={{ width: 180, height: 180 }}>
        <Group origin={vec(90, 90)} transform={haloTx}>
          <Circle cx={90} cy={90} r={80}>
            <RadialGradient c={vec(90, 90)} r={80} colors={[color + '44', 'rgba(255,255,255,0)']} />
            <BlurMask blur={14} style="normal" />
          </Circle>
        </Group>
        <Group origin={vec(90, 90)} transform={starTx}>
          <RoundedRect x={34} y={34} width={112} height={112} r={20} style="stroke" strokeWidth={1.6} color={color + '55'} />
          <Group origin={vec(90, 90)} transform={[{ rotate: Math.PI / 4 }]}>
            <RoundedRect x={34} y={34} width={112} height={112} r={20} style="stroke" strokeWidth={1.6} color="#4B7E6266" />
          </Group>
        </Group>
        <Circle cx={90} cy={46} r={10} color={color + '55'}><BlurMask blur={6} style="normal" /></Circle>
        <Circle cx={90} cy={46} r={5} color={color} />
        {paths.arch ? <Path path={paths.arch} style="stroke" strokeWidth={2.2} color={color} /> : null}
        {paths.left ? <Path path={paths.left} color="rgba(255,252,244,0.92)" /> : null}
        {paths.right ? <Path path={paths.right} color="rgba(247,241,226,0.92)" /> : null}
        {paths.left ? <Path path={paths.left} style="stroke" strokeWidth={2} color={color} /> : null}
        {paths.right ? <Path path={paths.right} style="stroke" strokeWidth={2} color={color} /> : null}
        {paths.lines ? <Path path={paths.lines} style="stroke" strokeWidth={1.6} strokeCap="round" color="#4B7E62" /> : null}
      </Canvas>
    </View>
  );
}
