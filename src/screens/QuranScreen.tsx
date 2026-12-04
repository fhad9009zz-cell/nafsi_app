import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import {
  QURAN_CATEGORIES,
  QURAN_REFLECTIONS,
  QuranCategory,
  QuranReflectionItem,
} from '../data/quranData';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';

export const QuranScreen: React.FC = () => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<QuranCategory>('الكل');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const syncFavorites = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const saved = await loadFavorites();
      setFavoriteIds(saved.map((item) => item.id));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void syncFavorites();
  }, [syncFavorites]);

  const handleToggleFavorite = async (item: KnowledgeItem): Promise<void> => {
    const result = await toggleFavoriteItem(item);
    setFavoriteIds(result.items.map((entry) => entry.id));
  };

  const filteredItems = useMemo<QuranReflectionItem[]>(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return QURAN_REFLECTIONS.filter((entry) => {
      const matchesCategory =
        selectedCategory === 'الكل' || entry.quranCategory === selectedCategory;
      if (!matchesCategory) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        entry.title.toLowerCase().includes(normalizedQuery) ||
        entry.ayahText.toLowerCase().includes(normalizedQuery) ||
        entry.simpleSummary.toLowerCase().includes(normalizedQuery) ||
        entry.surahRef.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [searchQuery, selectedCategory]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ تجهيز آيات التدبر والسكينة...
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
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.headerTitle, { color: colors.primary, fontSize: moderateScale(20) }]}>
          ✦ القرآن الكريم وتدبر الآيات ✦
        </Text>
        <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
          آيات مختارة لشفاء الصدور وطمأنينة القلب، مع التفسير الميسر والتفصيلي والمثال اليومي.
        </Text>
      </View>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث عن آية أو سورة أو موضوع (مثل: الصبر، التوكل)..."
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
        {QURAN_CATEGORIES.map((category) => {
          const active = category === selectedCategory;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.secondary : colors.surfaceCard,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.8}
            >
              <Text style={[styles.categoryChipText, { color: active ? colors.background : colors.textPrimary }]}>
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredItems.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>❖ لا توجد نتائج مطابقة ❖</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            لم نجد آيات مطابقة لعبارة البحث الحالية؛ جرّب كلمةً أخرى أو أعد عرض الكل.
          </Text>
          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              setSearchQuery('');
              setSelectedCategory('الكل');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.clearButtonText, { color: colors.background }]}>عرض جميع الآيات</Text>
          </TouchableOpacity>
        </View>
      ) : (
        filteredItems.map((entry) => {
          const itemAccent = colors[entry.accentKey];
          const isFav = favoriteIds.includes(entry.id);
          return (
            <View key={entry.id} style={styles.itemWrapper}>
              <View
                style={[
                  styles.ayahBanner,
                  {
                    backgroundColor: colors.surfaceCard,
                    borderColor: itemAccent,
                  },
                ]}
              >
                <Text style={[styles.ayahText, { color: colors.textPrimary, fontSize: moderateScale(16) }]}>
                  ﴿{entry.ayahText}﴾
                </Text>
                <Text style={[styles.surahRef, { color: itemAccent }]}>{entry.surahRef}</Text>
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
  content: { paddingBottom: 32 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { borderRadius: 20, borderWidth: 1.5, padding: 18, alignItems: 'center', marginBottom: 14 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  headerDesc: { fontSize: 13, textAlign: 'center', lineHeight: 21 },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 12,
  },
  categoriesRow: { flexDirection: 'row-reverse', paddingBottom: 14 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 8,
  },
  categoryChipText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center', marginTop: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 14 },
  clearButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  clearButtonText: { fontSize: 13, fontWeight: '700' },
  itemWrapper: { marginBottom: 8 },
  ayahBanner: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 10,
  },
  ayahText: { fontWeight: '700', textAlign: 'center', lineHeight: 28, marginBottom: 6 },
  surahRef: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  exampleBox: { borderRadius: 10, borderRightWidth: 3, padding: 10 },
  exampleLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  exampleText: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
});
