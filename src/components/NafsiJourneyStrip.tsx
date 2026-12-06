import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { JOURNEY_DAYS, VIRTUE_TIMES, DayJourneyData } from '../data/journeyDays';
import { DualKnowledgeCard } from './DualKnowledgeCard';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

interface NafsiJourneyStripProps {
  completedPrayersCount: number;
  dhikrCountToday: number;
  completedSlotsCount: number;
}

const DayGraphicGlyph: React.FC<{
  dayId: number;
  isSpecialSunnah: boolean;
  color: string;
}> = ({ dayId, isSpecialSunnah, color }) => {
  if (dayId === 5) {
    return (
      <Svg width="22" height="22" viewBox="0 0 24 24">
        <Path
          d="M 6 20 L 6 11 Q 12 3 18 11 L 18 20"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <Circle cx="12" cy="13" r="2.2" fill={color} />
      </Svg>
    );
  }
  if (isSpecialSunnah) {
    return (
      <Svg width="22" height="22" viewBox="0 0 24 24">
        <Path d="M 14.5 5 A 7 7 0 1 0 19 16.5 A 5.5 5.5 0 1 1 14.5 5 Z" fill={color} />
        <Polygon
          points="17.5,5 18.5,7.2 20.8,8.2 18.5,9.2 17.5,11.5 16.5,9.2 14.2,8.2 16.5,7.2"
          fill={color}
        />
      </Svg>
    );
  }
  return (
    <Svg width="22" height="22" viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4.5" fill="none" stroke={color} strokeWidth="1.8" />
      <Circle cx="12" cy="4.2" r="1.2" fill={color} />
      <Circle cx="12" cy="19.8" r="1.2" fill={color} />
      <Circle cx="4.2" cy="12" r="1.2" fill={color} />
      <Circle cx="19.8" cy="12" r="1.2" fill={color} />
    </Svg>
  );
};

export const NafsiJourneyStrip: React.FC<NafsiJourneyStripProps> = ({
  completedPrayersCount,
  dhikrCountToday,
  completedSlotsCount,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const todayIndex = new Date().getDay();
  const [selectedDayId, setSelectedDayId] = useState<number>(todayIndex);
  const [modalMode, setModalMode] = useState<'none' | 'day' | 'virtues'>('none');

  const selectedDay: DayJourneyData =
    JOURNEY_DAYS.find((item) => item.dayId === selectedDayId) || JOURNEY_DAYS[0];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.harvestBar, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
        <View style={styles.harvestHeaderRow}>
          <TouchableOpacity
            style={[styles.virtuesLink, { borderColor: colors.sectionAccents.tasbih }]}
            onPress={() => { void triggerNafsiSoundAndHaptic('tap', 'journey'); setModalMode('virtues'); }}
            activeOpacity={0.8}
          >
            <Text style={[styles.virtuesLinkText, { color: colors.sectionAccents.tasbih }]}>
              الأوقات المباركة
            </Text>
          </TouchableOpacity>
          <Text style={[styles.sectionTitle, { color: colors.sectionAccents.nafsi, fontSize: moderateScale(15) }]}>
            حصاد اليوم ووردي
          </Text>
        </View>

        <View style={styles.harvestStatsRow}>
          <View style={[styles.harvestMetric, { backgroundColor: colors.surface }]}>
            <Text style={[styles.metricValue, { color: colors.sectionAccents.tahseen }]}>
              {`${completedPrayersCount} / 5`}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>الصلوات</Text>
          </View>
          <View style={[styles.harvestMetric, { backgroundColor: colors.surface }]}>
            <Text style={[styles.metricValue, { color: colors.sectionAccents.nafsi }]}>
              {dhikrCountToday}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>أذكار اليوم</Text>
          </View>
          <View style={[styles.harvestMetric, { backgroundColor: colors.surface }]}>
            <Text style={[styles.metricValue, { color: colors.sectionAccents.quran }]}>
              {completedSlotsCount}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>أوراد الأوقات</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.daysHeading, { color: colors.textPrimary }]}>هدي الأيام في السنة النبوية</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysScroll}>
        {JOURNEY_DAYS.map((day) => {
          const isSelected = day.dayId === selectedDayId;
          const isToday = day.dayId === todayIndex;
          const dayAccent = day.isSpecialSunnah
            ? colors.sectionAccents.nafsi
            : colors.sectionAccents.quran;
          const glyphColor = isSelected ? (isDark ? '#050914' : '#FFFFFF') : dayAccent;

          return (
            <TouchableOpacity
              key={day.dayId}
              style={[
                styles.dayCard,
                {
                  backgroundColor: isSelected ? dayAccent : colors.surfaceCard,
                  borderColor: isSelected
                    ? dayAccent
                    : isToday
                      ? colors.sectionAccents.tasbih
                      : colors.border,
                },
              ]}
              onPress={() => { void triggerNafsiSoundAndHaptic('tap', 'journey'); setSelectedDayId(day.dayId); }}
              activeOpacity={0.8}
            >
              <DayGraphicGlyph
                dayId={day.dayId}
                isSpecialSunnah={day.isSpecialSunnah}
                color={glyphColor}
              />
              <Text
                style={[
                  styles.dayNameText,
                  { color: isSelected ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                ]}
              >
                {day.dayName}
              </Text>
              <Text
                style={[
                  styles.dayTagText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#050914'
                        : '#FFFFFF'
                      : isToday
                        ? colors.sectionAccents.tasbih
                        : colors.textSecondary,
                  },
                ]}
              >
                {isToday ? 'اليوم' : day.isSpecialSunnah ? 'يوم فاضل' : 'راتب'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={[styles.dayDetailBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
        onPress={() => { void triggerNafsiSoundAndHaptic('tap', 'journey'); setModalMode('day'); }}
        activeOpacity={0.82}
      >
        <Text style={[styles.openDetailText, { color: colors.sectionAccents.quran }]}>
          عرض الدليل والتفصيل
        </Text>
        <View style={styles.daySummaryBox}>
          <Text style={[styles.daySummaryTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {`${selectedDay.dayName}: ${selectedDay.statusTitle}`}
          </Text>
        </View>
      </TouchableOpacity>

      <Modal visible={modalMode !== 'none'} transparent animationType="fade" onRequestClose={() => setModalMode('none')}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            onPress={() => setModalMode('none')}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.background, borderColor: colors.sectionAccents.nafsi }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setModalMode('none')} activeOpacity={0.75}>
                <Text style={[styles.modalClose, { color: colors.sectionAccents.nafsi }]}>إغلاق</Text>
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {modalMode === 'virtues' ? 'الأوقات المباركة الثابتة' : `هدي يوم ${selectedDay.dayName}`}
              </Text>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {modalMode === 'virtues' ? (
                VIRTUE_TIMES.map((item) => (
                  <DualKnowledgeCard key={item.id} item={item} accentColor={colors.sectionAccents.tasbih} />
                ))
              ) : (
                <DualKnowledgeCard item={selectedDay.card} accentColor={colors.sectionAccents.quran} />
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalBottomCloseBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
              onPress={() => setModalMode('none')}
              activeOpacity={0.82}
            >
              <Text style={[styles.modalBottomCloseText, { color: colors.textPrimary }]}>إغلاق النافذة</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { borderRadius: 20, borderWidth: 1, padding: 14 },
  harvestBar: { borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 14 },
  harvestHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontWeight: '700' },
  virtuesLink: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  virtuesLinkText: { fontSize: 11, fontWeight: '700' },
  harvestStatsRow: { flexDirection: 'row-reverse', gap: 8 },
  harvestMetric: { flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  metricValue: { fontSize: 15, fontWeight: '700' },
  metricLabel: { fontSize: 11, marginTop: 2 },
  daysHeading: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 10 },
  daysScroll: { flexDirection: 'row-reverse', paddingBottom: 10 },
  dayCard: { width: 72, paddingVertical: 9, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1.2, marginLeft: 8, alignItems: 'center', gap: 3 },
  dayNameText: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  dayTagText: { fontSize: 10, fontWeight: '600' },
  dayDetailBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  daySummaryBox: { flex: 1, marginLeft: 8 },
  daySummaryTitle: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  openDetailText: { fontSize: 11, fontWeight: '700' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { width: '100%', maxHeight: '85%', borderRadius: 22, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 15, fontWeight: '700' },
  modalClose: { fontSize: 13, fontWeight: '700' },
  modalScroll: { flexGrow: 0, flexShrink: 1 },
  modalScrollContent: { paddingBottom: 12 },
  modalBottomCloseBtn: { marginTop: 10, paddingVertical: 11, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  modalBottomCloseText: { fontSize: 13, fontWeight: '700' },
});
