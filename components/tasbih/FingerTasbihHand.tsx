import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

interface FingerTasbihHandProps {
  count: number;
  isNight: boolean;
}

// 12 مفصلاً (عُقلة) على الأصابع الأربعة لليد اليمنى (3 مفاصل × 4 أصابع)
const FINGER_JOINTS: readonly { x: number; y: number; finger: string }[] = [
  // السبابة (Index)
  { x: 58, y: 54, finger: 'السبابة' },
  { x: 58, y: 76, finger: 'السبابة' },
  { x: 59, y: 98, finger: 'السبابة' },
  // الوسطى (Middle)
  { x: 88, y: 40, finger: 'الوسطى' },
  { x: 88, y: 66, finger: 'الوسطى' },
  { x: 88, y: 92, finger: 'الوسطى' },
  // البنصر (Ring)
  { x: 118, y: 50, finger: 'البنصر' },
  { x: 117, y: 74, finger: 'البنصر' },
  { x: 116, y: 96, finger: 'البنصر' },
  // الخنصر (Pinky)
  { x: 146, y: 70, finger: 'الخنصر' },
  { x: 144, y: 90, finger: 'الخنصر' },
  { x: 141, y: 108, finger: 'الخنصر' },
];

export function FingerTasbihHand({ count, isNight }: FingerTasbihHandProps) {
  const activeIdx = count % FINGER_JOINTS.length;
  const activeJoint = FINGER_JOINTS[activeIdx];

  const thumbX = useSharedValue(activeJoint.x);
  const thumbY = useSharedValue(activeJoint.y);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    thumbX.value = withSpring(activeJoint.x, { damping: 16, stiffness: 180 });
    thumbY.value = withSpring(activeJoint.y, { damping: 16, stiffness: 180 });
    pulseScale.value = withSequence(
      withTiming(1.38, { duration: 110 }),
      withTiming(1.0, { duration: 180 })
    );
  }, [activeJoint.x, activeJoint.y, count, pulseScale, thumbX, thumbY]);

  const thumbBadgeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: thumbX.value - 13 },
      { translateY: thumbY.value - 13 },
      { scale: pulseScale.value },
    ],
  }));

  const skinBase = isNight ? '#A88267' : '#D5AC8E';
  const skinShade = isNight ? '#87644C' : '#BA8E70';
  const creaseColor = isNight ? '#6E4F3B' : '#9E7356';
  const activeDotColor = isNight ? '#F8E3A3' : '#5E8C72';

  return (
    <View className="items-center justify-center">
      <View style={{ width: 196, height: 196, position: 'relative' }}>
        <Svg width={196} height={196} viewBox="0 0 196 196">
          <Defs>
            <LinearGradient id="handSkinGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={skinBase} />
              <Stop offset="100%" stopColor={skinShade} />
            </LinearGradient>
          </Defs>

          {/* كف اليد اليمنى */}
          <Path
            d="M 46 112 Q 40 144, 58 168 L 58 188 L 138 188 L 138 164 Q 156 142, 152 108 L 146 62 Q 145 54, 138 56 Q 132 58, 132 68 L 131 94 L 128 42 Q 127 32, 118 32 Q 109 32, 108 42 L 106 88 L 99 30 Q 98 20, 88 20 Q 78 20, 77 30 L 76 88 L 69 44 Q 68 34, 59 34 Q 50 34, 49 44 Z"
            fill="url(#handSkinGrad)"
            stroke={creaseColor}
            strokeWidth={1.6}
          />

          {/* الإبهام المتحرك ناحية الكف */}
          <Path
            d="M 46 126 Q 24 114, 24 94 Q 25 84, 34 86 Q 44 89, 52 108"
            fill="url(#handSkinGrad)"
            stroke={creaseColor}
            strokeWidth={1.5}
          />

          {/* خطوط عُقل الأصابع الطبيعية */}
          <G stroke={creaseColor} strokeWidth={1.3} opacity={0.65}>
            <Line x1={52} y1={54} x2={64} y2={54} />
            <Line x1={52} y1={76} x2={65} y2={76} />
            <Line x1={81} y1={40} x2={95} y2={40} />
            <Line x1={81} y1={66} x2={95} y2={66} />
            <Line x1={111} y1={50} x2={125} y2={50} />
            <Line x1={110} y1={74} x2={124} y2={74} />
            <Line x1={139} y1={70} x2={151} y2={70} />
            <Line x1={138} y1={90} x2={150} y2={90} />
          </G>

          {/* نقاط المفاصل التفاعلية الـ 12 */}
          {FINGER_JOINTS.map((pt, idx) => {
            const passed = idx <= activeIdx && count > 0;
            return (
              <Circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={passed ? 4.2 : 3}
                fill={passed ? activeDotColor : 'rgba(255,255,255,0.35)'}
                opacity={passed ? 0.9 : 0.55}
              />
            );
          })}
        </Svg>

        {/* مؤشر أنملة الإبهام المضيء المتحرك بسلاسة */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: 'rgba(248, 227, 163, 0.42)',
              borderWidth: 2.5,
              borderColor: '#F8E3A3',
            },
            thumbBadgeStyle,
          ]}
        />
      </View>

      <Text
        style={{ color: isNight ? '#E7DEC8' : '#475569' }}
        className="text-[11px] font-bold mt-1"
      >
        التسبيح بالأنامل • عُقلة إصبع {activeJoint.finger} ({activeIdx + 1}/12)
      </Text>
    </View>
  );
}
