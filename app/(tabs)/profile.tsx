import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAppStore } from '../../src/store/useAppStore';
import { useDebouncedRouter } from '../../src/hooks/useDebouncedRouter';

export default function ProfileTab(): React.JSX.Element {
  const { colors, isDark, toggleTheme } = useTheme();
  const { pushDebounced } = useDebouncedRouter();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = useAuthStore((s) => s.isGuest);
  const user = useAuthStore((s) => s.user);
  const displayName = useAuthStore((s) => s.displayName);
  const staffRole = useAuthStore((s) => s.staffRole);
  const isBusy = useAuthStore((s) => s.isBusy);
  const signOut = useAuthStore((s) => s.signOut);

  const isMuted = useAppStore((s) => s.isMuted);
  const todayDhikrCount = useAppStore((s) => s.todayDhikrCount);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const handleAuthAction = async (): Promise<void> => {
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
        contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={{ color: colors.primary }}
          className="text-2xl font-bold text-right"
        >
          أنا والإعدادات
        </Text>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 items-end gap-2"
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

          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="w-full rounded-2xl p-3 mt-2 flex-row-reverse justify-between items-center"
          >
            <Text style={{ color: colors.textSecondary }} className="text-xs">
              أذكار اليوم في SQLite
            </Text>
            <Text style={{ color: colors.primary }} className="text-base font-bold">
              {todayDhikrCount}
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-3xl p-3 gap-2"
        >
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
    </SafeAreaView>
  );
}
