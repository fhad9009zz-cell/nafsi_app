import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { useResponsive } from '../utils/responsive';
import {
  DAILY_ROUTINE_ITEMS,
  PROPHETIC_DAY_PILLARS,
  TimeSlotKey,
  getCurrentTimeSlot,
} from '../data/dailyPropheticRoutine';

const TIME_SLOTS_ORDER: TimeSlotKey[] = ['dawn', 'day', 'evening', 'night'];

export const HomeScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { navigate } = useNavigation();
  const { moderateScale } = useResponsive();

  const [selectedSlot, setSelectedSlot] = useState<TimeSlotKey>(() => getCurrentTimeSlot());
  const [expandedPillarId, setExpandedPillarId] = useState<string | null>('pillar-wake');

  const activeRoutine = DAILY_ROUTINE_ITEMS[selectedSlot];
  const cardBg = isDark ? activeRoutine.cardBgDark : activeRoutine.cardBgLight;
  const accentColor = isDark ? activeRoutine.accentDark : activeRoutine.accentLight;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.nafsiHeroCard, { backgroundColor: cardBg, borderColor: accentColor }]}>
        <View style={styles.heroTopRow}>
          <View style={[styles.timeBadge, { backgroundColor: colors.surface, borderColor: accentColor }]}>
            <Text style={[styles.timeBadgeText, { color: accentColor }]}>
              {`${activeRoutine.symbol} ${activeRoutine.timeLabel}`}
            </Text>
          </View>
          <Text style={[styles.brandTag, { color: accentColor }]}>قسم «نَفْسِي» اليومي</Text>
        </View>

        <Text style={[styles.heroTitle, { color: accentColor, fontSize: moderateScale(19) }]}>
          {activeRoutine.title}
        </Text>

        <View style={[styles.dhikrBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.dhikrText, { color: colors.textPrimary, fontSize: moderateScale(15) }]}>
            «{activeRoutine.dhikrText}»
          </Text>
        </View>

        <Text style={[styles.routineMeaning, { color: colors.textPrimary }]}>
          {activeRoutine.practicalMeaning}
        </Text>
        <Text style={[styles.routineSource, { color: colors.textSecondary }]}>
          {activeRoutine.sourceAndGrading}
        </Text>
        <Text style={[styles.audioReadyNote, { color: accentColor }]}>
          {`◈ ${activeRoutine.audioHint}`}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.slotChipsRow}
        >
          {TIME_SLOTS_ORDER.map((slotKey) => {
            const slotItem = DAILY_ROUTINE_ITEMS[slotKey];
            const isSelected = slotKey === selectedSlot;
            const slotAccent = isDark ? slotItem.accentDark : slotItem.accentLight;
            return (
              <TouchableOpacity
                key={slotKey}
                style={[
                  styles.slotChip,
                  {
                    backgroundColor: isSelected ? slotAccent : colors.surface,
                    borderColor: isSelected ? slotAccent : colors.border,
                  },
                ]}
                onPress={() => setSelectedSlot(slotKey)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.slotChipText,
                    { color: isSelected ? (isDark ? '#06140E' : '#FFFFFF') : colors.textPrimary },
                  ]}
                >
                  {`${slotItem.symbol} ${slotItem.timeLabel}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
        ✦ ما يغيّر يوم المسلم على الهدي النبوي:
      </Text>
      {PROPHETIC_DAY_PILLARS.map((pillar) => {
        const isOpen = expandedPillarId === pillar.id;
        return (
          <TouchableOpacity
            key={pillar.id}
            style={[
              styles.pillarCard,
              {
                backgroundColor: colors.surface,
                borderColor: isOpen ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setExpandedPillarId(isOpen ? null : pillar.id)}
            activeOpacity={0.82}
          >
            <View style={styles.pillarHeader}>
              <Text style={[styles.pillarToggle, { color: colors.primary }]}>
                {isOpen ? '▲' : '▼'}
              </Text>
              <View style={styles.pillarTitleGroup}>
                <Text style={[styles.pillarTitle, { color: colors.primary }]}>
                  {`${pillar.symbol} ${pillar.title}`}
                </Text>
                <Text style={[styles.pillarCue, { color: colors.textSecondary }]}>
                  {pillar.shortCue}
                </Text>
              </View>
            </View>

            {isOpen && (
              <View style={[styles.pillarBody, { borderTopColor: colors.border }]}>
                <Text style={[styles.pillarHadith, { color: colors.textPrimary }]}>
                  {pillar.hadithText}
                </Text>
                <Text style={[styles.pillarSource, { color: colors.secondary }]}>
                  {pillar.sourceAndGrading}
                </Text>
                <Text style={[styles.pillarStep, { color: colors.textSecondary }]}>
                  {`التطبيق اليومي: ${pillar.dailyStep}`}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 10 }]}>
        ❖ أبواب «نَفْسِي» للسكينة والتزكية:
      </Text>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}
        onPress={() => navigate('Scenes')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.primary }]}>◈</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.primary }]}>واحة السكينة والطمأنينة</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            محطات الهمّ والكرب وحفظ الليل وتدارس القرآن مع الأمثلة اليومية
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}
        onPress={() => navigate('NafsiJourney')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.secondary }]}>❖</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.secondary }]}>رحلة الأيام والأسابيع</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            هدي كل يوم من الأسبوع وأوقات السكينة الكبرى ومسار التحسن
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.accentCalm }]}
        onPress={() => navigate('DailyWird')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.accentCalm }]}>✦</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.accentCalm }]}>الورد اليومي والتسبيح بالأنامل</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            العدّ بالأنامل، وأدعية القرآن الكريم مستقلةً عن أذكار السنة النبوية
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.surfaceCard, borderColor: colors.accentGold }]}
        onPress={() => navigate('Quran')}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionIcon, { color: colors.accentGold }]}>✦</Text>
        <View style={styles.actionTextContainer}>
          <Text style={[styles.actionTitle, { color: colors.accentGold }]}>القرآن الكريم والتدبر</Text>
          <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
            آيات الطمأنينة والفرج مع الشرح الميسر والتفصيلي والمفضلة
          </Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  nafsiHeroCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  timeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  timeBadgeText: { fontSize: 11, fontWeight: '700' },
  brandTag: { fontSize: 12, fontWeight: '700' },
  heroTitle: { fontWeight: '700', textAlign: 'right', marginBottom: 10 },
  dhikrBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  dhikrText: { fontWeight: '700', textAlign: 'center', lineHeight: 25 },
  routineMeaning: { fontSize: 13, textAlign: 'right', lineHeight: 21, marginBottom: 6 },
  routineSource: { fontSize: 12, textAlign: 'right', fontStyle: 'italic', marginBottom: 6 },
  audioReadyNote: { fontSize: 11, fontWeight: '700', textAlign: 'right', marginBottom: 12 },
  slotChipsRow: { flexDirection: 'row-reverse', paddingTop: 2 },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 8,
  },
  slotChipText: { fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', textAlign: 'right', marginBottom: 12 },
  pillarCard: {
    borderRadius: 16,
    borderWidth: 1.2,
    padding: 14,
    marginBottom: 10,
  },
  pillarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pillarToggle: { fontSize: 12, fontWeight: '700', marginRight: 8 },
  pillarTitleGroup: { flex: 1, alignItems: 'flex-end' },
  pillarTitle: { fontSize: 15, fontWeight: '700', textAlign: 'right' },
  pillarCue: { fontSize: 12, textAlign: 'right', marginTop: 2 },
  pillarBody: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  pillarHadith: { fontSize: 13, fontWeight: '600', textAlign: 'right', lineHeight: 22, marginBottom: 6 },
  pillarSource: { fontSize: 12, textAlign: 'right', marginBottom: 6 },
  pillarStep: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
  actionCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.2,
    marginBottom: 10,
  },
  actionIcon: { fontSize: 22, fontWeight: '700', marginLeft: 14 },
  actionTextContainer: { flex: 1, alignItems: 'flex-end' },
  actionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 3, textAlign: 'right' },
  actionSubtitle: { fontSize: 12, textAlign: 'right', lineHeight: 19 },
});
