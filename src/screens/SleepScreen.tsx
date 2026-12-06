import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { getLocalDateKey } from '../storage/serenityStorage';
import { SLEEP_TOPICS, SleepTopicItem, toSleepKnowledgeItem } from '../data/sleepData';
import { SleepSceneSvg } from '../components/SleepSceneSvg';
import { TasbihSourceModal } from '../components/tasbih/TasbihSourceModal';
import { TasbihResetModal } from '../components/tasbih/TasbihResetModal';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

const SLEEP_CHECKLIST_KEY = '@nafsi/sleep_checklist_v1';

interface StoredSleepChecklist {
  dateKey: string;
  doneIds: string[];
}

export const SleepScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [groupFilter, setGroupFilter] = useState<'all' | 'sunnah' | 'dreams'>('all');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isSourceOpen, setIsSourceOpen] = useState<boolean>(false);
  const [isResetOpen, setIsResetOpen] = useState<boolean>(false);
  const [resetNotice, setResetNotice] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const [favs, rawChecklist] = await Promise.all([
        loadFavorites(),
        AsyncStorage.getItem(SLEEP_CHECKLIST_KEY),
      ]);
      setFavoriteIds(favs.map((item) => item.id));

      const todayKey = getLocalDateKey();
      if (rawChecklist) {
        const parsed = JSON.parse(rawChecklist) as Partial<StoredSleepChecklist>;
        if (parsed.dateKey === todayKey && Array.isArray(parsed.doneIds)) {
          setDoneIds(parsed.doneIds.filter((id): id is string => typeof id === 'string'));
        } else {
          setDoneIds([]);
        }
      }
    } catch {
      setDoneIds([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const visibleList = useMemo<SleepTopicItem[]>(() => {
    return SLEEP_TOPICS.filter((item) => groupFilter === 'all' || item.group === groupFilter);
  }, [groupFilter]);

  const safeIndex = visibleList.length > 0 ? activeIndex % visibleList.length : 0;
  const activeItem = visibleList[safeIndex] ?? SLEEP_TOPICS[0];
  const currentCount = counts[activeItem.id] ?? 0;
  const accent = colors.sectionAccents[activeItem.accentKey];
  const isFav = favoriteIds.includes(activeItem.id);
  const isDone = doneIds.includes(activeItem.id) || currentCount >= activeItem.targetCount;

  const persistChecklist = (nextDone: string[]): void => {
    const payload: StoredSleepChecklist = { dateKey: getLocalDateKey(), doneIds: nextDone };
    void AsyncStorage.setItem(SLEEP_CHECKLIST_KEY, JSON.stringify(payload)).catch(() => undefined);
  };

  const handleTapScene = (): void => {
    const next = currentCount + 1;
    setCounts((prev) => ({ ...prev, [activeItem.id]: next }));
    if (next >= activeItem.targetCount && !doneIds.includes(activeItem.id)) {
      const updatedDone = [...doneIds, activeItem.id];
      setDoneIds(updatedDone);
      persistChecklist(updatedDone);
    }
    if (Platform.OS !== 'web') {
      if (next === activeItem.targetCount) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      }
    }
  };

  const handleToggleFav = async (): Promise<void> => {
    const res = await toggleFavoriteItem(toSleepKnowledgeItem(activeItem));
    setFavoriteIds(res.items.map((item) => item.id));
  };

  const showNotice = (msg: string): void => {
    setResetNotice(msg);
    setTimeout(() => setResetNotice(''), 2000);
  };

  const handleResetCurrent = (): void => {
    setIsResetOpen(false);
    setCounts((prev) => ({ ...prev, [activeItem.id]: 0 }));
    const nextDone = doneIds.filter((id) => id !== activeItem.id);
    setDoneIds(nextDone);
    persistChecklist(nextDone);
    showNotice('بدأ التطبيق لهذه السنة من جديد');
  };

  const handleResetAll = (): void => {
    setIsResetOpen(false);
    setCounts({});
    setDoneIds([]);
    persistChecklist([]);
    showNotice('تم تصفير سنن المنام لليلة');
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingBox, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.sectionAccents.sleep} />
      </View>
    );
  }

  const progress = Math.min(1, currentCount / Math.max(1, activeItem.targetCount));
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(0.04, progress));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(14) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.summaryBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.summaryText, { color: colors.sectionAccents.sleep }]}>
          {`منجزات المنام الليلة: ${doneIds.length} من ${SLEEP_TOPICS.length}`}
        </Text>
      </View>

      <View style={styles.filterRow}>
        {[
          { key: 'all' as const, label: 'الكل (6)' },
          { key: 'sunnah' as const, label: 'سنن المنام' },
          { key: 'dreams' as const, label: 'الرؤيا والأحلام' },
        ].map((tab) => {
          const active = groupFilter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.sectionAccents.sleep : colors.surfaceCard,
                  borderColor: active ? colors.sectionAccents.sleep : colors.border,
                },
              ]}
              onPress={() => {
          void triggerNafsiSoundAndHaptic("tap", "night");
                setGroupFilter(tab.key);
                setActiveIndex(0);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, { color: active ? '#FFFFFF' : colors.textPrimary }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
        {visibleList.map((item, idx) => {
          const selected = idx === safeIndex;
          const itemAccent = colors.sectionAccents[item.accentKey];
          const itemDone = doneIds.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.quickChip,
                {
                  backgroundColor: selected ? itemAccent : colors.surfaceCard,
                  borderColor: selected ? itemAccent : colors.border,
                },
              ]}
              onPress={() => setActiveIndex(idx)}
              activeOpacity={0.8}
            >
              <Text style={[styles.quickChipText, { color: selected ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                {itemDone ? `${item.shortTitle} ✓` : item.shortTitle}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={[styles.stageCard, { backgroundColor: colors.surface, borderColor: accent }]}>
        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
            onPress={() => setActiveIndex((safeIndex + 1) % visibleList.length)}
            activeOpacity={0.8}
          >
            <Text style={[styles.navBtnText, { color: accent }]}>التالي</Text>
          </TouchableOpacity>
          <Text style={[styles.indexText, { color: colors.textSecondary }]}>
            {`${safeIndex + 1} من ${visibleList.length}`}
          </Text>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
            onPress={() => setActiveIndex((safeIndex - 1 + visibleList.length) % visibleList.length)}
            activeOpacity={0.8}
          >
            <Text style={[styles.navBtnText, { color: accent }]}>السابق</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.title, { color: accent }]}>{activeItem.title}</Text>
        <Text style={[styles.timeWindow, { color: colors.textSecondary }]}>{activeItem.timeWindow}</Text>

        <Pressable onPress={handleTapScene} style={styles.scenePressWrap} accessibilityRole="button">
          <SleepSceneSvg
            sceneType={activeItem.sceneType}
            progress={progress}
            count={currentCount}
            target={activeItem.targetCount}
            accentColor={accent}
            isDark={isDark}
          />
          <View style={[styles.counterOverlay, { backgroundColor: colors.overlay, borderColor: accent }]}>
            <Svg width="34" height="34" viewBox="0 0 46 46">
              <Circle cx="23" cy="23" r={ringRadius} fill="none" stroke={colors.border} strokeWidth="4" />
              <Circle
                cx="23"
                cy="23"
                r={ringRadius}
                fill="none"
                stroke={accent}
                strokeWidth="4.5"
                strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                transform="rotate(-90 23 23)"
              />
            </Svg>
            <Text style={[styles.countNumber, { color: accent }]}>
              {`${currentCount} / ${activeItem.targetCount}`}
            </Text>
          </View>
        </Pressable>

        <Text style={[styles.sceneHint, { color: colors.textSecondary }]}>
          {resetNotice || activeItem.sceneHint}
        </Text>

        {isDone && (
          <View style={[styles.doneBanner, { backgroundColor: colors.surfaceCard, borderColor: accent }]}>
            <Text style={[styles.doneText, { color: accent }]}>
              تم تطبيق هذه السنة الليلة بحمد الله
            </Text>
          </View>
        )}

        <View style={[styles.dhikrBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
          <Text style={[styles.dhikrText, { color: colors.textPrimary }]}>«{activeItem.dhikrOrAction}»</Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.miniActionBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
            onPress={() => setIsResetOpen(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.miniActionText, { color: colors.textSecondary }]}>تصفير</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.miniActionBtn, { backgroundColor: isFav ? accent : colors.surfaceCard, borderColor: accent }]}
            onPress={() => void handleToggleFav()}
            activeOpacity={0.8}
          >
            <Text style={[styles.miniActionText, { color: isFav ? (isDark ? '#050914' : '#FFFFFF') : accent }]}>
              {isFav ? 'محفوظة' : 'حفظ'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sourceActionBtn, { backgroundColor: colors.surfaceCard, borderColor: accent }]}
            onPress={() => setIsSourceOpen(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.miniActionText, { color: accent }]}>الفضل والمصدر</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TasbihSourceModal
        visible={isSourceOpen}
        title={activeItem.title}
        timeWindow={activeItem.timeWindow}
        dhikrText={activeItem.dhikrOrAction}
        effectText={`${activeItem.effectText}\n\nالتطبيق العملي: ${activeItem.practicalApplication}`}
        sourceAndGrading={activeItem.sourceAndGrading}
        isFriday={new Date().getDay() === 5}
        accentColor={accent}
        onClose={() => setIsSourceOpen(false)}
      />

      <TasbihResetModal
        visible={isResetOpen}
        itemTitle={activeItem.shortTitle}
        onResetCurrentOnly={handleResetCurrent}
        onResetSessionAll={handleResetAll}
        onCancel={() => setIsResetOpen(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  summaryBar: { borderRadius: 14, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 14, marginBottom: 10, alignItems: 'center' },
  summaryText: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  filterRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: 10 },
  filterChip: { flex: 1, paddingVertical: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  filterText: { fontSize: 12, fontWeight: '700' },
  quickRow: { flexDirection: 'row-reverse', paddingBottom: 10 },
  quickChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1, marginLeft: 6 },
  quickChipText: { fontSize: 11, fontWeight: '700' },
  stageCard: { borderRadius: 22, borderWidth: 1.4, padding: 14 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  navBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  navBtnText: { fontSize: 12, fontWeight: '700' },
  indexText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginBottom: 3 },
  timeWindow: { fontSize: 11.5, textAlign: 'center', marginBottom: 10 },
  scenePressWrap: { position: 'relative', marginBottom: 8 },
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
  countNumber: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  sceneHint: { fontSize: 11.5, textAlign: 'center', lineHeight: 18, marginBottom: 10 },
  doneBanner: { borderRadius: 12, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 10, alignItems: 'center' },
  doneText: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  dhikrBox: { borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 10 },
  dhikrText: { fontSize: 14.5, fontWeight: '700', textAlign: 'center', lineHeight: 25 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  miniActionBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  sourceActionBtn: { flex: 1.4, paddingVertical: 11, borderRadius: 12, borderWidth: 1.2, alignItems: 'center' },
  miniActionText: { fontSize: 12.5, fontWeight: '700' },
});
