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
  PROPHETS_CATEGORIES,
  PROPHETS_ITEMS,
  ProphetCompanionItem,
  ProphetsCategory,
} from '../data/prophetsData';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';

export const ProphetsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { moderateScale } = useResponsive();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<ProphetsCategory>('الكل');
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

  const filteredItems = useMemo<ProphetCompanionItem[]>(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return PROPHETS_ITEMS.filter((entry) => {
      const matchesCategory =
        selectedCategory === 'الكل' || entry.groupCategory === selectedCategory;
      if (!matchesCategory) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        entry.title.toLowerCase().includes(normalizedQuery) ||
        entry.keyText.toLowerCase().includes(normalizedQuery) ||
        entry.simpleSummary.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [searchQuery, selectedCategory]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ تجهيز مواقف الأنبياء والصحابة...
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
        <Text style={[styles.title, { color: colors.primary, fontSize: moderateScale(20) }]}>
          ✦ مواقف الأنبياء والصحابة ✦
        </Text>
        <View style={[styles.compliancePill, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
          <Text style={[styles.complianceText, { color: colors.secondary }]}>
            ❖ عرضٌ نوري وبياني مجرد • التزامٌ شرعي تام بمنع التجسيد ❖
          </Text>
        </View>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          دروس عملية في اليقين والصبر والسكينة من القرآن الكريم والصحيحين، دون أي صور أو رسوم للشخوص الكرام.
        </Text>
      </View>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث باسم نبي أو صحابي أو موقف (مثل: الصبر، التوكل)..."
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
        {PROPHETS_CATEGORIES.map((category) => {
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
          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              setSearchQuery('');
              setSelectedCategory('الكل');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.clearButtonText, { color: colors.background }]}>عرض الجميع</Text>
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
                  styles.quoteBanner,
                  {
                    backgroundColor: colors.surfaceCard,
                    borderColor: itemAccent,
                  },
                ]}
              >
                <View style={[styles.abstractEmblem, { borderColor: itemAccent, backgroundColor: colors.surface }]}>
                  <Text style={[styles.abstractSymbol, { color: itemAccent }]}>{entry.symbol}</Text>
                </View>
                <Text style={[styles.keyText, { color: colors.textPrimary, fontSize: moderateScale(15) }]}>
                  {entry.keyText}
                </Text>
                <View style={[styles.exampleBox, { backgroundColor: colors.surface, borderRightColor: itemAccent }]}>
                  <Text style={[styles.exampleLabel, { color: itemAccent }]}>❖ مثال تطبيقي يومي:</Text>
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
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  compliancePill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, marginBottom: 10 },
  complianceText: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  desc: { fontSize: 13, textAlign: 'center', lineHeight: 21 },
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
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  clearButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  clearButtonText: { fontSize: 13, fontWeight: '700' },
  itemWrapper: { marginBottom: 8 },
  quoteBanner: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
  },
  abstractEmblem: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  abstractSymbol: { fontSize: 18, fontWeight: '700' },
  keyText: { fontWeight: '700', textAlign: 'center', lineHeight: 24, marginBottom: 10 },
  exampleBox: { width: '100%', borderRadius: 10, borderRightWidth: 3, padding: 10 },
  exampleLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  exampleText: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
});
