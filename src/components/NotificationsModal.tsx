import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
  Switch,
  ScrollView,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTheme } from '../theme';
import { NotificationPreferences } from '../storage/serenityStorage';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
  preferences: NotificationPreferences;
  onUpdatePreferences: (next: NotificationPreferences) => void;
  lastThirdFormatted: string;
}

const LEAD_OPTIONS: (0 | 5 | 10 | 15)[] = [0, 5, 10, 15];
const HARVEST_HOURS: number[] = [20, 21, 22];

function formatHourAr(hour24: number): string {
  const h12 = hour24 > 12 ? hour24 - 12 : hour24;
  return `${h12}:00 م`;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  onClose,
  preferences,
  onUpdatePreferences,
  lastThirdFormatted,
}) => {
  const { colors, isDark } = useTheme();

  const updateField = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K]
  ): void => {
    void triggerNafsiSoundAndHaptic('tap', 'morning');
    onUpdatePreferences({
      ...preferences,
      [key]: value,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
        />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <Text style={[styles.closeText, { color: colors.primary }]}>إغلاق</Text>
            </TouchableOpacity>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>الإشعارات والتنبيهات</Text>
              <Svg width="20" height="20" viewBox="0 0 24 24">
                <Path
                  d="M 18 8 A 6 6 0 0 0 6 8 C 6 15 3 17 3 17 L 21 17 C 21 17 18 15 18 8 Z"
                  fill="none"
                  stroke={colors.primary}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Circle cx="12" cy="20" r="1.6" fill={colors.primary} />
              </Svg>
            </View>
          </View>

          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetScrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            <View style={[styles.infoBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <Text style={[styles.infoBannerText, { color: colors.textSecondary }]}>
                تحفظ تفضيلات التنبيهات فورا في جهازك وتظهر مباشرة في بطاقة الوقت والذكر، وتتهيأ مع الإشعارات المحلية للنظام.
              </Text>
            </View>

            <View style={[styles.settingCard, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <View style={styles.switchRow}>
                <Switch
                  value={preferences.prayersEnabled}
                  onValueChange={(val) => updateField('prayersEnabled', val)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
                <View style={styles.labelCol}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>تنبيهات مواقيت الصلوات</Text>
                  <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                    إشعار هادئ للاستعداد قبل دخول وقت الصلاة القادمة
                  </Text>
                </View>
              </View>

              {preferences.prayersEnabled && (
                <View style={styles.chipsRow}>
                  {LEAD_OPTIONS.map((mins) => {
                    const active = preferences.prayerLeadMinutes === mins;
                    return (
                      <TouchableOpacity
                        key={mins}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: active ? colors.primary : colors.surface,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => updateField('prayerLeadMinutes', mins)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                          ]}
                        >
                          {mins === 0 ? 'عند الأذان' : `قبل ${mins} د`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={[styles.settingCard, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <View style={styles.switchRow}>
                <Switch
                  value={preferences.timeLinkedDhikrEnabled}
                  onValueChange={(val) => updateField('timeLinkedDhikrEnabled', val)}
                  trackColor={{ false: colors.border, true: colors.secondary }}
                  thumbColor="#FFFFFF"
                />
                <View style={styles.labelCol}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                    تنبيه الأذكار المرتبطة بالوقت
                  </Text>
                  <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                    تذكير بأذكار الصباح والضحى والمساء والمبيت في أوقاتها
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.settingCard, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <View style={styles.switchRow}>
                <Switch
                  value={preferences.lastThirdEnabled}
                  onValueChange={(val) => updateField('lastThirdEnabled', val)}
                  trackColor={{ false: colors.border, true: colors.sectionAccents.sleep }}
                  thumbColor="#FFFFFF"
                />
                <View style={styles.labelCol}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                    منبه الثلث الأخير من الليل
                  </Text>
                  <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                    {`يبدأ الليلة عند الساعة ${lastThirdFormatted} للمناجاة والوتر`}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.settingCard, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
              <View style={styles.switchRow}>
                <Switch
                  value={preferences.dailyHarvestReminderEnabled}
                  onValueChange={(val) => updateField('dailyHarvestReminderEnabled', val)}
                  trackColor={{ false: colors.border, true: colors.sectionAccents.tahseen }}
                  thumbColor="#FFFFFF"
                />
                <View style={styles.labelCol}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                    تذكير «حصاد اليوم» المسائي
                  </Text>
                  <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                    مراجعة هادئة لأورادك وصلواتك قبل ختام اليوم
                  </Text>
                </View>
              </View>

              {preferences.dailyHarvestReminderEnabled && (
                <View style={styles.chipsRow}>
                  {HARVEST_HOURS.map((hr) => {
                    const active = preferences.harvestReminderHour === hr;
                    return (
                      <TouchableOpacity
                        key={hr}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: active ? colors.sectionAccents.tahseen : colors.surface,
                            borderColor: active ? colors.sectionAccents.tahseen : colors.border,
                          },
                        ]}
                        onPress={() => updateField('harvestReminderHour', hr)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                          ]}
                        >
                          {formatHourAr(hr)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={() => { void triggerNafsiSoundAndHaptic('success', 'journey'); onClose(); }} activeOpacity={0.84}>
            <Text style={[styles.saveBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>تم الحفظ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  sheet: { width: '100%', maxHeight: '85%', borderRadius: 22, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '700' },
  closeText: { fontSize: 13, fontWeight: '700' },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetScrollContent: { paddingBottom: 8 },
  infoBanner: { borderRadius: 12, borderWidth: 1, padding: 10, marginBottom: 12 },
  infoBannerText: { fontSize: 12, textAlign: 'right', lineHeight: 19 },
  settingCard: { borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 10 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  labelCol: { flex: 1, alignItems: 'flex-end' },
  itemTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  itemDesc: { fontSize: 11.5, textAlign: 'right', marginTop: 2, lineHeight: 17 },
  chipsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  optionChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  optionChipText: { fontSize: 11.5, fontWeight: '700' },
  saveBtn: { marginTop: 8, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  saveBtnText: { fontSize: 14, fontWeight: '700' },
});
