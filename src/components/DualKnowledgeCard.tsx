import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';

export interface KnowledgeItem {
  id: string;
  title: string;
  category: string;
  badgeText?: string;
  simpleSummary: string;
  detailedExplanation: string;
  sourceAndGrading: string;
  practicalApplication: string;
}

interface DualKnowledgeCardProps {
  item: KnowledgeItem;
  isFavorite?: boolean;
  onToggleFavorite?: (item: KnowledgeItem) => void;
  accentColor?: string;
}

export const DualKnowledgeCard: React.FC<DualKnowledgeCardProps> = ({
  item,
  isFavorite = false,
  onToggleFavorite,
  accentColor,
}) => {
  const { colors } = useTheme();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const highlightColor = accentColor || colors.primary;

  const handleFavoritePress = (): void => {
    if (!onToggleFavorite) {
      return;
    }
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onToggleFavorite(item);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isExpanded ? highlightColor : colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeftGroup}>
          {item.badgeText && (
            <View style={[styles.badge, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <Text style={[styles.badgeText, { color: colors.secondary }]}>{item.badgeText}</Text>
            </View>
          )}
          {onToggleFavorite && (
            <TouchableOpacity
              style={[
                styles.favButton,
                {
                  backgroundColor: isFavorite ? highlightColor : colors.surfaceCard,
                  borderColor: isFavorite ? highlightColor : colors.border,
                },
              ]}
              onPress={handleFavoritePress}
              activeOpacity={0.75}
            >
              <Text style={[styles.favButtonText, { color: isFavorite ? colors.background : highlightColor }]}>
                {isFavorite ? '❖ محفوظة' : '✦ حفظ'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.category, { color: colors.textSecondary }]}>{item.category}</Text>
      </View>

      <Text style={[styles.title, { color: highlightColor }]}>{item.title}</Text>

      <View style={[styles.summaryBox, { backgroundColor: colors.surfaceCard, borderRightColor: highlightColor }]}>
        <Text style={[styles.summaryLabel, { color: highlightColor }]}>✦ البيان الميسر:</Text>
        <Text style={[styles.summaryText, { color: colors.textPrimary }]}>{item.simpleSummary}</Text>
      </View>

      {isExpanded && (
        <View style={[styles.expandedSection, { borderTopColor: colors.border }]}>
          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.secondary }]}>❖ الشرح التفصيلي وأسباب الورود:</Text>
            <Text style={[styles.blockBody, { color: colors.textPrimary }]}>{item.detailedExplanation}</Text>
          </View>

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.accentGold }]}>◈ التخريج والمصدر الشرعي:</Text>
            <Text style={[styles.sourceText, { color: colors.textSecondary }]}>{item.sourceAndGrading}</Text>
          </View>

          <View style={styles.block}>
            <Text style={[styles.blockTitle, { color: colors.accentCalm }]}>✦ كيف تطبقه في يومك؟</Text>
            <Text style={[styles.blockBody, { color: colors.textPrimary }]}>{item.practicalApplication}</Text>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.7}
      >
        <Text style={[styles.toggleBtnText, { color: highlightColor }]}>
          {isExpanded ? 'طيّ التفاصيل العلمية ▲' : 'التفصيل والتخريج الشرعي والمصدر ▼'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { padding: 20, borderRadius: 20, borderWidth: 1.5, marginBottom: 16 },
  headerRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  headerLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  category: { fontSize: 12, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  favButton: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  favButtonText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 19, fontWeight: '700', textAlign: 'right', marginBottom: 14, lineHeight: 28 },
  summaryBox: { padding: 14, borderRadius: 12, borderRightWidth: 3, marginBottom: 14 },
  summaryLabel: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  summaryText: { fontSize: 15, textAlign: 'right', lineHeight: 24 },
  expandedSection: { marginTop: 6, paddingTop: 14, borderTopWidth: 1 },
  block: { marginBottom: 14 },
  blockTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  blockBody: { fontSize: 14, textAlign: 'right', lineHeight: 23 },
  sourceText: { fontSize: 13, textAlign: 'right', lineHeight: 21, fontStyle: 'italic' },
  toggleBtn: { paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center', marginTop: 4 },
  toggleBtnText: { fontSize: 13, fontWeight: '700' },
});
