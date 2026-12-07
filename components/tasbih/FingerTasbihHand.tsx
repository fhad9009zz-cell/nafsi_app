import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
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
  Stop,
} from 'react-native-svg';

interface FingerTasbihHandProps {
  count: number;
  isNight: boolean;
}

// 12 عُقلة دقيقة على أصابع اليد اليمنى الأربعة (السبابة -> الوسطى -> البنصر -> الخنصر)
const FINGER_JOINTS: readonly { x: number; y: number; finger: string }[] = [
  { x: 64, y: 58, finger: 'السبابة' },
  { x: 64, y: 80, finger: 'السبابة' },
  { x: 65, y: 102, finger: 'السبابة' },

  { x: 96, y: 42, finger: 'الوسطى' },
  { x: 96, y: 67, finger: 'الوسطى' },
  { x: 96, y: 92, finger: 'الوسطى' },

  { x: 128, y: 52, finger: 'البنصر' },
  { x: 127, y: 76, finger: 'البنصر' },
  { x: 126, y: 98, finger: 'البنصر' },

  { x: 158, y: 74, finger: 'الخنصر' },
  { x: 156, y: 94, finger: 'الخنصر' },
  { x: 153, y: 112, finger: 'الخنصر' },
];

export function FingerTasbihHand({ count, isNight }: FingerTasbihHandProps) {
  const activeIdx = count > 0 ? (count - 1) % FINGER_JOINTS.length : 0;
  const activeJoint = FINGER_JOINTS[activeIdx];
  const tapScale = useSharedValue(1);

  useEffect(() => {
    if (count === 0) return;
    tapScale.value = withSequence(
      withTiming(0.96, { duration: 65 }),
      withTiming(1, { duration: 130 })
    );
  }, [count, tapScale]);

  const handPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapScale.value }],
  }));

  const skinTop = isNight ? '#C89E7E' : '#DEB697';
  const skinBottom = isNight ? '#9C7357' : '#BA8C6B';
  const lineCol = isNight ? '#734F37' : '#8F6448';
  const ringGold = '#F3D27A';
  const sageFill = '#5E8C72';

  // حساب مسار الإبهام المتحرك نحو العُقلة النشطة مباشرة داخل الـ SVG (لا يتأثر بـ RTL)
  const thumbTargetX = count > 0 ? activeJoint.x - 4 : 44;
  const thumbTargetY = count > 0 ? activeJoint.y + 4 : 100;
  const thumbCtrlX = Math.max(22, thumbTargetX - 24);
  const thumbCtrlY = Math.min(148, thumbTargetY + 26);

  return (
    <View className="items-center justify-center">
      <Animated.View style={handPulseStyle}>
        <Svg width={208} height={198} viewBox="0 0 208 198">
          <Defs>
            <LinearGradient id="palmSkinGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={skinTop} />
              <Stop offset="100%" stopColor={skinBottom} />
            </LinearGradient>
            <LinearGradient id="sleeveCuffGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={isNight ? '#1E2D3B' : '#EAE3D3'} />
              <Stop offset="100%" stopColor={isNight ? '#2B3E50' : '#D5CCB8'} />
            </LinearGradient>
          </Defs>

          {/* كف اليد اليمنى والأصابع الأربعة بنسب طبيعية متوازنة */}
          <Path
            d="M 52 116 Q 44 146, 66 168 L 68 182 L 146 182 L 148 164 Q 168 144, 165 112 L 160 66 Q 159 57, 151 58 Q 144 60, 144 70 L 143 96 L 139 44 Q 138 34, 128 34 Q 118 34, 117 44 L 115 90 L 108 32 Q 107 20, 96 20 Q 85 20, 84 32 L 82 90 L 75 46 Q 74 36, 64 36 Q 54 36, 53 46 Z"
            fill="url(#palmSkinGrad)"
            stroke={lineCol}
            strokeWidth={1.6}
          />

          {/* خطوط الكف وثنيات العُقل الطبيعية */}
          <G stroke={lineCol} strokeWidth={1.25} opacity={0.55} fill="none">
            <Line x1={57} y1={58} x2={71} y2={58} />
            <Line x1={57} y1={80} x2={72} y2={80} />
            <Line x1={88} y1={42} x2={104} y2={42} />
            <Line x1={88} y1={67} x2={104} y2={67} />
            <Line x1={120} y1={52} x2={136} y2={52} />
            <Line x1={119} y1={76} x2={135} y2={76} />
            <Line x1={151} y1={74} x2={162} y2={74} />
            <Line x1={149} y1={94} x2={161} y2={94} />
            <Path d="M 74 134 Q 104 126, 134 140" />
            <Path d="M 78 152 Q 106 146, 130 156" />
          </G>

          {/* نقاط العُقل الـ 12 */}
          {FINGER_JOINTS.map((pt, idx) => {
            const passed = count > 0 && idx < activeIdx;
            const current = count > 0 && idx === activeIdx;
            return (
              <G key={idx}>
                <Circle
                  cx={pt.x}
                  cy={pt.y}
                  r={current ? 6 : passed ? 4.2 : 3}
                  fill={current ? ringGold : passed ? sageFill : 'rgba(255,255,255,0.4)'}
                />
                {current ? (
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={11}
                    stroke={ringGold}
                    strokeWidth={2}
                    fill="rgba(243, 210, 122, 0.28)"
                  />
                ) : null}
              </G>
            );
          })}

          {/* الإبهام المتحرك نحو العُقلة النشطة مباشرة */}
          <Path
            d={`M 54 144 Q ${thumbCtrlX} ${thumbCtrlY}, ${thumbTargetX} ${thumbTargetY}`}
            stroke={skinBottom}
            strokeWidth={18}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M 54 144 Q ${thumbCtrlX} ${thumbCtrlY}, ${thumbTargetX} ${thumbTargetY}`}
            stroke="url(#palmSkinGrad)"
            strokeWidth={15}
            strokeLinecap="round"
            fill="none"
          />
          <Circle
            cx={thumbTargetX}
            cy={thumbTargetY}
            r={7.5}
            fill="url(#palmSkinGrad)"
            stroke={lineCol}
            strokeWidth={1.2}
          />

          {/* طرف الكم الوقور عند المعصم */}
          <Path
            d="M 58 176 L 154 176 L 158 196 L 54 196 Z"
            fill="url(#sleeveCuffGrad)"
            stroke={lineCol}
            strokeWidth={1.2}
          />
          <Ellipse cx={106} cy={176} rx={48} ry={3} fill={ringGold} opacity={0.75} />
        </Svg>
      </Animated.View>

      <Text
        style={{ color: isNight ? '#EDE8DD' : '#334155' }}
        className="text-xs font-bold mt-1"
      >
        {count > 0
          ? `عُقلة ${activeJoint.finger} (${activeIdx + 1} من 12)`
          : 'المس اليد للتسبيح بالأنامل'}
      </Text>
    </View>
  );
}
