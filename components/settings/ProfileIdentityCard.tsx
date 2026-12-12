import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Copy, LogIn, LogOut, RefreshCw, ShieldCheck, Smartphone, User as UserIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { LtrTechBadge } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { syncUserProgressWithCloudAsync } from '@/lib/cloudSync';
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
  const [showTech, setShowTech] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const shareDeviceId = async () => {
    if (!deviceId) return;
    try { await Share.share({ message: deviceId, title: 'معرّف جهاز أفق التزكية' }); setCopiedNotice(true); setTimeout(() => setCopiedNotice(false), 2000); } catch { /* ignore */ }
  };

  const handleSignOut = async () => { await leaveRoomPresence('تسجيل خروج المستخدم'); await signOut(); };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3.5">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1">
          <View style={{ backgroundColor: theme.sageSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center"><UserIcon size={22} color={theme.sage} /></View>
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">{profile?.displayName ?? 'زائر كريم'}</Text>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right" numberOfLines={1}>{user?.email ?? 'يعمل بلا إنترنت 100% • سجّل بجوجل للمزامنة السحابية'}</Text>
          </View>
        </View>

        {user ? (
          <Pressable onPress={() => { void handleSignOut(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.coralSoftBg }} className="rounded-xl px-3 py-2 flex-row items-center gap-1.5">
            <LogOut size={14} color={theme.coral} />
            <Text style={{ color: theme.coral }} className="text-xs font-bold">خروج</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/auth')} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3.5 py-2 flex-row items-center gap-1.5">
            <LogIn size={14} color={theme.onSage} />
            <Text style={{ color: theme.onSage }} className="text-xs font-bold">دخول / جوجل</Text>
          </Pressable>
        )}
      </View>

      <Pressable onPress={() => setShowTech((v) => !v)} className="flex-row items-center justify-between pt-3 mt-3 border-t" style={{ borderTopColor: theme.border }}>
        <View className="flex-row items-center gap-1.5">
          <ShieldCheck size={14} color={role === 'owner' ? theme.gold : theme.sage} />
          <Text style={{ color: theme.textMuted }} className="text-[11px] font-semibold">
            {profile?.roleLabelAr ?? 'زائر كريم (وضع محلي)'} • معلومات المساعدة والتحقق
          </Text>
        </View>
        {showTech ? <ChevronUp size={15} color={theme.textMuted} /> : <ChevronDown size={15} color={theme.textMuted} />}
      </Pressable>

      {showTech ? (
        <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 mt-2.5 gap-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5"><Smartphone size={13} color={theme.textMuted} /><Text style={{ color: theme.textMuted }} className="text-[11px] font-semibold">معرّف الجهاز</Text></View>
            <Pressable onPress={() => { void shareDeviceId(); }} className="flex-row items-center gap-1"><Copy size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{copiedNotice ? 'تم ✓' : 'نسخ'}</Text></Pressable>
          </View>
          <LtrTechBadge text={deviceId || 'غير متوفر'} color={theme.textPrimary} />
          {user ? <Pressable onPress={() => { void syncUserProgressWithCloudAsync(user.id, true).then((r) => setSyncNotice(r.statusTextAr)); }} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-xl border py-2 flex-row items-center justify-center gap-1.5 mt-1"><RefreshCw size={13} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[11px] font-bold">{syncNotice ?? 'مزامنة الختمة والإعدادات مع السحابة الآن'}</Text></Pressable> : null}
          <Pressable onPress={() => { void refreshSecurityStatus(); }} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border py-2 flex-row items-center justify-center gap-1.5 mt-1">
            <RefreshCw size={13} color={theme.textPrimary} />
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">إعادة فحص حالة الحساب سحابياً</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
