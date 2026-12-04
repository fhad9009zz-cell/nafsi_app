import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../theme';

export const DailyWirdScreen: React.FC = () => {
  const { colors } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.primary }]}>الورد اليومي والمسبحة 📿</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          مسبحة النفس النبضية، وأذكار الصباح والمساء لحفظ القلب ويقظة الروح مع حفظ الأثر التراكمي.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  card: { padding: 24, borderRadius: 20, borderWidth: 1, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 10 },
  desc: { fontSize: 15, textAlign: 'center', lineHeight: 24 },
});
