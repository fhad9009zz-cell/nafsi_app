import React from 'react';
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
import { TasbihSceneArchetype } from '../../data/tasbihScenesData';

interface TasbihNatureScenesProps {
  archetype: TasbihSceneArchetype;
  progress: number; // 0 .. 1
  count: number;
  accent: string;
  secondaryAccent: string;
  isDark: boolean;
}

export const TasbihNatureScenes: React.FC<TasbihNatureScenesProps> = ({
  archetype,
  progress,
  count,
  accent,
  secondaryAccent,
  isDark,
}) => {
  const skyTop = isDark ? '#050914' : '#E0F2FE';
  const skyBottom = isDark ? '#111C35' : '#FEF3C7';
  const gold = '#F5C451';
  const cyan = '#38BDF8';
  const violet = '#A78BFA';
  const palmGreen = isDark ? '#34D399' : '#15803D';

  if (archetype === 'ocean-foam' || archetype === 'storm-shore-wash') {
    const foamCount = Math.max(0, Math.round((1 - progress) * 14));
    const seaColor = isDark ? '#0C2D48' : '#0284C7';
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="seaSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="320" height="200" fill="url(#seaSky)" />
        <Circle cx="255" cy="48" r={16 + progress * 10} fill={gold} fillOpacity={0.25 + progress * 0.55} />
        <Path
          d={`M 0 118 Q 80 ${106 + (1 - progress) * 10} 160 118 T 320 118 L 320 200 L 0 200 Z`}
          fill={seaColor}
          fillOpacity="0.88"
        />
        <Path
          d={`M 0 144 Q 90 ${136 + (1 - progress) * 8} 180 144 T 320 144 L 320 200 L 0 200 Z`}
          fill={cyan}
          fillOpacity={0.25 + progress * 0.35}
        />
        {Array.from({ length: foamCount }).map((_, i) => (
          <Circle
            key={`foam-${i}`}
            cx={24 + ((i * 23) % 276)}
            cy={124 + ((i * 17) % 44)}
            r={4 + (i % 4) * 2}
            fill="#F8FAFC"
            fillOpacity={0.65 * (1 - progress * 0.6)}
          />
        ))}
      </Svg>
    );
  }

  if (archetype === 'paradise-palms') {
    const treesToShow = Math.min(7, Math.max(1, count));
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="palmSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="320" height="200" fill="url(#palmSky)" />
        <Circle cx="160" cy="64" r={36 + progress * 34} fill={gold} fillOpacity={0.14 + progress * 0.28} />
        <Path d="M 0 158 Q 160 142 320 158 L 320 200 L 0 200 Z" fill={isDark ? '#142B2D' : '#A7F3D0'} />
        {Array.from({ length: treesToShow }).map((_, i) => {
          const x = 44 + i * 38;
          const height = 44 + (i % 3) * 10;
          const topY = 160 - height;
          return (
            <G key={`palm-${i}`}>
              <Path d={`M ${x} 162 Q ${x + 3} ${topY + 20} ${x} ${topY}`} stroke={gold} strokeWidth="3.5" fill="none" />
              <Path d={`M ${x} ${topY} Q ${x - 16} ${topY - 6} ${x - 20} ${topY + 6}`} stroke={palmGreen} strokeWidth="2.5" fill="none" />
              <Path d={`M ${x} ${topY} Q ${x + 16} ${topY - 6} ${x + 20} ${topY + 6}`} stroke={palmGreen} strokeWidth="2.5" fill="none" />
              <Path d={`M ${x} ${topY} Q ${x - 10} ${topY - 14} ${x - 15} ${topY - 10}`} stroke={palmGreen} strokeWidth="2.5" fill="none" />
              <Path d={`M ${x} ${topY} Q ${x + 10} ${topY - 14} ${x + 15} ${topY - 10}`} stroke={palmGreen} strokeWidth="2.5" fill="none" />
              <Circle cx={x - 3} cy={topY + 4} r="2.2" fill={gold} />
              <Circle cx={x + 3} cy={topY + 4} r="2.2" fill={gold} />
            </G>
          );
        })}
      </Svg>
    );
  }

  if (archetype === 'golden-scale') {
    const tilt = Math.min(14, 2 + progress * 12);
    const leftY = 82 - tilt;
    const rightY = 82 + tilt;
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={skyTop} />
        <Circle cx="160" cy="96" r={45 + progress * 30} fill={gold} fillOpacity={0.12 + progress * 0.25} />
        <Line x1="160" y1="42" x2="160" y2="168" stroke={gold} strokeWidth="4" />
        <Rect x="122" y="166" width="76" height="8" rx="4" fill={gold} />
        <Line x1="82" y1={leftY} x2="238" y2={rightY} stroke={gold} strokeWidth="3.5" />
        <Circle cx="160" cy="82" r="6" fill={cyan} />
        <Path d={`M 62 ${leftY + 34} Q 82 ${leftY + 46} 102 ${leftY + 34}`} stroke={secondaryAccent} strokeWidth="3" fill="none" />
        <Line x1="82" y1={leftY} x2="66" y2={leftY + 34} stroke={secondaryAccent} strokeWidth="1.5" />
        <Line x1="82" y1={leftY} x2="98" y2={leftY + 34} stroke={secondaryAccent} strokeWidth="1.5" />
        <Path d={`M 218 ${rightY + 34} Q 238 ${rightY + 48} 258 ${rightY + 34}`} stroke={gold} strokeWidth="3.5" fill="none" />
        <Line x1="238" y1={rightY} x2="222" y2={rightY + 34} stroke={gold} strokeWidth="1.5" />
        <Line x1="238" y1={rightY} x2="254" y2={rightY + 34} stroke={gold} strokeWidth="1.5" />
        <Circle cx="238" cy={rightY + 26} r={7 + progress * 7} fill={gold} fillOpacity="0.88" />
      </Svg>
    );
  }

  if (archetype === 'royal-treasure') {
    const open = count > 0;
    const gems = Math.min(8, Math.max(1, count));
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={skyTop} />
        <Circle cx="160" cy="108" r={open ? 72 : 38} fill={gold} fillOpacity={open ? 0.3 : 0.1} />
        <Rect x="104" y="108" width="112" height="54" rx="8" fill="#1E293B" stroke={gold} strokeWidth="2.5" />
        <Path
          d={open ? 'M 102 108 Q 160 54 218 108 Z' : 'M 102 108 Q 160 80 218 108 Z'}
          fill="#273652"
          stroke={gold}
          strokeWidth="2.5"
        />
        {open &&
          Array.from({ length: gems }).map((_, i) => {
            const gx = 122 + (i % 4) * 24;
            const gy = 98 - Math.floor(i / 4) * 14;
            return (
              <Polygon
                key={`gem-${i}`}
                points={`${gx},${gy - 6} ${gx + 5},${gy} ${gx},${gy + 6} ${gx - 5},${gy}`}
                fill={i % 2 === 0 ? gold : cyan}
              />
            );
          })}
      </Svg>
    );
  }

  if (archetype === 'twin-lighthouses') {
    const beamH = 35 + progress * 75;
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={skyTop} />
        <Polygon points={`104,116 ${104 - 18},${116 - beamH} ${104 + 18},${116 - beamH}`} fill={gold} fillOpacity={0.22 + progress * 0.45} />
        <Polygon points={`216,116 ${216 - 18},${116 - beamH} ${216 + 18},${116 - beamH}`} fill={cyan} fillOpacity={0.22 + progress * 0.45} />
        <Rect x="94" y="118" width="20" height="58" rx="4" fill={isDark ? '#1E293B' : '#CBD5E1'} stroke={gold} strokeWidth="2" />
        <Circle cx="104" cy="114" r="6" fill={gold} />
        <Rect x="206" y="118" width="20" height="58" rx="4" fill={isDark ? '#1E293B' : '#CBD5E1'} stroke={cyan} strokeWidth="2" />
        <Circle cx="216" cy="114" r="6" fill={cyan} />
      </Svg>
    );
  }

  if (archetype === 'cosmic-four-layers') {
    const step = Math.min(3, count);
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Defs>
          <RadialGradient id="cosmicGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={violet} stopOpacity={String(0.2 + step * 0.2)} />
            <Stop offset="100%" stopColor={skyTop} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="320" height="200" fill={skyTop} />
        <Circle cx="160" cy="100" r="85" fill="url(#cosmicGlow)" />
        {[32, 54, 76].map((r, i) => (
          <Circle
            key={`orbit-${r}`}
            cx="160"
            cy="100"
            r={r}
            fill="none"
            stroke={i === 0 ? gold : i === 1 ? cyan : violet}
            strokeWidth={i < step ? '2.2' : '1'}
            strokeDasharray={i < step ? undefined : '4 5'}
            strokeOpacity={i < step ? 0.9 : 0.35}
          />
        ))}
        {[
          { x: 56, y: 40 },
          { x: 264, y: 40 },
          { x: 48, y: 156 },
          { x: 272, y: 156 },
          { x: 160, y: 26 },
        ].map((st, idx) => (
          <Polygon
            key={`cs-${idx}`}
            points={`${st.x},${st.y - 5} ${st.x + 3},${st.y} ${st.x},${st.y + 5} ${st.x - 3},${st.y}`}
            fill={gold}
            fillOpacity={0.35 + progress * 0.65}
          />
        ))}
        <Path d="M 24 172 Q 160 156 296 172" stroke={gold} strokeWidth={1.5 + step * 0.8} fill="none" />
      </Svg>
    );
  }

  if (archetype === 'race-drops' || archetype === 'dust-storm-rain') {
    const drops = Math.min(10, Math.max(2, count));
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={skyTop} />
        <Circle cx="160" cy="60" r={28 + progress * 34} fill={accent} fillOpacity={0.15 + progress * 0.3} />
        {Array.from({ length: drops }).map((_, i) => {
          const dx = 42 + i * 26;
          const dy = 48 + ((i * 19) % 58);
          return <Circle key={`drop-${i}`} cx={dx} cy={dy} r="4.5" fill={cyan} fillOpacity="0.85" />;
        })}
        <Path
          d="M 0 154 Q 160 134 320 154 L 320 200 L 0 200 Z"
          fill={progress > 0.4 ? palmGreen : isDark ? '#27272A' : '#CBD5E1'}
          fillOpacity="0.72"
        />
        <Ellipse cx={60 + progress * 200} cy="166" rx="14" ry="5" fill={gold} fillOpacity="0.9" />
      </Svg>
    );
  }

  // sunrise-sunset-crown / sun-over-earth
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200">
      <Defs>
        <LinearGradient id="horizonSolar" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={skyTop} />
          <Stop offset="100%" stopColor={skyBottom} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="320" height="200" fill="url(#horizonSolar)" />
      <Circle cx="160" cy={136 - progress * 54} r={22 + progress * 14} fill={gold} fillOpacity="0.9" />
      <Circle cx="160" cy={136 - progress * 54} r={38 + progress * 26} fill={accent} fillOpacity="0.22" />
      <Path d="M 0 144 Q 160 116 320 144 L 320 200 L 0 200 Z" fill={isDark ? '#0D1B35' : '#64748B'} />
      <Polygon points="160,34 167,46 160,58 153,46" fill={gold} fillOpacity={0.3 + progress * 0.7} />
    </Svg>
  );
};
