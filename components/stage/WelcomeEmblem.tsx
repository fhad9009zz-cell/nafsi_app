import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { WELCOME_CREST_SVG } from '@/components/stage/skiaIslamicGeometry';

export function WelcomeEmblem({ color, bg }: { color: string; bg: string; reduceMotion?: boolean }) {
  return (
    <View style={{ backgroundColor: bg, borderColor: color }} className="w-24 h-24 rounded-full border-2 items-center justify-center">
      <Svg width={64} height={64} viewBox="0 0 96 96">
        <Path d={WELCOME_CREST_SVG} stroke={color} strokeWidth={2.5} fill="none" />
      </Svg>
    </View>
  );
}
