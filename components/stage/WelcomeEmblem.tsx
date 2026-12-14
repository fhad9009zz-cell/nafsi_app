import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function WelcomeEmblem({ color, bg }: { color: string; bg: string; reduceMotion?: boolean }) {
  return (
    <View style={{ backgroundColor: bg, borderColor: color }} className="w-44 h-44 rounded-full border items-center justify-center">
      <Svg width={164} height={164} viewBox="0 0 180 180">
        <Rect x={34} y={34} width={112} height={112} rx={20} stroke={color} strokeWidth={1.6} fill="none" opacity={0.45} />
        <Circle cx={90} cy={46} r={5} fill={color} />
        <Path d="M 54 66 C 54 40 72 24 90 18 C 108 24 126 40 126 66" stroke={color} strokeWidth={2.2} fill="none" />
        <Path d="M 90 122 C 74 114 54 114 38 119 L 38 72 C 54 67 74 68 90 77 Z" fill="#FFFDF6" stroke={color} strokeWidth={2} />
        <Path d="M 90 122 C 106 114 126 114 142 119 L 142 72 C 126 67 106 68 90 77 Z" fill="#F7F1E2" stroke={color} strokeWidth={2} />
      </Svg>
    </View>
  );
}
