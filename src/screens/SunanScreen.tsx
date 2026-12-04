import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { getLocalDateKey } from '../storage/serenityStorage';
import {
  SUNAN_CATEGORIES,
  SUNAN_ITEMS,
  SunanCategory,
  SunnahItem,
} from '../data/sunanData';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';

const DAILY_SUNAN_KEY = '@nafsi/daily_sunan_v1';

interface StoredDailySunan {
  dateKey: string;
  practicedIds: string[];
}

export const SunanScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<SunanCategory>('الكل');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [practicedIds, setPracticedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const [favs, rawSunan] = await Promise.all([
        loadFavorites(),
        AsyncStorage.getItem(DAILY_SUNAN_KEY),
      ]);
      setFavoriteIds(favs.map((f) => f.id));

      const todayKey = getLocalDateKey();
      if (rawSunan) {
        const parsed = JSON.parse(rawSunan) as Partial<StoredDailySunan>;
        if (parsed.dateKey === todayKey && Array.isArray(parsed.practicedIds)) {
          setPracticedIds(parsed.practicedIds.filter((x): x is string => typeof x === 'string'));
        } else {
          setPracticedIds([]);
        }
      }
    } catch {
      setPracticedIds([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleFavorite = async (item: KnowledgeItem): Promise<void> => {
    const result = await toggleFavoriteItem(item);
    setFavoriteIds(result.items.map((entry) => entry.id));
  };

  const handleTogglePracticed = async (id: string): Promise<void> => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    const exists = practicedIds.includes(id);
    const nextIds = exists
      ? practicedIds.filter((item) => item !== id)
      : [...practicedIds, id];
    setPracticedIds(nextIds);

    try {
      const payload: StoredDailySunan = {
        dateKey: getLocalDateKey(),
        practicedIds: nextIds,
      };
      await AsyncStorage.setItem(DAILY_SUNAN_KEY, JSON.stringify(payload));
    } catch {
      // استمرار سلس عند تعذر الكتابة
    }
  };

  const filteredItems = useMemo<SunnahItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return SUNAN_ITEMS.filter((entry) => {
      const matchCat =
        selectedCategory === 'الكل' || entry.sunnahCategory === selectedCategory;
      if (!matchCat) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.hadithText.toLowerCase().includes(q) ||
        entry.simpleSummary.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ تجهيز السنن والسنن المهجورة...
        </Text>
      </View>
    );
  }

  const practicedRatio = Math.round((practicedIds.length / SUNAN_ITEMS.length) * 100);
  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.title, { color: colors.primary, fontSize: moderateScale(19) }]}>
          ❖ السنن والسنن المهجورة ❖
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          إحياء هدي النبي ﷺ في يومك وليلتك، موثقة من الصحيحين والسنن المعتمدة وتعمل بلا إنترنت.
        </Text>
      </View>

      <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.secondary }]}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressValue, { color: colors.secondary }]}>{practicedRatio}%</Text>
          <Text style={[styles.progressLabel, { color: colors.textPrimary }]}>
            {`✦ إحياء السنن اليوم: ${practicedIds.length} من ${SUNAN_ITEMS.length}`}
          </Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${practicedRatio}%`, backgroundColor: colors.secondary },
            ]}
          />
        </View>
      </View>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث عن سنة (مثل: السواك، الضحى، النوم)..."
        placeholderTextColor={colors.textMuted}
        style={[
          styles.searchInput,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
        textAlign="right"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesRow}
      >
        {SUNAN_CATEGORIES.map((category) => {
          const active = category === selectedCategory;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceCard,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  { color: active ? (isDark ? '#06140E' : '#FFFFFF') : colors.textPrimary },
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredItems.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>❖ لا توجد سنن مطابقة ❖</Text>
          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              setSearchQuery('');
              setSelectedCategory('الكل');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.clearButtonText, { color: colors.background }]}>عرض جميع السنن</Text>
          </TouchableOpacity>
        </View>
      ) : (
        filteredItems.map((entry) => {
          const itemAccent = colors[entry.accentKey];
          const isFav = favoriteIds.includes(entry.id);
          const isPracticed = practicedIds.includes(entry.id);

          return (
            <View key={entry.id} style={styles.itemWrapper}>
              <View style={[styles.sunnahBanner, { backgroundColor: colors.surfaceCard, borderColor: itemAccent }]}>
                <View style={styles.bannerTopRow}>
                  <TouchableOpacity
                    style={[
                      styles.practiceBtn,
                      {
                        backgroundColor: isPracticed ? itemAccent : colors.surface,
                        borderColor: itemAccent,
                      },
                    ]}
                    onPress={() => void handleTogglePracticed(entry.id)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.practiceBtnText,
                        { color: isPracticed ? (isDark ? '#06140E' : '#FFFFFF') : itemAccent },
                      ]}
                    >
                      {isPracticed ? '✓ طُبِّقت اليوم' : '✦ طبّقتها اليوم'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={[styles.symbolBadge, { color: itemAccent }]}>{entry.symbol}</Text>
                </View>

                <Text style={[styles.hadithText, { color: colors.textPrimary, fontSize: moderateScale(15) }]}>
                  {entry.hadithText}
                </Text>

                <View style={[styles.exampleBox, { backgroundColor: colors.surface, borderRightColor: itemAccent }]}>
                  <Text style={[styles.exampleLabel, { color: itemAccent }]}>❖ مثال يومي:</Text>
                  <Text style={[styles.exampleText, { color: colors.textSecondary }]}>{entry.dailyExample}</Text>
                </View>
              </View>

              <DualKnowledgeCard
                item={entry}
                isFavorite={isFav}
                onToggleFavorite={(target) => void handleToggleFavorite(target)}
                accentColor={itemAccent}
              />
            </View>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { borderRadius: 20, borderWidth: 1.5, padding: 16, alignItems: 'center', marginBottom: 12 },
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  desc: { fontSize: 12, textAlign: 'center', lineHeight: 20 },
  progressCard: { borderRadius: 16, borderWidth: 1.2, padding: 12, marginBottom: 12 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  progressLabel: { fontSize: 13, fontWeight: '700' },
  progressValue: { fontSize: 14, fontWeight: '700' },
  progressTrack: { height: 9, borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 12,
  },
  categoriesRow: { flexDirection: 'row-reverse', paddingBottom: 12 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 8,
  },
  categoryChipText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center', marginTop: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  clearButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  clearButtonText: { fontSize: 13, fontWeight: '700' },
  itemWrapper: { marginBottom: 10 },
  sunnahBanner: { borderRadius: 18, borderWidth: 1.5, padding: 14, marginBottom: 10 },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  practiceBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1.2 },
  practiceBtnText: { fontSize: 12, fontWeight: '700' },
  symbolBadge: { fontSize: 18, fontWeight: '700' },
  hadithText: { fontWeight: '700', textAlign: 'center', lineHeight: 25, marginBottom: 10 },
  exampleBox: { borderRadius: 10, borderRightWidth: 3, padding: 10 },
  exampleLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  exampleText: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
});
