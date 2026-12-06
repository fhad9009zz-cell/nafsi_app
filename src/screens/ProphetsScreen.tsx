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
  QURAN_DUAS_DATA,
  QURAN_DUA_CATEGORIES,
  QuranDuaCategory,
  QuranDuaItem,
  toKnowledgeItem,
} from '../data/quranDuasData';
import { QuranDuaSceneSvg } from '../components/QuranDuaSceneSvg';
import { QuranDuaDetailModal } from '../components/QuranDuaDetailModal';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

export const ProphetsScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [selectedCategory, setSelectedCategory] = useState<QuranDuaCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [activeDetailItem, setActiveDetailItem] = useState<QuranDuaItem | null>(null);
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

  const handleToggleFavorite = async (entry: QuranDuaItem): Promise<void> => {
    const result = await toggleFavoriteItem(toKnowledgeItem(entry));
    setFavoriteIds(result.items.map((item) => item.id));
  };

  const filteredDuas = useMemo<QuranDuaItem[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    return QURAN_DUAS_DATA.filter((item) => {
      const matchCat =
        selectedCategory === 'الكل' || item.categories.includes(selectedCategory);
      if (!matchCat) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(query) ||
        item.prophetOrContext.toLowerCase().includes(query) ||
        item.duaText.toLowerCase().includes(query) ||
        item.occasionAndContext.toLowerCase().includes(query)
      );
    });
  }, [selectedCategory, searchQuery]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.sectionAccents.duas} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          جار تهيئة أدعية القرآن والأنبياء...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(14) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.sectionAccents.duas }]}>
        <Text style={[styles.headerTitle, { color: colors.sectionAccents.duas, fontSize: moderateScale(19) }]}>
          أدعية القرآن الكريم والأنبياء
        </Text>
        <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
          اختر حالك الآن لتصل إلى الدعاء القرآني المناسب، مع سبب وروده وفضله ومشهد توضيحي رمزي بدون أي تجسيد للأنبياء.
        </Text>
        <Text style={[styles.symbolicNote, { color: colors.secondary }]}>
          تصاوير رمزية لتقريب المعنى
        </Text>
      </View>

      {/* أزرار تصنيف الحالات العلوية */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
        {QURAN_DUA_CATEGORIES.map((category) => {
          const active = category === selectedCategory;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.sectionAccents.duas : colors.surfaceCard,
                  borderColor: active ? colors.sectionAccents.duas : colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.82}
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

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث بحالك أو اسم النبي أو نص الدعاء..."
        placeholderTextColor={colors.textMuted}
        style={[
          styles.searchInput,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary },
        ]}
        textAlign="right"
      />

      {filteredDuas.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>لا توجد أدعية مطابقة</Text>
          <TouchableOpacity
            style={[styles.resetFilterBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
          void triggerNafsiSoundAndHaptic("tap", "night");
              setSelectedCategory('الكل');
              setSearchQuery('');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.resetFilterText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              عرض جميع الأدعية
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        filteredDuas.map((entry) => {
          const accent = colors.sectionAccents[entry.accentKey];
          const isFav = favoriteIds.includes(entry.id);
          return (
            <View
              key={entry.id}
              style={[styles.duaCard, { backgroundColor: colors.surface, borderColor: accent }]}
            >
              <View style={styles.cardTopRow}>
                <TouchableOpacity
                  style={[
                    styles.favPill,
                    { backgroundColor: isFav ? accent : colors.surfaceCard, borderColor: accent },
                  ]}
                  onPress={() => void handleToggleFavorite(entry)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.favPillText, { color: isFav ? (isDark ? '#050914' : '#FFFFFF') : accent }]}>
                    {isFav ? 'محفوظة' : 'حفظ'}
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.surahMeta, { color: colors.textSecondary }]}>
                  {`${entry.prophetOrContext} • ${entry.surahRef}`}
                </Text>
              </View>

              <Text style={[styles.cardTitle, { color: accent }]}>{entry.title}</Text>

              <QuranDuaSceneSvg
                sceneType={entry.sceneType}
                accentColor={accent}
                secondaryColor={colors.secondary}
                isDark={isDark}
                compact
              />

              <View style={[styles.quotePreview, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
                <Text style={[styles.quoteText, { color: colors.textPrimary }]}>«{entry.duaText}»</Text>
              </View>

              <Text style={[styles.contextSnippet, { color: colors.textSecondary }]} numberOfLines={2}>
                {entry.occasionAndContext}
              </Text>

              <TouchableOpacity
                style={[styles.detailBtn, { backgroundColor: accent }]}
                onPress={() => setActiveDetailItem(entry)}
                activeOpacity={0.84}
              >
                <Text style={[styles.detailBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                  تأمل المشهد وسبب الورود والفضل
                </Text>
              </TouchableOpacity>
            </View>
          );
        })
      )}

      <QuranDuaDetailModal
        item={activeDetailItem}
        isFavorite={activeDetailItem ? favoriteIds.includes(activeDetailItem.id) : false}
        onToggleFavorite={(target) => void handleToggleFavorite(target)}
        onClose={() => setActiveDetailItem(null)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { borderRadius: 20, borderWidth: 1.3, padding: 15, alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 5 },
  headerDesc: { fontSize: 12, textAlign: 'center', lineHeight: 19, marginBottom: 6 },
  symbolicNote: { fontSize: 11, fontWeight: '700' },
  categoriesRow: { flexDirection: 'row-reverse', paddingBottom: 10 },
  categoryChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, borderWidth: 1.1, marginLeft: 7 },
  categoryText: { fontSize: 12, fontWeight: '700' },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    marginBottom: 12,
  },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  resetFilterBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 11 },
  resetFilterText: { fontSize: 12.5, fontWeight: '700' },
  duaCard: { borderRadius: 20, borderWidth: 1.3, padding: 14, marginBottom: 14 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  favPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  favPillText: { fontSize: 11, fontWeight: '700' },
  surahMeta: { fontSize: 11, fontWeight: '600', flex: 1, textAlign: 'right' },
  cardTitle: { fontSize: 16, fontWeight: '700', textAlign: 'right', marginBottom: 10 },
  quotePreview: { borderRadius: 12, borderWidth: 1, padding: 11, marginTop: 10, marginBottom: 8 },
  quoteText: { fontSize: 14.5, fontWeight: '700', textAlign: 'center', lineHeight: 24 },
  contextSnippet: { fontSize: 12, textAlign: 'right', lineHeight: 19, marginBottom: 10 },
  detailBtn: { paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  detailBtnText: { fontSize: 13, fontWeight: '700' },
});
