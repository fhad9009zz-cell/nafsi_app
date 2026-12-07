import { useRouter } from 'expo-router';
import {
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

export default function ProfileTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const signOut = useAuthStore((s) => s.signOut);
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);

  const handleSignOut = async () => {
    await leaveRoomPresence('تسجيل خروج المستخدم');
    await signOut();
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <Text
          style={{ color: theme.textPrimary }}
          className="text-2xl font-black text-right mb-6"
        >
          حسابي وإعداداتي
        </Text>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-5 mb-5"
        >
          <View className="flex-row items-center justify-end gap-3 mb-4">
            <View className="items-end flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-lg font-bold"
              >
                {profile?.displayName ?? 'ضيف نفسي'}
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs">
                {user?.email ?? 'بدون حساب سحابي مرتبط'}
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="w-12 h-12 rounded-2xl items-center justify-center"
            >
              <UserIcon size={24} color={theme.sage} />
            </View>
          </View>

          <View
            style={{
              backgroundColor:
                role === 'owner'
                  ? theme.goldSoftBg
                  : role === 'moderator'
                    ? theme.sageSoftBg
                    : theme.surfaceElevated,
            }}
            className="rounded-2xl p-3.5 flex-row items-center justify-between mb-4"
          >
            <Text
              style={{
                color:
                  role === 'owner'
                    ? theme.gold
                    : role === 'moderator'
                      ? theme.sage
                      : theme.textSecondary,
              }}
              className="text-xs font-bold"
            >
              {profile?.roleLabelAr ?? 'وضع الضيف المحلي'}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs font-semibold"
              >
                رتبة الحساب
              </Text>
              <ShieldCheck size={15} color={theme.sage} />
            </View>
          </View>

          <View
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="rounded-2xl border p-3.5 mb-5"
          >
            <View className="flex-row items-center justify-end gap-1.5 mb-1">
              <Text
                style={{ color: theme.textMuted }}
                className="text-xs font-semibold"
              >
                معرّف الجهاز (Device Fingerprint)
              </Text>
              <Smartphone size={14} color={theme.textMuted} />
            </View>
            <Text
              style={{ color: theme.textPrimary }}
              className="text-[11px] font-mono text-right"
              selectable
            >
              {deviceId || 'غير متوفر'}
            </Text>
          </View>

          <View className="gap-3">
            <Pressable
              onPress={() => {
                void refreshSecurityStatus();
              }}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="w-full flex-row items-center justify-center gap-2 rounded-2xl border py-3 active:opacity-80"
            >
              <RefreshCw size={16} color={theme.textPrimary} />
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold"
              >
                تحديث التحقق الأمني من السحابة
              </Text>
            </Pressable>

            {user ? (
              <Pressable
                onPress={() => {
                  void handleSignOut();
                }}
                disabled={isAuthenticating}
                style={{ backgroundColor: theme.coralSoftBg }}
                className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 active:opacity-80"
              >
                <LogOut size={16} color={theme.coral} />
                <Text
                  style={{ color: theme.coral }}
                  className="text-sm font-bold"
                >
                  تسجيل الخروج بأمان
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.push('/auth')}
                style={{ backgroundColor: theme.sage }}
                className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 active:opacity-85"
              >
                <LogIn size={16} color="#FFFFFF" />
                <Text className="text-white text-sm font-bold">
                  تسجيل الدخول أو إنشاء حساب
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
