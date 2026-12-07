import { Share2, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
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
  specialDayBadges: string[];
  onShareGoodPress: () => void;
  onNafsPillPress: () => void;
  nafsTitleAr: string;
}

const STAR_COORDINATES: readonly { xPct: number; yPct: number; r: number }[] = [
  { xPct: 0.11, yPct: 0.16, r: 1.8 },
  { xPct: 0.19, yPct: 0.28, r: 2.2 },
  { xPct: 0.27, yPct: 0.12, r: 1.5 },
  { xPct: 0.34, yPct: 0.25, r: 2.1 },
  { xPct: 0.43, yPct: 0.14, r: 1.7 },
  { xPct: 0.56, yPct: 0.18, r: 2.3 },
  { xPct: 0.65, yPct: 0.11, r: 1.6 },
  { xPct: 0.72, yPct: 0.26, r: 2.0 },
  { xPct: 0.81, yPct: 0.15, r: 2.4 },
  { xPct: 0.89, yPct: 0.27, r: 1.7 },
  { xPct: 0.15, yPct: 0.37, r: 1.5 },
  { xPct: 0.24, yPct: 0.35, r: 2.0 },
  { xPct: 0.39, yPct: 0.32, r: 1.6 },
  { xPct: 0.52, yPct: 0.29, r: 2.1 },
  { xPct: 0.61, yPct: 0.34, r: 1.8 },
  { xPct: 0.77, yPct: 0.36, r: 2.2 },
  { xPct: 0.86, yPct: 0.38, r: 1.5 },
  { xPct: 0.08, yPct: 0.24, r: 1.9 },
  { xPct: 0.48, yPct: 0.09, r: 2.2 },
  { xPct: 0.69, yPct: 0.20, r: 1.5 },
  { xPct: 0.92, yPct: 0.14, r: 1.9 },
  { xPct: 0.31, yPct: 0.19, r: 1.6 },
  { xPct: 0.58, yPct: 0.24, r: 2.0 },
  { xPct: 0.75, yPct: 0.09, r: 1.8 },
];

function FacelessHumanSilhouette({
  posture,
  isNightMode,
  cx,
  groundY,
}: {
  posture: CharacterPosture;
  isNightMode: boolean;
  cx: number;
  groundY: number;
}) {
  // التزام شرعي صارم: شخصية بشرية مظللة بدون أي ملامح وجه (لا عيون، لا أنف، لا فم، لا تفاصيل أصابع)
  const cloakMain = isNightMode ? '#18212C' : '#24313D';
  const cloakHighlight = isNightMode ? '#2C3D4E' : '#3D5163';
  const headColor = isNightMode ? '#222D39' : '#2C3A47';

  if (posture === 'sleeping') {
    // وضعية الاضطجاع الهادئة على الشق الأيمن ليلاً
    return (
      <G>
        {/* بساط هادئ */}
        <Rect
          x={cx - 46}
          y={groundY - 6}
          width={92}
          height={7}
          rx={3.5}
          fill={isNightMode ? '#2A3A4A' : '#857762'}
        />
        {/* وسادة بسيطة */}
        <Ellipse
          cx={cx + 28}
          cy={groundY - 10}
          rx={12}
          ry={5}
          fill={isNightMode ? '#394B5E' : '#B7AA92'}
        />
        {/* جسم مضطجع على الشق الأيمن */}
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
        {/* رأس أملس تماماً بدون ملامح */}
        <Circle cx={cx + 27} cy={groundY - 16} r={8.5} fill={headColor} />
      </G>
    );
  }

  if (posture === 'sitting') {
    // وضعية الجلوس للتفكر والأذكار وتلاوة الورد
    return (
      <G>
        <Ellipse
          cx={cx}
          cy={groundY + 2}
          rx={24}
          ry={4}
          fill="rgba(0,0,0,0.22)"
        />
        {/* الثوب المظلل */}
        <Path
          d={`M ${cx - 18} ${groundY} Q ${cx - 16} ${groundY - 26}, ${cx - 8} ${groundY - 38} L ${cx + 8} ${groundY - 38} Q ${cx + 16} ${groundY - 24}, ${cx + 21} ${groundY} Z`}
          fill={cloakMain}
        />
        {/* تظليل جانبي للرداء */}
        <Path
          d={`M ${cx - 6} ${groundY - 36} Q ${cx + 4} ${groundY - 22}, ${cx + 10} ${groundY - 3}`}
          stroke={cloakHighlight}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
        {/* رأس أملس بالكامل بدون أي ملامح */}
        <Circle cx={cx} cy={groundY - 49} r={9.5} fill={headColor} />
      </G>
    );
  }

  if (posture === 'walking') {
    // وضعية السير المتزن نحو النور
    return (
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
        {/* رأس أملس بالكامل بدون ملامح */}
        <Circle cx={cx + 1} cy={groundY - 57} r={9.5} fill={headColor} />
      </G>
    );
  }

  // وضعية الوقوف الهادئة (صلاة الضحى أو القيام)
  return (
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
      {/* رأس أملس بالكامل بدون أي ملامح */}
      <Circle cx={cx} cy={groundY - 59} r={9.5} fill={headColor} />
    </G>
  );
}

export function NafsiEnvironmentScene({
  phase,
  posture,
  evolutionLevel,
  auraBoost,
  transitiveStarsCount,
  specialDayBadges,
  onShareGoodPress,
  onNafsPillPress,
  nafsTitleAr,
}: NafsiEnvironmentSceneProps) {
  const [boxSize, setBoxSize] = useState({ width: 340, height: 264 });

  const breathe = useSharedValue(0);
  const drift = useSharedValue(0);
  const starTwinkle = useSharedValue(0.5);

  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    drift.value = withRepeat(
      withSequence(
        withTiming(10, { duration: 5200, easing: Easing.inOut(Easing.sin) }),
        withTiming(-10, { duration: 5200, easing: Easing.inOut(Easing.sin) })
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
  const groundY = h * 0.78;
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
        ? '#13161B'
        : '#6F6353'
      : evolutionLevel === 1
        ? isNight
          ? '#172522'
          : '#5E7C64'
        : isNight
          ? '#18332D'
          : '#4E7D63';

  const visibleStarsCount = isNight
    ? Math.max(8, transitiveStarsCount)
    : transitiveStarsCount;

  const badgeText =
    specialDayBadges.length > 0 ? specialDayBadges[0] : 'اليوم النبوي الحي';

  return (
    <View
      onLayout={handleLayout}
      className="w-full rounded-3xl overflow-hidden border border-sand/30 mb-5"
      style={{ height: 268 }}
    >
      {/* طبقة Skia العميقة للإضاءة الحجمية وتدرج السماء */}
      <SkiaSafeBox
        width={w}
        height={h}
        phase={phase}
        evolutionLevel={evolutionLevel}
        auraBoost={auraBoost}
      />

      {/* طبقة نجوم الأجر المتعدي والسماء */}
      <Animated.View
        style={[{ position: 'absolute', inset: 0 }, starsMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {STAR_COORDINATES.slice(0, visibleStarsCount).map((star, idx) => (
            <Circle
              key={idx}
              cx={w * star.xPct}
              cy={h * star.yPct}
              r={star.r}
              fill={isNight ? '#F8E3A3' : '#FFFDF5'}
              opacity={isNight ? 0.92 : 0.72}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* طبقة السحب والأجرام الطبيعية الهادئة */}
      <Animated.View
        style={[{ position: 'absolute', inset: 0 }, cloudMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          {isNight || phase === 'fajr_dawn' ? (
            <G>
              {/* هلال رقيق */}
              <Circle cx={w * 0.2} cy={h * 0.24} r={14} fill="#F4DF9E" />
              <Circle
                cx={w * 0.2 + 5}
                cy={h * 0.24 - 2}
                r={12}
                fill={phase === 'fajr_dawn' ? '#2A374C' : '#0A101D'}
              />
            </G>
          ) : (
            <G>
              {/* شمس مشرقة دافئة */}
              <Circle
                cx={w * 0.22}
                cy={h * 0.24}
                r={22}
                fill="rgba(255, 226, 148, 0.25)"
              />
              <Circle cx={w * 0.22} cy={h * 0.24} r={13} fill="#FFE59E" />
            </G>
          )}

          {/* سحب هادئة */}
          <G opacity={evolutionLevel === 0 ? 0.25 : 0.45}>
            <Ellipse
              cx={w * 0.74}
              cy={h * 0.26}
              rx={28}
              ry={9}
              fill={isNight ? '#3B4C63' : '#FFFFFF'}
            />
            <Ellipse
              cx={w * 0.79}
              cy={h * 0.24}
              rx={18}
              ry={8}
              fill={isNight ? '#3B4C63' : '#FFFFFF'}
            />
          </G>
        </Svg>
      </Animated.View>

      {/* طبقة التضاريس المتطورة، الماء الجاري، والأشجار */}
      <Svg
        width={w}
        height={h}
        style={{ position: 'absolute', inset: 0 }}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="waterStreamGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#8FD0DC" stopOpacity={0.9} />
            <Stop offset="100%" stopColor="#4A91A4" stopOpacity={0.95} />
          </LinearGradient>
        </Defs>

        {/* التلال الخلفية */}
        <Path
          d={`M 0 ${groundY - 12} Q ${w * 0.28} ${groundY - 46}, ${w * 0.56} ${groundY - 14} T ${w} ${groundY - 22} L ${w} ${h} L 0 ${h} Z`}
          fill={hillBackColor}
        />

        {/* التلال الأمامية */}
        <Path
          d={`M 0 ${groundY} Q ${w * 0.35} ${groundY - 18}, ${w * 0.68} ${groundY + 4} T ${w} ${groundY - 4} L ${w} ${h} L 0 ${h} Z`}
          fill={hillFrontColor}
        />

        {/* تشققات الجفاف عند المستوى 0 (الأمارة / الفراغ) */}
        {evolutionLevel === 0 ? (
          <G stroke={isNight ? '#2B323C' : '#584E41'} strokeWidth={1.5} opacity={0.7}>
            <Line x1={w * 0.14} y1={groundY + 18} x2={w * 0.22} y2={groundY + 26} />
            <Line x1={w * 0.22} y1={groundY + 26} x2={w * 0.19} y2={groundY + 34} />
            <Line x1={w * 0.72} y1={groundY + 20} x2={w * 0.8} y2={groundY + 30} />
          </G>
        ) : null}

        {/* براعم خضراء أولية من المستوى 1 */}
        {evolutionLevel >= 1 ? (
          <G>
            <Path
              d={`M ${w * 0.22} ${groundY + 8} Q ${w * 0.2} ${groundY - 4}, ${w * 0.24} ${groundY - 8}`}
              stroke="#7BC48B"
              strokeWidth={2.2}
              fill="none"
            />
            <Path
              d={`M ${w * 0.76} ${groundY + 6} Q ${w * 0.78} ${groundY - 6}, ${w * 0.82} ${groundY - 9}`}
              stroke="#7BC48B"
              strokeWidth={2.2}
              fill="none"
            />
          </G>
        ) : null}

        {/* مجرى الماء العذب من المستوى 2 */}
        {evolutionLevel >= 2 ? (
          <Path
            d={`M ${w * 0.18} ${h} Q ${w * 0.32} ${groundY + 18}, ${w * 0.24} ${groundY + 2} Q ${w * 0.3} ${groundY + 12}, ${w * 0.36} ${h} Z`}
            fill="url(#waterStreamGrad)"
          />
        ) : null}

        {/* شجرة أو نخلة مباركة تتفرع عند المستوى 2 وأكثر */}
        {evolutionLevel >= 2 ? (
          <G>
            <Path
              d={`M ${w * 0.82} ${groundY + 4} Q ${w * 0.8} ${groundY - 22}, ${w * 0.79} ${groundY - 42}`}
              stroke={isNight ? '#3D3126' : '#6A513B'}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
            <Circle
              cx={w * 0.79}
              cy={groundY - 46}
              r={evolutionLevel >= 3 ? 19 : 14}
              fill={isNight ? '#2B5B4A' : '#4E8F6B'}
            />
            {evolutionLevel >= 3 ? (
              <>
                <Circle
                  cx={w * 0.74}
                  cy={groundY - 38}
                  r={13}
                  fill={isNight ? '#356E59' : '#61A67E'}
                />
                <Circle
                  cx={w * 0.85}
                  cy={groundY - 39}
                  r={13}
                  fill={isNight ? '#245242' : '#468360'}
                />
              </>
            ) : null}
          </G>
        ) : null}

        {/* ذرات نور دافئة في الواحة عند المستوى 4 */}
        {evolutionLevel === 4 ? (
          <G fill="#FCE59B" opacity={0.85}>
            <Circle cx={w * 0.36} cy={groundY - 18} r={2.2} />
            <Circle cx={w * 0.64} cy={groundY - 24} r={2.5} />
            <Circle cx={w * 0.44} cy={groundY - 32} r={1.8} />
          </G>
        ) : null}
      </Svg>

      {/* طبقة الشخصية البشرية المظللة الخالية من ملامح الوجه بحركة ناعمة */}
      <Animated.View
        style={[{ position: 'absolute', inset: 0 }, figureMotionStyle]}
        pointerEvents="none"
      >
        <Svg width={w} height={h}>
          <FacelessHumanSilhouette
            posture={posture}
            isNightMode={isNight}
            cx={w * 0.5}
            groundY={groundY + 4}
          />
        </Svg>
      </Animated.View>

      {/* أزرار التفاعل العلوية الصافية داخل المشهد */}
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
          <Text className="text-[11px] font-bold text-white">{nafsTitleAr}</Text>
          <Sparkles size={13} color="#9CE0B7" />
        </Pressable>
      </View>

      {/* شارة اليوم النبوي أسفل المشهد */}
      <View
        className="absolute bottom-3 left-3.5 right-3.5 flex-row items-center justify-between"
        pointerEvents="none"
      >
        <View className="rounded-full bg-black/30 px-3 py-1 border border-white/15">
          <Text className="text-[10px] font-semibold text-white/90">
            {posture === 'sleeping'
              ? 'وضعية النوم على الشق الأيمن'
              : posture === 'sitting'
                ? 'وضعية الذكر والتدبر'
                : posture === 'standing'
                  ? 'وضعية القيام والصلاة'
                  : 'مسير اليوم النبوي'}
          </Text>
        </View>

        <View className="rounded-full bg-black/30 px-3 py-1 border border-white/15">
          <Text className="text-[10px] font-bold text-amber-200">
            {badgeText}
          </Text>
        </View>
      </View>
    </View>
  );
}
