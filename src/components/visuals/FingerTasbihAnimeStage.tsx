import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { RotateCcw } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { TASBIH_PHASES } from '../../data/wirdData';
import { playNafsiInteraction } from '../../services/soundEngine';

interface FingerTasbihAnimeStageProps {
  totalCount: number;
  onTap: () => void;
  onReset: () => void;
}

interface PhalanxJoint {
  x: number;
  y: number;
  finger: string;
}

const STAGE_WIDTH = 280;
const STAGE_HEIGHT = 224;
const VIEW_W = 300;
const VIEW_H = 240;

const FINGER_JOINTS: readonly PhalanxJoint[] = [
  { x: 188, y: 92, finger: 'السبابة' },
  { x: 188, y: 70, finger: 'السبابة' },
  { x: 188, y: 48, finger: 'السبابة' },
  { x: 154, y: 84, finger: 'الوسطى' },
  { x: 154, y: 60, finger: 'الوسطى' },
  { x: 154, y: 36, finger: 'الوسطى' },
  { x: 120, y: 90, finger: 'البنصر' },
  { x: 120, y: 68, finger: 'البنصر' },
  { x: 120, y: 46, finger: 'البنصر' },
  { x: 88, y: 104, finger: 'الخنصر' },
  { x: 88, y: 86, finger: 'الخنصر' },
  { x: 88, y: 68, finger: 'الخنصر' },
  { x: 204, y: 132, finger: 'الإبهام' },
  { x: 218, y: 118, finger: 'الإبهام' },
  { x: 230, y: 102, finger: 'الإبهام' },
];

const THUMB_TIP_REST = { x: 242, y: 102 };

export const FingerTasbihAnimeStage: React.FC<FingerTasbihAnimeStageProps> = ({
  totalCount,
  onTap,
  onReset,
}) => {
  const { colors, isDark } = useTheme();
  const clampedTotal = Math.max(0, Math.min(100, totalCount));
  const isComplete = clampedTotal >= 100;

  const activePhase =
    clampedTotal < 33
      ? TASBIH_PHASES[0]
      : clampedTotal < 66
        ? TASBIH_PHASES[1]
        : clampedTotal < 99
          ? TASBIH_PHASES[2]
          : TASBIH_PHASES[3];

  const phaseCount = Math.max(
    0,
    Math.min(activePhase.target, clampedTotal - activePhase.startIndex)
  );

  const cycleIndex = clampedTotal === 0 ? -1 : (clampedTotal - 1) % FINGER_JOINTS.length;
  const currentJoint =
    cycleIndex >= 0 ? FINGER_JOINTS[cycleIndex] : FINGER_JOINTS[0];

  const thumbShiftX = useSharedValue(0);
  const thumbShiftY = useSharedValue(0);
  const thumbRotateDeg = useSharedValue(0);
  const waveScale = useSharedValue(0.3);
  const waveOpacity = useSharedValue(0);
  const handScale = useSharedValue(1);

  useEffect(() => {
    if (cycleIndex < 0) {
      thumbShiftX.value = withSpring(0, { damping: 14 });
      thumbShiftY.value = withSpring(0, { damping: 14 });
      thumbRotateDeg.value = withSpring(0, { damping: 14 });
      return;
    }

    const target = FINGER_JOINTS[cycleIndex];
    const dx = ((target.x - THUMB_TIP_REST.x) / VIEW_W) * STAGE_WIDTH;
    const dy = ((target.y - THUMB_TIP_REST.y) / VIEW_H) * STAGE_HEIGHT;

    thumbShiftX.value = withSpring(dx, { damping: 13, stiffness: 170 });
    thumbShiftY.value = withSpring(dy, { damping: 13, stiffness: 170 });
    thumbRotateDeg.value = withSpring(-Math.min(28, Math.abs(dx) * 0.18), {
      damping: 13,
    });

    waveScale.value = 0.25;
    waveOpacity.value = 0.95;
    waveScale.value = withTiming(1.8, { duration: 640, easing: Easing.out(Easing.ease) });
    waveOpacity.value = withTiming(0, { duration: 660, easing: Easing.out(Easing.ease) });
    handScale.value = withSequence(
      withSpring(1.025, { damping: 12 }),
      withTiming(1, { duration: 150 })
    );
  }, [cycleIndex, clampedTotal, handScale, thumbRotateDeg, thumbShiftX, thumbShiftY, waveOpacity, waveScale]);

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: thumbShiftX.value },
      { translateY: thumbShiftY.value },
      { rotate: `${thumbRotateDeg.value}deg` },
    ],
  }));

  const waveAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: waveScale.value }],
    opacity: waveOpacity.value,
  }));

  const handPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: handScale.value }],
  }));

  const accent = isComplete
    ? '#F5C451'
    : clampedTotal >= 66
      ? '#FB923C'
      : clampedTotal >= 33
        ? '#A78BFA'
        : '#38BDF8';

  const waveLeft = (currentJoint.x / VIEW_W) * STAGE_WIDTH - 40;
  const waveTop = (currentJoint.y / VIEW_H) * STAGE_HEIGHT - 40;

  const handlePressHand = (): void => {
    const nextWillComplete =
      clampedTotal + 1 === 33 ||
      clampedTotal + 1 === 66 ||
      clampedTotal + 1 === 99 ||
      clampedTotal + 1 === 100;
    void playNafsiInteraction(nextWillComplete ? 'cycleComplete' : 'tasbih');
    onTap();
  };

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: accent,
        borderWidth: 1.4,
      }}
      className="rounded-3xl p-4 items-center"
    >
      <View
        style={{
          backgroundColor: colors.surfaceCard,
          borderColor: accent,
          borderWidth: 1,
        }}
        className="w-full rounded-2xl p-3 mb-2 items-center"
      >
        <Text style={{ color: accent }} className="text-lg font-bold text-center">
          {isComplete ? 'تمت المئة بالأنامل بحمد الله' : activePhase.phrase}
        </Text>
        <Text
          style={{ color: colors.textSecondary }}
          className="text-xs text-center mt-1 leading-5"
        >
          {activePhase.meaning}
        </Text>
      </View>

      <Pressable
        onPress={handlePressHand}
        accessibilityRole="button"
        accessibilityLabel="يد تسبح بالأنامل"
      >
        <Animated.View
          style={[
            { width: STAGE_WIDTH, height: STAGE_HEIGHT, position: 'relative' },
            handPulseStyle,
          ]}
        >
          <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox="0 0 300 240">
            <Defs>
              <RadialGradient id="palmAuraGrad" cx="50%" cy="55%" r="50%">
                <Stop offset="0%" stopColor={accent} stopOpacity="0.32" />
                <Stop offset="100%" stopColor={colors.surface} stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Circle cx="150" cy="128" r="106" fill="url(#palmAuraGrad)" />

            <Rect
              x="104"
              y="186"
              width="92"
              height="42"
              rx="14"
              fill="#D4B092"
              stroke="#0F172A"
              strokeWidth="1.5"
            />
            <Path
              d="M 86 122 C 86 106 206 106 208 124 L 204 176 C 202 198 180 206 150 206 C 118 206 94 198 90 176 Z"
              fill="#E8CCB3"
              stroke="#0F172A"
              strokeWidth="1.6"
            />
            <Path
              d="M 92 126 L 116 128 L 122 198 Q 98 194 91 174 Z"
              fill="#C8A284"
              fillOpacity="0.55"
            />
            <Rect x="76" y="58" width="24" height="66" rx="12" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.5" />
            <Rect x="108" y="34" width="24" height="84" rx="12" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.5" />
            <Rect x="142" y="24" width="24" height="92" rx="12" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.5" />
            <Rect x="176" y="36" width="24" height="84" rx="12" fill="#E8CCB3" stroke="#0F172A" strokeWidth="1.5" />

            {FINGER_JOINTS.map((joint, idx) => {
              const isLit = cycleIndex >= 0 && idx <= cycleIndex;
              const isCurrent = idx === cycleIndex;
              return (
                <G key={`j-${idx}`}>
                  {isCurrent && (
                    <Circle
                      cx={joint.x}
                      cy={joint.y}
                      r="10"
                      fill="none"
                      stroke={accent}
                      strokeWidth="1.6"
                      strokeOpacity="0.85"
                    />
                  )}
                  <Circle
                    cx={joint.x}
                    cy={joint.y}
                    r={isCurrent ? '5.8' : '4.5'}
                    fill={isLit ? accent : '#FFFFFF'}
                    fillOpacity={isLit ? 0.95 : 0.72}
                    stroke={accent}
                    strokeWidth="1.3"
                  />
                </G>
              );
            })}
          </Svg>

          <Animated.View
            style={[StyleSheet.absoluteFill, thumbAnimatedStyle]}
            pointerEvents="none"
          >
            <Svg width={STAGE_WIDTH} height={STAGE_HEIGHT} viewBox="0 0 300 240">
              <Path
                d="M 204 152 C 214 134 226 110 236 96 C 242 88 256 94 252 106 C 246 124 232 146 218 164 Z"
                fill="#E8CCB3"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              <Circle cx="242" cy="102" r="5" fill={accent} fillOpacity="0.45" />
            </Svg>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.waveBurst,
              { left: waveLeft, top: waveTop },
              waveAnimatedStyle,
            ]}
          >
            <Svg width="80" height="80" viewBox="0 0 80 80">
              <Circle cx="40" cy="40" r="24" fill="none" stroke={accent} strokeWidth="2.5" />
              <Circle cx="40" cy="40" r="14" fill={accent} fillOpacity="0.22" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>

      <Text style={{ color: colors.textSecondary }} className="text-xs text-center mt-1 mb-2">
        {cycleIndex >= 0
          ? `العقد على أنامل ${currentJoint.finger} • نقرة ${cycleIndex + 1} من 15 في الدورة`
          : 'انقر على اليد للتسبيح بالأنامل'}
      </Text>

      <View
        style={{
          backgroundColor: colors.surfaceCard,
          borderColor: colors.border,
          borderWidth: 1,
        }}
        className="w-full rounded-2xl py-2.5 px-4 flex-row-reverse justify-between items-center mb-3"
      >
        <Text style={{ color: accent }} className="text-xs font-bold">
          {`المرحلة: ${phaseCount} / ${activePhase.target}`}
        </Text>
        <Text style={{ color: colors.textPrimary }} className="text-xs font-bold">
          {`المجموع: ${clampedTotal} / 100`}
        </Text>
      </View>

      <View className="w-full flex-row-reverse gap-2">
        <TouchableOpacity
          onPress={handlePressHand}
          activeOpacity={0.85}
          style={{ backgroundColor: accent }}
          className="flex-1 py-3 rounded-2xl items-center"
        >
          <Text
            style={{ color: isDark ? '#050914' : '#FFFFFF' }}
            className="text-sm font-bold"
          >
            {isComplete ? 'أعد دورة المئة بالأنامل' : 'سبّح واعقد بالأنامل'}
          </Text>
        </TouchableOpacity>

        {clampedTotal > 0 && (
          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('navigate');
              onReset();
            }}
            activeOpacity={0.8}
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="px-3.5 py-3 rounded-2xl items-center justify-center"
          >
            <RotateCcw size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <Text
        style={{ color: colors.textMuted }}
        className="text-[11px] text-center leading-5 mt-3"
      >
        «وَاعْقِدْنَ بِالْأَنَامِلِ فَإِنَّهُنَّ مَسْئُولَاتٌ مُسْتَنْطَقَاتٌ» — أبو داود (1501) والترمذي (3583)، حسنه الألباني.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  waveBurst: {
    position: 'absolute',
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
