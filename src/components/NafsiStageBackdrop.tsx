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
import Animated from 'react-native-reanimated';
import {
  STAR_FIELD,
  StageAtmosphere,
  buildCrescentPath,
  computeQuadraticPoint,
} from '../utils/nafsiStageTheme';
import { DhikrEffectType } from '../data/stageDhikrPresets';

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style'];

interface NafsiSkyLayerProps {
  atmosphere: StageAtmosphere;
  celestialIsSun: boolean;
  celestialArcProgress: number;
  cloudStyle: AnimatedViewStyle;
  starStyle: AnimatedViewStyle;
}

interface NafsiTerrainLayerProps {
  atmosphere: StageAtmosphere;
  calmFactor: number;
  effectType: DhikrEffectType;
  effectColor: string;
  presetCount: number;
  rippleStyle: AnimatedViewStyle;
  auraBreathStyle: AnimatedViewStyle;
  effectParticleStyle: AnimatedViewStyle;
}

export const NafsiSkyLayer: React.FC<NafsiSkyLayerProps> = ({
  atmosphere,
  celestialIsSun,
  celestialArcProgress,
  cloudStyle,
  starStyle,
}) => {
  const celestialPos = computeQuadraticPoint(
    celestialArcProgress,
    { x: 28, y: 170 },
    { x: 160, y: -28 },
    { x: 292, y: 170 }
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 420"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="nafsiUnifiedSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={atmosphere.skyTop} />
            <Stop offset="42%" stopColor={atmosphere.skyMid} />
            <Stop offset="78%" stopColor={atmosphere.skyBottom} />
            <Stop offset="100%" stopColor={atmosphere.terraceBase} />
          </LinearGradient>
          <RadialGradient id="horizonAmbient" cx="50%" cy="68%" r="60%">
            <Stop offset="0%" stopColor={atmosphere.horizonGlow} stopOpacity="0.34" />
            <Stop offset="100%" stopColor={atmosphere.skyBottom} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="celestialOrb" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={atmosphere.celestialColor} stopOpacity="0.65" />
            <Stop offset="100%" stopColor={atmosphere.skyMid} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="320" height="420" fill="url(#nafsiUnifiedSky)" />
        <Rect x="0" y="140" width="320" height="240" fill="url(#horizonAmbient)" />
        <Path
          d="M 28 170 Q 160 -28 292 170"
          fill="none"
          stroke={atmosphere.celestialColor}
          strokeWidth="0.8"
          strokeDasharray="3 6"
          strokeOpacity="0.16"
        />
        <Circle cx={celestialPos.x} cy={celestialPos.y} r="28" fill="url(#celestialOrb)" />
        <Circle cx={celestialPos.x} cy={celestialPos.y} r="15" fill={atmosphere.celestialColor} fillOpacity="0.18" />
        {celestialIsSun ? (
          <Circle cx={celestialPos.x} cy={celestialPos.y} r="9" fill={atmosphere.celestialColor} />
        ) : (
          <Path d={buildCrescentPath(celestialPos.x, celestialPos.y, 9.5)} fill={atmosphere.celestialColor} />
        )}
      </Svg>

      {atmosphere.starOpacityBase > 0.06 && (
        <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid slice">
            {STAR_FIELD.map((star, idx) => (
              <Polygon
                key={`star-${idx}`}
                points={`${star.x},${star.y - star.s} ${star.x + star.s * 0.55},${star.y} ${star.x},${star.y + star.s} ${star.x - star.s * 0.55},${star.y}`}
                fill={atmosphere.celestialColor}
                fillOpacity={atmosphere.starOpacityBase}
              />
            ))}
          </Svg>
        </Animated.View>
      )}

      <Animated.View style={[styles.cloudLayer, cloudStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
          <Path
            d="M 24 58 Q 34 44 52 46 Q 64 34 84 42 Q 100 44 106 56 Q 116 60 110 68 L 22 68 Q 16 62 24 58 Z"
            fill={atmosphere.auraSecondary}
            fillOpacity={atmosphere.cloudOpacityBase}
          />
          <Path
            d="M 210 46 Q 220 34 236 36 Q 248 26 266 32 Q 280 34 286 46 Q 296 50 288 58 L 208 58 Q 202 52 210 46 Z"
            fill={atmosphere.auraPrimary}
            fillOpacity={atmosphere.cloudOpacityBase}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

export const NafsiTerrainLayer: React.FC<NafsiTerrainLayerProps> = ({
  atmosphere,
  calmFactor,
  effectType,
  effectColor,
  presetCount,
  rippleStyle,
  auraBreathStyle,
  effectParticleStyle,
}) => {
  const effectStep = Math.min(1, presetCount / 10);

  const renderDhikrEffectLayer = (): React.ReactElement => {
    if (effectType === 'sea-ripple') {
      return (
        <G>
          {[0, 1, 2].map((ringIdx) => (
            <Ellipse
              key={`sea-${ringIdx}`}
              cx="160"
              cy="196"
              rx={46 + ringIdx * 24 + effectStep * 14}
              ry={7 + ringIdx * 3.5}
              fill="none"
              stroke={effectColor}
              strokeWidth="1.2"
              strokeOpacity={0.42 - ringIdx * 0.1 + effectStep * 0.25}
            />
          ))}
        </G>
      );
    }

    if (effectType === 'mist-clear') {
      const gap = effectStep * 36;
      const mistOpacity = Math.max(0.08, 0.42 - effectStep * 0.28);
      return (
        <G>
          <Ellipse cx={116 - gap} cy="128" rx="34" ry="14" fill="#94A3B8" fillOpacity={mistOpacity} />
          <Ellipse cx={204 + gap} cy="134" rx="34" ry="14" fill="#94A3B8" fillOpacity={mistOpacity} />
          <Circle cx="160" cy="136" r={34 + effectStep * 28} fill={effectColor} fillOpacity={0.08 + effectStep * 0.14} />
        </G>
      );
    }

    if (effectType === 'shield-expand') {
      return (
        <G>
          <Polygon
            points="160,74 214,106 214,166 160,198 106,166 106,106"
            fill="none"
            stroke={effectColor}
            strokeWidth={1.1 + effectStep * 1.1}
            strokeOpacity={0.28 + effectStep * 0.48}
          />
          <Circle
            cx="160"
            cy="136"
            r={58 + effectStep * 12}
            fill="none"
            stroke={effectColor}
            strokeWidth="1.2"
            strokeOpacity={0.22 + effectStep * 0.35}
          />
        </G>
      );
    }

    if (effectType === 'golden-bloom') {
      return (
        <G>
          <Polygon
            points="160,46 118,186 202,186"
            fill={effectColor}
            fillOpacity={0.07 + effectStep * 0.14}
          />
          {[116, 160, 204].map((xPos, idx) => (
            <Polygon
              key={`petal-${idx}`}
              points={`${xPos},${84 - idx * 6} ${xPos + 3.5},${89 - idx * 6} ${xPos},${94 - idx * 6} ${xPos - 3.5},${89 - idx * 6}`}
              fill={effectColor}
              fillOpacity={0.45 + effectStep * 0.5}
            />
          ))}
        </G>
      );
    }

    if (effectType === 'ascending-light') {
      return (
        <G>
          <Polygon
            points="160,34 134,160 186,160"
            fill={effectColor}
            fillOpacity={0.08 + effectStep * 0.14}
          />
          <Circle cx="136" cy="96" r="2.6" fill={effectColor} fillOpacity={0.5 + effectStep * 0.4} />
          <Circle cx="184" cy="96" r="2.6" fill={effectColor} fillOpacity={0.5 + effectStep * 0.4} />
        </G>
      );
    }

    return (
      <Circle
        cx="160"
        cy="138"
        r={48 + effectStep * 18}
        fill={effectColor}
        fillOpacity={0.07 + effectStep * 0.1}
      />
    );
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.terrainContainer]} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 240"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="characterAura" cx="50%" cy="56%" r="48%">
            <Stop offset="0%" stopColor={effectColor} stopOpacity={String(0.18 + calmFactor * 0.34)} />
            <Stop offset="65%" stopColor={atmosphere.auraSecondary} stopOpacity={String(0.06 + calmFactor * 0.12)} />
            <Stop offset="100%" stopColor={atmosphere.skyBottom} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* سلسلة الجبال الثلاثية وظل نخلة هادئة في الأفق البعيد */}
        <Path
          d="M 0 156 Q 58 130 124 148 Q 186 126 250 146 Q 288 134 320 150 L 320 200 L 0 200 Z"
          fill={atmosphere.distantRidge}
          fillOpacity="0.88"
        />
        <Path
          d="M 46 154 Q 47 138 45 124 M 45 124 Q 35 120 31 126 M 45 124 Q 55 120 59 126 M 45 124 Q 38 114 34 117 M 45 124 Q 52 114 56 117"
          fill="none"
          stroke={atmosphere.midRidge}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <Path
          d="M 0 174 Q 76 152 156 170 Q 236 150 320 168 L 320 200 L 0 200 Z"
          fill={atmosphere.midRidge}
          fillOpacity="0.96"
        />

        {/* الشرفة الأرضية النظيفة وخطوط المنظور */}
        <Rect x="0" y="186" width="320" height="54" fill={atmosphere.terraceBase} />
        <Line x1="0" y1="186" x2="320" y2="186" stroke={atmosphere.terraceEdge} strokeWidth="1.2" />
        <Line x1="160" y1="186" x2="65" y2="240" stroke={atmosphere.terraceEdge} strokeWidth="0.8" strokeOpacity="0.32" />
        <Line x1="160" y1="186" x2="255" y2="240" stroke={atmosphere.terraceEdge} strokeWidth="0.8" strokeOpacity="0.32" />

        <Ellipse cx="160" cy="197" rx={38 + calmFactor * 16} ry="8" fill={effectColor} fillOpacity={0.11 + calmFactor * 0.14} />
        <Circle cx="160" cy="140" r={54 + calmFactor * 24} fill="url(#characterAura)" />

        {renderDhikrEffectLayer()}
      </Svg>

      <Animated.View style={[styles.auraRingBox, auraBreathStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 160 160">
          <Circle cx="80" cy="80" r="56" fill="none" stroke={effectColor} strokeWidth="1.15" strokeOpacity={0.22 + calmFactor * 0.28} />
          <Circle cx="80" cy="80" r="44" fill="none" stroke={atmosphere.auraSecondary} strokeWidth="0.85" strokeOpacity={0.16 + calmFactor * 0.22} />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, effectParticleStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          <Polygon points="128,112 131,117 128,122 125,117" fill={effectColor} />
          <Polygon points="192,108 195,113 192,118 189,113" fill={effectColor} />
          <Circle cx="160" cy="96" r="2.2" fill={atmosphere.ringAccent} />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.auraRingBox, rippleStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 160 160">
          <Circle cx="80" cy="80" r="52" fill="none" stroke={effectColor} strokeWidth="2.2" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  terrainContainer: {
    alignItems: 'center',
  },
  cloudLayer: {
    position: 'absolute',
    top: 38,
    right: -14,
    left: -14,
    height: 115,
  },
  auraRingBox: {
    position: 'absolute',
    width: 170,
    height: 170,
    top: '50%',
    marginTop: -66,
  },
});
