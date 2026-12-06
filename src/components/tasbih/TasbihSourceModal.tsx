import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../../theme';

interface TasbihSourceModalProps {
  visible: boolean;
  title: string;
  timeWindow: string;
  dhikrText: string;
  effectText: string;
  sourceAndGrading: string;
  isFriday: boolean;
  accentColor: string;
  onClose: () => void;
}

export const TasbihSourceModal: React.FC<TasbihSourceModalProps> = ({
  visible,
  title,
  timeWindow,
  dhikrText,
  effectText,
  sourceAndGrading,
  isFriday,
  accentColor,
  onClose,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: accentColor }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <Text style={[styles.closeLink, { color: accentColor }]}>إغلاق</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: accentColor }]} numberOfLines={1}>
              {title}
            </Text>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            <View style={[styles.windowTag, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <Text style={[styles.windowText, { color: colors.textSecondary }]}>
                {`الوقت المناسب: ${timeWindow}`}
              </Text>
            </View>

            <View style={[styles.quoteBox, { backgroundColor: colors.surfaceCard, borderColor: accentColor }]}>
              <Text style={[styles.dhikrText, { color: colors.textPrimary }]}>«{dhikrText}»</Text>
            </View>

            <Text style={[styles.label, { color: accentColor }]}>الفضل والأثر:</Text>
            <Text style={[styles.body, { color: colors.textPrimary }]}>{effectText}</Text>

            <Text style={[styles.label, { color: colors.secondary }]}>المصدر والتخريج الشرعي:</Text>
            <Text style={[styles.sourceText, { color: colors.textSecondary }]}>{sourceAndGrading}</Text>

            {isFriday && (
              <View style={[styles.fridayBox, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
                <Text style={[styles.fridayTitle, { color: colors.primary }]}>
                  تنبيه هدي يوم الجمعة المبارك:
                </Text>
                <Text style={[styles.fridayDesc, { color: colors.textPrimary }]}>
                  يسن في يوم الجمعة الغسل والتبكير وقراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ وتحري ساعة الإجابة في الدعاء والذكر. (صحيح البخاري 881 و935، صحيح مسلم 852، سنن أبي داود 1047).
                </Text>
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            style={[styles.bottomBtn, { backgroundColor: accentColor }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={[styles.bottomBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>حسنا</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  card: { width: '100%', maxHeight: '84%', borderRadius: 22, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  closeLink: { fontSize: 13, fontWeight: '700' },
  title: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'right' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  scrollContent: { paddingBottom: 10 },
  windowTag: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 10 },
  windowText: { fontSize: 12, fontWeight: '600', textAlign: 'right' },
  quoteBox: { borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 12 },
  dhikrText: { fontSize: 15, fontWeight: '700', textAlign: 'center', lineHeight: 25 },
  label: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  body: { fontSize: 13, textAlign: 'right', lineHeight: 21, marginBottom: 12 },
  sourceText: { fontSize: 12.5, textAlign: 'right', lineHeight: 20, marginBottom: 12 },
  fridayBox: { borderRadius: 12, borderWidth: 1, padding: 11, marginTop: 4 },
  fridayTitle: { fontSize: 12.5, fontWeight: '700', textAlign: 'right', marginBottom: 3 },
  fridayDesc: { fontSize: 12, textAlign: 'right', lineHeight: 19 },
  bottomBtn: { marginTop: 10, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  bottomBtnText: { fontSize: 13.5, fontWeight: '700' },
});
