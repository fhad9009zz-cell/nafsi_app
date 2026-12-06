import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell,
  Bookmark,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sliders,
  Sun,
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
  const isMuted = useAppStore((s) => s.isMuted);
  const todayDhikrCount = useAppStore((s) => s.todayDhikrCount);
  const completedPrayers = useAppStore((s) => s.completedPrayers);
  const completedJourneySteps = useAppStore((s) => s.completedJourneySteps);
  const emergencyCompletedCount = useAppStore((s) => s.emergencyCompletedCount);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const [subModal, setSubModal] = useState<'none' | 'favorites' | 'settings'>('none');
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false);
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

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: colors.primary }} className="text-2xl font-bold text-right">
          أنا والإعدادات
        </Text>

        {/* بطاقة الحساب والهوية */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 items-end gap-1.5"
        >
          <Text style={{ color: colors.textPrimary }} className="text-lg font-bold">
            {displayName}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-xs">
            {isAuthenticated && user?.email
              ? user.email
              : 'وضع الضيف — محفوظاتك آمنة محلياً'}
          </Text>

          {staffRole && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.primary,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center gap-2 rounded-xl px-3 py-1.5 mt-1"
            >
              <ShieldCheck size={15} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-xs font-bold">
                {staffRole === 'owner' ? 'المالك (owner)' : 'المشرف (moderator)'}
              </Text>
            </View>
          )}
        </View>

        {/* بطاقة حصاد اليوم القابلة للمشاركة (بدون ملامح) */}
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

        {/* المحفوظات + الإعدادات والأذان + التنبيهات */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-3xl p-3 gap-2"
        >
          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('modalOpen');
              setSubModal('favorites');
            }}
            activeOpacity={0.82}
            style={{ backgroundColor: colors.surfaceCard }}
            className="flex-row-reverse items-center justify-between rounded-2xl p-3.5"
          >
            <View className="flex-row-reverse items-center gap-2.5">
              <Bookmark size={18} color={colors.sectionAccents.favorites} />
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                المحفوظات والمفضلة
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('modalOpen');
              setSubModal('settings');
            }}
            activeOpacity={0.82}
            style={{ backgroundColor: colors.surfaceCard }}
            className="flex-row-reverse items-center justify-between rounded-2xl p-3.5"
          >
            <View className="flex-row-reverse items-center gap-2.5">
              <Sliders size={18} color={colors.primary} />
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                الإعدادات، المؤذن، والصوت والأذان
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('modalOpen');
              setIsNotifOpen(true);
            }}
            activeOpacity={0.82}
            style={{ backgroundColor: colors.surfaceCard }}
            className="flex-row-reverse items-center justify-between rounded-2xl p-3.5"
          >
            <View className="flex-row-reverse items-center gap-2.5">
              <Bell size={18} color={colors.secondary} />
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                تنبيهات الصلوات والثلث الأخير
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.82}
            style={{ backgroundColor: colors.surfaceCard }}
            className="flex-row-reverse items-center justify-between rounded-2xl p-3.5"
          >
            <View className="flex-row-reverse items-center gap-2.5">
              {isDark ? (
                <Sun size={18} color={colors.primary} />
              ) : (
                <Moon size={18} color={colors.primary} />
              )}
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                {isDark ? 'التبديل للمظهر النهاري' : 'التبديل للمظهر الليلي'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleMute}
            activeOpacity={0.82}
            style={{ backgroundColor: colors.surfaceCard }}
            className="flex-row-reverse items-center justify-between rounded-2xl p-3.5"
          >
            <View className="flex-row-reverse items-center gap-2.5">
              {isMuted ? (
                <VolumeX size={18} color="#EF4444" />
              ) : (
                <Volume2 size={18} color={colors.secondary} />
              )}
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                {isMuted ? 'الأصوات مكتومة (اضغط للتفعيل)' : 'الأصوات مفعلة (اضغط للكتم)'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* شريط اختيار لون الثيم السريع */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-3xl p-3.5"
        >
          <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right mb-2.5">
            ألوان الواجهة السريعة:
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, flexDirection: 'row-reverse' }}
          >
            {THEME_PRESETS.map((preset) => {
              const selected = preset.id === presetId;
              const swatch = isDark ? preset.darkPrimary : preset.lightPrimary;
              return (
                <TouchableOpacity
                  key={preset.id}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setPresetId(preset.id);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: selected ? swatch : colors.border,
                    borderWidth: selected ? 1.6 : 1,
                  }}
                  className="flex-row-reverse items-center gap-2 px-3 py-2 rounded-xl"
                >
                  <View
                    style={{ backgroundColor: swatch }}
                    className="w-3.5 h-3.5 rounded-full"
                  />
                  <Text
                    style={{ color: selected ? swatch : colors.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {preset.nameAr}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* تسجيل الخروج أو تسجيل الدخول */}
        <TouchableOpacity
          onPress={() => void handleAuthAction()}
          disabled={isBusy}
          activeOpacity={0.84}
          style={{
            backgroundColor: colors.surface,
            borderColor: isAuthenticated ? '#EF4444' : colors.primary,
            borderWidth: 1.2,
          }}
          className="rounded-2xl py-3.5 flex-row-reverse items-center justify-center gap-2"
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : isAuthenticated ? (
            <>
              <LogOut size={18} color="#EF4444" />
              <Text style={{ color: '#EF4444' }} className="text-sm font-bold">
                تسجيل الخروج
              </Text>
            </>
          ) : (
            <>
              <LogIn size={18} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-sm font-bold">
                {isGuest ? 'الانتقال لتسجيل الدخول بحساب' : 'تسجيل الدخول'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* نافذة المحفوظات أو الإعدادات الكاملة */}
      <Modal
        visible={subModal !== 'none'}
        animationType="slide"
        onRequestClose={() => setSubModal('none')}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderBottomColor: colors.border,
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
              {subModal === 'favorites'
                ? 'المحفوظات والمفضلة'
                : 'الإعدادات والصوت والأذان'}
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
