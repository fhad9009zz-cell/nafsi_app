import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Path,
  Polygon,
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
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { playNafsiInteraction } from '../../services/soundEngine';

interface TahseenShieldSceneProps {
  gender: 'boy' | 'girl';
  count: number;
  target: number;
  onTap: () => void;
}

export const TahseenShieldScene: React.FC<TahseenShieldSceneProps> = ({
  gender,
  count,
  target,
  onTap,
}) => {
  const safeTarget = Math.max(1, target);
  const progress = Math.min(1, count / safeTarget);

  const shieldPulse = useSharedValue(1);
  const breathLift = useSharedValue(0);

  useEffect(() => {
    shieldPulse.value = withRepeat(
      withSequence(
        withTiming(1.045, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.97, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(shieldPulse);
    };
  }, [shieldPulse]);

  const handlePress = (): void => {
    const done = count + 1 >= safeTarget;
    void playNafsiInteraction(done ? 'cycleComplete' : 'tasbih');
    breathLift.value = withSequence(
      withSpring(-4, { damping: 10 }),
      withSpring(0, { damping: 14 })
    );
    onTap();
  };

  const shieldAnim = useAnimatedStyle(() => ({
    transform: [{ scale: shieldPulse.value }],
  }));
  const figureAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: breathLift.value }],
  }));

  const shieldColor = progress >= 1 ? '#2DD4BF' : '#38BDF8';
  const shadowOpacity = Math.max(0.08, 0.78 - progress * 0.68);
  const robeFill = gender === 'girl' ? '#1E293B' : '#F8FAFC';
  const robeShade = gender === 'girl' ? '#0F172A' : '#CBD5E1';

  return (
    <Pressable onPress={handlePress} style={styles.frame} accessibilityRole="button">
      <Svg width="100%" height="205" viewBox="0 0 320 205" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="shieldGlow" cx="50%" cy="54%" r="50%">
            <Stop offset="0%" stopColor={shieldColor} stopOpacity={String(0.18 + progress * 0.45)} />
            <Stop offset="100%" stopColor="#050914" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="320" height="205" fill="#050B18" />
        <Circle cx="160" cy="112" r={64 + progress * 24} fill="url(#shieldGlow)" />

        {[
          { cx: 56 - progress * 18, cy: 74 },
          { cx: 264 + progress * 18, cy: 74 },
          { cx: 48 - progress * 20, cy: 132 },
          { cx: 272 + progress * 20, cy: 132 },
        ].map((sh, i) => (
          <Polygon
            key={`sh-${i}`}
            points={`${sh.cx},${sh.cy - 14} ${sh.cx + 12},${sh.cy} ${sh.cx},${sh.cy + 14} ${sh.cx - 12},${sh.cy}`}
            fill="#475569"
            fillOpacity={shadowOpacity}
          />
        ))}
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, shieldAnim]} pointerEvents="none">
        <Svg width="100%" height="205" viewBox="0 0 320 205">
          <Polygon
            points="160,26 226,64 226,144 160,184 94,144 94,64"
            fill={shieldColor}
            fillOpacity={0.08 + progress * 0.16}
            stroke={shieldColor}
            strokeWidth={1.6 + progress * 1.4}
            strokeOpacity={0.45 + progress * 0.55}
          />
          <Circle
            cx="160"
            cy="108"
            r={54 + progress * 12}
            fill="none"
            stroke="#F5C451"
            strokeWidth="1.2"
            strokeOpacity={0.25 + progress * 0.65}
          />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, figureAnim]} pointerEvents="none">
        <Svg width="100%" height="205" viewBox="0 0 320 205">
          <Ellipse cx="160" cy="176" rx="34" ry="5.5" fill="#020617" fillOpacity="0.45" />
          <Path
            d="M 142 104 C 148 99 172 99 178 104 L 182 170 Q 160 176 138 170 Z"
            fill={robeFill}
            stroke="#0F172A"
            strokeWidth="1.3"
          />
          <Path d="M 162 103 L 176 105 L 180 170 Q 168 174 159 174 Z" fill={robeShade} />
          <Ellipse cx="160" cy="84" rx="9" ry="10.2" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.1" />
          <Path
            d="M 146 82 C 145 64 175 64 174 82 Q 160 72 146 82 Z"
            fill={gender === 'girl' ? '#1E293B' : '#B91C1C'}
            fillOpacity="0.82"
          />
          <Ellipse cx="154" cy="108" rx="4.5" ry="5.5" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1" />
          <Ellipse cx="166" cy="108" rx="4.5" ry="5.5" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1" />
          <Circle cx="160" cy="99" r={7 + progress * 6} fill="#2DD4BF" fillOpacity={0.28 + progress * 0.4} />
        </Svg>
      </Animated.View>

      <View style={styles.captionBar}>
        <Text style={styles.captionTitle}>النفث والمسح • الدرع النوراني الواقي</Text>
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
    borderColor: '#2DD4BF',
    overflow: 'hidden',
    backgroundColor: '#050B18',
  },
  captionBar: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: 'rgba(5, 9, 20, 0.84)',
  },
  captionTitle: { fontSize: 12, fontWeight: '700', color: '#2DD4BF' },
  captionCount: { fontSize: 12, fontWeight: '700', color: '#F8FAFC' },
});
