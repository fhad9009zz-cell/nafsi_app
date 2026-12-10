import { BlurMask, Canvas, Path, Skia } from '@shopify/react-native-skia';
import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { WELCOME_CREST_SVG } from '@/components/stage/skiaIslamicGeometry';

export function WelcomeEmblem({ color, bg, reduceMotion }: { color: string; bg: string; reduceMotion?: boolean }) {
  const trim = useSharedValue(reduceMotion ? 1 : 0);
  const path = useMemo(() => Skia.Path.MakeFromSVGString(WELCOME_CREST_SVG), []);
  useEffect(() => {
    trim.value = reduceMotion ? 1 : withTiming(1, { duration: 1150, easing: Easing.out(Easing.cubic) });
  }, [reduceMotion, trim]);
  return (
    <View style={{ backgroundColor: bg, borderColor: color }} className="w-24 h-24 rounded-full border-2 items-center justify-center overflow-hidden">
      <Canvas style={{ width: 84, height: 84 }}>
        {path ? <Path path={path} style="stroke" strokeWidth={2.4} color={color} start={0} end={trim} transform={[{ scale: 0.875 }]}><BlurMask blur={1.5} style="solid" /></Path> : null}
      </Canvas>
    </View>
  );
}
