import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TouchableOpacity, Platform } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme';
import { useResponsive } from '../../utils/responsive';
import { TasbihSceneItem } from '../../data/tasbihScenesData';
import { ContinuityInfo } from '../../storage/serenityStorage';
import { TasbihNatureScenes } from './TasbihNatureScenes';
import { TasbihHeartAndFigureScenes } from './TasbihHeartAndFigureScenes';
import { TasbihSourceModal } from './TasbihSourceModal';
import { triggerNafsiSoundAndHaptic } from '../../utils/soundEffects';

interface InteractiveDhikrStageProps {
  scene: TasbihSceneItem;
  currentIndex: number;
  totalInTab: number;
  count: number;
  continuity: ContinuityInfo;
  resetNotice: string;
  onTap: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRequestReset: () => void;
}

const NATURE_ARCHETYPES = new Set([
  'race-drops',
  'ocean-foam',
  'sunrise-sunset-crown',
  'golden-scale',
  'paradise-palms',
  'sun-over-earth',
  'storm-shore-wash',
  'royal-treasure',
  'twin-lighthouses',
  'cosmic-four-layers',
  'dust-storm-rain',
]);

export const InteractiveDhikrStage: React.FC<InteractiveDhikrStageProps> = ({
  scene,
  currentIndex,
  totalInTab,
  count,
  continuity,
  resetNotice,
  onTap,
  onPrev,
  onNext,
  onRequestReset,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [isSourceOpen, setIsSourceOpen] = useState<boolean>(false);
  const [allowContinuePastTarget, setAllowContinuePastTarget] = useState<boolean>(false);

  useEffect(() => {
    setAllowContinuePastTarget(false);
  }, [scene.id]);

  const pulseScale = useSharedValue(1);
  const accent = colors.sectionAccents[scene.accentKey];
  const secondaryAccent = colors.sectionAccents.quran;

  const target = Math.max(1, scene.targetCount);
  const progress = Math.min(1, count / target);
  const isComplete = !scene.isMutlaq && scene.targetCount > 0 && count >= scene.targetCount;
  const isNature = NATURE_ARCHETYPES.has(scene.archetype);
  const isFriday = new Date().getDay() === 5;

  const handlePress = (): void => {
    pulseScale.value = withSequence(
      withSpring(1.03, { damping: 11 }),
      withSpring(1, { damping: 14 })
    );
    if (Platform.OS !== 'web') {
      if (!scene.isMutlaq && count + 1 === target) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      }
    }
    onTap();
  };

  const stageMotion = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const getDynamicRewardTag = (): string => {
    if (scene.id === 'adhkar-thousand-hasanat') {
      return `${count} / 100 • ${count * 10} حسنة`;
    }
    if (scene.id === 'majlis-five-effects') {
      const labels = [
        'المجلس',
        '1. الهالات المحيطة',
        '2. نزول السكينة',
        '3. الثناء الأعلى',
        '4. مغفرة الجليس',
        '5. تبديل السيئات للآلئ',
      ];
      return labels[Math.min(5, count)];
    }
    if (scene.isMutlaq) {
      return `ذكر مطلق • العدد: ${count}`;
    }
    return `العد: ${count} / ${target}`;
  };

  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = scene.isMutlaq ? (count % target) / target : progress;
  const ringOffset = ringCircumference * (1 - Math.max(0.03, ringProgress));

  const continuityText =
    continuity.status === 'steady' && continuity.consecutiveDays > 0
      ? `مواظبة طيبة منذ ${continuity.consecutiveDays} ${continuity.consecutiveDays === 1 ? 'يوم' : 'أيام'}`
      : continuity.status === 'returning'
        ? 'ابدأ ولو بتسبيحة • أحب الأعمال أدومها وإن قل'
        : 'انقر على المشهد للتسبيح والعد';

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: accent }]}>
      {/* الأعلى: التنقل بسهمين + عنوان الذكر + الوقت المناسب */}
      <View style={styles.topHeader}>
        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
            onPress={onNext}
            activeOpacity={0.78}
          >
            <Text style={[styles.navBtnText, { color: accent }]}>التالي</Text>
          </TouchableOpacity>
          <Text style={[styles.indexText, { color: colors.textSecondary }]}>
            {`${currentIndex + 1} من ${totalInTab}`}
          </Text>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
            onPress={onPrev}
            activeOpacity={0.78}
          >
            <Text style={[styles.navBtnText, { color: accent }]}>السابق</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.title, { color: accent, fontSize: moderateScale(16) }]}>
          {scene.title}
        </Text>
        <View style={[styles.windowPill, { backgroundColor: colors.surfaceCard }]}>
          <Text style={[styles.windowText, { color: colors.textSecondary }]}>{scene.timeWindow}</Text>
        </View>
      </View>

      {/* الوسط: المشهد المخصص (زبد البحر، الميزان، النخيل، الكنز...) + حلقة التقدم والعداد */}
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="انقر للتسبيح والعد"
      >
        <Animated.View
          style={[
            styles.sceneFrame,
            { height: moderateScale(210), borderColor: accent },
            stageMotion,
          ]}
        >
          {isNature ? (
            <TasbihNatureScenes
              archetype={scene.archetype}
              progress={progress}
              count={count}
              accent={accent}
              secondaryAccent={secondaryAccent}
              isDark={isDark}
            />
          ) : (
            <TasbihHeartAndFigureScenes
              archetype={scene.archetype}
              progress={progress}
              count={count}
              accent={accent}
              secondaryAccent={secondaryAccent}
              isDark={isDark}
            />
          )}

          {/* حلقة التقدم والعداد الكبير في زاوية المشهد دون حجب المشهد */}
          <View style={[styles.counterOverlay, { backgroundColor: colors.overlay, borderColor: accent }]}>
            <Svg width="36" height="36" viewBox="0 0 50 50">
              <Circle cx="25" cy="25" r={ringRadius} fill="none" stroke={colors.border} strokeWidth="4.5" />
              <Circle
                cx="25"
                cy="25"
                r={ringRadius}
                fill="none"
                stroke={accent}
                strokeWidth="5"
                strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                transform="rotate(-90 25 25)"
              />
            </Svg>
            <View style={styles.counterTextCol}>
              <Text style={[styles.bigCount, { color: accent }]}>{count}</Text>
              <Text style={[styles.rewardTag, { color: colors.textPrimary }]} numberOfLines={1}>
                {getDynamicRewardTag()}
              </Text>
            </View>
          </View>

          <View style={[styles.symbolicPill, { backgroundColor: colors.overlay }]}>
            <Text style={[styles.symbolicText, { color: colors.textPrimary }]}>
              تصاوير رمزية لتقريب المعنى
            </Text>
          </View>
        </Animated.View>
      </Pressable>

      <Text style={[styles.sceneHint, { color: colors.textSecondary }]}>
        {resetNotice || scene.sceneHint}
      </Text>

      {/* شريط الإتمام عند الوصول للهدف */}
      {isComplete && !allowContinuePastTarget && (
        <View style={[styles.completionBox, { backgroundColor: colors.surfaceCard, borderColor: accent }]}>
          <Text style={[styles.completionTitle, { color: accent }]}>
            تم إتمام العدد المطلوب بحمد الله
          </Text>
          <View style={styles.completionActions}>
            <TouchableOpacity
              style={[styles.completionBtn, { backgroundColor: accent }]}
              onPress={onNext}
              activeOpacity={0.82}
            >
              <Text style={[styles.completionBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                الانتقال للذكر التالي
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.completionBtnOutline, { borderColor: accent }]}
              onPress={() => setAllowContinuePastTarget(true)}
              activeOpacity={0.82}
            >
              <Text style={[styles.completionBtnText, { color: accent }]}>الاستمرار بالزيادة</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* الأسفل: نص الذكر بخط مريح + أزرار التصفير والفضل والمصدر المستقلة */}
      <View style={[styles.dhikrBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
        <Text style={[styles.dhikrText, { color: colors.textPrimary, fontSize: moderateScale(15.5) }]}>
          «{scene.dhikrText}»
        </Text>
        <Text style={[styles.continuityText, { color: colors.textSecondary }]}>{continuityText}</Text>
      </View>

      <View style={styles.footerActions}>
        <TouchableOpacity
          style={[styles.resetBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
          onPress={onRequestReset}
          activeOpacity={0.8}
        >
          <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>تصفير</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sourceBtn, { backgroundColor: colors.surfaceCard, borderColor: accent }]}
          onPress={() => setIsSourceOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.sourceBtnText, { color: accent }]}>الفضل والمصدر</Text>
        </TouchableOpacity>
      </View>

      <TasbihSourceModal
        visible={isSourceOpen}
        title={scene.title}
        timeWindow={scene.timeWindow}
        dhikrText={scene.dhikrText}
        effectText={scene.effectText}
        sourceAndGrading={scene.sourceAndGrading}
        isFriday={isFriday}
        accentColor={accent}
        onClose={() => setIsSourceOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1.4, padding: 14, marginBottom: 14 },
  topHeader: { alignItems: 'center', marginBottom: 10 },
  navRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  navBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  navBtnText: { fontSize: 12, fontWeight: '700' },
  indexText: { fontSize: 12, fontWeight: '700' },
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  windowPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  windowText: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  sceneFrame: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1.2,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
  },
  counterOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  counterTextCol: { alignItems: 'flex-start' },
  bigCount: { fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  rewardTag: { fontSize: 10, fontWeight: '700' },
  symbolicPill: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  symbolicText: { fontSize: 10, fontWeight: '600' },
  sceneHint: { fontSize: 11.5, textAlign: 'center', lineHeight: 18, marginBottom: 10 },
  completionBox: { borderRadius: 14, borderWidth: 1.2, padding: 11, marginBottom: 10, alignItems: 'center' },
  completionTitle: { fontSize: 13.5, fontWeight: '700', marginBottom: 8 },
  completionActions: { flexDirection: 'row', gap: 8, width: '100%' },
  completionBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  completionBtnOutline: { flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1.2, alignItems: 'center' },
  completionBtnText: { fontSize: 12, fontWeight: '700' },
  dhikrBox: { borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 10 },
  dhikrText: { fontWeight: '700', textAlign: 'center', lineHeight: 26, marginBottom: 4 },
  continuityText: { fontSize: 11, textAlign: 'center' },
  footerActions: { flexDirection: 'row', gap: 10 },
  resetBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  resetBtnText: { fontSize: 13, fontWeight: '700' },
  sourceBtn: { flex: 1.4, paddingVertical: 11, borderRadius: 12, borderWidth: 1.2, alignItems: 'center' },
  sourceBtnText: { fontSize: 13, fontWeight: '700' },
});
