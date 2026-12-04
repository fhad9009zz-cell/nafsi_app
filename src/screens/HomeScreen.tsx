import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';

export const HomeScreen: React.FC = () => {
  const { colors } = useTheme();
  const { navigate } = useNavigation();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.heroTitle, { color: colors.primary }]}>
          ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾
        </Text>
        <Text style={[styles.heroVerse, { color: colors.secondary }]}>سورة الرعد • الآية 28</Text>
        <Text style={[styles.heroDesc, { color: colors.textPrimary }]}>
          مرحباً بك في «نفسي»، مساحتك الهادئة لتفريغ أحمال الصدر وتزكية الروح بهدي القرآن الكريم والسنة النبوية الصحيحة.
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>الوصول السريع للسكينة</Text>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}
        onPress={() => navigate('Scenes')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.primary }]}>◈</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.primary }]}>المشاهد التفاعلية الستة</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            خفّف الحمل، قلبٌ حي، حافظ الليل، درع الكفاية، فكّ الكرب، سحابة السكينة
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}
        onPress={() => navigate('DailyWird')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.secondary }]}>✦</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.secondary }]}>التسبيح بالأنامل والورد اليومي</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            العدّ بالأنامل، وأدعية القرآن الكريم مستقلةً عن أذكار السنة النبوية
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.accentCalm }]}
        onPress={() => navigate('Quran')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.accentCalm }]}>❖</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.accentCalm }]}>القرآن الكريم والتدبر</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            آيات السكينة والفرج مع التفسير الميسر والتفصيلي والمثال اليومي
          </Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  heroCard: { padding: 24, borderRadius: 20, borderWidth: 1.5, marginBottom: 24, alignItems: 'center' },
  heroTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  heroVerse: { fontSize: 13, fontWeight: '700', marginBottom: 14 },
  heroDesc: { fontSize: 15, textAlign: 'center', lineHeight: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', textAlign: 'right', marginBottom: 14 },
  actionCard: { flexDirection: 'row-reverse', alignItems: 'center', padding: 18, borderRadius: 16, borderWidth: 1.2, marginBottom: 12 },
  actionIcon: { fontSize: 24, fontWeight: '700', marginLeft: 16 },
  actionTextContainer: { flex: 1, alignItems: 'flex-end' },
  actionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4, textAlign: 'right' },
  actionSubtitle: { fontSize: 13, textAlign: 'right', lineHeight: 19 },
});
