import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { CLOUD_CONFIG, isCloudConfigured } from '../config/cloudConfig';
import { loadTodaySerenity, saveTodaySerenity } from '../storage/serenityStorage';
import { loadFavorites } from '../storage/favoritesStorage';

export const SettingsScreen: React.FC = () => {
  const { colors, isDark, toggleTheme } = useTheme();
  const { navigate } = useNavigation();

  const [serenityPercent, setSerenityPercent] = useState<number>(0);
  const [favoritesCount, setFavoritesCount] = useState<number>(0);

  const loadSummary = useCallback(async (): Promise<void> => {
    const [serenity, favs] = await Promise.all([loadTodaySerenity(), loadFavorites()]);
    setSerenityPercent(serenity.serenityIndex);
    setFavoritesCount(favs.length);
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const confirmResetToday = (): void => {
    Alert.alert(
      'تصفير سجل السكينة لليوم',
      'هل تريد إعادة ضبط مؤشر السكينة والأثقال المحررة لهذا اليوم فقط؟ (لن تُحذف مفضلتك)',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'نعم، صفّر اليوم',
          style: 'destructive',
          onPress: () => {
            void saveTodaySerenity(0, 0, 0, 0).then(() => {
              setSerenityPercent(0);
            });
          },
        },
      ]
    );
  };

  const openDeveloperMail = async (): Promise<void> => {
    const subject = encodeURIComponent('تواصل من تطبيق نفسي');
    try {
      await Linking.openURL(`mailto:${CLOUD_CONFIG.developerEmail}?subject=${subject}`);
    } catch {
      Alert.alert('بريد المطور', `يمكنك المراسلة على: ${CLOUD_CONFIG.developerEmail}`);
    }
  };

  const cloudActive = isCloudConfigured();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.title, { color: colors.primary }]}>❖ الإعدادات والتوثيق ❖</Text>
        <Text style={[styles.sealText, { color: colors.secondary }]}>
          ✓ موثق وفق منهج أهل السنة والجماعة
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          تطبيق «نفسي» مبني على القرآن الكريم والصحيحين والسنن المعتمدة، ويعمل بلا إنترنت مع التزامٍ تام بمنع التجسيد والوجوه والعيون والأحاديث الضعيفة.
        </Text>
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>✦ المظهر وحالة السجل اليومي</Text>

        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{serenityPercent}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>مؤشر السكينة اليومي</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: colors.secondary }]}>{favoritesCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>البطاقات المحفوظة في المفضلة</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: cloudActive ? colors.secondary : colors.accentCalm }]}>
            {cloudActive ? 'سحابي متصل' : 'محلي (بدون إنترنت)'}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>وضع مجلس الفوائد</Text>
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          onPress={toggleTheme}
          activeOpacity={0.82}
        >
          <Text style={[styles.actionBtnText, { color: colors.background }]}>
            {isDark ? '✦ التبديل إلى الوضع النهاري الهادئ' : '◈ التبديل إلى الوضع الليلي المريح'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.outlineBtn, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]}
          onPress={confirmResetToday}
          activeOpacity={0.8}
        >
          <Text style={[styles.outlineBtnText, { color: colors.textSecondary }]}>
            تصفير مؤشر السكينة لهذا اليوم
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>❖ الدعم والمقترحات والتطوير</Text>
        <Text style={[styles.supportHint, { color: colors.textSecondary }]}>
          {`للمقترحات أو الإبلاغ عن أي خطأ، تواصل عبر مجلس الفوائد أو البريد:\n${CLOUD_CONFIG.developerEmail}`}
        </Text>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.secondary }]}
          onPress={() => navigate('Community')}
          activeOpacity={0.82}
        >
          <Text style={[styles.actionBtnText, { color: colors.background }]}>
            ✦ فتح مجلس الفوائد وخدمة المطورين ✦
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.outlineBtn, { borderColor: colors.secondary, backgroundColor: colors.surfaceCard }]}
          onPress={() => void openDeveloperMail()}
          activeOpacity={0.8}
        >
          <Text style={[styles.outlineBtnText, { color: colors.secondary }]}>
            مراسلة المطور بالبريد الإلكتروني
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 18, paddingBottom: 34 },
  card: { padding: 20, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  sealText: { fontSize: 13, fontWeight: '700', marginBottom: 10, textAlign: 'center' },
  desc: { fontSize: 13, textAlign: 'center', lineHeight: 22 },
  sectionCard: { padding: 16, borderRadius: 18, borderWidth: 1.2, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '700', textAlign: 'right', marginBottom: 12 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  statLabel: { fontSize: 13 },
  statValue: { fontSize: 14, fontWeight: '700' },
  actionBtn: { width: '100%', paddingVertical: 13, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  actionBtnText: { fontSize: 14, fontWeight: '700' },
  outlineBtn: {
    width: '100%',
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 8,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600' },
  supportHint: { fontSize: 12, textAlign: 'right', lineHeight: 20, marginBottom: 8 },
});
