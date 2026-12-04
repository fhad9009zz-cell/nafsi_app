import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../theme';

export const SunanScreen: React.FC = () => {
  const { colors } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.primary }]}>السنن والسنن المهجورة 🕊️</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          إحياء هدي النبي ﷺ في تفاصيل اليوم والليلة، موثقة بالصحيح من كتب السنة مع بيان فضلها وأثرها في سكينة النفس.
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
