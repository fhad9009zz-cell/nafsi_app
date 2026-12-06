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
import { useNavigation } from '../navigation/NavigationContext';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, removeFavoriteItem } from '../storage/favoritesStorage';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

export const FavoritesScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { navigate } = useNavigation();

  const [favorites, setFavorites] = useState<KnowledgeItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchFavorites = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const items = await loadFavorites();
      setFavorites(items);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchFavorites();
  }, [fetchFavorites]);

  const handleRemove = async (item: KnowledgeItem): Promise<void> => {
    void triggerNafsiSoundAndHaptic('alert', 'quran');
    const updated = await removeFavoriteItem(item.id);
    setFavorites(updated);
  };

  const filteredFavorites = useMemo<KnowledgeItem[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return favorites;
    }
    return favorites.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.simpleSummary.toLowerCase().includes(query)
    );
  }, [favorites, searchQuery]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ استرجاع محفوظاتك...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.title, { color: colors.primary }]}>❖ المفضلة والمحفوظات ❖</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {favorites.length === 0
            ? 'مستودع بطاقاتك المختارة للرجوع السريع في أوقات السكينة والحاجة.'
            : `البطاقات المحفوظة حالياً: ${favorites.length}`}
        </Text>
      </View>

      {favorites.length > 0 && (
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="ابحث داخل محفوظاتك..."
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
      )}

      {favorites.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.secondary }]}>✦ لا توجد بطاقات محفوظة بعد ✦</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            اضغط زر «✦ حفظ» في أي بطاقة من التحصين والرقية أو النوم والأحلام أو أدعية الأنبياء لتجدها هنا فوراً.
          </Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.navButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                void triggerNafsiSoundAndHaptic('tap', 'tasbih');
                navigate('Home');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.navButtonText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                نَفْسِي • الرئيسية
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navButton, { backgroundColor: colors.sectionAccents.tahseen }]}
              onPress={() => {
                void triggerNafsiSoundAndHaptic('tap', 'tahseen');
                navigate('Tahseen');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.navButtonText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                التحصين والرقية
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : filteredFavorites.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>❖ لا توجد نتائج مطابقة ❖</Text>
          <TouchableOpacity
            style={[styles.navButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              void triggerNafsiSoundAndHaptic('tap', 'tasbih');
              setSearchQuery('');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.navButtonText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              إظهار كل المحفوظات
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        filteredFavorites.map((item) => (
          <DualKnowledgeCard
            key={item.id}
            item={item}
            isFavorite
            onToggleFavorite={(target) => void handleRemove(target)}
          />
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 18, paddingBottom: 32 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { padding: 18, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  desc: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  searchInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 14,
  },
  emptyCard: { padding: 24, borderRadius: 20, borderWidth: 1, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 21, marginBottom: 16 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  navButton: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12 },
  navButtonText: { fontSize: 13, fontWeight: '700' },
});
