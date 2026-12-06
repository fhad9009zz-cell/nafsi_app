import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { playNafsiInteraction } from '../../services/soundEngine';

interface DuaKhushuSceneProps {
  gender: 'boy' | 'girl';
  count: number;
  onTap: () => void;
}

export const DuaKhushuScene: React.FC<DuaKhushuSceneProps> = ({
  gender,
  count,
  onTap,
}) => {
  const raysLift = useSharedValue(0);
  const heartGlow = useSharedValue(0.85);

  useEffect(() => {
    raysLift.value = withRepeat(
      withSequence(
        withTiming(-12, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    heartGlow.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.88, { duration: 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(raysLift);
      cancelAnimation(heartGlow);
    };
  }, [raysLift, heartGlow]);

  const raysAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: raysLift.value }],
  }));
  const serenityAnim = useAnimatedStyle(() => ({
    transform: [{ scale: heartGlow.value }],
  }));

  const progress = Math.min(1, count / 7);
  const robeFill = gender === 'girl' ? '#1E293B' : '#F8FAFC';
  const robeShade = gender === 'girl' ? '#0F172A' : '#CBD5E1';

  return (
    <Pressable
      onPress={() => {
        void playNafsiInteraction('tasbih');
        onTap();
      }}
      style={styles.frame}
      accessibilityRole="button"
    >
      <Svg width="100%" height="205" viewBox="0 0 320 205" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="duaBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#070B1E" />
            <Stop offset="100%" stopColor="#1B1638" />
          </LinearGradient>
          <RadialGradient id="serenityHeart" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#F5C451" stopOpacity={String(0.32 + progress * 0.45)} />
            <Stop offset="100%" stopColor="#1B1638" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="320" height="205" fill="url(#duaBg)" />
        <Path d="M 106 184 Q 160 179 214 184 L 222 194 Q 160 198 98 194 Z" fill="#0F172A" stroke="#F5C451" strokeWidth="1.2" />
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, raysAnim]} pointerEvents="none">
        <Svg width="100%" height="205" viewBox="0 0 320 205">
          {[126, 144, 160, 176, 194].map((x, i) => (
            <Line
              key={`ray-${i}`}
              x1={x}
              y1="112"
              x2={x}
              y2={24 + (i % 2) * 14}
              stroke="#F5C451"
              strokeWidth="1.3"
              strokeOpacity={0.28 + progress * 0.45}
              strokeDasharray="5 5"
            />
          ))}
          <Circle cx="132" cy="72" r="2.2" fill="#FDE68A" />
          <Circle cx="188" cy="64" r="2.2" fill="#38BDF8" />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, serenityAnim]} pointerEvents="none">
        <Svg width="100%" height="205" viewBox="0 0 320 205">
          <Circle cx="160" cy="128" r="42" fill="url(#serenityHeart)" />
        </Svg>
      </Animated.View>

      <Svg width="100%" height="205" viewBox="0 0 320 205" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d="M 142 120 C 148 115 172 115 178 120 L 181 168 Q 160 175 139 168 Z" fill={robeFill} stroke="#0F172A" strokeWidth="1.3" />
        <Path d="M 161 119 L 176 121 L 179 168 Q 168 173 158 172 Z" fill={robeShade} />
        <Path d="M 128 175 Q 160 166 192 175 Q 194 185 160 186 Q 126 185 128 175 Z" fill={robeShade} stroke="#0F172A" strokeWidth="1.2" />
        <Ellipse cx="160" cy="100" rx="8.8" ry="10" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.1" />
        <Path d="M 146 98 C 145 81 175 81 174 98 Q 160 88 146 98 Z" fill={gender === 'girl' ? '#1E293B' : '#B91C1C'} fillOpacity="0.82" />
        <Path d="M 143 122 L 131 110 L 136 106 L 146 118 Z" fill={robeShade} stroke="#0F172A" strokeWidth="1" />
        <Ellipse cx="132" cy="104" rx="4.5" ry="3.2" fill="#E8CCB3" stroke="#0F172A" strokeWidth="0.9" />
        <Path d="M 177 122 L 189 110 L 184 106 L 174 118 Z" fill={robeFill} stroke="#0F172A" strokeWidth="1" />
        <Ellipse cx="188" cy="104" rx="4.5" ry="3.2" fill="#E8CCB3" stroke="#0F172A" strokeWidth="0.9" />
      </Svg>

      <View style={styles.captionBar}>
        <Text style={styles.captionTitle}>الدعاء والخشوع • نور صاعد وطمأنينة</Text>
        <Text style={styles.captionCount}>{`الذكر: ${count}`}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1.3,
    borderColor: '#F5C451',
    overflow: 'hidden',
    backgroundColor: '#070B1E',
  },
  captionBar: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(5, 9, 20, 0.84)',
  },
  captionTitle: { fontSize: 12, fontWeight: '700', color: '#F5C451' },
  captionCount: { fontSize: 12, fontWeight: '700', color: '#F8FAFC' },
});
