import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import {
  AYAH_TONE_META,
  AyahToneKey,
  QURAN_CATEGORIES,
  QURAN_REFLECTIONS,
  QuranCategory,
  QuranReflectionItem,
  WAQF_MARKS_GUIDE,
  WaqfMarkCode,
} from '../data/quranData';
import { DualKnowledgeCard, KnowledgeItem } from '../components/DualKnowledgeCard';
import { loadFavorites, toggleFavoriteItem } from '../storage/favoritesStorage';

const WAQF_CODES: WaqfMarkCode[] = ['مـ', 'لا', 'صلى', 'قلى', 'ج'];
const TONE_KEYS: AyahToneKey[] = ['tranquility', 'supplication', 'reflection', 'promise'];

export const QuranScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<QuranCategory>('الكل');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [activeWaqf, setActiveWaqf] = useState<WaqfMarkCode | null>(null);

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

  const handleWaqfPress = (code: WaqfMarkCode): void => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    setActiveWaqf(code);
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
          ✦ جارٍ تجهيز آيات التلاوة والتدبر...
        </Text>
      </View>
    );
  }

  const activeWaqfInfo = activeWaqf ? WAQF_MARKS_GUIDE[activeWaqf] : null;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.primary, fontSize: moderateScale(19) }]}>
            ✦ القرآن الكريم • التلاوة الذكية والتدبر ✦
          </Text>
          <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
            آيات مضبوطة بعلامات الوقف التفاعلية وتلوين السياق لإعانتك على الخشوع وضبط نبرة التلاوة (يعمل بلا إنترنت).
          </Text>
        </View>

        {/* دليل الألوان وعلامات الوقف */}
        <View style={[styles.guideCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={styles.guideHeader}
            onPress={() => setShowGuide((prev) => !prev)}
            activeOpacity={0.75}
          >
            <Text style={[styles.guideToggle, { color: colors.primary }]}>
              {showGuide ? 'إخفاء الدليل ▲' : 'عرض الدليل ▼'}
            </Text>
            <Text style={[styles.guideTitle, { color: colors.textPrimary }]}>
              ❖ دليل ألوان السياق وعلامات الوقف والوصل
            </Text>
          </TouchableOpacity>

          {showGuide && (
            <View style={[styles.guideBody, { borderTopColor: colors.border }]}>
              <Text style={[styles.guideSubLabel, { color: colors.textSecondary }]}>
                ألوان نبرة التدبر والسياق:
              </Text>
              <View style={styles.toneChipsGrid}>
                {TONE_KEYS.map((key) => {
                  const tone = AYAH_TONE_META[key];
                  const accent = isDark ? tone.colorDark : tone.colorLight;
                  const bg = isDark ? tone.bgDark : tone.bgLight;
                  return (
                    <View
                      key={key}
                      style={[styles.toneLegendPill, { backgroundColor: bg, borderColor: accent }]}
                    >
                      <View style={[styles.toneDot, { backgroundColor: accent }]} />
                      <Text style={[styles.toneLegendText, { color: colors.textPrimary }]}>
                        {tone.label}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Text style={[styles.guideSubLabel, { color: colors.textSecondary, marginTop: 10 }]}>
                اضغط على أي علامة وقف لفهم معناها:
              </Text>
              <View style={styles.waqfChipsRow}>
                {WAQF_CODES.map((code) => {
                  const mark = WAQF_MARKS_GUIDE[code];
                  const markColor = isDark ? mark.badgeColorDark : mark.badgeColorLight;
                  return (
                    <TouchableOpacity
                      key={code}
                      style={[
                        styles.waqfLegendBtn,
                        { backgroundColor: colors.surfaceCard, borderColor: markColor },
                      ]}
                      onPress={() => handleWaqfPress(code)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.waqfLegendSymbol, { color: markColor }]}>
                        {mark.symbolDisplay}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="ابحث عن آية أو سورة أو موضوع..."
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
            const toneMeta = AYAH_TONE_META[entry.ayahTone];
            const itemAccent = isDark ? toneMeta.colorDark : toneMeta.colorLight;
            const itemBg = isDark ? toneMeta.bgDark : toneMeta.bgLight;
            const isFav = favoriteIds.includes(entry.id);

            const entryMarks: WaqfMarkCode[] = Array.from(
              new Set(
                entry.segments
                  .map((s) => s.waqfAfter)
                  .filter((w): w is WaqfMarkCode => Boolean(w))
              )
            );

            return (
              <View key={entry.id} style={styles.itemWrapper}>
                <View
                  style={[
                    styles.ayahBanner,
                    {
                      backgroundColor: itemBg,
                      borderColor: itemAccent,
                    },
                  ]}
                >
                  <View style={[styles.toneGuidanceBox, { backgroundColor: colors.surface, borderColor: itemAccent }]}>
                    <Text style={[styles.toneGuidanceTitle, { color: itemAccent }]}>
                      {`✦ ${toneMeta.label}`}
                    </Text>
                    <Text style={[styles.toneGuidanceBody, { color: colors.textSecondary }]}>
                      {toneMeta.toneAdvice}
                    </Text>
                  </View>

                  <Text style={[styles.ayahText, { color: colors.textPrimary, fontSize: moderateScale(17) }]}>
                    {'﴿ '}
                    {entry.segments.map((seg, idx) => {
                      const mark = seg.waqfAfter ? WAQF_MARKS_GUIDE[seg.waqfAfter] : null;
                      const markColor = mark
                        ? isDark
                          ? mark.badgeColorDark
                          : mark.badgeColorLight
                        : itemAccent;
                      return (
                        <React.Fragment key={`${entry.id}-seg-${idx}`}>
                          <Text>{seg.text}</Text>
                          {seg.waqfAfter && mark && (
                            <Text
                              onPress={() => handleWaqfPress(seg.waqfAfter as WaqfMarkCode)}
                              style={[styles.waqfInlineTag, { color: markColor }]}
                            >
                              {`  [${mark.symbolDisplay}]  `}
                            </Text>
                          )}
                        </React.Fragment>
                      );
                    })}
                    {' ﴾'}
                  </Text>

                  <Text style={[styles.surahRef, { color: itemAccent }]}>{entry.surahRef}</Text>

                  {entryMarks.length > 0 && (
                    <View style={styles.inlineMarksRow}>
                      <Text style={[styles.marksPrompt, { color: colors.textSecondary }]}>
                        علامات الآية (اضغط للشرح):
                      </Text>
                      <View style={styles.marksPillGroup}>
                        {entryMarks.map((code) => {
                          const mark = WAQF_MARKS_GUIDE[code];
                          const markColor = isDark ? mark.badgeColorDark : mark.badgeColorLight;
                          return (
                            <TouchableOpacity
                              key={`${entry.id}-${code}`}
                              style={[
                                styles.miniMarkPill,
                                { backgroundColor: colors.surface, borderColor: markColor },
                              ]}
                              onPress={() => handleWaqfPress(code)}
                              activeOpacity={0.75}
                            >
                              <Text style={[styles.miniMarkText, { color: markColor }]}>
                                {mark.symbolDisplay}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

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

      <Modal
        visible={activeWaqfInfo !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveWaqf(null)}
      >
        <Pressable style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]} onPress={() => setActiveWaqf(null)}>
          <Pressable
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: activeWaqfInfo
                  ? isDark
                    ? activeWaqfInfo.badgeColorDark
                    : activeWaqfInfo.badgeColorLight
                  : colors.primary,
              },
            ]}
          >
            {activeWaqfInfo && (
              <>
                <View
                  style={[
                    styles.modalSymbolCircle,
                    {
                      backgroundColor: colors.surfaceCard,
                      borderColor: isDark ? activeWaqfInfo.badgeColorDark : activeWaqfInfo.badgeColorLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.modalSymbolText,
                      { color: isDark ? activeWaqfInfo.badgeColorDark : activeWaqfInfo.badgeColorLight },
                    ]}
                  >
                    {activeWaqfInfo.symbolDisplay}
                  </Text>
                </View>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  {activeWaqfInfo.title}
                </Text>
                <Text style={[styles.modalSummary, { color: colors.primary }]}>
                  {activeWaqfInfo.ruleSummary}
                </Text>
                <View style={[styles.modalDetailBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
                  <Text style={[styles.modalDetailHeading, { color: colors.secondary }]}>
                    ✦ متى تقف ومتى تصل؟
                  </Text>
                  <Text style={[styles.modalDetailText, { color: colors.textPrimary }]}>
                    {activeWaqfInfo.whenToStop}
                  </Text>
                  <Text style={[styles.modalDetailHeading, { color: colors.accentCalm, marginTop: 8 }]}>
                    ❖ لماذا؟
                  </Text>
                  <Text style={[styles.modalDetailText, { color: colors.textSecondary }]}>
                    {activeWaqfInfo.whyReason}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.modalCloseBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setActiveWaqf(null)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.modalCloseText, { color: colors.background }]}>فهمتُ • إغلاق</Text>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { borderRadius: 20, borderWidth: 1.5, padding: 16, alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  headerDesc: { fontSize: 12, textAlign: 'center', lineHeight: 20 },
  guideCard: { borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 12 },
  guideHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  guideTitle: { fontSize: 13, fontWeight: '700', textAlign: 'right', flex: 1 },
  guideToggle: { fontSize: 12, fontWeight: '700', marginRight: 8 },
  guideBody: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  guideSubLabel: { fontSize: 12, fontWeight: '600', textAlign: 'right', marginBottom: 6 },
  toneChipsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  toneLegendPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  toneDot: { width: 8, height: 8, borderRadius: 4 },
  toneLegendText: { fontSize: 11, fontWeight: '700' },
  waqfChipsRow: { flexDirection: 'row-reverse', gap: 8, flexWrap: 'wrap' },
  waqfLegendBtn: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  waqfLegendSymbol: { fontSize: 14, fontWeight: '700' },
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
  ayahBanner: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 15,
    marginBottom: 10,
  },
  toneGuidanceBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  toneGuidanceTitle: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  toneGuidanceBody: { fontSize: 11, textAlign: 'right', lineHeight: 18 },
  ayahText: { fontWeight: '700', textAlign: 'center', lineHeight: 32, marginBottom: 8 },
  waqfInlineTag: { fontWeight: '700', textDecorationLine: 'underline' },
  surahRef: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  inlineMarksRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  marksPrompt: { fontSize: 11, fontWeight: '600' },
  marksPillGroup: { flexDirection: 'row-reverse', gap: 6 },
  miniMarkPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1.2,
  },
  miniMarkText: { fontSize: 12, fontWeight: '700' },
  exampleBox: { borderRadius: 10, borderRightWidth: 3, padding: 10 },
  exampleLabel: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  exampleText: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  modalCard: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 20,
    alignItems: 'center',
  },
  modalSymbolCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalSymbolText: { fontSize: 20, fontWeight: '700' },
  modalTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  modalSummary: { fontSize: 14, fontWeight: '700', textAlign: 'center', marginBottom: 12, lineHeight: 22 },
  modalDetailBox: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  modalDetailHeading: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 3 },
  modalDetailText: { fontSize: 13, textAlign: 'right', lineHeight: 21 },
  modalCloseBtn: { width: '100%', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  modalCloseText: { fontSize: 14, fontWeight: '700' },
});
