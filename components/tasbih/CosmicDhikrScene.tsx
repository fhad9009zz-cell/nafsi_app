import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { TasbihVisualSceneId } from '@/types/phase4';

interface CosmicDhikrSceneProps {
  sceneId: TasbihVisualSceneId;
  count: number;
  target: number;
  width: number;
  height: number;
}

export function CosmicDhikrScene({
  sceneId,
  count,
  target,
  width,
  height,
}: CosmicDhikrSceneProps) {
  const progress = Math.max(0, Math.min(1, count / Math.max(1, target)));
  const tapPop = useSharedValue(1);

  useEffect(() => {
    if (count === 0) return;
    tapPop.value = withSequence(
      withTiming(1.035, { duration: 90 }),
      withTiming(1, { duration: 180 })
    );
  }, [count, tapPop]);

  const animatedWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapPop.value }],
  }));

  const w = Math.max(280, width);
  const h = Math.max(220, height);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, animatedWrapStyle]}
    >
      <Svg width={w} height={h}>
        {sceneId === 'sea_foam' ? (
          <G>
            <Defs>
              <LinearGradient id="seaSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.7 ? '#246A84' : '#354857'} />
                <Stop offset="100%" stopColor={progress > 0.7 ? '#9AD7E5' : '#738A96'} />
              </LinearGradient>
              <LinearGradient id="seaWater" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.6 ? '#2B8DA8' : '#3E5B69'} />
                <Stop offset="100%" stopColor="#123C4C" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#seaSky)" />
            <Circle
              cx={w * 0.5}
              cy={h * 0.42}
              r={42 + progress * 35}
              fill="rgba(255, 236, 179, 0.3)"
              opacity={progress}
            />
            <Path
              d={`M 0 ${h * 0.52} Q ${w * 0.25} ${h * (0.48 + 0.04 * (1 - progress))}, ${w * 0.5} ${h * 0.52} T ${w} ${h * 0.52} L ${w} ${h} L 0 ${h} Z`}
              fill="url(#seaWater)"
            />
            {/* زبد البحر الذي يتلاشى مع كل تسبيحة */}
            <G opacity={Math.max(0, 1 - progress * 1.05)}>
              {[0.12, 0.24, 0.36, 0.48, 0.62, 0.74, 0.86].map((xp, idx) => (
                <Ellipse
                  key={idx}
                  cx={w * xp}
                  cy={h * (0.55 + (idx % 3) * 0.06) - progress * 24}
                  rx={28 * (1 - progress * 0.6)}
                  ry={10 * (1 - progress * 0.6)}
                  fill="#E8ECEF"
                />
              ))}
            </G>
          </G>
        ) : null}

        {sceneId === 'paradise_plants' ? (
          <G>
            <Defs>
              <LinearGradient id="qaSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#2D5F73" />
                <Stop offset="100%" stopColor="#F1DEB4" />
              </LinearGradient>
              <LinearGradient id="qaGround" x1="0" y1="0" x2="0" y2="1">
                <Stop
                  offset="0%"
                  stopColor={progress > 0.35 ? '#4E8D65' : '#D2B47C'}
                />
                <Stop
                  offset="100%"
                  stopColor={progress > 0.35 ? '#2E6143' : '#9E7E4D'}
                />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#qaSky)" />
            <Path
              d={`M 0 ${h * 0.58} Q ${w * 0.5} ${h * 0.52}, ${w} ${h * 0.58} L ${w} ${h} L 0 ${h} Z`}
              fill="url(#qaGround)"
            />
            {/* نخلات غراس الجنة تنبت وتطول مع كل ضغطة */}
            {[0.16, 0.32, 0.5, 0.68, 0.84].map((xp, idx) => {
              const threshold = idx * 0.16;
              const treeGrowth = Math.max(0, Math.min(1, (progress - threshold) / 0.35));
              if (treeGrowth <= 0.02) return null;
              const baseY = h * 0.64 + (idx % 2) * 18;
              const topY = baseY - 72 * treeGrowth;
              return (
                <G key={idx}>
                  <Path
                    d={`M ${w * xp} ${baseY} Q ${w * xp + 4} ${(baseY + topY) / 2}, ${w * xp} ${topY}`}
                    stroke="#6F5138"
                    strokeWidth={5}
                    fill="none"
                  />
                  <Path
                    d={`M ${w * xp} ${topY} Q ${w * xp - 22 * treeGrowth} ${topY - 12}, ${w * xp - 28 * treeGrowth} ${topY + 8}`}
                    stroke="#4C9366"
                    strokeWidth={4}
                    fill="none"
                  />
                  <Path
                    d={`M ${w * xp} ${topY} Q ${w * xp + 22 * treeGrowth} ${topY - 12}, ${w * xp + 28 * treeGrowth} ${topY + 8}`}
                    stroke="#4C9366"
                    strokeWidth={4}
                    fill="none"
                  />
                  <Circle cx={w * xp} cy={topY - 4} r={7 * treeGrowth} fill="#5EA878" />
                </G>
              );
            })}
          </G>
        ) : null}

        {sceneId === 'autumn_tree' ? (
          <G>
            <Defs>
              <LinearGradient id="autumnSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.6 ? '#3E7A7E' : '#584B47'} />
                <Stop offset="100%" stopColor={progress > 0.6 ? '#DCEAD8' : '#C2A68C'} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#autumnSky)" />
            {/* غصن شجرة */}
            <Path
              d={`M ${w * 0.06} ${h * 0.44} Q ${w * 0.42} ${h * 0.36}, ${w * 0.88} ${h * 0.42}`}
              stroke="#5C4433"
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d={`M ${w * 0.42} ${h * 0.39} Q ${w * 0.56} ${h * 0.25}, ${w * 0.72} ${h * 0.22}`}
              stroke="#5C4433"
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
            {/* أوراق يابسة تتساقط وتذوب */}
            {[0.22, 0.34, 0.48, 0.6, 0.74, 0.82].map((xp, idx) => {
              const fallOffset = Math.max(0, progress - idx * 0.1) * 140;
              const leafAlpha = Math.max(0, 1 - progress * (1.1 + idx * 0.12));
              return (
                <Ellipse
                  key={idx}
                  cx={w * xp}
                  cy={h * 0.38 + fallOffset}
                  rx={9}
                  ry={5}
                  fill="#8C593A"
                  opacity={leafAlpha}
                />
              );
            })}
            {/* براعم ربيعية خضراء تظهر عند نقاء الغصن */}
            {progress > 0.35 ? (
              <G opacity={Math.min(1, (progress - 0.35) * 1.6)}>
                <Circle cx={w * 0.36} cy={h * 0.36} r={7} fill="#6DB57D" />
                <Circle cx={w * 0.55} cy={h * 0.34} r={8} fill="#7DC78C" />
                <Circle cx={w * 0.72} cy={h * 0.22} r={7} fill="#6DB57D" />
                <Circle cx={w * 0.84} cy={h * 0.4} r={8} fill="#7DC78C" />
              </G>
            ) : null}
          </G>
        ) : null}

        {sceneId === 'throne_treasure' ? (
          <G>
            <Defs>
              <LinearGradient id="cosmicBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0C1124" />
                <Stop offset="100%" stopColor="#1D2A4D" />
              </LinearGradient>
              <RadialGradient id="gateGlow" cx="50%" cy="46%" r="48%">
                <Stop offset="0%" stopColor="#FFE99B" stopOpacity={0.25 + progress * 0.7} />
                <Stop offset="100%" stopColor="#FFE99B" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#cosmicBg)" />
            <Rect x={0} y={0} width={w} height={h} fill="url(#gateGlow)" />
            {/* باب مشرق ينفتح مع الذكر */}
            <Path
              d={`M ${w * 0.38} ${h * 0.72} L ${w * 0.38} ${h * 0.36} Q ${w * 0.5} ${h * 0.22}, ${w * 0.62} ${h * 0.36} L ${w * 0.62} ${h * 0.72} Z`}
              fill={`rgba(255, 224, 140, ${(0.22 + progress * 0.68).toFixed(2)})`}
              stroke="#E5BD67"
              strokeWidth={3}
            />
            {/* طبقات الضباب التي تنقشع يميناً ويساراً */}
            <Ellipse
              cx={w * (0.38 - progress * 0.34)}
              cy={h * 0.48}
              rx={w * 0.34}
              ry={h * 0.24}
              fill="rgba(22, 29, 52, 0.86)"
            />
            <Ellipse
              cx={w * (0.62 + progress * 0.34)}
              cy={h * 0.48}
              rx={w * 0.34}
              ry={h * 0.24}
              fill="rgba(22, 29, 52, 0.86)"
            />
          </G>
        ) : null}

        {sceneId === 'broken_ring' ? (
          <G>
            <Rect x={0} y={0} width={w} height={h} fill="#10151E" />
            <Circle
              cx={w * 0.5}
              cy={h * 0.45}
              r={26 + progress * 68}
              fill={`rgba(255, 252, 235, ${(0.12 + progress * 0.55).toFixed(2)})`}
            />
            {/* الحلقات السبع الداخلية */}
            {[20, 30, 40, 50, 60, 70, 80].map((r, i) => (
              <Circle
                key={i}
                cx={w * 0.5}
                cy={h * 0.45}
                r={r}
                stroke={progress >= 0.98 ? '#FFF3C4' : '#3C4B5E'}
                strokeWidth={1.6}
                fill="none"
              />
            ))}
            {/* الحلقة المعدنية المبهمة تنشطر لنصفين عند 100% */}
            <Path
              d={`M ${w * 0.5 - progress * 24} ${h * 0.45 - 92} A 92 92 0 0 0 ${w * 0.5 - progress * 24} ${h * 0.45 + 92}`}
              stroke="#8B96A4"
              strokeWidth={8}
              fill="none"
            />
            <Path
              d={`M ${w * 0.5 + progress * 24} ${h * 0.45 - 92} A 92 92 0 0 1 ${w * 0.5 + progress * 24} ${h * 0.45 + 92}`}
              stroke="#8B96A4"
              strokeWidth={8}
              fill="none"
            />
          </G>
        ) : null}

        {sceneId === 'heavy_scale' ? (
          <G>
            <Defs>
              <LinearGradient id="scaleBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#1B212A" />
                <Stop offset="100%" stopColor="#2F3B47" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#scaleBg)" />
            {/* عمود الميزان */}
            <Line
              x1={w * 0.5}
              y1={h * 0.2}
              x2={w * 0.5}
              y2={h * 0.72}
              stroke="#D8B364"
              strokeWidth={4}
            />
            {/* ذراع الميزان يميل لجهة الحسنات مع الثقل */}
            <Line
              x1={w * 0.24}
              y1={h * (0.34 - progress * 0.06)}
              x2={w * 0.76}
              y2={h * (0.34 + progress * 0.09)}
              stroke="#F3D88B"
              strokeWidth={4}
            />
            {/* الكفة اليسرى الخفيفة */}
            <Ellipse
              cx={w * 0.24}
              cy={h * (0.5 - progress * 0.06)}
              rx={28}
              ry={8}
              fill="#7A8694"
            />
            {/* الكفة اليمنى الثقيلة بالذكر */}
            <Circle
              cx={w * 0.76}
              cy={h * (0.48 + progress * 0.09)}
              r={10 + progress * 14}
              fill="#FCE292"
              opacity={0.45 + progress * 0.5}
            />
            <Ellipse
              cx={w * 0.76}
              cy={h * (0.52 + progress * 0.09)}
              rx={32}
              ry={9}
              fill="#D8B364"
            />
          </G>
        ) : null}
      </Svg>
    </Animated.View>
  );
}
