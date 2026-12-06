import React, { useCallback, useEffect, useState , useRef} from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Modal, Pressable, AppState, AppStateStatus, Platform, BackHandler } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { triggerNafsiSoundAndHaptic } from "../utils/soundEffects";
import { stopActiveAdhanPlayback } from "../utils/soundEffects";
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { ScreenName } from '../navigation/types';
import { useResponsive } from '../utils/responsive';
import {
  CITY_PRESETS,
  DEFAULT_CITY_ID,
  NafsiTimeSnapshot,
  PrayerKey,
  buildNafsiTimeSnapshot,
} from '../utils/nafsiTimeEngine';
import {
  CharacterGender,
  ContinuityInfo,
  DEFAULT_ROUTINE_SETTINGS,
  DailyRoutineSettings,
  DailySerenityRecord,
  UserMoodState,
  createDefaultSerenityRecord,
  getLocalDateKey,
  loadCharacterGender,
  loadContinuityInfo,
  loadDailyRoutineSettings,
  loadSelectedCityId,
  loadTodaySerenity,
  recordNafsiDhikrPulse,
  saveCharacterGender,
  saveSelectedCityId,
  saveUserMoodToday,
  togglePrayerCompletionToday,
} from '../storage/serenityStorage';
import { DhikrPresetId, getStageDhikrPreset } from '../data/stageDhikrPresets';
import { NafsiLiveStage } from '../components/NafsiLiveStage';
import { NafsiJourneyStrip } from '../components/NafsiJourneyStrip';
import { evaluateDueAdhanAndAlerts, syncAdhanAndAlertState, syncLocalSystemNotifications, dismissActiveAdhanBanner, startVolumeDownAdhanWatcher } from "../services/adhanNotificationService";
import { scaleFont, scaleSize } from "../utils/responsiveScale";

interface HomeScreenProps {
  onOpenNotifications?: () => void;
}

interface MoodOption {
  key: UserMoodState;
  label: string;
  accentKey: 'sleep' | 'duas' | 'tasbih' | 'nafsi';
}

const PRESET_COUNTS_KEY = '@nafsi/stage_preset_counts_v1';

const DEFAULT_PRESET_COUNTS: Record<DhikrPresetId, number> = {
  'time-wird': 0,
  'tasbih-bihamdih': 0,
  istighfar: 0,
  hawqalah: 0,
  salawat: 0,
  'dua-jame': 0,
};

const QUICK_SEARCH_ROUTES: Array<{ screen: ScreenName; title: string; subtitle: string; keywords: string }> = [
  { screen: 'DailyWird', title: 'التسبيح والاستغفار', subtitle: 'عداد الأذكار والورد اليومي', keywords: 'تسبيح استغفار ورد ذكر عداد' },
  { screen: 'Prophets', title: 'أدعية من القرآن والأنبياء', subtitle: 'أدعية قرآنية وأحوال الأنبياء', keywords: 'دعاء ادعية قران انبياء' },
  { screen: 'Sunan', title: 'السنن المهجورة', subtitle: 'سنن يومية منسية ومباركة', keywords: 'سنن مهجورة سنة نبوية' },
  { screen: 'Modesty', title: 'الستر وغض البصر والحياء', subtitle: 'حفظ الجوارح والسكينة الأخلاقية', keywords: 'ستر غض بصر حياء عفة' },
  { screen: 'Tahseen', title: 'التحصين والرقية الشرعية', subtitle: 'أذكار التحصين والرقية', keywords: 'تحصين رقية شرعية اذكار' },
  { screen: 'Sleep', title: 'النوم والرؤيا والأحلام', subtitle: 'أذكار النوم وآداب الرؤيا', keywords: 'نوم رؤيا احلام منام' },
  { screen: 'Arena', title: 'مجالس المسابقات والألغاز', subtitle: 'تحديات ومجالس معرفية', keywords: 'مسابقات الغاز مجالس اونلاين تحدي' },
{ screen: 'Favorites', title: 'المفضلة والمحفوظات', subtitle: 'العناصر المحفوظة للرجوع السريع', keywords: 'مفضلة محفوظات حفظ' },
  { screen: 'Community', title: 'مجلس الفوائد والدعم', subtitle: 'المجتمع والتواصل مع الإدارة', keywords: 'مجلس فوائد دعم تواصل مجتمع' },
  { screen: 'Settings', title: 'الإعدادات والتوثيق', subtitle: 'المواقيت والسمات والإشعارات', keywords: 'اعدادات توثيق مواقيت سمة اشعارات' },
];

const MOOD_OPTIONS: MoodOption[] = [
  { key: 'resting', label: 'سكون ونوم', accentKey: 'sleep' },
  { key: 'heavy', label: 'سير ومجاهدة', accentKey: 'duas' },
  { key: 'steady', label: 'جلوس للذكر', accentKey: 'tasbih' },
  { key: 'serene', label: 'دعاء وخشوع', accentKey: 'nafsi' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenNotifications }) => {
  const { colors, isDark } = useTheme();
  const { navigate } = useNavigation();
  const [quickSearchQuery, setQuickSearchQuery] = useState<string>('');
  const { moderateScale } = useResponsive();

  const [cityId, setCityId] = useState<string>(DEFAULT_CITY_ID);
  const [characterGender, setCharacterGender] = useState<CharacterGender>('boy');
  const [autoTimeSync, setAutoTimeSync] = useState<boolean>(true);
  const [routineSettings, setRoutineSettings] = useState<DailyRoutineSettings>(DEFAULT_ROUTINE_SETTINGS);
  const [continuity, setContinuity] = useState<ContinuityInfo>({
    lastActiveDateKey: '',
    consecutiveDays: 0,
    status: 'new',
  });
  const [snapshot, setSnapshot] = useState<NafsiTimeSnapshot>(() =>
    buildNafsiTimeSnapshot(new Date(), DEFAULT_CITY_ID, DEFAULT_ROUTINE_SETTINGS)
  );
  const [record, setRecord] = useState<DailySerenityRecord>(() => createDefaultSerenityRecord());
  const [selectedPresetId, setSelectedPresetId] = useState<DhikrPresetId>('time-wird');
  const [presetCounts, setPresetCounts] = useState<Record<DhikrPresetId, number>>(DEFAULT_PRESET_COUNTS);
  const [manualMoodOverride, setManualMoodOverride] = useState<UserMoodState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isCityModalOpen, setIsCityModalOpen] = useState<boolean>(false);
  const [isFridayModalOpen, setIsFridayModalOpen] = useState<boolean>(false);
  const lastTriggeredPrayerRef = useRef<string | null>(null);

  const hydrateState = useCallback(async (): Promise<void> => {
    setStorageError(null);
    try {
      const todayKey = getLocalDateKey();
      const [loadedCity, loadedRecord, loadedGender, loadedRoutine, loadedContinuity, rawCounts] =
        await Promise.all([
          loadSelectedCityId(),
          loadTodaySerenity(),
          loadCharacterGender(),
          loadDailyRoutineSettings(),
          loadContinuityInfo(),
          AsyncStorage.getItem(PRESET_COUNTS_KEY),
        ]);
      setCityId(loadedCity);
      setRecord(loadedRecord);
      setCharacterGender(loadedGender);
      setAutoTimeSync(loadedRoutine.autoTimeSync);
      setRoutineSettings(loadedRoutine);
      setContinuity(loadedContinuity);
      setSnapshot(buildNafsiTimeSnapshot(new Date(), loadedCity, loadedRoutine));

      if (rawCounts) {
        const parsed = JSON.parse(rawCounts) as { dateKey?: string; counts?: Partial<Record<DhikrPresetId, number>> };
        if (parsed.dateKey === todayKey && parsed.counts) {
          setPresetCounts({ ...DEFAULT_PRESET_COUNTS, ...parsed.counts });
        }
      }
    } catch {
      setStorageError('تعذر قراءة السجل المحلي؛ تستمر الشاشة بالعمل بصورة طبيعية.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrateState();
  }, [hydrateState]);

  useEffect(() => {
    setSnapshot(buildNafsiTimeSnapshot(new Date(), cityId, routineSettings));
    const timerId = setInterval(() => {
      setSnapshot(buildNafsiTimeSnapshot(new Date(), cityId, routineSettings));
    }, 1000);
    return () => clearInterval(timerId);
  }, [cityId, routineSettings]);

  useEffect(() => {
    void syncAdhanAndAlertState();
  }, []);

  useEffect(() => {
    void evaluateDueAdhanAndAlerts(snapshot.prayers, snapshot.nowTimestamp);
  }, [snapshot.nowTimestamp, snapshot.prayers]);

  useEffect(() => {
    void syncLocalSystemNotifications(snapshot.prayers, Date.now());
  }, [snapshot.prayers]);

  useEffect(() => {
    const stopWatcher = startVolumeDownAdhanWatcher(() => {
      void dismissActiveAdhanBanner();
    });
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      stopActiveAdhanPlayback();
      void dismissActiveAdhanBanner();
      return false;
    });
    return () => {
      stopWatcher();
      sub.remove();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void hydrateState();
      }
    });
    return () => subscription.remove();
  }, [hydrateState]);

  const persistPresetCounts = (nextCounts: Record<DhikrPresetId, number>): void => {
    const payload = { dateKey: getLocalDateKey(), counts: nextCounts };
    void AsyncStorage.setItem(PRESET_COUNTS_KEY, JSON.stringify(payload)).catch(() => undefined);
  };

  const handleSelectCity = async (nextCityId: string): Promise<void> => {
    setCityId(nextCityId);
    setSnapshot(buildNafsiTimeSnapshot(new Date(), nextCityId, routineSettings));
    setIsCityModalOpen(false);
    await saveSelectedCityId(nextCityId);
  };

  const handleToggleGender = async (nextGender: CharacterGender): Promise<void> => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    setCharacterGender(nextGender);
    await saveCharacterGender(nextGender);
  };

  const handleTogglePrayer = async (prayerKey: PrayerKey): Promise<void> => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    try {
      const [updated, nextContinuity] = await Promise.all([
        togglePrayerCompletionToday(prayerKey),
        loadContinuityInfo(),
      ]);
      setRecord(updated);
      setContinuity(nextContinuity);
    } catch {
      setStorageError('تعذر حفظ حالة الصلاة.');
    }
  };

  const handleSelectPreset = (presetId: DhikrPresetId): void => {
    setSelectedPresetId(presetId);
    const preset = getStageDhikrPreset(presetId);
    setManualMoodOverride(presetId === 'time-wird' ? null : preset.suggestedMood);
  };

  const handleResetPresetCount = (presetId: DhikrPresetId): void => {
    const updated = { ...presetCounts, [presetId]: 0 };
    setPresetCounts(updated);
    persistPresetCounts(updated);
  };

  const handleChangeMood = async (mood: UserMoodState): Promise<void> => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    setManualMoodOverride(mood);
    setRecord((prev) => ({ ...prev, userMood: mood }));
    try {
      const updated = await saveUserMoodToday(mood);
      setRecord(updated);
    } catch {
      setStorageError('تعذر حفظ حالة النفس الحالية.');
    }
  };

  const handleTapDhikr = async (): Promise<void> => {
    const vp = String(snapshot?.visualPeriod || "");
    const tone = snapshot?.isSleepWindow || /night|isha|sleep|last/i.test(vp)
      ? "night"
      : snapshot?.isWakeWindow || /fajr|morning|sunrise|duha/i.test(vp)
        ? "morning"
        : "tasbih";
    void triggerNafsiSoundAndHaptic("tap", tone);
    const nextCounts = {
      ...presetCounts,
      [selectedPresetId]: (presetCounts[selectedPresetId] ?? 0) + 1,
    };
    setPresetCounts(nextCounts);
    persistPresetCounts(nextCounts);
    try {
      const [updated, nextContinuity] = await Promise.all([
        recordNafsiDhikrPulse(4),
        loadContinuityInfo(),
      ]);
      setRecord(updated);
      setContinuity(nextContinuity);
    } catch {
      setStorageError('تعذر حفظ الذكر.');
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          جار تهيئة اللوحة الحيّة لمواقيت اليوم...
        </Text>
      </View>
    );
  }

  const activeMood: UserMoodState =
    manualMoodOverride ?? (routineSettings.autoTimeSync ? snapshot.suggestedMood : record.userMood);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(14) }]}
      showsVerticalScrollIndicator={false}
    >
      {storageError && (
        <View style={[styles.errorBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.accentGold }]}>
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>{storageError}</Text>
          <TouchableOpacity onPress={() => void hydrateState()} activeOpacity={0.75}>
            <Text style={[styles.retryText, { color: colors.primary }]}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* المشهد الموحد الممتد */}
      <View style={[styles.quickSearchCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          value={quickSearchQuery}
          onChangeText={setQuickSearchQuery}
          placeholder="ابحث سريعاً عن قسم أو خدمة في نفسي..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.quickSearchInput, { color: colors.textPrimary, backgroundColor: colors.surfaceCard, borderColor: colors.border, fontSize: moderateScale(14) }]}
          textAlign="right"
        />
        {quickSearchQuery.trim().length > 0 && (
          <View style={styles.quickSearchResults}>
            {QUICK_SEARCH_ROUTES.filter((item) => {
              const q = quickSearchQuery.trim().toLowerCase();
              return item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q);
            }).map((route) => (
              <TouchableOpacity
                key={route.screen}
                style={[styles.quickSearchItem, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
                onPress={() => {
                  setQuickSearchQuery('');
                  navigate(route.screen);
                }}
                activeOpacity={0.82}
              >
                <Text style={[styles.quickSearchTitle, { color: colors.primary, fontSize: moderateScale(14) }]}>{route.title}</Text>
                <Text style={[styles.quickSearchSub, { color: colors.textSecondary, fontSize: moderateScale(12) }]}>{route.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <NafsiLiveStage
        snapshot={snapshot}
        completedPrayers={record.completedPrayers}
        dhikrCountToday={record.dhikrCountToday}
        continuity={continuity}
        activeMood={activeMood}
        characterGender={characterGender}
        selectedPresetId={selectedPresetId}
        presetCounts={presetCounts}
        onSelectPreset={handleSelectPreset}
        onResetPresetCount={handleResetPresetCount}
        onToggleGender={(g) => void handleToggleGender(g)}
        onTogglePrayer={(p) => void handleTogglePrayer(p)}
        onOpenCityModal={() => setIsCityModalOpen(true)}
        onOpenNotifications={onOpenNotifications}
        onTapDhikr={() => void handleTapDhikr()}
      />

      {/* مبدل الهيئة والحال */}
      <View style={styles.moodRow}>
        {MOOD_OPTIONS.map((option) => {
          const isActive = activeMood === option.key;
          const chipAccent = colors.sectionAccents[option.accentKey];
          return (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.moodChip,
                {
                  backgroundColor: isActive ? chipAccent : colors.surface,
                  borderColor: isActive ? chipAccent : colors.border,
                },
              ]}
              onPress={() => void handleChangeMood(option.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.moodChipText,
                  { color: isActive ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* شريط مختصر: كم باقي على رمضان + هدي الجمعة إن كان جمعة */}
      <View style={[styles.summaryStrip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {snapshot.isFriday && (
          <TouchableOpacity
            style={[styles.fridayPillBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}
            onPress={() => setIsFridayModalOpen(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.fridayPillText, { color: colors.primary }]}>هدي الجمعة</Text>
          </TouchableOpacity>
        )}
        <View style={styles.ramadanCompact}>
          <View style={styles.ramadanTitleRow}>
            <Text style={[styles.ramadanTitle, { color: colors.textPrimary }]}>
              {snapshot.ramadanCountdown.isRamadanNow
                ? `رمضان ${snapshot.ramadanCountdown.targetHijriYear} هـ • اليوم ${snapshot.ramadanCountdown.ramadanDayNumber}`
                : `باقي على رمضان ${snapshot.ramadanCountdown.targetHijriYear} هـ: ${snapshot.ramadanCountdown.daysRemaining} يوما`}
            </Text>
            <Svg width="15" height="15" viewBox="0 0 24 24">
              <Path d="M 14.5 4 A 7.5 7.5 0 1 0 20 16.5 A 6 6 0 1 1 14.5 4 Z" fill={colors.primary} />
            </Svg>
          </View>
          <Text style={[styles.ramadanNote, { color: colors.textSecondary }]}>
            {`${snapshot.dhikrAlert.nextWindowTitle}: بعد ${snapshot.dhikrAlert.remainingToNextFormatted}`}
          </Text>
        </View>
      </View>

      {/* حصاد اليوم والأيام الرسومية */}
      <NafsiJourneyStrip
        completedPrayersCount={record.completedPrayers.length}
        dhikrCountToday={record.dhikrCountToday}
        completedSlotsCount={record.completedDhikrSlots.length}
      />

      {/* نافذة اختيار المدينة */}
      <Modal visible={isCityModalOpen} transparent animationType="fade" onRequestClose={() => setIsCityModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={() => setIsCityModalOpen(false)} />
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.sectionAccents.quran }]}>
            <Text style={[styles.modalTitle, { color: colors.sectionAccents.quran }]}>اختر المدينة لحساب المواقيت</Text>
            <ScrollView style={styles.cityList} showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>
              {CITY_PRESETS.map((city) => {
                const selected = city.id === cityId;
                return (
                  <TouchableOpacity
                    key={city.id}
                    style={[
                      styles.cityOption,
                      {
                        backgroundColor: selected ? colors.sectionAccents.quran : colors.surfaceCard,
                        borderColor: selected ? colors.sectionAccents.quran : colors.border,
                      },
                    ]}
                    onPress={() => void handleSelectCity(city.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.cityOptionText, { color: selected ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                      {selected ? `${city.nameAr} ✓` : city.nameAr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* نافذة هدي يوم الجمعة الثابت */}
      <Modal visible={isFridayModalOpen} transparent animationType="fade" onRequestClose={() => setIsFridayModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={() => setIsFridayModalOpen(false)} />
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
            <Text style={[styles.modalTitle, { color: colors.primary }]}>هدي يوم الجمعة الثابت في السنة</Text>
            <ScrollView style={styles.cityList} showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>
              <Text style={[styles.fridayBody, { color: colors.textPrimary }]}>
                {snapshot.dhikrAlert.fridaySunnahText || 'الغسل، والتبكير، وقراءة سورة الكهف، والإكثار من الصلاة على النبي ﷺ، وتحرّي ساعة الإجابة.'}
              </Text>
              <Text style={[styles.fridaySourceText, { color: colors.secondary }]}>
                {snapshot.dhikrAlert.fridaySourceText || 'صحيح البخاري (881، 935)، صحيح مسلم (852)، سنن أبي داود (1047).'}
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={[styles.closeFridayBtn, { backgroundColor: colors.primary }]}
              onPress={() => setIsFridayModalOpen(false)}
              activeOpacity={0.85}
            >
              <Text style={[styles.closeFridayText, { color: isDark ? '#050914' : '#FFFFFF' }]}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  quickSearchCard: { borderRadius: 16, borderWidth: 1, padding: 10, marginBottom: 12 },
  quickSearchInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(10), fontWeight: '600' },
  quickSearchResults: { marginTop: 8, gap: 6 },
  quickSearchItem: { borderRadius: 12, borderWidth: 1, paddingVertical: scaleSize(9), paddingHorizontal: scaleSize(12), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quickSearchTitle: { fontWeight: '700' },
  quickSearchSub: { fontWeight: '500' },
  container: { flex: 1 },
  content: { paddingBottom: 32, gap: 11 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: scaleFont(14), fontWeight: '600', textAlign: 'center' },
  errorBanner: { borderRadius: 14, borderWidth: 1, padding: 10, alignItems: 'center' },
  errorText: { fontSize: scaleFont(12), textAlign: 'center', marginBottom: 4 },
  retryText: { fontSize: scaleFont(12), fontWeight: '700' },
  moodRow: { flexDirection: 'row-reverse', gap: 6 },
  moodChip: { flex: 1, paddingVertical: scaleSize(8), paddingHorizontal: scaleSize(4), borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  moodChipText: { fontSize: scaleFont(10.5), fontWeight: '700', textAlign: 'center' },
  summaryStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, borderWidth: 1, padding: 11, gap: 10 },
  ramadanCompact: { flex: 1, alignItems: 'flex-end' },
  ramadanTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ramadanTitle: { fontSize: scaleFont(12.5), fontWeight: '700', textAlign: 'right' },
  ramadanNote: { fontSize: scaleFont(11), textAlign: 'right', marginTop: 2 },
  fridayPillBtn: { paddingHorizontal: scaleSize(11), paddingVertical: scaleSize(7), borderRadius: 11, borderWidth: 1 },
  fridayPillText: { fontSize: scaleFont(11.5), fontWeight: '700' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxHeight: '78%', borderRadius: 20, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  modalTitle: { fontSize: scaleFont(16), fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  cityList: { maxHeight: 330 },
  cityOption: { paddingVertical: scaleSize(11), paddingHorizontal: scaleSize(14), borderRadius: 12, borderWidth: 1, marginBottom: 8, alignItems: 'center' },
  cityOptionText: { fontSize: scaleFont(14), fontWeight: '700' },
  fridayBody: { fontSize: scaleFont(14), textAlign: 'right', lineHeight: 23, marginBottom: 10 },
  fridaySourceText: { fontSize: scaleFont(12), textAlign: 'right', lineHeight: 20 },
  closeFridayBtn: { marginTop: 12, paddingVertical: scaleSize(11), borderRadius: 12, alignItems: 'center' },
  closeFridayText: { fontSize: scaleFont(13), fontWeight: '700' },
});
