import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { getLocalDateKey } from '../storage/serenityStorage';
import { FingerTasbihVisualizer } from '../components/FingerTasbihVisualizer';
import { DuaEntry, QURAN_DUAS, SUNNAH_DUAS } from '../data/wirdData';

type WirdTab = 'tasbih' | 'quran-duas' | 'sunnah-duas';

const DAILY_TASBIH_KEY = '@nafsi/daily_tasbih_v1';

interface StoredTasbihState {
  dateKey: string;
  count: number;
}

export const DailyWirdScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [activeTab, setActiveTab] = useState<WirdTab>('tasbih');
  const [tasbihCount, setTasbihCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadDailyTasbih = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const todayKey = getLocalDateKey();
      const raw = await AsyncStorage.getItem(DAILY_TASBIH_KEY);
      if (!raw) {
        setTasbihCount(0);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<StoredTasbihState>;
      if (parsed.dateKey === todayKey && typeof parsed.count === 'number') {
        setTasbihCount(Math.max(0, Math.min(100, Math.round(parsed.count))));
      } else {
        setTasbihCount(0);
      }
    } catch {
      setTasbihCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDailyTasbih();
  }, [loadDailyTasbih]);

  const persistTasbih = async (nextCount: number): Promise<void> => {
    try {
      const payload: StoredTasbihState = {
        dateKey: getLocalDateKey(),
        count: nextCount,
      };
      await AsyncStorage.setItem(DAILY_TASBIH_KEY, JSON.stringify(payload));
    } catch {
      // استمرار سلس في الذاكرة المؤقتة عند تعذر التخزين
    }
  };

  const handleTasbihTap = (): void => {
    const nextCount = tasbihCount >= 100 ? 0 : tasbihCount + 1;
    setTasbihCount(nextCount);
    void persistTasbih(nextCount);
  };

  const handleTasbihReset = (): void => {
    setTasbihCount(0);
    void persistTasbih(0);
  };

  const renderDuaCard = (dua: DuaEntry, accent: string): React.ReactElement => (
    <View
      key={dua.id}
      style={[
        styles.duaCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRightColor: accent,
        },
      ]}
    >
      <Text style={[styles.duaTitle, { color: accent }]}>{`✦ ${dua.title}`}</Text>
      <View style={[styles.duaTextBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
        <Text style={[styles.duaText, { color: colors.textPrimary, fontSize: moderateScale(15) }]}>
          {dua.duaText}
        </Text>
      </View>
      <Text style={[styles.duaMeaning, { color: colors.textPrimary }]}>{dua.simpleMeaning}</Text>
      <Text style={[styles.duaSource, { color: colors.textSecondary }]}>{dua.sourceAndGrading}</Text>
      <Text style={[styles.duaWhen, { color: accent }]}>{`◈ موضع الدعاء: ${dua.whenToSay}`}</Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          ✦ جارٍ تجهيز الورد اليومي والتسبيح بالأنامل...
        </Text>
      </View>
    );
  }
  const tabs: { key: WirdTab; label: string; color: string }[] = [
    { key: 'tasbih', label: '✦ التسبيح بالأنامل', color: colors.secondary },
    { key: 'quran-duas', label: '❖ أدعية من القرآن الكريم', color: colors.accentCalm },
    { key: 'sunnah-duas', label: '◈ أدعية وأذكار من السنة', color: colors.primary },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.headerTitle, { color: colors.primary, fontSize: moderateScale(19) }]}>
          ✦ الورد اليومي والتسبيح بالأنامل ✦
        </Text>
        <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
          تصنيف دقيق ومفصول بين التسبيح بالأنامل، وأدعية القرآن الكريم، وأدعية وأذكار السنة النبوية الصحيحة.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? tab.color : colors.surfaceCard,
                  borderColor: active ? tab.color : colors.border,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.82}
            >
              <Text
                style={[
                  styles.tabChipText,
                  { color: active ? (isDark ? '#06140E' : '#FFFFFF') : colors.textPrimary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {activeTab === 'tasbih' && (
        <FingerTasbihVisualizer
          totalCount={tasbihCount}
          onTap={handleTasbihTap}
          onReset={handleTasbihReset}
        />
      )}

      {activeTab === 'quran-duas' && (
        <View>
          <Text style={[styles.groupHeading, { color: colors.accentCalm }]}>
            ❖ أدعية من القرآن الكريم (مفصولةً بسورها وآياتها):
          </Text>
          {QURAN_DUAS.map((dua) => renderDuaCard(dua, colors.accentCalm))}
        </View>
      )}

      {activeTab === 'sunnah-duas' && (
        <View>
          <Text style={[styles.groupHeading, { color: colors.primary }]}>
            ◈ أدعية وأذكار من السنة النبوية الصحيحة:
          </Text>
          {SUNNAH_DUAS.map((dua) => renderDuaCard(dua, colors.primary))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  headerCard: { borderRadius: 20, borderWidth: 1.5, padding: 16, alignItems: 'center', marginBottom: 14 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  headerDesc: { fontSize: 12, textAlign: 'center', lineHeight: 20 },
  tabsRow: { flexDirection: 'row-reverse', paddingBottom: 14 },
  tabChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, borderWidth: 1.2, marginLeft: 8 },
  tabChipText: { fontSize: 13, fontWeight: '700' },
  groupHeading: { fontSize: 15, fontWeight: '700', textAlign: 'right', marginBottom: 12 },
  duaCard: {
    borderRadius: 18,
    borderWidth: 1.2,
    borderRightWidth: 4,
    padding: 15,
    marginBottom: 12,
  },
  duaTitle: { fontSize: 15, fontWeight: '700', textAlign: 'right', marginBottom: 8 },
  duaTextBox: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 8 },
  duaText: { fontWeight: '700', textAlign: 'center', lineHeight: 26 },
  duaMeaning: { fontSize: 13, textAlign: 'right', lineHeight: 20, marginBottom: 6 },
  duaSource: { fontSize: 12, textAlign: 'right', fontStyle: 'italic', marginBottom: 4 },
  duaWhen: { fontSize: 12, fontWeight: '600', textAlign: 'right' },
});
