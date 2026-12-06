import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import {
  ContinuityInfo,
  getLocalDateKey,
  loadContinuityInfo,
  recordActivityForContinuity,
} from '../storage/serenityStorage';
import { FingerTasbihAnimeStage } from '../components/visuals/FingerTasbihAnimeStage';
import { InteractiveDhikrStage } from '../components/tasbih/InteractiveDhikrStage';
import { TasbihResetModal } from '../components/tasbih/TasbihResetModal';
import { TasbihSceneItem, TasbihSectionKey } from '../data/tasbihScenesData';
import { ALL_TASBIH_SCENES } from '../data/tasbihIstighfarData';
import { NafsiDomainTone, triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

type WirdTab = TasbihSectionKey | 'fingers';

const DAILY_TASBIH_KEY = '@nafsi/daily_tasbih_v1';
const DAILY_SCENE_COUNTS_KEY = '@nafsi/tasbih_scene_counts_v2';

interface StoredTasbihState {
  dateKey: string;
  count: number;
}

interface StoredSceneCounts {
  dateKey: string;
  counts: Record<string, number>;
  sessionsCompleted: number;
}

function getToneForTab(tab: WirdTab): NafsiDomainTone {
  if (tab === 'istighfar') return 'istighfar';
  if (tab === 'majalis') return 'journey';
  return 'tasbih';
}

export const DailyWirdScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [activeTab, setActiveTab] = useState<WirdTab>('adhkar');
  const [fingerCount, setFingerCount] = useState<number>(0);
  const [sceneCounts, setSceneCounts] = useState<Record<string, number>>({});
  const [sessionsCompleted, setSessionsCompleted] = useState<number>(0);
  const [selectedIndexByTab, setSelectedIndexByTab] = useState<Record<TasbihSectionKey, number>>({
    adhkar: 0,
    istighfar: 0,
    majalis: 0,
  });
  const [continuity, setContinuity] = useState<ContinuityInfo>({
    lastActiveDateKey: '',
    consecutiveDays: 0,
    status: 'new',
  });
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [resetNotice, setResetNotice] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadState = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const todayKey = getLocalDateKey();
      const [rawFinger, rawScenes, loadedContinuity] = await Promise.all([
        AsyncStorage.getItem(DAILY_TASBIH_KEY),
        AsyncStorage.getItem(DAILY_SCENE_COUNTS_KEY),
        loadContinuityInfo(),
      ]);

      setContinuity(loadedContinuity);

      if (rawFinger) {
        const parsed = JSON.parse(rawFinger) as Partial<StoredTasbihState>;
        if (parsed.dateKey === todayKey && typeof parsed.count === 'number') {
          setFingerCount(Math.max(0, Math.min(100, Math.round(parsed.count))));
        }
      }

      if (rawScenes) {
        const parsedScenes = JSON.parse(rawScenes) as Partial<StoredSceneCounts>;
        if (parsedScenes.dateKey === todayKey && parsedScenes.counts) {
          setSceneCounts(parsedScenes.counts);
          setSessionsCompleted(parsedScenes.sessionsCompleted ?? 0);
        }
      }
    } catch {
      // استمرار سلس
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const showResetNotice = (msg: string): void => {
    setResetNotice(msg);
    setTimeout(() => setResetNotice(''), 2000);
  };

  const persistFinger = (nextCount: number): void => {
    const payload: StoredTasbihState = { dateKey: getLocalDateKey(), count: nextCount };
    void AsyncStorage.setItem(DAILY_TASBIH_KEY, JSON.stringify(payload)).catch(() => undefined);
  };

  const persistSceneState = (nextCounts: Record<string, number>, nextSessions: number): void => {
    const payload: StoredSceneCounts = {
      dateKey: getLocalDateKey(),
      counts: nextCounts,
      sessionsCompleted: nextSessions,
    };
    void AsyncStorage.setItem(DAILY_SCENE_COUNTS_KEY, JSON.stringify(payload)).catch(() => undefined);
  };

  const handleFingerTap = (): void => {
    const next = fingerCount >= 100 ? 0 : fingerCount + 1;
    const isMilestone = next === 33 || next === 66 || next === 99 || next === 100;
    void triggerNafsiSoundAndHaptic(isMilestone ? 'success' : 'tap', 'tasbih');
    setFingerCount(next);
    persistFinger(next);
    void recordActivityForContinuity().then(setContinuity);
  };

  const sectionList = useMemo<TasbihSceneItem[]>(() => {
    if (activeTab === 'fingers') {
      return [];
    }
    return ALL_TASBIH_SCENES.filter((item) => item.section === activeTab);
  }, [activeTab]);

  const activeIndex =
    activeTab === 'fingers' || sectionList.length === 0
      ? 0
      : (selectedIndexByTab[activeTab] ?? 0) % sectionList.length;

  const activeScene = sectionList[activeIndex] ?? null;

  const handleSceneTap = (): void => {
    if (!activeScene) {
      return;
    }
    const current = sceneCounts[activeScene.id] ?? 0;
    const next = current + 1;
    const completedNow =
      !activeScene.isMutlaq && activeScene.targetCount > 0 && next === activeScene.targetCount;
    void triggerNafsiSoundAndHaptic(
      completedNow ? 'success' : 'tap',
      getToneForTab(activeScene.section)
    );
    const nextSessions = sessionsCompleted + (completedNow ? 1 : 0);

    const updated = { ...sceneCounts, [activeScene.id]: next };
    setSceneCounts(updated);
    setSessionsCompleted(nextSessions);
    persistSceneState(updated, nextSessions);
    void recordActivityForContinuity().then(setContinuity);
  };

  const handleStepIndex = (delta: number): void => {
    if (activeTab === 'fingers' || sectionList.length === 0) {
      return;
    }
    void triggerNafsiSoundAndHaptic('tap', getToneForTab(activeTab));
    const nextIdx = (activeIndex + delta + sectionList.length) % sectionList.length;
    setSelectedIndexByTab((prev) => ({ ...prev, [activeTab]: nextIdx }));
  };

  const handleResetCurrentOnly = (): void => {
    setIsResetModalOpen(false);
    void triggerNafsiSoundAndHaptic('alert', getToneForTab(activeTab));
    if (activeTab === 'fingers') {
      setFingerCount(0);
      persistFinger(0);
      showResetNotice('بدأ عداد الأنامل من جديد بسكينة');
      return;
    }
    if (!activeScene) {
      return;
    }
    const updated = { ...sceneCounts, [activeScene.id]: 0 };
    setSceneCounts(updated);
    persistSceneState(updated, sessionsCompleted);
    showResetNotice('بدأ العد لهذا الذكر من جديد بسكينة');
  };

  const handleResetSessionAll = (): void => {
    setIsResetModalOpen(false);
    void triggerNafsiSoundAndHaptic('alert', getToneForTab(activeTab));
    if (activeTab === 'fingers') {
      setFingerCount(0);
      persistFinger(0);
      showResetNotice('بدأت جلسة جديدة من الصفر');
      return;
    }
    const cleared = { ...sceneCounts };
    for (const item of sectionList) {
      cleared[item.id] = 0;
    }
    setSceneCounts(cleared);
    persistSceneState(cleared, sessionsCompleted);
    showResetNotice('بدأت جلسة ورد جديدة من الصفر');
  };

  const totalTodayCount = useMemo<number>(() => {
    const scenesSum = Object.values(sceneCounts).reduce((acc, n) => acc + (n || 0), 0);
    return fingerCount + scenesSum;
  }, [fingerCount, sceneCounts]);

  if (isLoading) {
    return (
      <View style={[styles.loadingBox, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.sectionAccents.tasbih} />
      </View>
    );
  }

  const tabs: { key: WirdTab; label: string; color: string }[] = [
    { key: 'adhkar', label: 'أذكار اليوم (12)', color: colors.sectionAccents.quran },
    { key: 'istighfar', label: 'الاستغفار (9)', color: colors.sectionAccents.tasbih },
    { key: 'majalis', label: 'المجالس والقلب (3)', color: colors.sectionAccents.nafsi },
    { key: 'fingers', label: 'التسبيح بالأنامل', color: colors.sectionAccents.tahseen },
  ];

  const resetTargetTitle =
    activeTab === 'fingers'
      ? 'التسبيح بالأنامل'
      : activeScene
        ? activeScene.shortTitle
        : 'الورد';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(14) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.summaryBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.summaryStat, { color: colors.sectionAccents.tasbih }]}>
          {`حصاد اليوم: ${totalTodayCount} • جلسات مكتملة: ${sessionsCompleted}`}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? tab.color : colors.surfaceCard,
                  borderColor: active ? tab.color : colors.border,
                },
              ]}
              onPress={() => {
                void triggerNafsiSoundAndHaptic('tap', getToneForTab(tab.key));
                setActiveTab(tab.key);
              }}
              activeOpacity={0.82}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {activeTab === 'fingers' ? (
        <FingerTasbihAnimeStage
          totalCount={fingerCount}
          onTap={handleFingerTap}
          onReset={() => setIsResetModalOpen(true)}
        />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickJumpRow}>
            {sectionList.map((item, idx) => {
              const selected = idx === activeIndex;
              const chipColor = colors.sectionAccents[item.accentKey];
              const itemCount = sceneCounts[item.id] ?? 0;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor: selected ? chipColor : colors.surfaceCard,
                      borderColor: selected ? chipColor : colors.border,
                    },
                  ]}
                  onPress={() => {
                    void triggerNafsiSoundAndHaptic('tap', getToneForTab(activeTab));
                    setSelectedIndexByTab((prev) => ({ ...prev, [activeTab]: idx }));
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.quickChipText,
                      { color: selected ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                    ]}
                  >
                    {itemCount > 0 ? `${item.shortTitle} (${itemCount})` : item.shortTitle}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {activeScene && (
            <InteractiveDhikrStage
              scene={activeScene}
              currentIndex={activeIndex}
              totalInTab={sectionList.length}
              count={sceneCounts[activeScene.id] ?? 0}
              continuity={continuity}
              resetNotice={resetNotice}
              onTap={handleSceneTap}
              onPrev={() => handleStepIndex(-1)}
              onNext={() => handleStepIndex(1)}
              onRequestReset={() => setIsResetModalOpen(true)}
            />
          )}
        </>
      )}

      <TasbihResetModal
        visible={isResetModalOpen}
        itemTitle={resetTargetTitle}
        onResetCurrentOnly={handleResetCurrentOnly}
        onResetSessionAll={handleResetSessionAll}
        onCancel={() => setIsResetModalOpen(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  summaryBar: { borderRadius: 14, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 10, alignItems: 'center' },
  summaryStat: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  tabsRow: { flexDirection: 'row-reverse', paddingBottom: 10 },
  tabChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, borderWidth: 1.2, marginLeft: 8 },
  tabText: { fontSize: 12, fontWeight: '700' },
  quickJumpRow: { flexDirection: 'row-reverse', paddingBottom: 10 },
  quickChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1, marginLeft: 6 },
  quickChipText: { fontSize: 11, fontWeight: '700' },
});
