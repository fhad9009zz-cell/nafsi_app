import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { TahseenSceneType } from '../data/tahseenData';

interface TahseenSceneSvgProps {
  sceneType: TahseenSceneType;
  progress: number;
  count: number;
  target: number;
  accentColor: string;
  isDark: boolean;
}

export const TahseenSceneSvg: React.FC<TahseenSceneSvgProps> = ({
  sceneType,
  progress,
  count,
  target,
  accentColor,
  isDark,
}) => {
  const skyTop = isDark ? '#050914' : '#E0F2FE';
  const skyBottom = isDark ? '#0F1A33' : '#F8FAFC';
  const gold = '#F5C451';
  const cyan = '#38BDF8';
  const green = isDark ? '#2DD4BF' : '#0F766E';
  const clamped = Math.max(0, Math.min(1, progress));

  const renderVisual = (): React.ReactElement => {
    switch (sceneType) {
      case 'three-domes-shield': {
        const layers = Math.min(3, count);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#tahseenSky)" />
            <Path d="M 0 156 L 320 156 L 320 190 L 0 190 Z" fill={isDark ? '#0B1325' : '#CBD5E1'} />
            {[74, 58, 42].map((r, idx) => {
              const lit = idx < layers;
              return (
                <Circle
                  key={`dome-${r}`}
                  cx="160"
                  cy="118"
                  r={r}
                  fill={lit ? accentColor : 'none'}
                  fillOpacity={lit ? 0.12 : 0}
                  stroke={lit ? (idx === 0 ? gold : idx === 1 ? cyan : green) : '#475569'}
                  strokeWidth={lit ? '2.2' : '1.1'}
                  strokeDasharray={lit ? undefined : '4 5'}
                />
              );
            })}
            <Polygon points="160,96 174,118 160,140 146,118" fill={accentColor} fillOpacity={0.35 + clamped * 0.6} />
          </G>
        );
      }

      case 'earth-sky-barrier': {
        const strength = clamped;
        const distressCount = Math.max(0, 3 - count);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#tahseenSky)" />
            <Path d="M 0 144 Q 160 132 320 144 L 320 190 L 0 190 Z" fill={isDark ? '#0F1B33' : '#CBD5E1'} />
            <Line
              x1="36"
              y1="100"
              x2="284"
              y2="100"
              stroke={cyan}
              strokeWidth={1.5 + strength * 2.5}
              strokeOpacity={0.35 + strength * 0.65}
            />
            <Circle cx="160" cy="100" r={30 + strength * 22} fill={cyan} fillOpacity={0.14 + strength * 0.25} />
            {Array.from({ length: distressCount }).map((_, idx) => (
              <Polygon
                key={`arrow-${idx}`}
                points={`${70 + idx * 80},36 ${76 + idx * 80},52 ${64 + idx * 80},52`}
                fill="#94A3B8"
                fillOpacity="0.65"
              />
            ))}
          </G>
        );
      }

      case 'kursi-night-fortress':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill={isDark ? '#040917' : '#1E293B'} />
            {[40, 88, 232, 280].map((sx, idx) => (
              <Polygon
                key={`st-${idx}`}
                points={`${sx},28 ${sx + 3},34 ${sx},40 ${sx - 3},34`}
                fill={gold}
                fillOpacity={0.45 + clamped * 0.55}
              />
            ))}
            <Circle cx="160" cy="96" r={46 + clamped * 24} fill={gold} fillOpacity={0.14 + clamped * 0.28} />
            <Circle cx="160" cy="96" r="38" fill="none" stroke={gold} strokeWidth={1.4 + clamped * 1.4} />
            <Path d="M 168 78 A 14 14 0 1 0 168 114 A 11 11 0 1 1 168 78 Z" fill={gold} />
          </G>
        );

      case 'healing-breeze-relief': {
        const painOpacity = Math.max(0.08, 0.72 - clamped * 0.62);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#tahseenSky)" />
            <Circle cx="160" cy="96" r="46" fill="#F97316" fillOpacity={painOpacity * 0.4} />
            <Ellipse cx="160" cy="96" rx={32 + clamped * 34} ry={22 + clamped * 20} fill={cyan} fillOpacity={0.18 + clamped * 0.36} />
            <Path d="M 160 124 Q 138 94 132 108 Q 144 120 160 124 Z" fill={green} fillOpacity={0.35 + clamped * 0.6} />
            <Path d="M 160 124 Q 182 94 188 108 Q 176 120 160 124 Z" fill={green} fillOpacity={0.35 + clamped * 0.6} />
          </G>
        );
      }

      case 'tammat-camping-light':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill={isDark ? '#060D1E' : '#1E293B'} />
            <Path d="M 0 148 Q 160 132 320 148 L 320 190 L 0 190 Z" fill="#0B1528" />
            <Circle cx="160" cy="116" r={44 + clamped * 36} fill={gold} fillOpacity={0.16 + clamped * 0.3} />
            <Path d="M 118 148 L 160 88 L 202 148 Z" fill={isDark ? '#172554' : '#334155'} stroke={gold} strokeWidth="1.8" />
            <Circle cx="160" cy="128" r="7" fill={gold} />
          </G>
        );

      default: {
        const remainingNodes = Math.max(0, target - count);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#tahseenSky)" />
            <Circle cx="160" cy="96" r={36 + clamped * 24} fill={accentColor} fillOpacity={0.14 + clamped * 0.3} />
            {Array.from({ length: target }).map((_, idx) => {
              const angle = (idx / target) * Math.PI * 2;
              const nx = 160 + Math.cos(angle) * 58;
              const ny = 96 + Math.sin(angle) * 44;
              const cleared = idx < target - remainingNodes;
              return (
                <Circle
                  key={`node-${idx}`}
                  cx={nx}
                  cy={ny}
                  r={cleared ? 5 : 8}
                  fill={cleared ? gold : '#64748B'}
                  fillOpacity={cleared ? 0.95 : 0.65}
                />
              );
            })}
          </G>
        );
      }
    }
  };

  return (
    <View style={[styles.frame, { borderColor: accentColor }]}>
      <Svg width="100%" height="100%" viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="tahseenSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        {renderVisual()}
      </Svg>
      <View style={[styles.captionPill, { backgroundColor: isDark ? 'rgba(5,9,20,0.72)' : 'rgba(255,255,255,0.82)' }]}>
        <Text style={[styles.captionText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          تصاوير رمزية لتقريب المعنى
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { width: '100%', height: 195, borderRadius: 16, borderWidth: 1.2, overflow: 'hidden', position: 'relative' },
  captionPill: { position: 'absolute', bottom: 6, alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 },
  captionText: { fontSize: 10, fontWeight: '600' },
});
