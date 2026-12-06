import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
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

interface SleepRightSideSceneProps {
  gender: 'boy' | 'girl';
  count: number;
  target: number;
  onTap: () => void;
}

export const SleepRightSideScene: React.FC<SleepRightSideSceneProps> = ({
  gender,
  count,
  target,
  onTap,
}) => {
  const safeTarget = Math.max(1, target);
  const progress = Math.min(1, count / safeTarget);

  const auraBreath = useSharedValue(1);

  useEffect(() => {
    auraBreath.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.97, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(auraBreath);
    };
  }, [auraBreath]);

  const auraAnim = useAnimatedStyle(() => ({
    transform: [{ scale: auraBreath.value }],
  }));

  const robeFill = gender === 'girl' ? '#1E293B' : '#F8FAFC';
  const robeShade = gender === 'girl' ? '#0F172A' : '#CBD5E1';

  return (
    <Pressable
      onPress={() => {
        void playNafsiInteraction(count + 1 >= safeTarget ? 'cycleComplete' : 'tasbih');
        onTap();
      }}
      style={styles.frame}
      accessibilityRole="button"
    >
      <Svg width="100%" height="205" viewBox="0 0 320 205" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="sleepNightBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#030714" />
            <Stop offset="100%" stopColor="#0F1D3C" />
          </LinearGradient>
          <RadialGradient id="sleepShieldGlow" cx="50%" cy="62%" r="48%">
            <Stop offset="0%" stopColor="#818CF8" stopOpacity={String(0.2 + progress * 0.42)} />
            <Stop offset="100%" stopColor="#0F1D3C" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="320" height="205" fill="url(#sleepNightBg)" />
        <Path d="M 272 28 A 12 12 0 1 0 272 52 A 9 9 0 1 1 272 28 Z" fill="#FDE68A" />
        <Circle cx="68" cy="40" r="2" fill="#FDE68A" />
        <Circle cx="132" cy="28" r="1.8" fill="#7DD3FC" />
        <Circle cx="204" cy="44" r="2.2" fill="#FDE68A" />
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, auraAnim]} pointerEvents="none">
        <Svg width="100%" height="205" viewBox="0 0 320 205">
          <Circle cx="160" cy="134" r="76" fill="url(#sleepShieldGlow)" />
          <Ellipse
            cx="160"
            cy="144"
            rx="94"
            ry="44"
            fill="none"
            stroke="#818CF8"
            strokeWidth={1.3 + progress * 1.2}
            strokeOpacity={0.35 + progress * 0.55}
          />
        </Svg>
      </Animated.View>

      <Svg width="100%" height="205" viewBox="0 0 320 205" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d="M 78 164 Q 160 158 242 164 L 248 175 Q 160 180 72 175 Z" fill="#0F172A" stroke="#818CF8" strokeWidth="1.2" />
        <Path d="M 186 149 Q 212 142 228 152 Q 228 163 206 164 Q 184 162 186 149 Z" fill={robeShade} stroke="#0F172A" strokeWidth="1" />
        <Path d="M 96 158 C 110 136 172 135 190 151 L 191 164 Q 142 168 96 163 Z" fill={robeFill} stroke="#0F172A" strokeWidth="1.3" />
        <Path d="M 104 160 Q 146 152 186 160 L 189 164 Q 142 168 99 163 Z" fill={robeShade} />
        <Ellipse cx="201" cy="146" rx="9.5" ry="8" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.1" />
        <Path d="M 192 140 Q 206 136 211 147 Q 202 144 192 140 Z" fill={gender === 'girl' ? '#1E293B' : '#B91C1C'} fillOpacity="0.82" />
        <Ellipse cx="195" cy="153" rx="4.2" ry="2.8" fill="#E8CCB3" stroke="#0F172A" strokeWidth="0.9" />
      </Svg>

      <View style={styles.captionBar}>
        <Text style={styles.captionTitle}>النوم على الشق الأيمن • هالة حفظ وسكينة</Text>
        <Text style={styles.captionCount}>{`${count} / ${safeTarget}`}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1.3,
    borderColor: '#818CF8',
    overflow: 'hidden',
    backgroundColor: '#030714',
  },
  captionBar: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(5, 9, 20, 0.84)',
  },
  captionTitle: { fontSize: 12, fontWeight: '700', color: '#818CF8' },
  captionCount: { fontSize: 12, fontWeight: '700', color: '#F8FAFC' },
});
