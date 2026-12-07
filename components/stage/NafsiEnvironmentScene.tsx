import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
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
  RadialGradient,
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
  tapPulseTrigger: number;
}

const STAR_COORDINATES: readonly { xPct: number; yPct: number; r: number }[] = [
  { xPct: 0.09, yPct: 0.1, r: 1.7 },
  { xPct: 0.18, yPct: 0.16, r: 2.2 },
  { xPct: 0.26, yPct: 0.07, r: 1.5 },
  { xPct: 0.35, yPct: 0.14, r: 2.1 },
  { xPct: 0.44, yPct: 0.08, r: 1.6 },
  { xPct: 0.54, yPct: 0.11, r: 2.3 },
  { xPct: 0.64, yPct: 0.06, r: 1.5 },
  { xPct: 0.72, yPct: 0.15, r: 2.0 },
  { xPct: 0.82, yPct: 0.09, r: 2.4 },
  { xPct: 0.91, yPct: 0.18, r: 1.7 },
  { xPct: 0.14, yPct: 0.24, r: 1.6 },
  { xPct: 0.23, yPct: 0.22, r: 2.0 },
  { xPct: 0.39, yPct: 0.20, r: 1.6 },
  { xPct: 0.51, yPct: 0.19, r: 2.1 },
  { xPct: 0.61, yPct: 0.23, r: 1.8 },
  { xPct: 0.77, yPct: 0.24, r: 2.2 },
  { xPct: 0.87, yPct: 0.26, r: 1.5 },
  { xPct: 0.07, yPct: 0.19, r: 1.9 },
  { xPct: 0.47, yPct: 0.05, r: 2.2 },
  { xPct: 0.68, yPct: 0.12, r: 1.5 },
  { xPct: 0.93, yPct: 0.08, r: 1.9 },
  { xPct: 0.31, yPct: 0.11, r: 1.6 },
  { xPct: 0.57, yPct: 0.14, r: 2.0 },
  { xPct: 0.75, yPct: 0.06, r: 1.8 },
];

function DetailedFacelessCharacter({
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
  // التزام شرعي 100%: شخصية بشرية بنسب واقعية، طيات ثياب مظللة بعمق، وبدون أي ملامح وجه أو تفاصيل أصابع
  const innerThobe = isNightMode ? '#D8D2C5' : '#EFE9DA';
  const innerThobeShade = isNightMode ? '#ABA393' : '#CFC5B1';
  const cloakOuter = isNightMode ? '#1C2836' : '#253545';
  const cloakFold = isNightMode ? '#121B24' : '#182430';
  const cloakRim = isNightMode ? '#6BA3BE' : '#E7C582';
  const headSkin = isNightMode ? '#C2A88E' : '#D5BA9D';
  const headWrap = isNightMode ? '#2D3E50' : '#F4EFE4';
  const headWrapShade = isNightMode ? '#1F2C39' : '#D4CBB8';

  return (
    <G
      transform={`translate(${cx}, ${groundY}) scale(${scaleFactor}) translate(${-cx}, ${-groundY})`}
    >
      {posture === 'sleeping' ? (
        <G>
          {/* ظل السرير/البساط */}
          <Ellipse
            cx={cx}
            cy={groundY + 5}
            rx={76}
            ry={10}
            fill="rgba(0,0,0,0.3)"
          />
          {/* بساط منسوج أنيق */}
          <Rect
            x={cx - 68}
            y={groundY - 9}
            width={136}
            height={11}
            rx={5.5}
            fill={isNightMode ? '#2B3E4E' : '#8A7963'}
          />
          <Rect
            x={cx - 62}
            y={groundY - 7}
            width={124}
            height={3}
            rx={1.5}
            fill={isNightMode ? '#435C70' : '#B9A68B'}
          />
          {/* وسادة */}
          <Ellipse
            cx={cx + 38}
            cy={groundY - 14}
            rx={17}
            ry={7}
            fill={headWrap}
          />
          <Ellipse
            cx={cx + 38}
            cy={groundY - 12}
            rx={14}
            ry={4}
            fill={headWrapShade}
          />
          {/* الجسم مضطجعاً على الشق الأيمن مع طيات غطاء دافئ */}
          <Path
            d={`M ${cx - 56} ${groundY - 9} Q ${cx - 46} ${groundY - 26}, ${cx - 16} ${groundY - 30} Q ${cx + 12} ${groundY - 32}, ${cx + 25} ${groundY - 22} L ${cx + 27} ${groundY - 9} Z`}
            fill={cloakOuter}
          />
          <Path
            d={`M ${cx - 46} ${groundY - 11} Q ${cx - 18} ${groundY - 22}, ${cx + 18} ${groundY - 17}`}
            stroke={cloakFold}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx - 32} ${groundY - 26} Q ${cx} ${groundY - 31}, ${cx + 22} ${groundY - 23}`}
            stroke={cloakRim}
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.7}
            fill="none"
          />
          {/* الرأس أملس بالكامل بدون ملامح */}
          <Circle cx={cx + 37} cy={groundY - 23} r={11.5} fill={headSkin} />
          <Path
            d={`M ${cx + 27} ${groundY - 27} Q ${cx + 38} ${groundY - 36}, ${cx + 48} ${groundY - 23} Q ${cx + 38} ${groundY - 29}, ${cx + 27} ${groundY - 27} Z`}
            fill={headWrap}
          />
        </G>
      ) : posture === 'sitting' ? (
        <G>
          {/* ظل واقعي على العشب */}
          <Ellipse
            cx={cx}
            cy={groundY + 4}
            rx={42}
            ry={8}
            fill="rgba(0,0,0,0.28)"
          />
          {/* بساط جلوس دائري هادئ */}
          <Ellipse
            cx={cx}
            cy={groundY + 1}
            rx={38}
            ry={7}
            fill={isNightMode ? '#29403C' : '#968469'}
          />
          {/* قاعدة الساقين والرداء المنبسط */}
          <Path
            d={`M ${cx - 34} ${groundY + 1} Q ${cx - 30} ${groundY - 18}, ${cx - 14} ${groundY - 24} L ${cx + 14} ${groundY - 24} Q ${cx + 30} ${groundY - 18}, ${cx + 34} ${groundY + 1} Q ${cx} ${groundY + 6}, ${cx - 34} ${groundY + 1} Z`}
            fill={cloakOuter}
          />
          {/* الثوب الداخلي */}
          <Path
            d={`M ${cx - 12} ${groundY - 62} L ${cx + 12} ${groundY - 62} L ${cx + 16} ${groundY - 14} Q ${cx} ${groundY - 10}, ${cx - 16} ${groundY - 14} Z`}
            fill={innerThobe}
          />
          <Path
            d={`M ${cx} ${groundY - 60} L ${cx + 3} ${groundY - 14}`}
            stroke={innerThobeShade}
            strokeWidth={2}
            fill="none"
          />
          {/* العباءة الخارجية حول الكتفين مع طيات */}
          <Path
            d={`M ${cx - 14} ${groundY - 64} Q ${cx - 26} ${groundY - 46}, ${cx - 28} ${groundY - 12} L ${cx - 9} ${groundY - 10} L ${cx - 7} ${groundY - 58} Z`}
            fill={cloakOuter}
          />
          <Path
            d={`M ${cx + 14} ${groundY - 64} Q ${cx + 26} ${groundY - 46}, ${cx + 28} ${groundY - 12} L ${cx + 9} ${groundY - 10} L ${cx + 7} ${groundY - 58} Z`}
            fill={cloakOuter}
          />
          {/* ظل الطيات وكمّان متدليان بهدوء (بلا أصابع) */}
          <Path
            d={`M ${cx - 22} ${groundY - 40} Q ${cx - 14} ${groundY - 22}, ${cx - 4} ${groundY - 22}`}
            stroke={cloakFold}
            strokeWidth={3.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx + 22} ${groundY - 40} Q ${cx + 14} ${groundY - 22}, ${cx + 4} ${groundY - 22}`}
            stroke={cloakFold}
            strokeWidth={3.5}
            strokeLinecap="round"
            fill="none"
          />
          {/* إضاءة الحافة الشمسية/القمرية */}
          <Path
            d={`M ${cx - 14} ${groundY - 63} Q ${cx - 25} ${groundY - 46}, ${cx - 27} ${groundY - 16}`}
            stroke={cloakRim}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={0.75}
            fill="none"
          />
          {/* الرأس أملس 100% بدون أي ملامح */}
          <Circle cx={cx} cy={groundY - 77} r={11.5} fill={headSkin} />
          {/* غطاء رأس ناعم منساب على الأكتاف */}
          <Path
            d={`M ${cx - 13} ${groundY - 78} Q ${cx} ${groundY - 94}, ${cx + 13} ${groundY - 78} Q ${cx + 16} ${groundY - 64}, ${cx + 12} ${groundY - 60} Q ${cx + 6} ${groundY - 70}, ${cx} ${groundY - 70} Q ${cx - 6} ${groundY - 70}, ${cx - 12} ${groundY - 60} Q ${cx - 16} ${groundY - 64}, ${cx - 13} ${groundY - 78} Z`}
            fill={headWrap}
          />
          <Ellipse cx={cx} cy={groundY - 87} rx={10} ry={2.2} fill={cloakOuter} />
        </G>
      ) : posture === 'walking' ? (
        <G>
          {/* ظل متحرك */}
          <Ellipse
            cx={cx - 4}
            cy={groundY + 4}
            rx={28}
            ry={6}
            fill="rgba(0,0,0,0.28)"
          />
          {/* الثوب أثناء الخطوة */}
          <Path
            d={`M ${cx - 12} ${groundY - 74} L ${cx + 12} ${groundY - 74} L ${cx + 22} ${groundY - 2} Q ${cx + 8} ${groundY + 2}, ${cx + 2} ${groundY - 4} L ${cx - 4} ${groundY - 22} L ${cx - 14} ${groundY} Q ${cx - 24} ${groundY - 2}, ${cx - 20} ${groundY - 12} Z`}
            fill={innerThobe}
          />
          <Path
            d={`M ${cx - 2} ${groundY - 64} L ${cx + 8} ${groundY - 6}`}
            stroke={innerThobeShade}
            strokeWidth={2.5}
            fill="none"
          />
          {/* العباءة المنسابة في الهواء أثناء السير */}
          <Path
            d={`M ${cx - 14} ${groundY - 76} Q ${cx} ${groundY - 80}, ${cx + 14} ${groundY - 75} Q ${cx + 18} ${groundY - 46}, ${cx + 12} ${groundY - 12} L ${cx + 2} ${groundY - 14} L ${cx + 1} ${groundY - 68} L ${cx - 8} ${groundY - 68} L ${cx - 16} ${groundY - 14} Q ${cx - 28} ${groundY - 16}, ${cx - 26} ${groundY - 38} Q ${cx - 22} ${groundY - 60}, ${cx - 14} ${groundY - 76} Z`}
            fill={cloakOuter}
          />
          {/* طية وتوهج حافة */}
          <Path
            d={`M ${cx - 13} ${groundY - 74} Q ${cx - 22} ${groundY - 48}, ${cx - 24} ${groundY - 20}`}
            stroke={cloakRim}
            strokeWidth={1.8}
            opacity={0.78}
            fill="none"
          />
          <Path
            d={`M ${cx + 7} ${groundY - 68} Q ${cx + 13} ${groundY - 44}, ${cx + 14} ${groundY - 26}`}
            stroke={cloakFold}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
          />
          {/* الرأس أملس تماماً بدون ملامح */}
          <Circle cx={cx + 2} cy={groundY - 90} r={11.5} fill={headSkin} />
          <Path
            d={`M ${cx - 11} ${groundY - 91} Q ${cx + 2} ${groundY - 107}, ${cx + 15} ${groundY - 91} Q ${cx + 15} ${groundY - 77}, ${cx + 10} ${groundY - 74} Q ${cx + 2} ${groundY - 82}, ${cx - 8} ${groundY - 74} Q ${cx - 15} ${groundY - 76}, ${cx - 11} ${groundY - 91} Z`}
            fill={headWrap}
          />
          <Ellipse cx={cx + 2} cy={groundY - 100} rx={10} ry={2.2} fill={cloakOuter} />
        </G>
      ) : (
        /* وضعية الوقوف بخشوع (القيام / الضحى) */
        <G>
          <Ellipse
            cx={cx}
            cy={groundY + 4}
            rx={24}
            ry={6}
            fill="rgba(0,0,0,0.28)"
          />
          {/* الثوب الداخلي الكامل */}
          <Path
            d={`M ${cx - 13} ${groundY - 76} L ${cx + 13} ${groundY - 76} L ${cx + 18} ${groundY} Q ${cx} ${groundY + 4}, ${cx - 18} ${groundY} Z`}
            fill={innerThobe}
          />
          <Path
            d={`M ${cx - 4} ${groundY - 72} L ${cx - 5} ${groundY - 4}`}
            stroke={innerThobeShade}
            strokeWidth={2}
            fill="none"
          />
          {/* العباءة المظللة بـ 3 طبقات */}
          <Path
            d={`M ${cx - 15} ${groundY - 78} Q ${cx} ${groundY - 82}, ${cx + 15} ${groundY - 78} Q ${cx + 22} ${groundY - 46}, ${cx + 20} ${groundY - 4} L ${cx + 7} ${groundY - 4} L ${cx + 7} ${groundY - 68} L ${cx - 7} ${groundY - 68} L ${cx - 7} ${groundY - 4} L ${cx - 20} ${groundY - 4} Q ${cx - 22} ${groundY - 46}, ${cx - 15} ${groundY - 78} Z`}
            fill={cloakOuter}
          />
          {/* أكمام مضمومة بخشوع على الصدر (بدون تفاصيل أصابع) */}
          <Path
            d={`M ${cx - 14} ${groundY - 68} Q ${cx - 16} ${groundY - 52}, ${cx - 2} ${groundY - 50}`}
            stroke={cloakFold}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx + 14} ${groundY - 68} Q ${cx + 16} ${groundY - 52}, ${cx + 2} ${groundY - 50}`}
            stroke={cloakFold}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx - 15} ${groundY - 77} Q ${cx - 21} ${groundY - 46}, ${cx - 19} ${groundY - 8}`}
            stroke={cloakRim}
            strokeWidth={1.8}
            opacity={0.78}
            fill="none"
          />
          {/* الرأس أملس 100% بدون أي ملامح */}
          <Circle cx={cx} cy={groundY - 92} r={11.5} fill={headSkin} />
          <Path
            d={`M ${cx - 13} ${groundY - 93} Q ${cx} ${groundY - 109}, ${cx + 13} ${groundY - 93} Q ${cx + 15} ${groundY - 78}, ${cx + 11} ${groundY - 74} Q ${cx + 4} ${groundY - 84}, ${cx} ${groundY - 84} Q ${cx - 4} ${groundY - 84}, ${cx - 11} ${groundY - 74} Q ${cx - 15} ${groundY - 78}, ${cx - 13} ${groundY - 93} Z`}
            fill={headWrap}
          />
          <Ellipse cx={cx} cy={groundY - 102} rx={10} ry={2.2} fill={cloakOuter} />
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
  tapPulseTrigger,
}: NafsiEnvironmentSceneProps) {
  const windowDims = useWindowDimensions();
  const [boxSize, setBoxSize] = useState({
    width: windowDims.width || 390,
    height: windowDims.height || 800,
  });

  const breathe = useSharedValue(0);
  const cloudDrift = useSharedValue(0);
  const foliageSway = useSharedValue(0);
  const starTwinkle = useSharedValue(0.55);
  const tapRipple = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    cloudDrift.value = withRepeat(
      withSequence(
        withTiming(14, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
        withTiming(-14, { duration: 6000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    foliageSway.value = withRepeat(
      withSequence(
        withTiming(2.2, { duration: 3100, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2.2, { duration: 3100, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    starTwinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.45, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [breathe, cloudDrift, foliageSway, starTwinkle]);

  useEffect(() => {
    if (tapPulseTrigger === 0) return;
    tapRipple.value = 0;
    tapRipple.value = withSequence(
      withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: 300 })
    );
  }, [tapPulseTrigger, tapRipple]);

  const figureMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: breathe.value }],
  }));

  const cloudMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cloudDrift.value }],
  }));

  const foliageMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: foliageSway.value }],
  }));

  const starsMotionStyle = useAnimatedStyle(() => ({
    opacity: starTwinkle.value,
  }));

  const rippleMotionStyle = useAnimatedStyle(() => ({
    opacity: tapRipple.value * 0.85,
    transform: [{ scale: 0.75 + tapRipple.value * 0.55 }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setBoxSize({ width, height });
    }
  };

  const w = boxSize.width;
  const h = boxSize.height;
  // وضع الشخصية والأرضية في منتصف الشاشة السفلي بحيث تبقى فوق الشريط السفلي ومكشوفة 100%
  const groundY = h * 0.63;
  const isNight = phase === 'night' || phase === 'last_third_night';

  const mountainFar = isNight ? '#162130' : '#7995A3';
  const mountainMid = isNight ? '#1A2B36' : '#61828A';
  const hillBack =
    evolutionLevel === 0
      ? isNight
        ? '#1A1E24'
        : '#8B7D6B'
      : evolutionLevel === 1
        ? isNight
          ? '#1B2D2B'
          : '#6E886F'
        : isNight
          ? '#1A3A34'
          : '#5E916F';

  const hillFront =
    evolutionLevel === 0
      ? isNight
        ? '#12151A'
        : '#6F6251'
      : evolutionLevel === 1
        ? isNight
          ? '#152522'
          : '#53765C'
        : isNight
          ? '#132D27'
          : '#3F7355';

  const hillForegroundBottom = isNight ? '#0B1618' : '#2C5841';
  const visibleStarsCount = isNight
    ? Math.max(12, transitiveStarsCount)
    : transitiveStarsCount;

  return (
    <View
      onLayout={handleLayout}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      {/* 1) طبقة Skia للإضاءة الحجمية وشعاع النور وتدرج السماء */}
      <SkiaSafeBox
        width={w}
        height={h}
        phase={phase}
        evolutionLevel={evolutionLevel}
        auraBoost={auraBoost}
      />

      {/* 2) طبقة نجوم الأجر المتعدي */}
      <Animated.View
        style={[StyleSheet.absoluteFill, starsMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {STAR_COORDINATES.slice(0, visibleStarsCount).map((star, idx) => (
            <Circle
              key={idx}
              cx={w * star.xPct}
              cy={h * (star.yPct + 0.04)}
              r={star.r}
              fill={isNight ? '#FBE7A6' : '#FFFDF7'}
              opacity={isNight ? 0.94 : 0.72}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* 3) طبقة الشمس/الهلال والسحب المظللة والطيور */}
      <Animated.View
        style={[StyleSheet.absoluteFill, cloudMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          <Defs>
            <RadialGradient id="sunCoreGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FFF7D6" />
              <Stop offset="75%" stopColor="#F5CF7B" />
              <Stop offset="100%" stopColor="#E6B257" stopOpacity={0} />
            </RadialGradient>
          </Defs>

          {isNight || phase === 'fajr_dawn' ? (
            <G>
              <Circle
                cx={w * 0.22}
                cy={h * 0.2}
                r={32}
                fill="rgba(244, 223, 158, 0.14)"
              />
              <Circle cx={w * 0.22} cy={h * 0.2} r={19} fill="#F7E4A6" />
              <Circle
                cx={w * 0.22 + 7}
                cy={h * 0.2 - 3}
                r={16}
                fill={phase === 'fajr_dawn' ? '#2A374C' : '#0A101E'}
              />
            </G>
          ) : (
            <G>
              <Circle cx={w * 0.22} cy={h * 0.2} r={42} fill="url(#sunCoreGrad)" />
              <Circle cx={w * 0.22} cy={h * 0.2} r={18} fill="#FFF2BA" />
            </G>
          )}

          {/* سحب طبيعية متعددة الطبقات مع إضاءة سفلية */}
          <G opacity={evolutionLevel === 0 ? 0.35 : 0.62}>
            <Ellipse
              cx={w * 0.72}
              cy={h * 0.22}
              rx={42}
              ry={12}
              fill={isNight ? '#33455C' : '#FFFFFF'}
            />
            <Ellipse
              cx={w * 0.77}
              cy={h * 0.205}
              rx={26}
              ry={11}
              fill={isNight ? '#3E536E' : '#FFFDF8'}
            />
            <Ellipse
              cx={w * 0.67}
              cy={h * 0.215}
              rx={20}
              ry={9}
              fill={isNight ? '#2B3C51' : '#F3EFE4'}
            />
          </G>

          {/* طيور هادئة في الأفق */}
          <G
            stroke={isNight ? '#8299B0' : '#354A59'}
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
            opacity={0.65}
          >
            <Path d={`M ${w * 0.48} ${h * 0.26} Q ${w * 0.495} ${h * 0.252}, ${w * 0.51} ${h * 0.26} Q ${w * 0.525} ${h * 0.252}, ${w * 0.54} ${h * 0.26}`} />
            <Path d={`M ${w * 0.55} ${h * 0.24} Q ${w * 0.562} ${h * 0.233}, ${w * 0.574} ${h * 0.24} Q ${w * 0.586} ${h * 0.233}, ${w * 0.598} ${h * 0.24}`} />
          </G>
        </Svg>
      </Animated.View>

      {/* 4) سلاسل الجبال الثلاثية والسهول والنهر المنحني المتلألئ */}
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="riverPerspectiveGrad" x1="0" y1="0" x2="0.2" y2="1">
            <Stop offset="0%" stopColor="#A9E3EC" stopOpacity={0.95} />
            <Stop offset="50%" stopColor="#5AA9BA" stopOpacity={0.96} />
            <Stop offset="100%" stopColor="#2F6E80" stopOpacity={0.98} />
          </LinearGradient>
          <LinearGradient id="meadowDepthGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={hillFront} />
            <Stop
              offset="100%"
              stopColor={evolutionLevel === 0 ? '#4B4136' : hillForegroundBottom}
            />
          </LinearGradient>
        </Defs>

        {/* الجبال البعيدة */}
        <Path
          d={`M 0 ${groundY - 56} L ${w * 0.16} ${groundY - 108} L ${w * 0.34} ${groundY - 64} L ${w * 0.54} ${groundY - 118} L ${w * 0.76} ${groundY - 68} L ${w * 0.92} ${groundY - 98} L ${w} ${groundY - 76} L ${w} ${h} L 0 ${h} Z`}
          fill={mountainFar}
          opacity={0.7}
        />

        {/* الجبال الوسطى */}
        <Path
          d={`M 0 ${groundY - 38} Q ${w * 0.18} ${groundY - 74}, ${w * 0.36} ${groundY - 44} Q ${w * 0.58} ${groundY - 82}, ${w * 0.82} ${groundY - 40} T ${w} ${groundY - 56} L ${w} ${h} L 0 ${h} Z`}
          fill={mountainMid}
          opacity={0.85}
        />

        {/* التلال الخلفية الخضراء/الرملية */}
        <Path
          d={`M 0 ${groundY - 14} Q ${w * 0.3} ${groundY - 52}, ${w * 0.6} ${groundY - 18} T ${w} ${groundY - 26} L ${w} ${h} L 0 ${h} Z`}
          fill={hillBack}
        />

        {/* السهل الأمامي المتدرج نحو الأسفل */}
        <Path
          d={`M 0 ${groundY + 4} Q ${w * 0.34} ${groundY - 20}, ${w * 0.66} ${groundY + 4} T ${w} ${groundY - 8} L ${w} ${h} L 0 ${h} Z`}
          fill="url(#meadowDepthGrad)"
        />

        {/* تشققات الجفاف والصخور القاحلة عند المستوى 0 فقط */}
        {evolutionLevel === 0 ? (
          <G stroke={isNight ? '#2B323C' : '#4C4134'} strokeWidth={1.7} opacity={0.75}>
            <Path d={`M ${w * 0.12} ${groundY + 34} L ${w * 0.21} ${groundY + 46} L ${w * 0.17} ${groundY + 62}`} fill="none" />
            <Path d={`M ${w * 0.76} ${groundY + 28} L ${w * 0.84} ${groundY + 42} L ${w * 0.79} ${groundY + 56}`} fill="none" />
          </G>
        ) : null}

        {/* نهر متعرج بمنظور واقعي ينحدر من الوادي إلى المقدمة (من المستوى 1 فأعلى) */}
        {evolutionLevel >= 1 ? (
          <G>
            <Path
              d={`M ${w * 0.31} ${groundY - 10} Q ${w * 0.22} ${groundY + 28}, ${w * 0.28} ${groundY + 68} Q ${w * 0.36} ${groundY + 125}, ${w * 0.18} ${h} L ${w * 0.02} ${h} Q ${w * 0.18} ${groundY + 110}, ${w * 0.16} ${groundY + 54} Q ${w * 0.14} ${groundY + 20}, ${w * 0.28} ${groundY - 10} Z`}
              fill="url(#riverPerspectiveGrad)"
            />
            {/* لمعان وتموجات الماء */}
            <Path
              d={`M ${w * 0.26} ${groundY + 16} Q ${w * 0.22} ${groundY + 32}, ${w * 0.24} ${groundY + 48}`}
              stroke="#E8FBFF"
              strokeWidth={1.8}
              strokeLinecap="round"
              opacity={0.65}
              fill="none"
            />
            <Path
              d={`M ${w * 0.23} ${groundY + 86} Q ${w * 0.26} ${groundY + 114}, ${w * 0.16} ${groundY + 150}`}
              stroke="#E8FBFF"
              strokeWidth={2.2}
              strokeLinecap="round"
              opacity={0.55}
              fill="none"
            />
          </G>
        ) : null}

        {/* هضبة صخرية وأزهار خفيفة تحت قدمي الشخصية */}
        <Ellipse
          cx={w * 0.5}
          cy={groundY + 10}
          rx={64}
          ry={12}
          fill={isNight ? '#1D2933' : '#7C7464'}
          opacity={0.7}
        />
      </Svg>

      {/* 5) طبقة الأشجار والنخيل والأعشاب المتمايلة مع النسيم */}
      <Animated.View
        style={[StyleSheet.absoluteFill, foliageMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {/* شجيرة/نبتة يابسة عند مستوى 0 تتحول لبراعم وأشجار مع التطور */}
          {evolutionLevel === 0 ? (
            <Path
              d={`M ${w * 0.84} ${groundY + 6} Q ${w * 0.82} ${groundY - 24}, ${w * 0.8} ${groundY - 42} M ${w * 0.81} ${groundY - 26} L ${w * 0.88} ${groundY - 38} M ${w * 0.81} ${groundY - 18} L ${w * 0.74} ${groundY - 30}`}
              stroke={isNight ? '#3D352E' : '#5E4D3B'}
              strokeWidth={3.5}
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <G>
              {/* نخلة باسقة متدرجة الجذع وسعف مقوس على اليمين */}
              <Path
                d={`M ${w * 0.84} ${groundY + 8} Q ${w * 0.86} ${groundY - 46}, ${w * 0.8} ${groundY - 96}`}
                stroke={isNight ? '#3B2F24' : '#6F5239'}
                strokeWidth={7.5}
                strokeLinecap="round"
                fill="none"
              />
              {/* سعف النخيل */}
              <Path
                d={`M ${w * 0.8} ${groundY - 96} Q ${w * 0.68} ${groundY - 114}, ${w * 0.62} ${groundY - 88}`}
                stroke={isNight ? '#2B5B4A' : '#4E9468'}
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M ${w * 0.8} ${groundY - 96} Q ${w * 0.72} ${groundY - 128}, ${w * 0.75} ${groundY - 134}`}
                stroke={isNight ? '#36705B' : '#63AA7B'}
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M ${w * 0.8} ${groundY - 96} Q ${w * 0.91} ${groundY - 124}, ${w * 0.96} ${groundY - 94}`}
                stroke={isNight ? '#2B5B4A' : '#4E9468'}
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M ${w * 0.8} ${groundY - 96} Q ${w * 0.9} ${groundY - 96}, ${w * 0.93} ${groundY - 72}`}
                stroke={isNight ? '#21483A' : '#3C7A54'}
                strokeWidth={4}
                strokeLinecap="round"
                fill="none"
              />

              {/* شجرة زيتون خضراء مظللة على اليسار عند المستوى 2 فأكثر */}
              {evolutionLevel >= 2 ? (
                <G>
                  <Path
                    d={`M ${w * 0.14} ${groundY + 2} L ${w * 0.15} ${groundY - 38}`}
                    stroke={isNight ? '#382C22' : '#5E4632'}
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <Circle
                    cx={w * 0.15}
                    cy={groundY - 52}
                    r={24}
                    fill={isNight ? '#265342' : '#45835E'}
                  />
                  <Circle
                    cx={w * 0.1}
                    cy={groundY - 40}
                    r={16}
                    fill={isNight ? '#1E4537' : '#37704E'}
                  />
                  <Circle
                    cx={w * 0.21}
                    cy={groundY - 42}
                    r={16}
                    fill={isNight ? '#316A55' : '#5B9D74'}
                  />
                </G>
              ) : null}

              {/* زهور بيضاء وذهبية صغيرة حول السهل عند المستوى 3 فأكثر */}
              {evolutionLevel >= 3 ? (
                <G>
                  <Circle cx={w * 0.38} cy={groundY + 24} r={3} fill="#FFFDF2" />
                  <Circle cx={w * 0.64} cy={groundY + 28} r={3.2} fill="#FBE397" />
                  <Circle cx={w * 0.72} cy={groundY + 46} r={2.8} fill="#FFFDF2" />
                  <Circle cx={w * 0.34} cy={groundY + 52} r={3} fill="#FBE397" />
                </G>
              ) : null}
            </G>
          )}
        </Svg>
      </Animated.View>

      {/* 6) هالة التفاعل عند اللمس */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          rippleMotionStyle,
          { alignItems: 'center', justifyContent: 'center' },
        ]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          <Circle
            cx={w * 0.5}
            cy={groundY - 52}
            r={62}
            stroke={isNight ? '#F8E3A3' : '#FFFDF2'}
            strokeWidth={2}
            fill="rgba(255, 245, 204, 0.12)"
          />
        </Svg>
      </Animated.View>

      {/* 7) الشخصية البشرية المفصّلة والظاهرة بالكامل بدون ملامح وجه */}
      <Animated.View
        style={[StyleSheet.absoluteFill, figureMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          <DetailedFacelessCharacter
            posture={posture}
            isNightMode={isNight}
            cx={w * 0.5}
            groundY={groundY + 4}
            scaleFactor={1.42}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
