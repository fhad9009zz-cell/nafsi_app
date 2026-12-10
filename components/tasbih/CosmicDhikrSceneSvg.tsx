import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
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
import { CosmicDhikrExtraSvg } from '@/components/tasbih/CosmicDhikrExtraSvg';
import type { TasbihVisualSceneId } from '@/types/phase4';

interface CosmicDhikrSceneProps {
  sceneId: TasbihVisualSceneId;
  count: number;
  target: number;
  width: number;
  height: number;
}

export function CosmicDhikrSceneSvg({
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
      withTiming(1.025, { duration: 80 }),
      withTiming(1, { duration: 160 })
    );
  }, [count, tapPop]);

  const animatedWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapPop.value }],
  }));

  const w = Math.max(280, width);
  const h = Math.max(190, height);
  const tilt = progress * 14;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, animatedWrapStyle]}
    >
      <Svg width={w} height={h}>
        {sceneId === 'sea_foam' ? (
          <G>
            <Defs>
              <LinearGradient id="seaSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.6 ? '#205F7A' : '#314453'} />
                <Stop offset="100%" stopColor={progress > 0.6 ? '#B6E3EC' : '#7E95A0'} />
              </LinearGradient>
              <LinearGradient id="seaBodyGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.5 ? '#268CA6' : '#3B5866'} />
                <Stop offset="100%" stopColor="#103647" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#seaSkyGrad)" />
            <Circle cx={w * 0.5} cy={h * 0.42} r={28 + progress * 24} fill="#FFE9A3" opacity={0.25 + progress * 0.55} />
            <Path
              d={`M 0 ${h * 0.54} Q ${w * 0.25} ${h * (0.48 + 0.05 * (1 - progress))}, ${w * 0.5} ${h * 0.54} T ${w} ${h * 0.54} L ${w} ${h} L 0 ${h} Z`}
              fill="url(#seaBodyGrad)"
            />
            <Path
              d={`M ${w * 0.08} ${h * 0.68} Q ${w * 0.35} ${h * 0.64}, ${w * 0.65} ${h * 0.7} T ${w * 0.94} ${h * 0.68}`}
              stroke="#BCEEF7"
              strokeWidth={2}
              opacity={0.45 + progress * 0.4}
              fill="none"
            />
            <G opacity={Math.max(0, 1 - progress * 1.05)}>
              {[0.12, 0.24, 0.38, 0.52, 0.66, 0.78, 0.89].map((xp, idx) => (
                <G key={idx}>
                  <Ellipse
                    cx={w * xp}
                    cy={h * (0.56 + (idx % 3) * 0.07) - progress * 24}
                    rx={24 * (1 - progress * 0.6)}
                    ry={9 * (1 - progress * 0.6)}
                    fill="#F1F5F9"
                  />
                  <Circle
                    cx={w * xp - 10}
                    cy={h * (0.52 + (idx % 2) * 0.08) - progress * 34}
                    r={4 * (1 - progress * 0.5)}
                    fill="#FFFFFF"
                  />
                </G>
              ))}
            </G>
          </G>
        ) : null}

        {sceneId === 'paradise_plants' ? (
          <G>
            <Defs>
              <LinearGradient id="qaSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#265A70" />
                <Stop offset="100%" stopColor="#F3DFB5" />
              </LinearGradient>
              <LinearGradient id="qaGroundGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.3 ? '#4C8E64' : '#D1B177'} />
                <Stop offset="100%" stopColor={progress > 0.3 ? '#295D3E' : '#9B7A47'} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#qaSkyGrad)" />
            <Path d={`M 0 ${h * 0.62} Q ${w * 0.5} ${h * 0.55}, ${w} ${h * 0.62} L ${w} ${h} L 0 ${h} Z`} fill="url(#qaGroundGrad)" />
            {[0.18, 0.34, 0.5, 0.66, 0.82].map((xp, idx) => {
              const g = Math.max(0, Math.min(1, (progress - idx * 0.15) / 0.35));
              if (g <= 0.03) return null;
              const baseY = h * 0.72 + (idx % 2) * 14;
              const topY = baseY - 82 * g;
              return (
                <G key={idx}>
                  <Path d={`M ${w * xp} ${baseY} Q ${w * xp + 6} ${(baseY + topY) / 2}, ${w * xp} ${topY}`} stroke="#6E4E34" strokeWidth={5.5} fill="none" />
                  <Path d={`M ${w * xp} ${topY} Q ${w * xp - 24 * g} ${topY - 12}, ${w * xp - 30 * g} ${topY + 10}`} stroke="#4B9465" strokeWidth={4} fill="none" />
                  <Path d={`M ${w * xp} ${topY} Q ${w * xp + 24 * g} ${topY - 12}, ${w * xp + 30 * g} ${topY + 10}`} stroke="#4B9465" strokeWidth={4} fill="none" />
                  <Path d={`M ${w * xp} ${topY} Q ${w * xp - 12 * g} ${topY - 22}, ${w * xp - 14 * g} ${topY - 26 * g}`} stroke="#61AB7B" strokeWidth={3.5} fill="none" />
                  <Circle cx={w * xp} cy={topY - 2} r={6 * g} fill="#C88D32" />
                </G>
              );
            })}
          </G>
        ) : null}

        {sceneId === 'autumn_tree' ? (
          <G>
            <Defs>
              <LinearGradient id="autSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={progress > 0.6 ? '#35747B' : '#534642'} />
                <Stop offset="100%" stopColor={progress > 0.6 ? '#D9EAD6' : '#C7AC92'} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#autSky)" />
            <Path d={`M ${w * 0.05} ${h * 0.56} Q ${w * 0.42} ${h * 0.44}, ${w * 0.88} ${h * 0.52}`} stroke="#5C4433" strokeWidth={10} strokeLinecap="round" fill="none" />
            <Path d={`M ${w * 0.42} ${h * 0.47} Q ${w * 0.56} ${h * 0.28}, ${w * 0.74} ${h * 0.24}`} stroke="#5C4433" strokeWidth={5.5} strokeLinecap="round" fill="none" />
            {[0.2, 0.34, 0.48, 0.6, 0.74, 0.84].map((xp, idx) => {
              const fall = Math.max(0, progress - idx * 0.1) * 110;
              const alpha = Math.max(0, 1 - progress * (1.1 + idx * 0.12));
              return <Ellipse key={idx} cx={w * xp} cy={h * 0.44 + fall} rx={9} ry={5} fill="#8C593A" opacity={alpha} />;
            })}
            {progress > 0.3 ? (
              <G opacity={Math.min(1, (progress - 0.3) * 1.5)}>
                <Circle cx={w * 0.35} cy={h * 0.44} r={8} fill="#6AB47A" />
                <Circle cx={w * 0.56} cy={h * 0.42} r={9} fill="#7EC98E" />
                <Circle cx={w * 0.74} cy={h * 0.24} r={8} fill="#6AB47A" />
                <Circle cx={w * 0.84} cy={h * 0.49} r={8} fill="#7EC98E" />
              </G>
            ) : null}
          </G>
        ) : null}

        {sceneId === 'heaven_treasure' ? (
          <G>
            <Defs>
              <LinearGradient id="treasureBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0B1124" />
                <Stop offset="100%" stopColor="#1D2B4F" />
              </LinearGradient>
              <RadialGradient id="treasureGlow" cx="50%" cy="54%" r="50%">
                <Stop offset="0%" stopColor="#FFE99B" stopOpacity={0.28 + progress * 0.7} />
                <Stop offset="100%" stopColor="#FFE99B" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={w} height={h} fill="url(#treasureBg)" />
            <Rect x={0} y={0} width={w} height={h} fill="url(#treasureGlow)" />
            <Path
              d={`M ${w * 0.36} ${h * 0.88} L ${w * 0.36} ${h * 0.44} Q ${w * 0.5} ${h * 0.16}, ${w * 0.64} ${h * 0.44} L ${w * 0.64} ${h * 0.88} Z`}
              fill={`rgba(255, 224, 140, ${(0.22 + progress * 0.68).toFixed(2)})`}
              stroke="#E5BD67"
              strokeWidth={3.5}
            />
            <Ellipse cx={w * (0.36 - progress * 0.34)} cy={h * 0.52} rx={w * 0.34} ry={h * 0.28} fill="rgba(18, 25, 48, 0.86)" />
            <Ellipse cx={w * (0.64 + progress * 0.34)} cy={h * 0.52} rx={w * 0.34} ry={h * 0.28} fill="rgba(18, 25, 48, 0.86)" />
          </G>
        ) : null}

        {sceneId === 'broken_chain' ? (
          <G>
            <Rect x={0} y={0} width={w} height={h} fill="#0F151E" />
            <Circle cx={w * 0.5} cy={h * 0.5} r={24 + progress * 62} fill={`rgba(255, 252, 235, ${(0.14 + progress * 0.55).toFixed(2)})`} />
            {[16, 25, 34, 43, 52, 61, 70].map((r, i) => (
              <Circle key={i} cx={w * 0.5} cy={h * 0.5} r={r} stroke={progress >= 0.98 ? '#FFF3C4' : '#3C4B5E'} strokeWidth={1.6} fill="none" />
            ))}
            <Path
              d={`M ${w * 0.5 - progress * 24} ${h * 0.5 - 80} A 80 80 0 0 0 ${w * 0.5 - progress * 24} ${h * 0.5 + 80}`}
              stroke="#9AA6B4"
              strokeWidth={8}
              fill="none"
            />
            <Path
              d={`M ${w * 0.5 + progress * 24} ${h * 0.5 - 80} A 80 80 0 0 1 ${w * 0.5 + progress * 24} ${h * 0.5 + 80}`}
              stroke="#9AA6B4"
              strokeWidth={8}
              fill="none"
            />
          </G>
        ) : null}

        {/* ميزان عدل عربي أصيل (قاعدة مدرجة عريضة + قوس علوي + سلاسل ثلاثية + كفتان مقعرتان - بلا أي شكل صليب) */}
        {sceneId === 'heavy_scale' ? (
          <G>
            <Defs>
              <LinearGradient id="scaleRoomBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#141C24" />
                <Stop offset="100%" stopColor="#222E3A" />
              </LinearGradient>
              <LinearGradient id="brassBeamGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#B88E3E" />
                <Stop offset="50%" stopColor="#F7DC8E" />
                <Stop offset="100%" stopColor="#B88E3E" />
              </LinearGradient>
            </Defs>

            <Rect x={0} y={0} width={w} height={h} fill="url(#scaleRoomBg)" />
            {/* أرضية متوهجة تحت الميزان */}
            <Ellipse cx={w * 0.5} cy={h * 0.88} rx={w * 0.36} ry={12} fill="rgba(216, 179, 100, 0.14)" />

            {/* قاعدة مدرجة عريضة في الأسفل */}
            <Rect x={w * 0.36} y={h * 0.82} width={w * 0.28} height={11} rx={5.5} fill="#9C7834" />
            <Rect x={w * 0.41} y={h * 0.76} width={w * 0.18} height={9} rx={4} fill="#C69D4B" />

            {/* عمود الميزان ينتهي عند المحور العلوي دون بروز أعلى */}
            <Path
              d={`M ${w * 0.485} ${h * 0.76} L ${w * 0.492} ${h * 0.26} L ${w * 0.508} ${h * 0.26} L ${w * 0.515} ${h * 0.76} Z`}
              fill="url(#brassBeamGrad)"
            />

            {/* ذراع الميزان المقوّس */}
            <Path
              d={`M ${w * 0.22} ${h * 0.3 - tilt} Q ${w * 0.5} ${h * 0.22}, ${w * 0.78} ${h * 0.3 + tilt}`}
              stroke="url(#brassBeamGrad)"
              strokeWidth={5.5}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={w * 0.5} cy={h * 0.26} r={7} fill="#FCE49C" stroke="#8C6723" strokeWidth={2} />

            {/* السلاسل والكفة اليسرى الخفيفة */}
            <G stroke="#C9A860" strokeWidth={1.3} opacity={0.85}>
              <Line x1={w * 0.22} y1={h * 0.3 - tilt} x2={w * 0.16} y2={h * 0.56 - tilt} />
              <Line x1={w * 0.22} y1={h * 0.3 - tilt} x2={w * 0.22} y2={h * 0.57 - tilt} />
              <Line x1={w * 0.22} y1={h * 0.3 - tilt} x2={w * 0.28} y2={h * 0.56 - tilt} />
            </G>
            <Path
              d={`M ${w * 0.15} ${h * 0.56 - tilt} Q ${w * 0.22} ${h * 0.66 - tilt}, ${w * 0.29} ${h * 0.56 - tilt} Z`}
              fill="#7A8694"
              stroke="#B2BAC4"
              strokeWidth={1.5}
            />

            {/* السلاسل والكفة اليمنى الثقيلة بهالة النور */}
            <G stroke="#F3D687" strokeWidth={1.5}>
              <Line x1={w * 0.78} y1={h * 0.3 + tilt} x2={w * 0.71} y2={h * 0.56 + tilt} />
              <Line x1={w * 0.78} y1={h * 0.3 + tilt} x2={w * 0.78} y2={h * 0.57 + tilt} />
              <Line x1={w * 0.78} y1={h * 0.3 + tilt} x2={w * 0.85} y2={h * 0.56 + tilt} />
            </G>
            <Circle
              cx={w * 0.78}
              cy={h * 0.52 + tilt}
              r={10 + progress * 15}
              fill="#FBE295"
              opacity={0.38 + progress * 0.55}
            />
            <Path
              d={`M ${w * 0.70} ${h * 0.56 + tilt} Q ${w * 0.78} ${h * 0.67 + tilt}, ${w * 0.86} ${h * 0.56 + tilt} Z`}
              fill="#D4AA52"
              stroke="#FCE59B"
              strokeWidth={1.6}
            />
          </G>
        ) : null}
              <CosmicDhikrExtraSvg sceneId={sceneId} progress={progress} w={w} h={h} />
      </Svg>
    </Animated.View>
  );
}
