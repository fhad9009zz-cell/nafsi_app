import { Share2, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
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
  Rect,
  Stop,
} from 'react-native-svg';
import { SkiaSafeBox } from '@/components/stage/SkiaSafeBox';
import type { CharacterPosture, DayAtmospherePhase } from '@/types/phase2';

interface NafsiEnvironmentSceneProps {
  phase: DayAtmospherePhase;
  posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  transitiveStarsCount: number;
  fullScreen?: boolean;
  specialDayBadges?: string[];
  onShareGoodPress?: () => void;
  onNafsPillPress?: () => void;
  nafsTitleAr?: string;
}

const STAR_COORDINATES: readonly { xPct: number; yPct: number; r: number }[] = [
  { xPct: 0.11, yPct: 0.11, r: 1.8 },
  { xPct: 0.19, yPct: 0.19, r: 2.2 },
  { xPct: 0.27, yPct: 0.08, r: 1.5 },
  { xPct: 0.34, yPct: 0.17, r: 2.1 },
  { xPct: 0.43, yPct: 0.09, r: 1.7 },
  { xPct: 0.56, yPct: 0.12, r: 2.3 },
  { xPct: 0.65, yPct: 0.07, r: 1.6 },
  { xPct: 0.72, yPct: 0.18, r: 2.0 },
  { xPct: 0.81, yPct: 0.10, r: 2.4 },
  { xPct: 0.89, yPct: 0.21, r: 1.7 },
  { xPct: 0.15, yPct: 0.26, r: 1.5 },
  { xPct: 0.24, yPct: 0.24, r: 2.0 },
  { xPct: 0.39, yPct: 0.22, r: 1.6 },
  { xPct: 0.52, yPct: 0.20, r: 2.1 },
  { xPct: 0.61, yPct: 0.25, r: 1.8 },
  { xPct: 0.77, yPct: 0.27, r: 2.2 },
  { xPct: 0.86, yPct: 0.29, r: 1.5 },
  { xPct: 0.08, yPct: 0.16, r: 1.9 },
  { xPct: 0.48, yPct: 0.06, r: 2.2 },
  { xPct: 0.69, yPct: 0.14, r: 1.5 },
  { xPct: 0.92, yPct: 0.09, r: 1.9 },
  { xPct: 0.31, yPct: 0.13, r: 1.6 },
  { xPct: 0.58, yPct: 0.16, r: 2.0 },
  { xPct: 0.75, yPct: 0.06, r: 1.8 },
];

function FacelessHumanSilhouette({
  posture,
  isNightMode,
  cx,
  groundY,
  scaleFactor,
}: {
  posture: CharacterPosture;
  isNightMode: boolean;
  cx: number;
  groundY: number;
  scaleFactor: number;
}) {
  // التزام شرعي صارم: شخصية بشرية مظللة بدون أي ملامح وجه (لا عيون، لا أنف، لا فم، لا تفاصيل أصابع)
  const cloakMain = isNightMode ? '#18212C' : '#24313D';
  const cloakHighlight = isNightMode ? '#2C3D4E' : '#3D5163';
  const headColor = isNightMode ? '#222D39' : '#2C3A47';

  return (
    <G
      transform={`translate(${cx}, ${groundY}) scale(${scaleFactor}) translate(${-cx}, ${-groundY})`}
    >
      {posture === 'sleeping' ? (
        <G>
          <Rect
            x={cx - 46}
            y={groundY - 6}
            width={92}
            height={7}
            rx={3.5}
            fill={isNightMode ? '#2A3A4A' : '#857762'}
          />
          <Ellipse
            cx={cx + 28}
            cy={groundY - 10}
            rx={12}
            ry={5}
            fill={isNightMode ? '#394B5E' : '#B7AA92'}
          />
          <Path
            d={`M ${cx - 34} ${groundY - 7} Q ${cx - 8} ${groundY - 22}, ${cx + 18} ${groundY - 16} L ${cx + 20} ${groundY - 7} Z`}
            fill={cloakMain}
          />
          <Path
            d={`M ${cx - 18} ${groundY - 12} Q ${cx + 4} ${groundY - 20}, ${cx + 18} ${groundY - 15}`}
            stroke={cloakHighlight}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={cx + 27} cy={groundY - 16} r={8.5} fill={headColor} />
        </G>
      ) : posture === 'sitting' ? (
        <G>
          <Ellipse
            cx={cx}
            cy={groundY + 2}
            rx={24}
            ry={4}
            fill="rgba(0,0,0,0.22)"
          />
          <Path
            d={`M ${cx - 18} ${groundY} Q ${cx - 16} ${groundY - 26}, ${cx - 8} ${groundY - 38} L ${cx + 8} ${groundY - 38} Q ${cx + 16} ${groundY - 24}, ${cx + 21} ${groundY} Z`}
            fill={cloakMain}
          />
          <Path
            d={`M ${cx - 6} ${groundY - 36} Q ${cx + 4} ${groundY - 22}, ${cx + 10} ${groundY - 3}`}
            stroke={cloakHighlight}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={cx} cy={groundY - 49} r={9.5} fill={headColor} />
        </G>
      ) : posture === 'walking' ? (
        <G>
          <Ellipse
            cx={cx}
            cy={groundY + 2}
            rx={19}
            ry={4}
            fill="rgba(0,0,0,0.22)"
          />
          <Path
            d={`M ${cx - 12} ${groundY} L ${cx - 7} ${groundY - 46} L ${cx + 7} ${groundY - 46} L ${cx + 14} ${groundY} Q ${cx + 2} ${groundY - 4}, ${cx - 12} ${groundY} Z`}
            fill={cloakMain}
          />
          <Path
            d={`M ${cx - 3} ${groundY - 44} Q ${cx + 3} ${groundY - 24}, ${cx + 7} ${groundY - 4}`}
            stroke={cloakHighlight}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={cx + 1} cy={groundY - 57} r={9.5} fill={headColor} />
        </G>
      ) : (
        <G>
          <Ellipse
            cx={cx}
            cy={groundY + 2}
            rx={17}
            ry={4}
            fill="rgba(0,0,0,0.22)"
          />
          <Path
            d={`M ${cx - 11} ${groundY} L ${cx - 8} ${groundY - 48} Q ${cx} ${groundY - 51}, ${cx + 8} ${groundY - 48} L ${cx + 11} ${groundY} Z`}
            fill={cloakMain}
          />
          <Path
            d={`M ${cx - 4} ${groundY - 44} L ${cx - 4} ${groundY - 5}`}
            stroke={cloakHighlight}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Circle cx={cx} cy={groundY - 59} r={9.5} fill={headColor} />
        </G>
      )}
    </G>
  );
}

export function NafsiEnvironmentScene({
  phase,
  posture,
  evolutionLevel,
  auraBoost,
  transitiveStarsCount,
  fullScreen = false,
  specialDayBadges = [],
  onShareGoodPress,
  onNafsPillPress,
  nafsTitleAr = 'النفس',
}: NafsiEnvironmentSceneProps) {
  const windowDims = useWindowDimensions();
  const [boxSize, setBoxSize] = useState({
    width: windowDims.width || 390,
    height: fullScreen ? windowDims.height || 780 : 268,
  });

  const breathe = useSharedValue(0);
  const drift = useSharedValue(0);
  const starTwinkle = useSharedValue(0.5);

  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(-3.5, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    drift.value = withRepeat(
      withSequence(
        withTiming(12, { duration: 5400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-12, { duration: 5400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    starTwinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.45, { duration: 1900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [breathe, drift, starTwinkle]);

  const figureMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: breathe.value }],
  }));

  const cloudMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.value }],
  }));

  const starsMotionStyle = useAnimatedStyle(() => ({
    opacity: starTwinkle.value,
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setBoxSize({ width, height });
    }
  };

  const w = boxSize.width;
  const h = boxSize.height;
  const groundY = fullScreen ? h * 0.49 : h * 0.78;
  const figureScale = fullScreen ? 1.24 : 1;
  const isNight = phase === 'night' || phase === 'last_third_night';

  const hillBackColor =
    evolutionLevel === 0
      ? isNight
        ? '#1A1F26'
        : '#8A7E6E'
      : evolutionLevel === 1
        ? isNight
          ? '#1E2D2C'
          : '#7B8A72'
        : isNight
          ? '#1F3A36'
          : '#6E9A7D';

  const hillFrontColor =
    evolutionLevel === 0
      ? isNight
        ? '#12161C'
        : '#6D6152'
      : evolutionLevel === 1
        ? isNight
          ? '#162421'
          : '#5C7B62'
        : isNight
          ? '#17312B'
          : '#49795E';

  const visibleStarsCount = isNight
    ? Math.max(10, transitiveStarsCount)
    : transitiveStarsCount;

  const badgeText =
    specialDayBadges.length > 0 ? specialDayBadges[0] : 'اليوم النبوي الحي';

  return (
    <View
      onLayout={handleLayout}
      pointerEvents={fullScreen ? 'none' : 'auto'}
      style={
        fullScreen
          ? StyleSheet.absoluteFill
          : {
              width: '100%',
              height: 268,
              borderRadius: 24,
              overflow: 'hidden',
              marginBottom: 20,
            }
      }
    >
      {/* طبقة Skia العميقة للإضاءة الحجمية وتدرج السماء من أعلى الشاشة إلى أسفلها */}
      <SkiaSafeBox
        width={w}
        height={h}
        phase={phase}
        evolutionLevel={evolutionLevel}
        auraBoost={auraBoost}
      />

      {/* طبقة نجوم الأجر المتعدي */}
      <Animated.View
        style={[StyleSheet.absoluteFill, starsMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {STAR_COORDINATES.slice(0, visibleStarsCount).map((star, idx) => (
            <Circle
              key={idx}
              cx={w * star.xPct}
              cy={h * (fullScreen ? star.yPct * 1.15 + 0.04 : star.yPct)}
              r={star.r}
              fill={isNight ? '#F8E3A3' : '#FFFDF5'}
              opacity={isNight ? 0.92 : 0.72}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* طبقة السحب والأجرام السماوية */}
      <Animated.View
        style={[StyleSheet.absoluteFill, cloudMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {isNight || phase === 'fajr_dawn' ? (
            <G>
              <Circle
                cx={w * 0.22}
                cy={h * (fullScreen ? 0.17 : 0.24)}
                r={fullScreen ? 18 : 14}
                fill="#F4DF9E"
              />
              <Circle
                cx={w * 0.22 + 6}
                cy={h * (fullScreen ? 0.17 : 0.24) - 2}
                r={fullScreen ? 15 : 12}
                fill={phase === 'fajr_dawn' ? '#2A374C' : '#0A101D'}
              />
            </G>
          ) : (
            <G>
              <Circle
                cx={w * 0.22}
                cy={h * (fullScreen ? 0.17 : 0.24)}
                r={fullScreen ? 28 : 22}
                fill="rgba(255, 226, 148, 0.25)"
              />
              <Circle
                cx={w * 0.22}
                cy={h * (fullScreen ? 0.17 : 0.24)}
                r={fullScreen ? 16 : 13}
                fill="#FFE59E"
              />
            </G>
          )}

          <G opacity={evolutionLevel === 0 ? 0.28 : 0.48}>
            <Ellipse
              cx={w * 0.74}
              cy={h * (fullScreen ? 0.2 : 0.26)}
              rx={32}
              ry={10}
              fill={isNight ? '#3B4C63' : '#FFFFFF'}
            />
            <Ellipse
              cx={w * 0.8}
              cy={h * (fullScreen ? 0.185 : 0.24)}
              rx={20}
              ry={8}
              fill={isNight ? '#3B4C63' : '#FFFFFF'}
            />
          </G>
        </Svg>
      </Animated.View>

      {/* طبقة التضاريس الممتدة لأسفل الشاشة، النهر الجاري، والأشجار */}
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="waterStreamGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#8FD0DC" stopOpacity={0.92} />
            <Stop offset="100%" stopColor="#4A91A4" stopOpacity={0.96} />
          </LinearGradient>
        </Defs>

        {/* التلال الخلفية */}
        <Path
          d={`M 0 ${groundY - 14} Q ${w * 0.28} ${groundY - 52}, ${w * 0.56} ${groundY - 16} T ${w} ${groundY - 24} L ${w} ${h} L 0 ${h} Z`}
          fill={hillBackColor}
        />

        {/* التلال الأمامية الممتدة لآخر الشاشة */}
        <Path
          d={`M 0 ${groundY + 2} Q ${w * 0.35} ${groundY - 18}, ${w * 0.68} ${groundY + 6} T ${w} ${groundY - 4} L ${w} ${h} L 0 ${h} Z`}
          fill={hillFrontColor}
        />

        {/* تشققات الجفاف عند المستوى 0 */}
        {evolutionLevel === 0 ? (
          <G stroke={isNight ? '#2B323C' : '#584E41'} strokeWidth={1.6} opacity={0.7}>
            <Line x1={w * 0.14} y1={groundY + 22} x2={w * 0.22} y2={groundY + 32} />
            <Line x1={w * 0.22} y1={groundY + 32} x2={w * 0.19} y2={groundY + 42} />
            <Line x1={w * 0.72} y1={groundY + 24} x2={w * 0.8} y2={groundY + 36} />
          </G>
        ) : null}

        {/* براعم خضراء أولية من المستوى 1 */}
        {evolutionLevel >= 1 ? (
          <G>
            <Path
              d={`M ${w * 0.2} ${groundY + 12} Q ${w * 0.18} ${groundY - 4}, ${w * 0.22} ${groundY - 10}`}
              stroke="#7BC48B"
              strokeWidth={2.5}
              fill="none"
            />
            <Path
              d={`M ${w * 0.76} ${groundY + 8} Q ${w * 0.78} ${groundY - 8}, ${w * 0.82} ${groundY - 12}`}
              stroke="#7BC48B"
              strokeWidth={2.5}
              fill="none"
            />
          </G>
        ) : null}

        {/* نهر ومجرى الماء العذب من المستوى 2 ممتد للأسفل */}
        {evolutionLevel >= 2 ? (
          <Path
            d={`M ${w * 0.12} ${h} Q ${w * 0.32} ${groundY + 38}, ${w * 0.24} ${groundY + 4} Q ${w * 0.32} ${groundY + 26}, ${w * 0.34} ${h} Z`}
            fill="url(#waterStreamGrad)"
          />
        ) : null}

        {/* شجرة مباركة تتسع أوراقها مع التطور */}
        {evolutionLevel >= 2 ? (
          <G>
            <Path
              d={`M ${w * 0.82} ${groundY + 6} Q ${w * 0.8} ${groundY - 26}, ${w * 0.79} ${groundY - 48}`}
              stroke={isNight ? '#3D3126' : '#6A513B'}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
            />
            <Circle
              cx={w * 0.79}
              cy={groundY - 54}
              r={evolutionLevel >= 3 ? 23 : 16}
              fill={isNight ? '#2B5B4A' : '#4E8F6B'}
            />
            {evolutionLevel >= 3 ? (
              <>
                <Circle
                  cx={w * 0.73}
                  cy={groundY - 44}
                  r={15}
                  fill={isNight ? '#356E59' : '#61A67E'}
                />
                <Circle
                  cx={w * 0.86}
                  cy={groundY - 45}
                  r={15}
                  fill={isNight ? '#245242' : '#468360'}
                />
              </>
            ) : null}
          </G>
        ) : null}

        {/* ذرات نور دافئة في الواحة عند المستوى 4 */}
        {evolutionLevel === 4 ? (
          <G fill="#FCE59B" opacity={0.85}>
            <Circle cx={w * 0.34} cy={groundY - 20} r={2.5} />
            <Circle cx={w * 0.65} cy={groundY - 28} r={2.8} />
            <Circle cx={w * 0.44} cy={groundY - 38} r={2.0} />
          </G>
        ) : null}
      </Svg>

      {/* طبقة الشخصية البشرية المظللة الخالية تماماً من ملامح الوجه */}
      <Animated.View
        style={[StyleSheet.absoluteFill, figureMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          <FacelessHumanSilhouette
            posture={posture}
            isNightMode={isNight}
            cx={w * 0.5}
            groundY={groundY + 6}
            scaleFactor={figureScale}
          />
        </Svg>
      </Animated.View>

      {/* أزرار البطاقة الداخلية تظهر فقط في الوضع المصغر غير الكامل */}
      {!fullScreen ? (
        <>
          <View className="flex-row items-center justify-between px-3.5 pt-3.5">
            <Pressable
              onPress={onShareGoodPress}
              className="flex-row items-center gap-1.5 rounded-full bg-black/35 border border-white/20 px-3 py-1.5 active:opacity-80"
            >
              <Share2 size={13} color="#F8E3A3" />
              <Text className="text-[11px] font-bold text-white">
                الدال على الخير كفاعله
              </Text>
            </Pressable>

            <Pressable
              onPress={onNafsPillPress}
              className="flex-row items-center gap-1.5 rounded-full bg-black/35 border border-white/20 px-3 py-1.5 active:opacity-80"
            >
              <Text className="text-[11px] font-bold text-white">
                {nafsTitleAr}
              </Text>
              <Sparkles size={13} color="#9CE0B7" />
            </Pressable>
          </View>

          <View
            className="absolute bottom-3 left-3.5 right-3.5 flex-row items-center justify-between"
            pointerEvents="none"
          >
            <View className="rounded-full bg-black/30 px-3 py-1 border border-white/15">
              <Text className="text-[10px] font-semibold text-white/90">
                {badgeText}
              </Text>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}
