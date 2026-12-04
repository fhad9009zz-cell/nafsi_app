import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../theme';

export const SettingsScreen: React.FC = () => {
  const { colors } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.primary }]}>الإعدادات والتوثيق ⚙️</Text>
        <Text style={[styles.sealText, { color: colors.secondary }]}>✓ موثق وفق منهج أهل السنة والجماعة</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          تطبيق «نفسي» مبني على التوثيق الحديثي الدقيق (صحيح البخاري ومسلم والسنن المعتمدة) وخالٍ تماماً من التجسيد أو الروايات الضعيفة.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  card: { padding: 24, borderRadius: 20, borderWidth: 1, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  sealText: { fontSize: 13, fontWeight: '600', marginBottom: 12 },
  desc: { fontSize: 15, textAlign: 'center', lineHeight: 24 },
});
