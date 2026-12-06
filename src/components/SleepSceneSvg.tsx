import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { SleepSceneType } from '../data/sleepData';

interface SleepSceneSvgProps {
  sceneType: SleepSceneType;
  progress: number;
  count: number;
  target: number;
  accentColor: string;
  isDark: boolean;
}

export const SleepSceneSvg: React.FC<SleepSceneSvgProps> = ({
  sceneType,
  progress,
  count,
  target,
  accentColor,
  isDark,
}) => {
  const skyTop = isDark ? '#040917' : '#1E293B';
  const skyBottom = isDark ? '#0F1B38' : '#334155';
  const gold = '#F5C451';
  const cyan = '#38BDF8';
  const clamped = Math.max(0, Math.min(1, progress));

  const renderVisual = (): React.ReactElement => {
    switch (sceneType) {
      case 'wudu-right-side':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#sleepSky)" />
            <Circle cx="92" cy="64" r={16 + clamped * 10} fill={cyan} fillOpacity="0.28" />
            {[82, 92, 102].map((dx, idx) => (
              <Circle key={`drop-${idx}`} cx={dx} cy={70 + idx * 14} r="4" fill={cyan} fillOpacity="0.88" />
            ))}
            <Path d="M 110 144 Q 165 138 220 144 L 226 154 Q 165 158 104 154 Z" fill={isDark ? '#1E293B' : '#475569'} stroke={gold} strokeWidth="1.2" />
            <Circle cx="198" cy="134" r="9" fill={gold} fillOpacity={0.35 + clamped * 0.6} />
          </G>
        );

      case 'dust-bed-three': {
        const dustRemaining = Math.max(0, target - count);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#sleepSky)" />
            <Path d="M 76 138 Q 160 130 244 138 L 252 152 Q 160 158 68 152 Z" fill={isDark ? '#172554' : '#475569'} stroke={accentColor} strokeWidth="1.4" />
            <Ellipse cx="218" cy="130" rx="22" ry="7" fill="#E2E8F0" fillOpacity="0.85" />
            {Array.from({ length: dustRemaining * 3 }).map((_, idx) => (
              <Circle
                key={`dust-${idx}`}
                cx={92 + idx * 18}
                cy={102 + (idx % 3) * 10}
                r="4.2"
                fill="#94A3B8"
                fillOpacity="0.7"
              />
            ))}
            {clamped >= 1 && (
              <Circle cx="160" cy="112" r="46" fill={gold} fillOpacity="0.16" />
            )}
          </G>
        );
      }

      case 'three-kaff-light':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#sleepSky)" />
            {[36, 54, 72].map((r, idx) => (
              <Circle
                key={`ring-${r}`}
                cx="160"
                cy="96"
                r={r}
                fill="none"
                stroke={idx < count ? gold : '#475569'}
                strokeWidth={idx < count ? '2.2' : '1'}
                strokeDasharray={idx < count ? undefined : '4 5'}
              />
            ))}
            <Path d="M 140 112 Q 142 84 156 88 L 158 114 Z" fill={accentColor} fillOpacity="0.7" />
            <Path d="M 180 112 Q 178 84 164 88 L 162 114 Z" fill={accentColor} fillOpacity="0.7" />
          </G>
        );

      case 'baqarah-shield-night':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#sleepSky)" />
            <Circle cx="136" cy="96" r="42" fill={count >= 1 ? cyan : 'none'} fillOpacity={count >= 1 ? 0.16 : 0} stroke={count >= 1 ? cyan : '#475569'} strokeWidth="2" />
            <Circle cx="184" cy="96" r="42" fill={count >= 2 ? gold : 'none'} fillOpacity={count >= 2 ? 0.16 : 0} stroke={count >= 2 ? gold : '#475569'} strokeWidth="2" />
            {count >= 2 && (
              <Polygon points="160,64 176,96 160,128 144,96" fill={gold} fillOpacity="0.85" />
            )}
          </G>
        );

      case 'good-dream-dawn':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill={isDark ? '#0B1733' : '#DBEAFE'} />
            <Circle cx="160" cy="116" r={34 + clamped * 20} fill={gold} fillOpacity="0.4" />
            <Circle cx="160" cy="116" r="18" fill={gold} />
            <Path d="M 0 132 Q 160 114 320 132 L 320 190 L 0 190 Z" fill={isDark ? '#102447' : '#93C5FD'} />
          </G>
        );

      default: {
        const cloudGap = clamped * 64;
        const cloudOpacity = Math.max(0.06, 0.72 - clamped * 0.6);
        return (
          <G>
            <Rect x="0" y="0" width="320" height="190" fill="url(#sleepSky)" />
            {[46, 160, 274].map((sx, idx) => (
              <Polygon
                key={`star-${idx}`}
                points={`${sx},32 ${sx + 3},38 ${sx},44 ${sx - 3},38`}
                fill={gold}
                fillOpacity={0.25 + clamped * 0.75}
              />
            ))}
            <Ellipse cx={128 - cloudGap} cy="96" rx="46" ry="20" fill="#475569" fillOpacity={cloudOpacity} />
            <Ellipse cx={192 + cloudGap} cy="100" rx="46" ry="20" fill="#475569" fillOpacity={cloudOpacity} />
            <Circle cx="160" cy="96" r={22 + clamped * 16} fill={cyan} fillOpacity={0.14 + clamped * 0.35} />
          </G>
        );
      }
    }
  };

  return (
    <View style={[styles.frame, { borderColor: accentColor }]}>
      <Svg width="100%" height="100%" viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="sleepSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        {renderVisual()}
      </Svg>
      <View style={[styles.captionPill, { backgroundColor: 'rgba(5,9,20,0.72)' }]}>
        <Text style={styles.captionText}>تصاوير رمزية لتقريب المعنى</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { width: '100%', height: 195, borderRadius: 16, borderWidth: 1.2, overflow: 'hidden', position: 'relative' },
  captionPill: { position: 'absolute', bottom: 6, alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 },
  captionText: { fontSize: 10, fontWeight: '600', color: '#F8FAFC' },
});
