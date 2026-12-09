import { useRouter } from 'expo-router';
import { Copy, LogIn, LogOut, RefreshCw, ShieldCheck, Smartphone, User as UserIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { LtrTechBadge } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

export function ProfileIdentityCard() {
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
  const [copiedNotice, setCopiedNotice] = useState(false);

  const shareDeviceId = async () => {
    if (!deviceId) return;
    try { await Share.share({ message: deviceId, title: 'معرّف جهاز نفسي' }); setCopiedNotice(true); setTimeout(() => setCopiedNotice(false), 2000); } catch { /* ignore */ }
  };

  const handleSignOut = async () => { await leaveRoomPresence('تسجيل خروج المستخدم'); await signOut(); };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 mb-4">
      <View className="flex-row items-center gap-3 mb-4">
        <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center"><UserIcon size={24} color={theme.sage} /></View>
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-lg font-black text-right">{profile?.displayName ?? 'ضيف نفسي'}</Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right">{user?.email ?? 'وضع العمل المحلي 100% بدون إنترنت'}</Text>
        </View>
      </View>

      <View style={{ backgroundColor: role === 'owner' ? theme.goldSoftBg : role === 'moderator' ? theme.sageSoftBg : theme.surfaceElevated }} className="rounded-2xl p-3.5 flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-1.5"><ShieldCheck size={15} color={theme.sage} /><Text style={{ color: theme.textSecondary }} className="text-xs font-semibold">رتبة الحساب</Text></View>
        <Text style={{ color: role === 'owner' ? theme.gold : role === 'moderator' ? theme.sage : theme.textSecondary }} className="text-xs font-bold">{profile?.roleLabelAr ?? 'وضع الضيف المحلي'}</Text>
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-4">
        <View className="flex-row items-center justify-between mb-1.5">
          <View className="flex-row items-center gap-1.5"><Smartphone size={14} color={theme.textMuted} /><Text style={{ color: theme.textMuted }} className="text-xs font-semibold">معرّف الجهاز</Text></View>
          <Pressable onPress={() => { void shareDeviceId(); }} className="flex-row items-center gap-1"><Copy size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{copiedNotice ? 'تم ✓' : 'مشاركة / نسخ'}</Text></Pressable>
        </View>
        <LtrTechBadge text={deviceId || 'غير متوفر'} color={theme.textPrimary} />
      </View>

      <View className="gap-2.5">
        <Pressable onPress={() => { void refreshSecurityStatus(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="w-full flex-row items-center justify-center gap-2 rounded-2xl border py-3 active:opacity-80">
          <RefreshCw size={15} color={theme.textPrimary} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تحديث التحقق الأمني من السحابة</Text>
        </Pressable>
        {user ? (
          <Pressable onPress={() => { void handleSignOut(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.coralSoftBg }} className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-80">
            <LogOut size={15} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-sm font-bold">تسجيل الخروج بأمان</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/auth')} style={{ backgroundColor: theme.sage }} className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-85">
            <LogIn size={15} color={theme.onSage} /><Text style={{ color: theme.onSage }} className="text-sm font-bold">تسجيل الدخول أو إنشاء حساب</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
