import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { InteractiveSceneId, InteractiveSceneInfo, SCENES_DATA } from '../data/scenesData';
import { DualKnowledgeCard } from '../components/DualKnowledgeCard';
import { StageVisualizer } from '../components/StageVisualizer';
import { TawakkulGoldenThreadScene } from '../components/TawakkulGoldenThreadScene';
import { IstighfarUnburdenScene } from '../components/IstighfarUnburdenScene';
import {
  DailySerenityRecord,
  clampSerenityIndex,
  createDefaultSerenityRecord,
  loadTodaySerenity,
  saveTodaySerenity,
} from '../storage/serenityStorage';

const SERENITY_PER_STEP = 5;
const STAGE_COMPLETION_BONUS = 10;

const INITIAL_STAGE_COUNTS: Record<InteractiveSceneId, number> = {
  unburden: 0,
  'living-heart': 0,
  'night-guardian': 0,
  'sufficiency-shield': 0,
  'distress-relief': 0,
  'serenity-cloud': 0,
};

export const ScenesScreen: React.FC = () => {
  const { colors } = useTheme();
  const { moderateScale, verticalScale } = useResponsive();

  const [selectedSceneId, setSelectedSceneId] = useState<InteractiveSceneId>('unburden');
  const [sceneMode, setSceneMode] = useState<'stages' | 'tawakkul' | 'istighfar'>('stages');
  const [stageCounts, setStageCounts] = useState<Record<InteractiveSceneId, number>>(INITIAL_STAGE_COUNTS);
  const [dailyRecord, setDailyRecord] = useState<DailySerenityRecord>(() => createDefaultSerenityRecord());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  const activeScene: InteractiveSceneInfo =
    SCENES_DATA.find((scene) => scene.id === selectedSceneId) || SCENES_DATA[0];
  const stageColors = colors.stages[activeScene.id];
  const activeCount = stageCounts[activeScene.id];
  const isComplete = activeCount >= activeScene.targetCount;

  const fetchTodayRecord = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setStorageError(null);
    try {
      const loaded = await loadTodaySerenity();
      setDailyRecord(loaded);
      setStageCounts((prev) => ({
        ...prev,
        unburden: loaded.clearedWeightsCount,
      }));
    } catch {
      setStorageError('تعذّر استرجاع سجل السكينة من الذاكرة المحلية؛ يمكنك متابعة الذكر وسيُعاد الحفظ.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTodayRecord();
  }, [fetchTodayRecord]);

  const persistProgress = async (
    nextSerenity: number,
    nextUnburdenCount: number,
    nextRounds: number,
    nextTotalCleared: number
  ): Promise<void> => {
    try {
      setStorageError(null);
      const saved = await saveTodaySerenity(
        nextSerenity,
        nextUnburdenCount,
        nextRounds,
        nextTotalCleared
      );
      setDailyRecord(saved);
    } catch {
      setStorageError('تعذّر حفظ مؤشر السكينة في الذاكرة المحلية حالياً.');
    }
  };

  const handleStagePress = (): void => {
    if (isComplete) {
      const nextUnburden = activeScene.id === 'unburden' ? 0 : stageCounts.unburden;
      setStageCounts((prev) => ({ ...prev, [activeScene.id]: 0 }));
      if (activeScene.id === 'unburden') {
        void persistProgress(
          dailyRecord.serenityIndex,
          nextUnburden,
          dailyRecord.completedRoundsToday,
          dailyRecord.totalClearedToday
        );
      }
      return;
    }

    const nextCount = Math.min(activeScene.targetCount, activeCount + 1);
    const completedNow = nextCount >= activeScene.targetCount;
    const gain = SERENITY_PER_STEP + (completedNow ? STAGE_COMPLETION_BONUS : 0);
    const nextSerenity = clampSerenityIndex(dailyRecord.serenityIndex + gain);
    const nextRounds = dailyRecord.completedRoundsToday + (completedNow ? 1 : 0);
    const nextTotal = dailyRecord.totalClearedToday + 1;
    const nextUnburden = activeScene.id === 'unburden' ? nextCount : stageCounts.unburden;

    setStageCounts((prev) => ({ ...prev, [activeScene.id]: nextCount }));
    setDailyRecord((prev) => ({
      ...prev,
      serenityIndex: nextSerenity,
      clearedWeightsCount: nextUnburden,
      completedRoundsToday: nextRounds,
      totalClearedToday: nextTotal,
      updatedAt: new Date().toISOString(),
    }));

    void persistProgress(nextSerenity, nextUnburden, nextRounds, nextTotal);
  };

  const handleResetStage = (): void => {
    const nextUnburden = activeScene.id === 'unburden' ? 0 : stageCounts.unburden;
    setStageCounts((prev) => ({ ...prev, [activeScene.id]: 0 }));
    if (activeScene.id === 'unburden') {
      setDailyRecord((prev) => ({
        ...prev,
        clearedWeightsCount: 0,
        updatedAt: new Date().toISOString(),
      }));
      void persistProgress(
        dailyRecord.serenityIndex,
        nextUnburden,
        dailyRecord.completedRoundsToday,
        dailyRecord.totalClearedToday
      );
    }
  };

  const handleTawakkulStep = (completedNow: boolean): void => {
    const gain = SERENITY_PER_STEP + (completedNow ? STAGE_COMPLETION_BONUS : 0);
    const nextSerenity = clampSerenityIndex(dailyRecord.serenityIndex + gain);
    const nextRounds = dailyRecord.completedRoundsToday + (completedNow ? 1 : 0);
    const nextTotal = dailyRecord.totalClearedToday + 1;

    setDailyRecord((prev) => ({
      ...prev,
      serenityIndex: nextSerenity,
      completedRoundsToday: nextRounds,
      totalClearedToday: nextTotal,
      updatedAt: new Date().toISOString(),
    }));

    void persistProgress(nextSerenity, stageCounts.unburden, nextRounds, nextTotal);
  };

  const handleIstighfarProgress = (nextCount: number, completedNow: boolean): void => {
    if (nextCount === 0) {
      return;
    }
    const gain = 4 + (completedNow ? 10 : 0);
    const nextSerenity = clampSerenityIndex(dailyRecord.serenityIndex + gain);
    const nextRounds = dailyRecord.completedRoundsToday + (completedNow ? 1 : 0);
    const nextTotal = dailyRecord.totalClearedToday + 1;
    setDailyRecord((prev) => ({
      ...prev,
      serenityIndex: nextSerenity,
      completedRoundsToday: nextRounds,
      totalClearedToday: nextTotal,
      updatedAt: new Date().toISOString(),
    }));
    void persistProgress(nextSerenity, stageCounts.unburden, nextRounds, nextTotal);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ استحضار سجل السكينة اليومي...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
      showsVerticalScrollIndicator={false}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageSelectorRow}>
        <TouchableOpacity
          style={[styles.stageChip, { backgroundColor: sceneMode === 'stages' ? colors.primary : colors.surfaceCard, borderColor: sceneMode === 'stages' ? colors.primary : colors.border }]}
          onPress={() => setSceneMode('stages')}
          activeOpacity={0.82}
        >
          <Text style={[styles.stageChipText, { color: sceneMode === 'stages' ? colors.background : colors.textPrimary }]}>
            ❖ محطات السكينة الست
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.stageChip, { backgroundColor: sceneMode === 'istighfar' ? colors.secondary : colors.surfaceCard, borderColor: sceneMode === 'istighfar' ? colors.secondary : colors.border }]}
          onPress={() => setSceneMode('istighfar')}
          activeOpacity={0.82}
        >
          <Text style={[styles.stageChipText, { color: sceneMode === 'istighfar' ? colors.background : colors.textPrimary }]}>
            ◈ الاستغفار وتخفيف الأثقال
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.stageChip, { backgroundColor: sceneMode === 'tawakkul' ? '#60A5FA' : colors.surfaceCard, borderColor: sceneMode === 'tawakkul' ? '#60A5FA' : colors.border }]}
          onPress={() => setSceneMode('tawakkul')}
          activeOpacity={0.82}
        >
          <Text style={[styles.stageChipText, { color: sceneMode === 'tawakkul' ? '#040B18' : colors.textPrimary }]}>
            ✦ التفويض والخيط الذهبي
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {sceneMode === 'tawakkul' ? (
        <TawakkulGoldenThreadScene onStepRecorded={handleTawakkulStep} />
      ) : sceneMode === 'istighfar' ? (
        <IstighfarUnburdenScene onProgressChange={handleIstighfarProgress} />
      ) : (
        <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.stageSelectorRow}
      >
        {SCENES_DATA.map((scene) => {
          const isSelected = scene.id === activeScene.id;
          const chipColors = colors.stages[scene.id];
          const done = stageCounts[scene.id] >= scene.targetCount;
          return (
            <TouchableOpacity
              key={scene.id}
              style={[
                styles.stageChip,
                {
                  backgroundColor: isSelected ? chipColors.buttonBg : chipColors.cardBg,
                  borderColor: isSelected ? chipColors.buttonBg : chipColors.cardBorder,
                },
              ]}
              onPress={() => setSelectedSceneId(scene.id)}
              activeOpacity={0.82}
            >
              <Text
                style={[
                  styles.stageChipText,
                  { color: isSelected ? chipColors.buttonText : colors.textPrimary },
                ]}
              >
                {`${scene.stageNumber}. ${scene.shortLabel} ${done ? '✓' : scene.icon}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.bannerCard,
          {
            backgroundColor: stageColors.cardBg,
            borderColor: stageColors.cardBorder,
            padding: moderateScale(16),
          },
        ]}
      >
        <View style={[styles.stageBadge, { backgroundColor: stageColors.counterBg }]}>
          <Text style={[styles.stageBadgeText, { color: stageColors.counterText }]}>
            {`${activeScene.icon} المرحلة ${activeScene.stageNumber} من ${SCENES_DATA.length}`}
          </Text>
        </View>
        <Text style={[styles.bannerTitle, { color: stageColors.auraPrimary, fontSize: moderateScale(18) }]}>
          {activeScene.title}
        </Text>
        <Text style={[styles.bannerDesc, { color: colors.textSecondary, fontSize: moderateScale(13) }]}>
          {activeScene.subtitle}
        </Text>
        <View
          style={[
            styles.vibrationBox,
            { backgroundColor: stageColors.exampleBg, borderColor: stageColors.exampleAccent },
          ]}
        >
          <Text style={[styles.vibrationText, { color: colors.textPrimary }]}>
            {`◈ ${activeScene.vibrationDescription}`}
          </Text>
        </View>
      </View>

      {storageError && (
        <View style={[styles.errorBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.accentGold }]}>
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>{storageError}</Text>
          <TouchableOpacity onPress={() => void fetchTodayRecord()} activeOpacity={0.75}>
            <Text style={[styles.retryText, { color: colors.primary }]}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.serenityCard, { backgroundColor: colors.surface, borderColor: stageColors.cardBorder, padding: moderateScale(14) }]}>
        <View style={styles.serenityHeaderRow}>
          <Text style={[styles.serenityValue, { color: stageColors.auraPrimary }]}>
            {dailyRecord.serenityIndex}%
          </Text>
          <Text style={[styles.serenityLabel, { color: colors.textPrimary }]}>
            ✦ مؤشر السكينة اليومي
          </Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${dailyRecord.serenityIndex}%`,
                backgroundColor: stageColors.auraPrimary,
              },
            ]}
          />
        </View>
        <Text style={[styles.serenityMeta, { color: colors.textSecondary }]}>
          {dailyRecord.totalClearedToday === 0
            ? 'لم يبدأ الذكر اليوم بعد • كل تسبيحةٍ ترفع سكينة يومك.'
            : `خطوات الذكر اليوم: ${dailyRecord.totalClearedToday} • المراحل المكتملة: ${dailyRecord.completedRoundsToday}`}
        </Text>
      </View>
      <View
        style={[
          styles.interactiveBox,
          {
            backgroundColor: stageColors.cardBg,
            borderColor: stageColors.cardBorder,
            padding: moderateScale(16),
          },
        ]}
      >
        <View
          style={[
            styles.dhikrQuoteBox,
            { backgroundColor: stageColors.exampleBg, borderColor: stageColors.cardBorder },
          ]}
        >
          <Text style={[styles.dhikrQuote, { color: colors.textPrimary, fontSize: moderateScale(15) }]}>
            «{activeScene.dhikrText}»
          </Text>
        </View>

        <StageVisualizer
          scene={activeScene}
          count={activeCount}
          onDhikrPress={handleStagePress}
          onResetPress={handleResetStage}
          isComplete={isComplete}
        />

        <Text style={[styles.statusHint, { color: isComplete ? stageColors.exampleAccent : colors.textSecondary }]}>
          {isComplete
            ? `✓ اكتملت مرحلة «${activeScene.shortLabel}» بحمد الله واستقرت السكينة.`
            : activeScene.symbolicMeaning}
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: stageColors.exampleAccent, fontSize: moderateScale(16), marginTop: verticalScale(10) }]}>
        ❖ أمثلة واقعية يومية على منهج الكتاب والسنة:
      </Text>

      {activeScene.dailyExamples.map((example, idx) => (
        <View
          key={`${activeScene.id}-example-${idx}`}
          style={[
            styles.exampleCard,
            {
              backgroundColor: stageColors.exampleBg,
              borderColor: stageColors.cardBorder,
              borderRightColor: stageColors.exampleAccent,
            },
          ]}
        >
          <Text style={[styles.exampleTitle, { color: stageColors.exampleAccent }]}>
            {`${activeScene.icon} ${example.title}`}
          </Text>
          <Text style={[styles.exampleBody, { color: colors.textSecondary }]}>
            {`الموقف: ${example.situation}`}
          </Text>
          <Text style={[styles.exampleAction, { color: colors.textPrimary }]}>
            {`الهدي النبوي: ${example.propheticAction}`}
          </Text>
        </View>
      ))}

      <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontSize: moderateScale(16), marginTop: verticalScale(12) }]}>
        {activeScene.sectionSourceLabel}
      </Text>

      <DualKnowledgeCard item={activeScene.knowledgeCard} />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 35 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  stageSelectorRow: { flexDirection: 'row-reverse', paddingBottom: 12 },
  stageChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1.5,
    marginLeft: 8,
  },
  stageChipText: { fontSize: 13, fontWeight: '700' },
  bannerCard: { borderRadius: 20, borderWidth: 1.5, alignItems: 'center', marginBottom: 14 },
  stageBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, marginBottom: 8 },
  stageBadgeText: { fontSize: 12, fontWeight: '700' },
  bannerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  bannerDesc: { textAlign: 'center', lineHeight: 20, marginBottom: 10 },
  vibrationBox: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  vibrationText: { fontSize: 12, fontWeight: '600', textAlign: 'center', lineHeight: 19 },
  errorBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    alignItems: 'center',
  },
  errorText: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 6 },
  retryText: { fontSize: 13, fontWeight: '700' },
  serenityCard: { borderRadius: 18, borderWidth: 1.2, marginBottom: 14 },
  serenityHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  serenityLabel: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  serenityValue: { fontSize: 15, fontWeight: '700' },
  progressTrack: { height: 10, borderRadius: 999, borderWidth: 1, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 999 },
  serenityMeta: { fontSize: 12, textAlign: 'right', lineHeight: 18 },
  interactiveBox: { borderRadius: 24, borderWidth: 1.5, alignItems: 'center', marginBottom: 16 },
  dhikrQuoteBox: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  dhikrQuote: { fontWeight: '700', textAlign: 'center', lineHeight: 25 },
  statusHint: { fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 10, lineHeight: 20 },
  sectionTitle: { fontWeight: '700', textAlign: 'right', marginBottom: 10 },
  exampleCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderRightWidth: 4,
    padding: 14,
    marginBottom: 12,
  },
  exampleTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  exampleBody: { fontSize: 13, textAlign: 'right', lineHeight: 20, marginBottom: 4 },
  exampleAction: { fontSize: 13, fontWeight: '600', textAlign: 'right', lineHeight: 21 },
});
