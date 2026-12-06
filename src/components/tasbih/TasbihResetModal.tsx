import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme';

interface TasbihResetModalProps {
  visible: boolean;
  itemTitle: string;
  onResetCurrentOnly: () => void;
  onResetSessionAll: () => void;
  onCancel: () => void;
}

export const TasbihResetModal: React.FC<TasbihResetModalProps> = ({
  visible,
  itemTitle,
  onResetCurrentOnly,
  onResetSessionAll,
  onCancel,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onCancel} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <Text style={[styles.title, { color: colors.primary }]}>تنظيم وإعادة ضبط العد</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {`اختر طريقة التصفير المناسبة لـ «${itemTitle}»:`}
          </Text>

          <TouchableOpacity
            style={[styles.primaryOption, { backgroundColor: colors.primary }]}
            onPress={onResetCurrentOnly}
            activeOpacity={0.84}
          >
            <Text style={[styles.primaryOptionTitle, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              تصفير عداد الذكر الحالي فقط
            </Text>
            <Text style={[styles.primaryOptionDesc, { color: isDark ? '#1E293B' : '#E2E8F0' }]}>
              يبدأ هذا الذكر من الصفر مع الإبقاء على سجل اليوم وإنجاز الجلسات السابقة.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryOption, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}
            onPress={onResetSessionAll}
            activeOpacity={0.84}
          >
            <Text style={[styles.secondaryOptionTitle, { color: colors.secondary }]}>
              بدء جلسة / ورد جديد من الصفر
            </Text>
            <Text style={[styles.secondaryOptionDesc, { color: colors.textSecondary }]}>
              إعادة ضبط عدادات الورد الحالية بالكامل لبدء جلسة تسبيح جديدة نظيفة.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
            onPress={onCancel}
            activeOpacity={0.8}
          >
            <Text style={[styles.cancelText, { color: colors.textPrimary }]}>إلغاء والعودة</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', borderRadius: 22, borderWidth: 1.5, padding: 18 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 12.5, textAlign: 'center', lineHeight: 19, marginBottom: 14 },
  primaryOption: { borderRadius: 14, padding: 13, marginBottom: 10, alignItems: 'flex-end' },
  primaryOptionTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 3 },
  primaryOptionDesc: { fontSize: 11.5, textAlign: 'right', lineHeight: 17 },
  secondaryOption: { borderRadius: 14, borderWidth: 1.2, padding: 13, marginBottom: 12, alignItems: 'flex-end' },
  secondaryOptionTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 3 },
  secondaryOptionDesc: { fontSize: 11.5, textAlign: 'right', lineHeight: 17 },
  cancelBtn: { borderRadius: 12, borderWidth: 1, paddingVertical: 11, alignItems: 'center' },
  cancelText: { fontSize: 13.5, fontWeight: '700' },
});
