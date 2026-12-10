import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Rect } from 'react-native-svg';
import { useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

interface FingerTasbihHandProps { count: number; isNight?: boolean; }
const FINGERS = ['الخنصر', 'البنصر', 'الوسطى', 'السبابة'] as const;
const NODES: readonly { x: number; y: number; finger: string }[] = [
  { x: 186, y: 24, finger: 'السبابة' }, { x: 186, y: 50, finger: 'السبابة' }, { x: 186, y: 76, finger: 'السبابة' },
  { x: 138, y: 18, finger: 'الوسطى' }, { x: 138, y: 46, finger: 'الوسطى' }, { x: 138, y: 74, finger: 'الوسطى' },
  { x: 90, y: 22, finger: 'البنصر' }, { x: 90, y: 49, finger: 'البنصر' }, { x: 90, y: 76, finger: 'البنصر' },
  { x: 42, y: 32, finger: 'الخنصر' }, { x: 42, y: 56, finger: 'الخنصر' }, { x: 42, y: 80, finger: 'الخنصر' },
];
const COLS = [42, 90, 138, 186];

export function FingerTasbihHand({ count }: FingerTasbihHandProps) {
  const theme = useNafsiTheme();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const activeIdx = count > 0 ? (count - 1) % NODES.length : -1;
  const activeNode = activeIdx >= 0 ? NODES[activeIdx] : null;
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (count === 0 || reduceMotion) return;
    pulse.value = withSequence(withTiming(0.97, { duration: 60 }), withTiming(1, { duration: 120 }));
  }, [count, pulse, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <View className="items-center justify-center py-1">
      <Animated.View style={pulseStyle}>
        <Svg width={228} height={98} viewBox="0 0 228 98">
          <Rect x={8} y={6} width={212} height={86} rx={16} fill={theme.surface} stroke={theme.border} strokeWidth={1.2} />
          {COLS.map((cx, i) => (
            <Line key={cx} x1={cx} y1={i === 3 ? 24 : i === 0 ? 32 : 18} x2={cx} y2={80} stroke={theme.border} strokeWidth={2.5} strokeLinecap="round" />
          ))}
          {NODES.map((pt, idx) => {
            const passed = activeIdx >= 0 && idx < activeIdx;
            const current = idx === activeIdx;
            return (
              <G key={idx}>
                {current ? <Circle cx={pt.x} cy={pt.y} r={12} fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={1.6} /> : null}
                <Circle cx={pt.x} cy={pt.y} r={current ? 7 : passed ? 5.2 : 4.5} fill={current ? theme.gold : passed ? theme.sage : theme.surfaceElevated} stroke={current ? theme.gold : passed ? theme.sage : theme.textMuted} strokeWidth={1.3} />
              </G>
            );
          })}
        </Svg>
      </Animated.View>
      <View style={{ direction: 'ltr', width: 228 }} className="flex-row justify-around px-2 mt-1">
        {FINGERS.map((f) => <Text key={f} style={{ color: theme.textMuted }} className="text-[10px] font-bold">{f}</Text>)}
      </View>
      <Text style={{ color: activeNode ? theme.gold : theme.textSecondary }} className="text-xs font-bold mt-1">
        {activeNode ? `عُقلة ${activeNode.finger} (${activeIdx + 1} من 12)` : 'مخطط الأنامل الـ 12 الهندسي للتسبيح'}
      </Text>
    </View>
  );
}
