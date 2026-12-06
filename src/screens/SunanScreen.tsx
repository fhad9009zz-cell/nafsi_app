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
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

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
    const nextIds = exists ? practicedIds.filter((item) => item !== id) : [...practicedIds, id];
    setPracticedIds(nextIds);
    try {
      const payload: StoredDailySunan = { dateKey: getLocalDateKey(), practicedIds: nextIds };
      await AsyncStorage.setItem(DAILY_SUNAN_KEY, JSON.stringify(payload));
    } catch {
      // استمرار سلس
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
          جار تهيئة السنن المهجورة...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(16) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.sectionAccents.quran }]}>
        <Text style={[styles.title, { color: colors.sectionAccents.quran, fontSize: moderateScale(19) }]}>
          السنن المهجورة والثابتة
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          إحياء هدي النبي ﷺ في يومك وليلتك؛ 14 سنة موثقة من الصحيحين والسنن المعتمدة حتى لا تهجر.
        </Text>
        <View style={[styles.harvestBadge, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
          <Text style={[styles.harvestText, { color: colors.secondary }]}>
            {`حصاد السنن المطبقة اليوم: ${practicedIds.length} من ${SUNAN_ITEMS.length}`}
          </Text>
        </View>
      </View>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="ابحث عن سنة (السواك، اللبن، الصعود، الوتر)..."
        placeholderTextColor={colors.textMuted}
        style={[
          styles.searchInput,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary },
        ]}
        textAlign="right"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
        {SUNAN_CATEGORIES.map((category) => {
          const active = category === selectedCategory;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.sectionAccents.quran : colors.surfaceCard,
                  borderColor: active ? colors.sectionAccents.quran : colors.border,
                },
              ]}
              onPress={() => setSelectedCategory(category)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.categoryChipText,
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
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>لا توجد سنن مطابقة</Text>
          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: colors.primary }]}
            onPress={() => {
          void triggerNafsiSoundAndHaptic("tap", "morning");
              setSearchQuery('');
              setSelectedCategory('الكل');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.clearButtonText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              عرض جميع السنن
            </Text>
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
                        { color: isPracticed ? (isDark ? '#050914' : '#FFFFFF') : itemAccent },
                      ]}
                    >
                      {isPracticed ? 'طبقت اليوم ✓' : 'طبقتها اليوم'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={[styles.catBadge, { color: itemAccent }]}>{entry.sunnahCategory}</Text>
                </View>

                <Text style={[styles.hadithText, { color: colors.textPrimary, fontSize: moderateScale(14.5) }]}>
                  {entry.hadithText}
                </Text>

                <View style={[styles.exampleBox, { backgroundColor: colors.surface, borderRightColor: itemAccent }]}>
                  <Text style={[styles.exampleLabel, { color: itemAccent }]}>مثال تطبيقي يومي:</Text>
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
  headerCard: { borderRadius: 20, borderWidth: 1.4, padding: 15, alignItems: 'center', marginBottom: 12 },
  title: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  desc: { fontSize: 12, textAlign: 'center', lineHeight: 20, marginBottom: 10 },
  harvestBadge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
  harvestText: { fontSize: 12, fontWeight: '700' },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    marginBottom: 10,
  },
  categoriesRow: { flexDirection: 'row-reverse', paddingBottom: 12 },
  categoryChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginLeft: 8 },
  categoryChipText: { fontSize: 12, fontWeight: '700' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 24, alignItems: 'center', marginTop: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 12 },
  clearButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  clearButtonText: { fontSize: 13, fontWeight: '700' },
  itemWrapper: { marginBottom: 10 },
  sunnahBanner: { borderRadius: 18, borderWidth: 1.3, padding: 13, marginBottom: 8 },
  bannerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  practiceBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1.2 },
  practiceBtnText: { fontSize: 11.5, fontWeight: '700' },
  catBadge: { fontSize: 11, fontWeight: '700' },
  hadithText: { fontWeight: '700', textAlign: 'center', lineHeight: 24, marginBottom: 10 },
  exampleBox: { borderRadius: 10, borderRightWidth: 3, padding: 10 },
  exampleLabel: { fontSize: 11.5, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  exampleText: { fontSize: 12.5, textAlign: 'right', lineHeight: 19 },
});
