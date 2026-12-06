import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Ellipse, Path } from 'react-native-svg';
import {
  Bell,
  Bookmark,
  ChevronLeft,
  LogIn,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { THEME_PRESETS, useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAppStore } from '../../src/store/useAppStore';
import { useDebouncedRouter } from '../../src/hooks/useDebouncedRouter';
import { buildNafsiTimeSnapshot } from '../../src/utils/nafsiTimeEngine';
import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPreferences,
  loadNotificationPreferences,
  saveNotificationPreferences,
} from '../../src/storage/serenityStorage';
import { syncLocalSystemNotifications } from '../../src/services/adhanNotificationService';
import { playNafsiInteraction } from '../../src/services/soundEngine';
import { ShareableHarvestCard } from '../../src/components/profile/ShareableHarvestCard';
import { FavoritesScreen } from '../../src/screens/FavoritesScreen';
import { SettingsScreen } from '../../src/screens/SettingsScreen';
import { NotificationsModal } from '../../src/components/NotificationsModal';

export default function ProfileTab(): React.JSX.Element {
  const { colors, isDark, presetId, setPresetId, toggleTheme } = useTheme();
  const { pushDebounced } = useDebouncedRouter();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = useAuthStore((s) => s.isGuest);
  const user = useAuthStore((s) => s.user);
  const displayName = useAuthStore((s) => s.displayName);
  const staffRole = useAuthStore((s) => s.staffRole);
  const isBusy = useAuthStore((s) => s.isBusy);
  const signOut = useAuthStore((s) => s.signOut);

  const cityId = useAppStore((s) => s.cityId);
  const nafsiState = useAppStore((s) => s.nafsiState);
  const characterGender = useAppStore((s) => s.characterGender);
  const isMuted = useAppStore((s) => s.isMuted);
  const todayDhikrCount = useAppStore((s) => s.todayDhikrCount);
  const completedPrayers = useAppStore((s) => s.completedPrayers);
  const completedJourneySteps = useAppStore((s) => s.completedJourneySteps);
  const emergencyCompletedCount = useAppStore((s) => s.emergencyCompletedCount);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const setCharacterGender = useAppStore((s) => s.setCharacterGender);

  const [subModal, setSubModal] = useState<'none' | 'favorites' | 'settings'>('none');
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false);
  const [isHarvestModalOpen, setIsHarvestModalOpen] = useState<boolean>(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFS
  );

  const timeSnapshot = buildNafsiTimeSnapshot(new Date(), cityId);

  useEffect(() => {
    void loadNotificationPreferences().then(setNotifPrefs);
  }, []);

  const handleUpdateNotifPrefs = (next: NotificationPreferences): void => {
    setNotifPrefs(next);
    void saveNotificationPreferences(next).then(() =>
      syncLocalSystemNotifications(timeSnapshot.prayers, Date.now(), next)
    );
  };

  const handleAuthAction = async (): Promise<void> => {
    void playNafsiInteraction('navigate');
    if (isAuthenticated || isGuest) {
      await signOut();
    } else {
      pushDebounced('/(auth)/login');
    }
  };

  const dailyScore = Math.min(
    250,
    completedPrayers.length * 30 + todayDhikrCount * 2 + completedJourneySteps.length * 15
  );
  const progressPct = Math.max(6, Math.round((dailyScore / 250) * 100));
  const levelNum = Math.max(1, Math.floor(dailyScore / 25) + 1);

  const pageBg = isDark ? colors.background : '#F5F6FA';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const dividerColor = isDark ? colors.border : '#F1F5F9';

  const renderListRow = (params: {
    title: string;
    valueText?: string;
    iconBg: string;
    Icon: typeof Bookmark;
    iconColor: string;
    onPress: () => void;
    danger?: boolean;
  }): React.JSX.Element => {
    const IconComp = params.Icon;
    return (
      <TouchableOpacity
        key={params.title}
        onPress={params.onPress}
        activeOpacity={0.78}
        className="flex-row-reverse items-center justify-between px-4 py-3.5"
      >
        <View className="flex-row-reverse items-center gap-3">
          <View
            style={{ backgroundColor: isDark ? colors.surfaceCard : params.iconBg }}
            className="w-8 h-8 rounded-xl items-center justify-center"
          >
            <IconComp size={17} color={params.iconColor} />
          </View>
          <Text
            style={{ color: params.danger ? '#EF4444' : colors.textPrimary }}
            className="text-sm font-semibold"
          >
            {params.title}
          </Text>
        </View>

        <View className="flex-row-reverse items-center gap-1.5">
          {params.valueText ? (
            <Text style={{ color: colors.textSecondary }} className="text-xs">
              {params.valueText}
            </Text>
          ) : null}
          <ChevronLeft size={16} color={colors.textMuted} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pageBg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 34, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {/* القسم العلوي: الشخصية بدون ملامح + شريط الالتزام مثل WePlay */}
        <View
          style={{
            backgroundColor: cardBg,
            paddingTop: 18,
            paddingBottom: 16,
            paddingHorizontal: 18,
          }}
        >
          <View className="flex-row-reverse items-center gap-4">
            {/* صورة رمزية أنمي بدون ملامح نهائياً */}
            <View
              style={{
                backgroundColor: isDark ? colors.surfaceCard : '#E0F2FE',
                borderColor: colors.primary,
                borderWidth: 1.5,
              }}
              className="w-16 h-16 rounded-2xl items-center justify-center overflow-hidden"
            >
              <Svg width={50} height={50} viewBox="0 0 60 60">
                <Path
                  d="M 14 54 C 16 39 22 34 30 34 C 38 34 44 39 46 54 Z"
                  fill={characterGender === 'girl' ? '#1E293B' : '#F8FAFC'}
                  stroke="#0F172A"
                  strokeWidth="1.4"
                />
                <Ellipse
                  cx="30"
                  cy="23"
                  rx="8.5"
                  ry="9.5"
                  fill="#E8CCB3"
                  stroke="#0F172A"
                  strokeWidth="1.2"
                />
                {characterGender === 'boy' ? (
                  <Path
                    d="M 21 15 Q 30 11 39 15"
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                ) : (
                  <Path
                    d="M 20 20 C 19 9 41 9 40 20 Q 30 13 20 20 Z"
                    fill="#1E293B"
                  />
                )}
              </Svg>
            </View>

            <View className="flex-1 items-end">
              <View className="flex-row-reverse items-center gap-2">
                <Text style={{ color: colors.textPrimary }} className="text-lg font-bold">
                  {displayName}
                </Text>
                {staffRole && (
                  <View
                    style={{ backgroundColor: isDark ? colors.surfaceCard : '#FEF3C7' }}
                    className="flex-row-reverse items-center gap-1 px-2 py-0.5 rounded-full"
                  >
                    <ShieldCheck size={12} color="#D97706" />
                    <Text style={{ color: '#D97706' }} className="text-[10px] font-bold">
                      {staffRole === 'owner' ? 'المالك' : 'مشرف'}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={{ color: colors.textSecondary }} className="text-[11px] mt-0.5">
                {isAuthenticated && user?.email
                  ? user.email
                  : 'وضع الضيف • محفوظاتك آمنة محلياً'}
              </Text>

              {/* شريط المستوى والالتزام اليومي مثل Lv.20 49/250 */}
              <View className="w-full flex-row-reverse items-center gap-2 mt-2.5">
                <Text style={{ color: colors.textPrimary }} className="text-xs font-bold">
                  {`مستوى ${levelNum}`}
                </Text>
                <View
                  style={{ backgroundColor: isDark ? colors.surfaceCard : '#E2E8F0' }}
                  className="flex-1 h-2 rounded-full overflow-hidden"
                >
                  <View
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: '#FB923C',
                    }}
                    className="h-full rounded-full"
                  />
                </View>
                <Text style={{ color: colors.textSecondary }} className="text-[11px] font-semibold">
                  {`${dailyScore}/250`}
                </Text>
              </View>
            </View>
          </View>

          {/* صف الـ 4 اختصارات الملونة تحت البروفايل (نفس ترتيب WePlay) */}
          <View className="flex-row-reverse justify-between mt-5 pt-2">
            {(
              [
                {
                  title: 'حصادي',
                  bg: '#FEE2E2',
                  color: '#EF4444',
                  Icon: Sparkles,
                  action: () => {
                    void playNafsiInteraction('modalOpen');
                    setIsHarvestModalOpen(true);
                  },
                },
                {
                  title: characterGender === 'boy' ? 'ولد' : 'بنت',
                  bg: '#E0F2FE',
                  color: '#0EA5E9',
                  Icon: UserCheck,
                  action: () => {
                    void playNafsiInteraction('navigate');
                    setCharacterGender(characterGender === 'boy' ? 'girl' : 'boy');
                  },
                },
                {
                  title: 'المظهر',
                  bg: '#FCE7F3',
                  color: '#EC4899',
                  Icon: Palette,
                  action: () => {
                    void playNafsiInteraction('modalOpen');
                    setIsThemeModalOpen(true);
                  },
                },
                {
                  title: 'الأذان',
                  bg: '#FEF3C7',
                  color: '#D97706',
                  Icon: Volume2,
                  action: () => {
                    void playNafsiInteraction('modalOpen');
                    setSubModal('settings');
                  },
                },
              ] as const
            ).map((btn) => {
              const IconC = btn.Icon;
              return (
                <TouchableOpacity
                  key={btn.title}
                  onPress={btn.action}
                  activeOpacity={0.8}
                  className="items-center gap-1.5 flex-1"
                >
                  <View
                    style={{ backgroundColor: isDark ? colors.surfaceCard : btn.bg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center"
                  >
                    <IconC size={22} color={btn.color} />
                  </View>
                  <Text style={{ color: colors.textPrimary }} className="text-xs font-semibold">
                    {btn.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* المجموعة 1: الأنشطة والمحفوظات */}
        <View style={{ backgroundColor: cardBg }} className="mx-3.5 rounded-2xl overflow-hidden">
          {renderListRow({
            title: 'بطاقة حصاد اليوم (مشاركة)',
            valueText: `${completedPrayers.length}/5 صلوات`,
            iconBg: '#FEF3C7',
            Icon: Sparkles,
            iconColor: '#D97706',
            onPress: () => {
              void playNafsiInteraction('modalOpen');
              setIsHarvestModalOpen(true);
            },
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {renderListRow({
            title: 'المحفوظات والمفضلة',
            iconBg: '#FCE7F3',
            Icon: Bookmark,
            iconColor: '#EC4899',
            onPress: () => {
              void playNafsiInteraction('modalOpen');
              setSubModal('favorites');
            },
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {renderListRow({
            title: 'أذكار اليوم المسجلة',
            valueText: `${todayDhikrCount} ذكر`,
            iconBg: '#DCFCE7',
            Icon: ShieldCheck,
            iconColor: '#10B981',
            onPress: () => {
              void playNafsiInteraction('modalOpen');
              setIsHarvestModalOpen(true);
            },
          })}
        </View>

        {/* المجموعة 2: الإعدادات والصوت والأذان والحساب */}
        <View style={{ backgroundColor: cardBg }} className="mx-3.5 rounded-2xl overflow-hidden">
          {renderListRow({
            title: 'مظهر التطبيق',
            valueText: isDark ? 'ليلي' : 'نهاري فاتح',
            iconBg: '#E0F2FE',
            Icon: isDark ? Sun : Moon,
            iconColor: '#0EA5E9',
            onPress: () => {
              void playNafsiInteraction('navigate');
              toggleTheme();
            },
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {renderListRow({
            title: 'حالة الأصوات السريعة',
            valueText: isMuted ? 'مكتوم' : 'مفعّل',
            iconBg: isMuted ? '#FEE2E2' : '#DCFCE7',
            Icon: isMuted ? VolumeX : Volume2,
            iconColor: isMuted ? '#EF4444' : '#10B981',
            onPress: toggleMute,
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {renderListRow({
            title: 'تنبيهات الصلوات والثلث الأخير',
            iconBg: '#E0E7FF',
            Icon: Bell,
            iconColor: '#6366F1',
            onPress: () => {
              void playNafsiInteraction('modalOpen');
              setIsNotifOpen(true);
            },
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {renderListRow({
            title: 'الإعدادات والمؤذن والأذان',
            iconBg: '#F1F5F9',
            Icon: Sliders,
            iconColor: '#475569',
            onPress: () => {
              void playNafsiInteraction('modalOpen');
              setSubModal('settings');
            },
          })}
          <View style={{ height: 1, backgroundColor: dividerColor }} className="mx-4" />
          {isBusy ? (
            <View className="py-3.5 items-center">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : (
            renderListRow({
              title: isAuthenticated
                ? 'تسجيل الخروج'
                : isGuest
                  ? 'تسجيل الدخول بحساب'
                  : 'تسجيل الدخول',
              iconBg: isAuthenticated ? '#FEE2E2' : '#E0F2FE',
              Icon: isAuthenticated ? LogOut : LogIn,
              iconColor: isAuthenticated ? '#EF4444' : '#0EA5E9',
              danger: isAuthenticated,
              onPress: () => void handleAuthAction(),
            })
          )}
        </View>
      </ScrollView>

      {/* نافذة بطاقة الحصاد القابلة للمشاركة */}
      <Modal
        visible={isHarvestModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsHarvestModalOpen(false)}
      >
        <View className="flex-1 justify-center items-center px-4">
          <Pressable
            style={{ backgroundColor: colors.overlay }}
            className="absolute inset-0"
            onPress={() => setIsHarvestModalOpen(false)}
          />
          <View className="w-full max-w-md">
            <ShareableHarvestCard
              displayName={displayName}
              hijriFormatted={timeSnapshot.hijriInfo.formattedAr}
              weekdayAr={timeSnapshot.arabicWeekday}
              nafsiState={nafsiState}
              prayersDone={completedPrayers.length}
              dhikrCount={todayDhikrCount}
              journeyStepsDone={completedJourneySteps.length}
              emergencyCount={emergencyCompletedCount}
            />
          </View>
        </View>
      </Modal>

      {/* نافذة ألوان المظهر */}
      <Modal
        visible={isThemeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsThemeModalOpen(false)}
      >
        <View className="flex-1 justify-center items-center px-4">
          <Pressable
            style={{ backgroundColor: colors.overlay }}
            className="absolute inset-0"
            onPress={() => setIsThemeModalOpen(false)}
          />
          <View
            style={{ backgroundColor: cardBg }}
            className="w-full max-w-md rounded-3xl p-4 gap-2"
          >
            <Text style={{ color: colors.textPrimary }} className="text-base font-bold text-center mb-1">
              اختر لون الواجهة
            </Text>
            {THEME_PRESETS.map((preset) => {
              const selected = preset.id === presetId;
              const swatch = isDark ? preset.darkPrimary : preset.lightPrimary;
              return (
                <TouchableOpacity
                  key={preset.id}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setPresetId(preset.id);
                    setIsThemeModalOpen(false);
                  }}
                  style={{
                    backgroundColor: isDark ? colors.surfaceCard : '#F8FAFC',
                    borderColor: selected ? swatch : 'transparent',
                    borderWidth: 1.5,
                  }}
                  className="rounded-2xl p-3 flex-row-reverse items-center justify-between"
                >
                  <View className="flex-row-reverse items-center gap-2.5">
                    <View style={{ backgroundColor: swatch }} className="w-4 h-4 rounded-full" />
                    <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                      {preset.nameAr}
                    </Text>
                  </View>
                  {selected && (
                    <Text style={{ color: swatch }} className="text-xs font-bold">
                      مفعل ✓
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* نافذة المحفوظات أو الإعدادات */}
      <Modal
        visible={subModal !== 'none'}
        animationType="slide"
        onRequestClose={() => setSubModal('none')}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: pageBg }}>
          <View
            style={{
              backgroundColor: cardBg,
              borderBottomColor: dividerColor,
              borderBottomWidth: 1,
            }}
            className="flex-row-reverse items-center justify-between px-4 py-3"
          >
            <TouchableOpacity
              onPress={() => {
                void playNafsiInteraction('navigate');
                setSubModal('none');
              }}
              activeOpacity={0.8}
              className="flex-row-reverse items-center gap-1"
            >
              <X size={20} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-xs font-bold">
                إغلاق
              </Text>
            </TouchableOpacity>
            <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
              {subModal === 'favorites' ? 'المحفوظات والمفضلة' : 'الإعدادات والصوت والأذان'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            {subModal === 'favorites' && <FavoritesScreen />}
            {subModal === 'settings' && <SettingsScreen />}
          </View>
        </SafeAreaView>
      </Modal>

      <NotificationsModal
        visible={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        preferences={notifPrefs}
        onUpdatePreferences={handleUpdateNotifPrefs}
        lastThirdFormatted={timeSnapshot.lastThirdFormatted}
      />
    </SafeAreaView>
  );
}
