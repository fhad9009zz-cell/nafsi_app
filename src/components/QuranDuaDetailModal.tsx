import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme';
import { QuranDuaItem } from '../data/quranDuasData';
import { QuranDuaSceneSvg } from './QuranDuaSceneSvg';

interface QuranDuaDetailModalProps {
  item: QuranDuaItem | null;
  isFavorite: boolean;
  onToggleFavorite: (item: QuranDuaItem) => void;
  onClose: () => void;
}

export const QuranDuaDetailModal: React.FC<QuranDuaDetailModalProps> = ({
  item,
  isFavorite,
  onToggleFavorite,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const [repeatCount, setRepeatCount] = useState<number>(0);

  useEffect(() => {
    setRepeatCount(0);
  }, [item?.id]);

  if (!item) {
    return null;
  }

  const accent = colors.sectionAccents[item.accentKey];

  const handleRepeatTap = (): void => {
    setRepeatCount((prev) => prev + 1);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  };

  return (
    <Modal visible={Boolean(item)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: accent }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <Text style={[styles.closeLink, { color: accent }]}>إغلاق</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.favBtn,
                {
                  backgroundColor: isFavorite ? accent : colors.surfaceCard,
                  borderColor: accent,
                },
              ]}
              onPress={() => onToggleFavorite(item)}
              activeOpacity={0.8}
            >
              <Text style={[styles.favBtnText, { color: isFavorite ? (isDark ? '#050914' : '#FFFFFF') : accent }]}>
                {isFavorite ? 'محفوظة ✓' : 'حفظ بالمفضلة'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            <Text style={[styles.title, { color: accent }]}>{item.title}</Text>
            <Text style={[styles.subMeta, { color: colors.textSecondary }]}>
              {`${item.prophetOrContext} • ${item.surahRef}`}
            </Text>

            <Pressable onPress={handleRepeatTap} accessibilityRole="button" accessibilityLabel="انقر لترديد الدعاء">
              <QuranDuaSceneSvg
                sceneType={item.sceneType}
                accentColor={accent}
                secondaryColor={colors.secondary}
                isDark={isDark}
                pulseStep={repeatCount}
              />
            </Pressable>
            <Text style={[styles.sceneCaption, { color: colors.textSecondary }]}>
              {`${item.sceneDescription} • ترديدك الآن: ${repeatCount}`}
            </Text>

            <View style={[styles.quoteBox, { backgroundColor: colors.surfaceCard, borderColor: accent }]}>
              <Text style={[styles.duaText, { color: colors.textPrimary }]}>«{item.duaText}»</Text>
            </View>

            <Text style={[styles.sectionHead, { color: accent }]}>لماذا قالوه؟ (سبب الورود وسياق الحدث):</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>{item.occasionAndContext}</Text>

            <Text style={[styles.sectionHead, { color: colors.secondary }]}>فضل الدعاء والمصدر:</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>{item.virtueAndGrading}</Text>

            <Text style={[styles.sectionHead, { color: colors.sectionAccents.tahseen }]}>كيف تدعو به في يومك؟</Text>
            <Text style={[styles.bodyText, { color: colors.textPrimary }]}>{item.practicalApplication}</Text>
          </ScrollView>

          <TouchableOpacity
            style={[styles.bottomCloseBtn, { backgroundColor: accent }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={[styles.bottomCloseText, { color: isDark ? '#050914' : '#FFFFFF' }]}>حسنا</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  card: { width: '100%', maxHeight: '88%', borderRadius: 22, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  closeLink: { fontSize: 13, fontWeight: '700' },
  favBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  favBtnText: { fontSize: 11.5, fontWeight: '700' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  scrollContent: { paddingBottom: 12 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 3 },
  subMeta: { fontSize: 12, textAlign: 'center', marginBottom: 10 },
  sceneCaption: { fontSize: 11, textAlign: 'center', marginTop: 6, marginBottom: 12, lineHeight: 17 },
  quoteBox: { borderRadius: 14, borderWidth: 1.2, padding: 13, marginBottom: 12 },
  duaText: { fontSize: 15.5, fontWeight: '700', textAlign: 'center', lineHeight: 27 },
  sectionHead: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  bodyText: { fontSize: 13, textAlign: 'right', lineHeight: 21, marginBottom: 11 },
  bottomCloseBtn: { marginTop: 10, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  bottomCloseText: { fontSize: 13.5, fontWeight: '700' },
});
