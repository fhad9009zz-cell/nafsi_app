import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme';
import { JOURNEY_DAYS, VIRTUE_TIMES, DayJourneyData } from '../data/journeyDays';
import { DualKnowledgeCard } from '../components/DualKnowledgeCard';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

export const NafsiJourneyScreen: React.FC = () => {
  const { colors } = useTheme();
  const currentDayIndex = new Date().getDay(); // 0: الأحد .. 6: السبت
  const [selectedDayId, setSelectedDayId] = useState<number>(currentDayIndex);

  const selectedDayData: DayJourneyData =
    JOURNEY_DAYS.find((d) => d.dayId === selectedDayId) || JOURNEY_DAYS[0];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* 1. مؤشر نَفْسِي الرمزي المجرد */}
      <View style={[styles.soulIndicatorCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <View style={[styles.haloCircle, { borderColor: colors.primary, backgroundColor: colors.surfaceCard }]}>
          <View style={[styles.innerGlow, { backgroundColor: colors.primary }]} />
          <Text style={[styles.symbolIcon, { color: colors.primary }]}>✦</Text>
        </View>
        <Text style={[styles.soulTitle, { color: colors.primary }]}>ميزان «نَفْسِي» • مؤشر الطمأنينة</Text>
        <Text style={[styles.soulDesc, { color: colors.textSecondary }]}>
          نور القلب يتسع كلما لزمت الذكر وصيام السنة وساعة السحر؛ وكل يومٍ له حظه من الهدي النبوي والطمأنينة.
        </Text>
      </View>

      {/* 2. شريط تقويم الأيام التفاعلي */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>اختر اليوم لعرض هديه الشرعي:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysScroll}>
        {JOURNEY_DAYS.map((day) => {
          const isSelected = day.dayId === selectedDayId;
          const isToday = day.dayId === currentDayIndex;
          return (
            <TouchableOpacity
              key={day.dayId}
              style={[
                styles.dayChip,
                { backgroundColor: isSelected ? colors.primary : colors.surfaceCard, borderColor: colors.border },
                isToday && !isSelected && { borderColor: colors.secondary, borderWidth: 1.5 },
              ]}
              onPress={() => setSelectedDayId(day.dayId)}
              activeOpacity={0.7}
            >
              <Text style={[styles.dayChipText, { color: isSelected ? colors.background : colors.textPrimary }]}>
                {day.dayName}
              </Text>
              {isToday && (
                <Text style={[styles.todayTag, { color: isSelected ? colors.background : colors.secondary }]}>اليوم</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 3. بطاقة اليوم المعروضة بنظام العرض المزدوج */}
      <View style={styles.cardWrapper}>
        <DualKnowledgeCard item={selectedDayData.card} />
      </View>

      {/* 4. الأوقات المباركة الثابتة يومياً وشهرياً */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>أوقات السكينة الكبرى الثابتة قطعياً:</Text>
      {VIRTUE_TIMES.map((timeItem) => (
        <DualKnowledgeCard key={timeItem.id} item={timeItem} />
      ))}

      {/* 5. مسار الأسابيع للتحسن التدريجي */}
      <View style={[styles.pathwayCard, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
        <Text style={[styles.pathwayTitle, { color: colors.secondary }]}>❖ مسار التحسن النفسي التدريجي (أسبوعاً بأسبوع)</Text>
        <View style={styles.weekItem}>
          <Text style={[styles.weekLabel, { color: colors.primary }]}>الأسبوع الأول (تفريغ الحمل):</Text>
          <Text style={[styles.weekText, { color: colors.textPrimary }]}>ضبط صلاة الفجر وأذكار الصباح والمساء للتخلص من وطأة القلق اليومي.</Text>
        </View>
        <View style={styles.weekItem}>
          <Text style={[styles.weekLabel, { color: colors.primary }]}>الأسبوع الثاني (بناء الثبات):</Text>
          <Text style={[styles.weekText, { color: colors.textPrimary }]}>إحياء سنة صيام الاثنين والخميس واستشعار عرض العمل على الله.</Text>
        </View>
        <View style={styles.weekItem}>
          <Text style={[styles.weekLabel, { color: colors.primary }]}>الأسبوع الثالث (استقرار السكينة):</Text>
          <Text style={[styles.weekText, { color: colors.textPrimary }]}>القيام في ثلث الليل الأخير ولو بعشر دقائق وبث الرجاء، وحينها تسكن النفس سكوناً عظيماً.</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  soulIndicatorCard: { padding: 20, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', marginBottom: 24 },
  haloCircle: { width: 70, height: 70, borderRadius: 35, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  innerGlow: { width: 44, height: 44, borderRadius: 22, opacity: 0.25, position: 'absolute' },
  symbolIcon: { fontSize: 26, fontWeight: '700' },
  soulTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  soulDesc: { fontSize: 13, textAlign: 'center', lineHeight: 21 },
  sectionTitle: { fontSize: 17, fontWeight: '700', textAlign: 'right', marginBottom: 12, marginTop: 4 },
  daysScroll: { flexDirection: 'row-reverse', paddingBottom: 16 },
  dayChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, borderWidth: 1, marginLeft: 8, alignItems: 'center' },
  dayChipText: { fontSize: 14, fontWeight: '700' },
  todayTag: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  cardWrapper: { marginBottom: 12 },
  pathwayCard: { padding: 20, borderRadius: 20, borderWidth: 1, marginTop: 12, marginBottom: 20 },
  pathwayTitle: { fontSize: 16, fontWeight: '700', textAlign: 'right', marginBottom: 14 },
  weekItem: { marginBottom: 12 },
  weekLabel: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  weekText: { fontSize: 13, textAlign: 'right', lineHeight: 20 },
});
