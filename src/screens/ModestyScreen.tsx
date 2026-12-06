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
  MODESTY_CATEGORIES,
  MODESTY_ITEMS,
  ModestyCategory,
  ModestyEvidenceItem,
} from '../data/modestyData';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

export const ModestyScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [selectedCategory, setSelectedCategory] = useState<ModestyCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadFavs = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const saved = await loadFavorites();
      setFavoriteIds(saved.map((item) => item.id));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFavs();
  }, [loadFavs]);

  const handleToggleFavorite = async (item: KnowledgeItem): Promise<void> => {
    const res = await toggleFavoriteItem(item);
    setFavoriteIds(res.items.map((entry) => entry.id));
  };

  const filteredItems = useMemo<ModestyEvidenceItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return MODESTY_ITEMS.filter((entry) => {
      const matchCat =
        selectedCategory === 'الكل' || entry.modestyCategory === selectedCategory;
      if (!matchCat) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.keyQuote.toLowerCase().includes(q) ||
        entry.simpleSummary.toLowerCase().includes(q) ||
        entry.detailedExplanation.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  if (isLoading) {
    return (
      <View style={[styles.loadingBox, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.sectionAccents.favorites} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(16) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.sectionAccents.favorites }]}>
        <Text style={[styles.headerTitle, { color: colors.sectionAccents.favorites, fontSize: moderateScale(19) }]}>
          الستر وغض البصر والحجاب والحياء
        </Text>
        <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
          موسوعة شرعية موثقة من القرآن الكريم وصحيح البخاري ومسلم في غض البصر، ووجوب الستر، ومشروعية النقاب، وحياء الأنبياء والصحابيات.
        </Text>
      </View>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث (غض البصر، الفجأة، النقاب، الجلباب، أسماء، الحياء)..."
        placeholderTextColor={colors.textMuted}
        style={[
          styles.searchInput,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary },
        ]}
        textAlign="right"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
        {MODESTY_CATEGORIES.map((category) => {
          const active = category === selectedCategory;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.sectionAccents.favorites : colors.surfaceCard,
                  borderColor: active ? colors.sectionAccents.favorites : colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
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
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>لا توجد نتائج مطابقة</Text>
          <TouchableOpacity
            style={[styles.resetBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
          void triggerNafsiSoundAndHaptic("tap", "journey");
              setSelectedCategory('الكل');
              setSearchQuery('');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.resetBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              عرض جميع الأدلة
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        filteredItems.map((entry) => {
          const accent = colors.sectionAccents[entry.accentKey];
          return (
            <View key={entry.id} style={styles.cardBlock}>
              <View style={[styles.quoteBanner, { backgroundColor: colors.surfaceCard, borderColor: accent }]}>
                <Text style={[styles.quoteText, { color: colors.textPrimary, fontSize: moderateScale(14.5) }]}>
                  {entry.keyQuote}
                </Text>
              </View>
              <DualKnowledgeCard
                item={entry}
                isFavorite={favoriteIds.includes(entry.id)}
                onToggleFavorite={(target) => void handleToggleFavorite(target)}
                accentColor={accent}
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
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { borderRadius: 20, borderWidth: 1.4, padding: 15, alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 5 },
  headerDesc: { fontSize: 12, textAlign: 'center', lineHeight: 20 },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    marginBottom: 10,
  },
  categoriesRow: { flexDirection: 'row-reverse', paddingBottom: 12 },
  categoryChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginLeft: 7 },
  categoryText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  resetBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 11 },
  resetBtnText: { fontSize: 12.5, fontWeight: '700' },
  cardBlock: { marginBottom: 8 },
  quoteBanner: { borderRadius: 16, borderWidth: 1.2, padding: 12, marginBottom: 8 },
  quoteText: { fontWeight: '700', textAlign: 'center', lineHeight: 24 },
});
