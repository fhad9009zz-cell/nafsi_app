import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { QuranDuaSceneType } from '../data/quranDuasData';

interface QuranDuaSceneSvgProps {
  sceneType: QuranDuaSceneType;
  accentColor: string;
  secondaryColor: string;
  isDark: boolean;
  pulseStep?: number;
  compact?: boolean;
}

export const QuranDuaSceneSvg: React.FC<QuranDuaSceneSvgProps> = ({
  sceneType,
  accentColor,
  secondaryColor,
  isDark,
  pulseStep = 0,
  compact = false,
}) => {
  const skyTop = isDark ? '#060C1A' : '#E0F2FE';
  const skyBottom = isDark ? '#111C38' : '#FEF3C7';
  const boost = Math.min(1, pulseStep * 0.12);
  const gold = '#F5C451';
  const cyan = '#38BDF8';
  const green = isDark ? '#34D399' : '#15803D';

  const renderSceneContent = (): React.ReactElement => {
    switch (sceneType) {
      case 'yunus-depths':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill={isDark ? '#030816' : '#0C2D48'} />
            <Path d="M 0 38 Q 80 28 160 38 T 320 38 L 320 170 L 0 170 Z" fill="#0A1E3D" />
            <Path d="M 0 78 Q 80 66 160 78 T 320 78 L 320 170 L 0 170 Z" fill="#06142E" />
            <Path d="M 0 120 Q 80 110 160 120 T 320 120 L 320 170 L 0 170 Z" fill="#030A1A" />
            {/* عمود نور التوحيد يشق الظلمات الثلاث */}
            <Polygon
              points={`160,6 ${130 - boost * 12},160 ${190 + boost * 12},160`}
              fill={gold}
              fillOpacity={0.2 + boost * 0.25}
            />
            <Circle cx="160" cy="116" r={16 + boost * 8} fill={cyan} fillOpacity={0.3 + boost * 0.35} />
            <Polygon points="160,98 166,116 160,134 154,116" fill={gold} />
          </G>
        );

      case 'ibrahim-cool-fire':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill={isDark ? '#140C14' : '#FFF7ED'} />
            {/* ألسنة وهج سفلية تتحول إلى برودة وسلام فيروزي */}
            <Path d="M 96 155 Q 112 104 128 155 Q 144 92 160 155 Q 176 92 192 155 Q 208 104 224 155 Z" fill="#F97316" fillOpacity={0.35 - boost * 0.14} />
            <Circle cx="160" cy="96" r={44 + boost * 14} fill={cyan} fillOpacity={0.22 + boost * 0.25} />
            <Circle cx="160" cy="96" r="28" fill="none" stroke={cyan} strokeWidth="2" />
            <Polygon points="160,74 176,96 160,118 144,96" fill={gold} fillOpacity="0.82" />
          </G>
        );

      case 'musa-shade-well':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Circle cx="268" cy="36" r="18" fill={gold} fillOpacity="0.65" />
            {/* صحراء وظل شجرة وبئر السقيا */}
            <Path d="M 0 124 Q 160 108 320 124 L 320 170 L 0 170 Z" fill={isDark ? '#1E293B' : '#FDE68A'} />
            <Ellipse cx="110" cy="138" rx={48 + boost * 10} ry="10" fill={isDark ? '#0F172A' : '#64748B'} fillOpacity="0.4" />
            <Path d="M 106 136 L 106 76" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
            <Ellipse cx="106" cy="70" rx="34" ry="20" fill={green} fillOpacity="0.88" />
            {/* البئر */}
            <Rect x="184" y="118" width="44" height="22" rx="4" fill={isDark ? '#334155' : '#94A3B8'} stroke={accentColor} strokeWidth="1.4" />
            <Ellipse cx="206" cy="118" rx="22" ry="6" fill={cyan} fillOpacity="0.75" />
          </G>
        );

      case 'ibrahim-makkah-provision':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Path d="M 0 130 Q 80 100 160 124 Q 240 102 320 130 L 320 170 L 0 170 Z" fill={isDark ? '#162038' : '#CBD5E1'} />
            <Circle cx="160" cy="108" r={54 + boost * 12} fill="none" stroke={gold} strokeWidth="1.5" strokeDasharray="4 4" />
            <Rect x="142" y="102" width="36" height="36" rx="3" fill={isDark ? '#090D16' : '#1E293B'} stroke={gold} strokeWidth="1.6" />
            <Line x1="142" y1="112" x2="178" y2="112" stroke={gold} strokeWidth="2.2" />
            {[94, 114, 206, 226].map((tx, idx) => (
              <G key={`fruit-${idx}`}>
                <Circle cx={tx} cy="134" r="7" fill={green} fillOpacity="0.85" />
                <Circle cx={tx} cy="132" r="2.2" fill={gold} />
              </G>
            ))}
          </G>
        );

      case 'ayyub-healing-spring':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Path d="M 0 120 L 320 120 L 320 170 L 0 170 Z" fill={isDark ? '#1C1917' : '#E7E5E4'} />
            <Path d="M 48 134 L 78 144 L 62 156" fill="none" stroke="#78716C" strokeWidth="1.2" />
            <Path d="M 270 134 L 240 144 L 256 156" fill="none" stroke="#78716C" strokeWidth="1.2" />
            {/* نبع ماء الشفاء البارد */}
            <Ellipse cx="160" cy="136" rx={38 + boost * 14} ry="12" fill={cyan} fillOpacity="0.55" />
            <Ellipse cx="160" cy="136" rx={54 + boost * 16} ry="17" fill="none" stroke={cyan} strokeWidth="1.4" />
            <Path d="M 160 132 Q 144 106 138 118 Q 148 128 160 132 Z" fill={green} />
            <Path d="M 160 132 Q 176 106 182 118 Q 172 128 160 132 Z" fill={green} />
          </G>
        );

      case 'nuh-storm-horizon':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill={isDark ? '#070E20' : '#334155'} />
            <Circle cx="160" cy="96" r={26 + boost * 12} fill={gold} fillOpacity={0.35 + boost * 0.35} />
            <Polygon points="160,24 114,120 206,120" fill={gold} fillOpacity="0.16" />
            <Path d="M 0 116 Q 60 100 120 116 T 240 116 T 320 116 L 320 170 L 0 170 Z" fill="#0F294A" />
            <Path d="M 0 136 Q 70 122 140 136 T 280 136 T 320 136 L 320 170 L 0 170 Z" fill="#071933" />
          </G>
        );

      case 'zakariya-mihrab-bloom':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Path
              d="M 112 160 L 112 72 Q 160 22 208 72 L 208 160 Z"
              fill={isDark ? '#0E172E' : '#FFFFFF'}
              stroke={gold}
              strokeWidth="2"
            />
            <Circle cx="160" cy="76" r={24 + boost * 10} fill={gold} fillOpacity="0.22" />
            {/* غصن يزهر في المحراب */}
            <Path d="M 160 152 Q 158 118 160 96" stroke={green} strokeWidth="2.6" fill="none" />
            <Ellipse cx="150" cy="118" rx="8" ry="4" fill={green} transform="rotate(-25 150 118)" />
            <Ellipse cx="170" cy="110" rx="8" ry="4" fill={green} transform="rotate(25 170 110)" />
            <Circle cx="160" cy="92" r="5.5" fill={gold} />
          </G>
        );

      case 'furqan-family-light':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Path d="M 60 150 L 160 66 L 260 150 Z" fill={accentColor} fillOpacity="0.08" stroke={gold} strokeWidth="1.2" />
            {[116, 160, 204].map((lx, idx) => (
              <G key={`lamp-${idx}`}>
                <Circle cx={lx} cy={idx === 1 ? 104 : 114} r={14 + boost * 6} fill={gold} fillOpacity="0.25" />
                <Rect x={lx - 6} y={idx === 1 ? 96 : 106} width="12" height="16" rx="4" fill={gold} fillOpacity="0.9" />
              </G>
            ))}
          </G>
        );

      case 'adam-dawn-mercy':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Circle cx="160" cy="128" r={36 + boost * 14} fill={gold} fillOpacity="0.42" />
            <Ellipse cx={92 - boost * 22} cy="68" rx="44" ry="18" fill="#64748B" fillOpacity="0.45" />
            <Ellipse cx={228 + boost * 22} cy="72" rx="44" ry="18" fill="#64748B" fillOpacity="0.45" />
            <Path d="M 0 132 Q 160 116 320 132 L 320 170 L 0 170 Z" fill={isDark ? '#111827' : '#CBD5E1'} />
          </G>
        );

      case 'yusuf-open-gate':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill={isDark ? '#050914' : '#1E293B'} />
            <Path d="M 118 164 L 118 68 Q 160 22 202 68 L 202 164 Z" fill={gold} fillOpacity={0.22 + boost * 0.3} stroke={gold} strokeWidth="2.2" />
            <Circle cx="160" cy="84" r="14" fill={gold} />
            <Polygon points="160,44 164,54 160,64 156,54" fill={cyan} />
          </G>
        );

      case 'sulaiman-gratitude-sun':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Circle cx="160" cy="84" r={32 + boost * 12} fill={gold} fillOpacity="0.32" />
            {[0, 45, 90, 135, 180].map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <Line
                  key={`ray-${idx}`}
                  x1="160"
                  y1="84"
                  x2={160 - Math.cos(rad) * 66}
                  y2={84 - Math.sin(rad) * 52}
                  stroke={gold}
                  strokeWidth="1.4"
                  strokeOpacity="0.5"
                />
              );
            })}
            <Path d="M 0 134 Q 160 116 320 134 L 320 170 L 0 170 Z" fill={green} fillOpacity="0.32" />
          </G>
        );

      case 'rasikhun-steadfast-heart':
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Path d="M 28 74 Q 90 62 140 74" fill="none" stroke={secondaryColor} strokeWidth="1.2" strokeOpacity="0.45" />
            <Path d="M 180 96 Q 235 84 292 96" fill="none" stroke={secondaryColor} strokeWidth="1.2" strokeOpacity="0.45" />
            <Circle cx="160" cy="86" r={42 + boost * 12} fill={accentColor} fillOpacity="0.16" />
            <Path
              d="M 160 118 C 160 118 128 96 128 76 C 128 64 138 56 148 56 C 155 56 158 61 160 65 C 162 61 165 56 172 56 C 182 56 192 64 192 76 C 192 96 160 118 160 118 Z"
              fill={accentColor}
              fillOpacity="0.65"
              stroke={gold}
              strokeWidth="2"
            />
          </G>
        );

      default:
        return (
          <G>
            <Rect x="0" y="0" width="320" height="170" fill="url(#duaSkyGrad)" />
            <Circle cx="136" cy="86" r={36 + boost * 8} fill="none" stroke={gold} strokeWidth="2" />
            <Circle cx="184" cy="86" r={36 + boost * 8} fill="none" stroke={cyan} strokeWidth="2" />
            <Polygon points="160,64 170,86 160,108 150,86" fill={gold} fillOpacity="0.88" />
          </G>
        );
    }
  };

  return (
    <View style={[styles.frame, { height: compact ? 116 : 165, borderColor: accentColor }]}>
      <Svg width="100%" height="100%" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="duaSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        {renderSceneContent()}
      </Svg>
      {!compact && (
        <View style={[styles.captionPill, { backgroundColor: isDark ? 'rgba(5,9,20,0.72)' : 'rgba(255,255,255,0.8)' }]}>
          <TextCaption color={isDark ? '#F8FAFC' : '#0F172A'} />
        </View>
      )}
    </View>
  );
};

import { Text } from 'react-native';

const TextCaption: React.FC<{ color: string }> = ({ color }) => (
  <Text style={[styles.captionText, { color }]}>تصاوير رمزية لتقريب المعنى</Text>
);

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  captionPill: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
  },
  captionText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
