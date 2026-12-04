import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { TASBIH_PHASES, TasbihPhase } from '../data/wirdData';

interface FingerTasbihVisualizerProps {
  totalCount: number; // من 0 إلى 100
  onTap: () => void;
  onReset: () => void;
}

interface FingerNode {
  cx: number;
  cy: number;
}

const FINGER_NODES: FingerNode[] = [
  // الإبهام (3 عقد)
  { cx: 74, cy: 158 },
  { cx: 74, cy: 142 },
  { cx: 74, cy: 127 },
  // السبابة (3 عقد)
  { cx: 104, cy: 98 },
  { cx: 104, cy: 78 },
  { cx: 104, cy: 58 },
  // الوسطى (3 عقد)
  { cx: 132, cy: 96 },
  { cx: 132, cy: 72 },
  { cx: 132, cy: 48 },
  // البنصر (3 عقد)
  { cx: 160, cy: 98 },
  { cx: 160, cy: 76 },
  { cx: 160, cy: 55 },
  // الخنصر (3 عقد)
  { cx: 188, cy: 102 },
  { cx: 188, cy: 86 },
  { cx: 188, cy: 72 },
];

export function getActiveTasbihPhase(totalCount: number): TasbihPhase {
  if (totalCount < 33) {
    return TASBIH_PHASES[0];
  }
  if (totalCount < 66) {
    return TASBIH_PHASES[1];
  }
  if (totalCount < 99) {
    return TASBIH_PHASES[2];
  }
  return TASBIH_PHASES[3];
}

export const FingerTasbihVisualizer: React.FC<FingerTasbihVisualizerProps> = ({
  totalCount,
  onTap,
  onReset,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const clampedTotal = Math.max(0, Math.min(100, totalCount));
  const isComplete = clampedTotal >= 100;
  const activePhase = getActiveTasbihPhase(clampedTotal);
  const phaseCount = Math.max(
    0,
    Math.min(activePhase.target, clampedTotal - activePhase.startIndex)
  );

  const cyclePos = clampedTotal === 0 ? -1 : (clampedTotal - 1) % FINGER_NODES.length;
  const pulseScale = useSharedValue(1);
  const prevTotalRef = useRef<number>(clampedTotal);

  const triggerHaptic = async (kind: 'tap' | 'milestone' | 'reset'): Promise<void> => {
    if (Platform.OS === 'web') {
      return;
    }
    try {
      if (kind === 'milestone') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (kind === 'tap') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await Haptics.selectionAsync();
      }
    } catch {
      // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
    }
  };

  useEffect(() => {
    const prev = prevTotalRef.current;
    if (clampedTotal > prev) {
      pulseScale.value = withSequence(
        withSpring(1.05, { damping: 12 }),
        withTiming(1, { duration: 180 })
      );
      if (clampedTotal === 33 || clampedTotal === 66 || clampedTotal === 99 || clampedTotal === 100) {
        void triggerHaptic('milestone');
      } else {
        void triggerHaptic('tap');
      }
    } else if (clampedTotal === 0 && prev > 0) {
      void triggerHaptic('reset');
    }
    prevTotalRef.current = clampedTotal;
  }, [clampedTotal, pulseScale]);

  useEffect(() => {
    return () => {
      cancelAnimation(pulseScale);
    };
  }, [pulseScale]);

  const animatedHandStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const handAccent = isComplete
    ? colors.primary
    : clampedTotal >= 66
      ? colors.accentGold
      : clampedTotal >= 33
        ? colors.accentCalm
        : colors.secondary;
  const svgWidth = moderateScale(235);
  const svgHeight = moderateScale(205);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: handAccent }]}>
      <View style={[styles.phraseBox, { backgroundColor: colors.surfaceCard, borderColor: handAccent }]}>
        <Text style={[styles.phraseText, { color: handAccent, fontSize: moderateScale(18) }]}>
          {isComplete ? '❖ تمّت المئة بحمد الله ❖' : activePhase.phrase}
        </Text>
        <Text style={[styles.phraseMeaning, { color: colors.textSecondary }]}>
          {activePhase.meaning}
        </Text>
      </View>

      <Animated.View style={[styles.handStage, animatedHandStyle]}>
        <Svg width={svgWidth} height={svgHeight} viewBox="0 0 260 220">
          <Defs>
            <RadialGradient id="handAura" cx="50%" cy="54%" r="50%">
              <Stop offset="0%" stopColor={handAccent} stopOpacity="0.28" />
              <Stop offset="100%" stopColor={colors.surface} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Circle cx="130" cy="120" r="98" fill="url(#handAura)" />

          {/* يد هندسية مجردة بالكامل بدون أي ملامح */}
          <Rect
            x="92"
            y="112"
            width="108"
            height="84"
            rx="28"
            fill={colors.surfaceCard}
            stroke={handAccent}
            strokeWidth="1.8"
          />
          <Rect x="61" y="116" width="26" height="58" rx="13" fill={colors.surfaceCard} stroke={handAccent} strokeWidth="1.6" />
          <Rect x="93" y="46" width="22" height="72" rx="11" fill={colors.surfaceCard} stroke={handAccent} strokeWidth="1.6" />
          <Rect x="121" y="32" width="22" height="86" rx="11" fill={colors.surfaceCard} stroke={handAccent} strokeWidth="1.6" />
          <Rect x="149" y="42" width="22" height="76" rx="11" fill={colors.surfaceCard} stroke={handAccent} strokeWidth="1.6" />
          <Rect x="177" y="64" width="22" height="56" rx="11" fill={colors.surfaceCard} stroke={handAccent} strokeWidth="1.6" />

          {/* عقد الأنامل الـ 15 المضيئة بالتتابع */}
          {FINGER_NODES.map((node, index) => {
            const isLit = cyclePos >= 0 && index <= cyclePos;
            const isCurrent = index === cyclePos;
            return (
              <React.Fragment key={`node-${index}`}>
                {isCurrent && (
                  <Circle
                    cx={node.cx}
                    cy={node.cy}
                    r="9.5"
                    fill="none"
                    stroke={handAccent}
                    strokeWidth="1.5"
                    strokeOpacity="0.7"
                  />
                )}
                <Circle
                  cx={node.cx}
                  cy={node.cy}
                  r={isCurrent ? '6' : '5'}
                  fill={isLit ? handAccent : colors.background}
                  stroke={handAccent}
                  strokeWidth="1.3"
                />
              </React.Fragment>
            );
          })}
        </Svg>
      </Animated.View>

      <View style={[styles.countersRow, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}>
        <Text style={[styles.counterItem, { color: handAccent }]}>
          {`المرحلة: ${phaseCount} / ${activePhase.target}`}
        </Text>
        <Text style={[styles.counterItem, { color: colors.textPrimary }]}>
          {`المجموع: ${clampedTotal} / 100`}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.tasbihBtn, { backgroundColor: handAccent }]}
        onPress={onTap}
        activeOpacity={0.82}
      >
        <Text style={[styles.tasbihBtnText, { color: isDark ? '#06140E' : '#FFFFFF' }]}>
          {isComplete ? '❖ أعد دورة المئة بالأنامل ❖' : '✦ سبّح واعقد بالأنامل ✦'}
        </Text>
      </TouchableOpacity>

      {clampedTotal > 0 && !isComplete && (
        <TouchableOpacity
          style={[styles.resetBtn, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={onReset}
          activeOpacity={0.75}
        >
          <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>◈ تصفير العدّاد</Text>
        </TouchableOpacity>
      )}

      <Text style={[styles.hadithHint, { color: colors.textSecondary }]}>
        «وَاعْقِدْنَ بِالْأَنَامِلِ فَإِنَّهُنَّ مَسْئُولَاتٌ مُسْتَنْطَقَاتٌ» — أبو داود (1501) والترمذي (3583)، حسنه الألباني • والباقيات المئة في {activePhase.source}.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1.5, padding: 16, alignItems: 'center', marginBottom: 16 },
  phraseBox: { width: '100%', borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 10 },
  phraseText: { fontWeight: '700', textAlign: 'center', lineHeight: 28, marginBottom: 4 },
  phraseMeaning: { fontSize: 12, textAlign: 'center', lineHeight: 19 },
  handStage: { justifyContent: 'center', alignItems: 'center', marginVertical: 4 },
  countersRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  counterItem: { fontSize: 13, fontWeight: '700' },
  tasbihBtn: { width: '100%', paddingVertical: 15, borderRadius: 16, alignItems: 'center', elevation: 3 },
  tasbihBtnText: { fontSize: 16, fontWeight: '700' },
  resetBtn: { marginTop: 10, paddingVertical: 8, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1 },
  resetBtnText: { fontSize: 12, fontWeight: '600' },
  hadithHint: { fontSize: 11, textAlign: 'center', lineHeight: 18, marginTop: 12 },
});
