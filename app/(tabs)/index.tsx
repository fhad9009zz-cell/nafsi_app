import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  Clock,
  Compass,
  Flame,
  MapPin,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import {
  CITY_PRESETS,
  type NafsiTimeSnapshot,
  buildNafsiTimeSnapshot,
} from '../../src/utils/nafsiTimeEngine';
import {
  PROPHETIC_LIVE_WINDOWS,
  SHARIA_SOUL_STATES,
} from '../../src/data/propheticLiveSchedule';
import { useAppStore } from '../../src/store/useAppStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { playNafsiInteraction } from '../../src/services/soundEngine';
import {
  dismissActiveAdhanBanner,
  evaluateDueAdhanAndAlerts,
  startVolumeDownAdhanWatcher,
  stopAdhanAndDismissBanner,
  syncLocalSystemNotifications,
} from '../../src/services/adhanNotificationService';
import { VoidEmergencyModal } from '../../src/components/nafsi/VoidEmergencyModal';
import { NiyyahMuhasabahModal } from '../../src/components/nafsi/NiyyahMuhasabahModal';
import { SequentialJourneyCard } from '../../src/components/nafsi/SequentialJourneyCard';
import { NafsiAnimeCharacter } from '../../src/components/visuals/NafsiAnimeCharacter';
import { FingerTasbihAnimeStage } from '../../src/components/visuals/FingerTasbihAnimeStage';
import { TahseenShieldScene } from '../../src/components/visuals/TahseenShieldScene';
import { DuaKhushuScene } from '../../src/components/visuals/DuaKhushuScene';
import { SleepRightSideScene } from '../../src/components/visuals/SleepRightSideScene';

type StageTabKey = 'character' | 'tasbih' | 'tahseen' | 'dua' | 'sleep';

export default function NafsiHomeTab(): React.JSX.Element {
  const { colors, isDark } = useTheme();

  const displayName = useAuthStore((s) => s.displayName);
  const cityId = useAppStore((s) => s.cityId);
  const nafsiState = useAppStore((s) => s.nafsiState);
  const characterGender = useAppStore((s) => s.characterGender);
  const isMuted = useAppStore((s) => s.isMuted);
  const todayDhikrCount = useAppStore((s) => s.todayDhikrCount);
  const completedPrayers = useAppStore((s) => s.completedPrayers);
  const completedJourneySteps = useAppStore((s) => s.completedJourneySteps);
  const emergencyCompletedCount = useAppStore((s) => s.emergencyCompletedCount);

  const setCityId = useAppStore((s) => s.setCityId);
  const setNafsiState = useAppStore((s) => s.setNafsiState);
  const setCharacterGender = useAppStore((s) => s.setCharacterGender);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const incrementTodayDhikr = useAppStore((s) => s.incrementTodayDhikr);
  const togglePrayer = useAppStore((s) => s.togglePrayer);
  const completeJourneyStep = useAppStore((s) => s.completeJourneyStep);
  const resetJourneyStepsToday = useAppStore((s) => s.resetJourneyStepsToday);
  const recordEmergencyCompleted = useAppStore((s) => s.recordEmergencyCompleted);

  const [snapshot, setSnapshot] = useState<NafsiTimeSnapshot>(() =>
    buildNafsiTimeSnapshot(new Date(), cityId)
  );
  const [stageTab, setStageTab] = useState<StageTabKey>('character');
  const [fingerPreviewCount, setFingerPreviewCount] = useState<number>(0);
  const [tahseenCount, setTahseenCount] = useState<number>(0);
  const [duaCount, setDuaCount] = useState<number>(0);
  const [sleepCount, setSleepCount] = useState<number>(0);

  const [isCityModalOpen, setIsCityModalOpen] = useState<boolean>(false);
  const [isVoidModalOpen, setIsVoidModalOpen] = useState<boolean>(false);
  const [isMuhasabahOpen, setIsMuhasabahOpen] = useState<boolean>(false);

  useEffect(() => {
    setSnapshot(buildNafsiTimeSnapshot(new Date(), cityId));
    const timer = setInterval(() => {
      setSnapshot(buildNafsiTimeSnapshot(new Date(), cityId));
    }, 1000);
    return () => clearInterval(timer);
  }, [cityId]);

  const scheduleDayKey = snapshot.hijriInfo.formattedAr;
  useEffect(() => {
    void syncLocalSystemNotifications(snapshot.prayers, Date.now());
  }, [cityId, isMuted, scheduleDayKey]);

  const quarterMinuteTick = Math.floor(snapshot.nowTimestamp / 15000);
  useEffect(() => {
    void evaluateDueAdhanAndAlerts(snapshot.prayers, snapshot.nowTimestamp);
  }, [quarterMinuteTick]);

  useEffect(() => {
    const stopWatcher = startVolumeDownAdhanWatcher(() => {
      void dismissActiveAdhanBanner();
    });
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      stopAdhanAndDismissBanner();
      return false;
    });
    return () => {
      stopWatcher();
      backSub.remove();
    };
  }, []);

  const activeSoulMeta =
    SHARIA_SOUL_STATES.find((s) => s.key === nafsiState) ?? SHARIA_SOUL_STATES[1];
  const liveWindow = PROPHETIC_LIVE_WINDOWS[snapshot.visualPeriod];
  const activeBtnText = isDark ? '#050914' : '#FFFFFF';

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {/* الشريط العلوي */}
        <View className="flex-row-reverse items-center justify-between">
          <View className="items-end flex-1">
            <Text style={{ color: colors.primary }} className="text-2xl font-bold">
              نَفْسِي
            </Text>
            <Text style={{ color: colors.textSecondary }} className="text-xs">
              {`مرحباً ${displayName} • ${snapshot.arabicWeekday} ${snapshot.hijriInfo.formattedAr}`}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => {
                void playNafsiInteraction('modalOpen');
                setIsCityModalOpen(true);
              }}
              activeOpacity={0.8}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center gap-1 px-3 py-2 rounded-2xl"
            >
              <MapPin size={14} color={colors.secondary} />
              <Text style={{ color: colors.textPrimary }} className="text-xs font-bold">
                {snapshot.city.nameAr}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={toggleMute}
              activeOpacity={0.8}
              style={{
                backgroundColor: colors.surface,
                borderColor: isMuted ? '#EF4444' : colors.border,
                borderWidth: 1,
              }}
              className="w-10 h-10 rounded-2xl items-center justify-center"
            >
              {isMuted ? (
                <VolumeX size={18} color="#EF4444" />
              ) : (
                <Volume2 size={18} color={colors.primary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* شارات الأيام الفاضلة */}
        {snapshot.hijriInfo.virtuousBadges.length > 0 && (
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {snapshot.hijriInfo.virtuousBadges.map((badge) => (
              <View
                key={badge}
                style={{
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.primary,
                  borderWidth: 1,
                }}
                className="flex-row-reverse items-center gap-1 px-3 py-1 rounded-full"
              >
                <Sparkles size={12} color={colors.primary} />
                <Text style={{ color: colors.primary }} className="text-[11px] font-bold">
                  {badge}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* محدد المشهد التفاعلي + تبديل ولد / بنت */}
        <View className="flex-row-reverse items-center justify-between gap-2">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}>
            {(
              [
                { key: 'character', label: 'الشخصية الحية' },
                { key: 'tasbih', label: 'التسبيح بالأنامل' },
                { key: 'tahseen', label: 'درع التحصين' },
                { key: 'dua', label: 'الدعاء والخشوع' },
                { key: 'sleep', label: 'سكون النوم' },
              ] as const
            ).map((item) => {
              const active = stageTab === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setStageTab(item.key);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                  }}
                  className="px-3 py-1.5 rounded-full"
                >
                  <Text
                    style={{ color: active ? activeBtnText : colors.textPrimary }}
                    className="text-[11px] font-bold"
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="flex-row-reverse rounded-full p-0.5 gap-0.5"
          >
            {(['boy', 'girl'] as const).map((g) => {
              const active = characterGender === g;
              return (
                <TouchableOpacity
                  key={g}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setCharacterGender(g);
                  }}
                  activeOpacity={0.8}
                  style={{
                    backgroundColor: active ? colors.secondary : 'transparent',
                  }}
                  className="px-2.5 py-1 rounded-full"
                >
                  <Text
                    style={{ color: active ? activeBtnText : colors.textSecondary }}
                    className="text-[10.5px] font-bold"
                  >
                    {g === 'boy' ? 'ولد' : 'بنت'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ساحة العرض البصرية الشرعية بدون ملامح وبدون سبحة */}
        {stageTab === 'character' && (
          <NafsiAnimeCharacter
            gender={characterGender}
            nafsiState={nafsiState}
            visualPeriod={snapshot.visualPeriod}
            isLastThirdNow={snapshot.isLastThirdNow}
            isSleepWindow={snapshot.isSleepWindow}
            isFriday={snapshot.isFriday}
            isWhiteDays={snapshot.hijriInfo.isWhiteDays}
            isMondayOrThursday={snapshot.hijriInfo.isMondayOrThursday}
            isDark={isDark}
            todayDhikrCount={todayDhikrCount}
            onTapDhikr={() => incrementTodayDhikr(1)}
          />
        )}

        {stageTab === 'tasbih' && (
          <FingerTasbihAnimeStage
            totalCount={fingerPreviewCount}
            onTap={() => {
              setFingerPreviewCount((c) => (c >= 100 ? 0 : c + 1));
              incrementTodayDhikr(1);
            }}
            onReset={() => setFingerPreviewCount(0)}
          />
        )}

        {stageTab === 'tahseen' && (
          <TahseenShieldScene
            gender={characterGender}
            count={tahseenCount}
            target={3}
            onTap={() => {
              setTahseenCount((c) => (c >= 3 ? 0 : c + 1));
              incrementTodayDhikr(1);
            }}
          />
        )}

        {stageTab === 'dua' && (
          <DuaKhushuScene
            gender={characterGender}
            count={duaCount}
            onTap={() => {
              setDuaCount((c) => c + 1);
              incrementTodayDhikr(1);
            }}
          />
        )}

        {stageTab === 'sleep' && (
          <SleepRightSideScene
            gender={characterGender}
            count={sleepCount}
            target={3}
            onTap={() => {
              setSleepCount((c) => (c >= 3 ? 0 : c + 1));
              incrementTodayDhikr(1);
            }}
          />
        )}

        {/* بطاقة الوقت الفعلي ومواقيت الصلاة */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: activeSoulMeta.auraColor,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 gap-3"
        >
          <View className="flex-row items-center justify-between">
            <View className="items-start">
              <Text style={{ color: colors.textSecondary }} className="text-[11px]">
                {`المتبقي لـ ${snapshot.nextEventLabel}`}
              </Text>
              <Text style={{ color: colors.primary }} className="text-xl font-bold">
                {snapshot.countdownText}
              </Text>
            </View>
            <View className="items-end">
              <View className="flex-row-reverse items-center gap-1.5">
                <Clock size={14} color={colors.secondary} />
                <Text style={{ color: colors.textPrimary }} className="text-base font-bold">
                  {snapshot.liveClockTime}
                </Text>
              </View>
              <Text style={{ color: colors.textSecondary }} className="text-[11px] mt-0.5">
                {`${snapshot.periodLabel} • الثلث الأخير ${snapshot.lastThirdFormatted}`}
              </Text>
            </View>
          </View>

          <View className="flex-row-reverse gap-1.5">
            {snapshot.prayers.map((prayer) => {
              const done = completedPrayers.includes(prayer.key);
              const isNext = snapshot.nextPrayerKey === prayer.key;
              return (
                <TouchableOpacity
                  key={prayer.key}
                  onPress={() => {
                    void playNafsiInteraction(done ? 'navigate' : 'tasbih');
                    togglePrayer(prayer.key);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: done ? '#34D399' : colors.surfaceCard,
                    borderColor: done
                      ? '#34D399'
                      : isNext
                        ? colors.primary
                        : colors.border,
                    borderWidth: 1,
                  }}
                  className="flex-1 rounded-xl py-2 px-1 items-center"
                >
                  <Text
                    style={{
                      color: done ? '#050914' : colors.textPrimary,
                    }}
                    className="text-[11px] font-bold"
                  >
                    {done ? `${prayer.label} ✓` : prayer.label}
                  </Text>
                  <Text
                    style={{
                      color: done ? '#050914' : colors.textSecondary,
                    }}
                    className="text-[9.5px] mt-0.5"
                  >
                    {prayer.timeFormatted}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* محاكاة الجدول النبوي "بث مباشر" */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.secondary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4"
        >
          <View className="flex-row-reverse items-center gap-2 mb-1.5">
            <Radio size={15} color="#34D399" />
            <Text style={{ color: colors.secondary }} className="text-xs font-bold">
              {liveWindow.liveTitle}
            </Text>
          </View>
          <Text
            style={{ color: colors.textPrimary }}
            className="text-xs text-right leading-5"
          >
            {liveWindow.propheticPractice}
          </Text>
          <Text
            style={{ color: colors.textMuted }}
            className="text-[11px] text-right mt-1"
          >
            {`${liveWindow.sourceRef} • ${liveWindow.balanceNote}`}
          </Text>
        </View>

        {/* زر طوارئ كسر الفراغ الآن */}
        <TouchableOpacity
          onPress={() => setIsVoidModalOpen(true)}
          activeOpacity={0.86}
          style={{ backgroundColor: '#FB923C' }}
          className="rounded-2xl py-3.5 px-4 flex-row-reverse items-center justify-between"
        >
          <View className="flex-row-reverse items-center gap-2.5">
            <Flame size={20} color="#050914" />
            <View className="items-end">
              <Text className="text-sm font-bold text-slate-950">
                أشعر بفراغ / ضيق الآن
              </Text>
              <Text className="text-[11px] font-semibold text-slate-900">
                مهمة عملية لكسر التشتت خلال دقيقتين فقط
              </Text>
            </View>
          </View>
          <Text className="text-xs font-bold text-slate-950">
            {emergencyCompletedCount > 0 ? `أنجزت ${emergencyCompletedCount}` : 'ابدأ الآن'}
          </Text>
        </TouchableOpacity>

        {/* الأحوال الثلاثة للنفس */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: activeSoulMeta.auraColor,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4"
        >
          <Text style={{ color: activeSoulMeta.auraColor }} className="text-sm font-bold text-right mb-1">
            {`حال النفس الآن: ${activeSoulMeta.label}`}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5 mb-3">
            {`${activeSoulMeta.description} (${activeSoulMeta.verseRef})`}
          </Text>

          <View className="flex-row-reverse gap-1.5">
            {SHARIA_SOUL_STATES.map((st) => {
              const active = st.key === nafsiState;
              return (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => {
                    void playNafsiInteraction('tasbih');
                    setNafsiState(st.key);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: active ? st.auraColor : colors.surfaceCard,
                    borderColor: active ? st.auraColor : colors.border,
                    borderWidth: 1,
                  }}
                  className="flex-1 py-2.5 px-1 rounded-xl items-center"
                >
                  <Text
                    style={{
                      color: active ? '#050914' : colors.textPrimary,
                    }}
                    className="text-[11px] font-bold text-center"
                  >
                    {st.label.replace('النفس ', '')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* بطاقة وقفة النية والمحاسبة */}
        <TouchableOpacity
          onPress={() => setIsMuhasabahOpen(true)}
          activeOpacity={0.85}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 flex-row-reverse items-center justify-between"
        >
          <View className="flex-row-reverse items-center gap-3 flex-1">
            <View
              style={{ backgroundColor: colors.surfaceCard }}
              className="w-11 h-11 rounded-2xl items-center justify-center"
            >
              <Compass size={22} color={colors.primary} />
            </View>
            <View className="items-end flex-1">
              <Text style={{ color: colors.primary }} className="text-sm font-bold">
                وقفة النية: «هل هذا لله؟»
              </Text>
              <Text style={{ color: colors.textSecondary }} className="text-xs text-right mt-0.5">
                المحاسبة قبل العمل وبعده، الجوارح السبعة، ومفسدات القلب الخمسة
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* الرحلة اليومية المتسلسلة (1 -> 2 -> 3) */}
        <SequentialJourneyCard
          liveWindow={liveWindow}
          completedSteps={completedJourneySteps}
          onCompleteStep={completeJourneyStep}
          onResetSteps={resetJourneyStepsToday}
        />

        <View
          style={{
            backgroundColor: colors.surfaceCard,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-2xl px-4 py-3 flex-row-reverse items-center justify-between"
        >
          <Text style={{ color: colors.textSecondary }} className="text-xs">
            {snapshot.ramadanCountdown.isRamadanNow
              ? `رمضان اليوم ${snapshot.ramadanCountdown.ramadanDayNumber}`
              : `متبقي على رمضان ${snapshot.ramadanCountdown.targetHijriYear} هـ: ${snapshot.ramadanCountdown.daysRemaining} يوماً`}
          </Text>
          <Text style={{ color: colors.primary }} className="text-xs font-bold">
            {`أذكار اليوم: ${todayDhikrCount}`}
          </Text>
        </View>
      </ScrollView>

      {/* نافذة اختيار المدينة */}
      <Modal
        visible={isCityModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCityModalOpen(false)}
      >
        <View className="flex-1 justify-center items-center px-5">
          <Pressable
            style={{ backgroundColor: colors.overlay }}
            className="absolute inset-0"
            onPress={() => setIsCityModalOpen(false)}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              borderWidth: 1.5,
              maxHeight: '72%',
            }}
            className="w-full max-w-md rounded-3xl p-4"
          >
            <Text style={{ color: colors.primary }} className="text-base font-bold text-center mb-3">
              اختر المدينة لحساب المواقيت بدقة
            </Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {CITY_PRESETS.map((city) => {
                const selected = city.id === cityId;
                return (
                  <TouchableOpacity
                    key={city.id}
                    onPress={() => {
                      void playNafsiInteraction('navigate');
                      setCityId(city.id);
                      setIsCityModalOpen(false);
                    }}
                    activeOpacity={0.82}
                    style={{
                      backgroundColor: selected ? colors.primary : colors.surfaceCard,
                      borderColor: selected ? colors.primary : colors.border,
                      borderWidth: 1,
                    }}
                    className="rounded-2xl py-3 px-4 mb-2 flex-row-reverse items-center justify-between"
                  >
                    <Text
                      style={{
                        color: selected ? activeBtnText : colors.textPrimary,
                      }}
                      className="text-sm font-bold"
                    >
                      {city.nameAr}
                    </Text>
                    {selected && <Check size={16} color={activeBtnText} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <VoidEmergencyModal
        visible={isVoidModalOpen}
        onCompleteMission={recordEmergencyCompleted}
        onClose={() => setIsVoidModalOpen(false)}
      />

      <NiyyahMuhasabahModal
        visible={isMuhasabahOpen}
        onClose={() => setIsMuhasabahOpen(false)}
      />
    </SafeAreaView>
  );
}
