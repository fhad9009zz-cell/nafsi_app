import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  LogIn,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export default function NafsiHomeTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);
  const isGuest = useAuthStore((s) => s.isGuest);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <View className="flex-row items-center justify-between mb-6">
          <View
            style={{ backgroundColor: theme.sageSoftBg }}
            className="flex-row items-center gap-1.5 rounded-full px-3.5 py-1.5"
          >
            <ShieldCheck size={14} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-bold">
              المرحلة 1: البنية الصلبة مفعّلة
            </Text>
          </View>

          <Text
            style={{ color: theme.textPrimary }}
            className="text-2xl font-black"
          >
            نفسي
          </Text>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-5 mb-5"
        >
          <View className="flex-row items-center justify-end gap-3 mb-3">
            <View className="items-end flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-lg font-bold"
              >
                {user ? profile?.displayName ?? 'مستخدم نفسي' : 'تصفح كضيف'}
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs mt-0.5">
                {user
                  ? `${profile?.roleLabelAr ?? 'عضو نفسي'} • ${user.email ?? ''}`
                  : 'الوضع المحلي جاهز، ويمكنك تسجيل الدخول للمجالس والدعم'}
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="w-12 h-12 rounded-2xl items-center justify-center"
            >
              <Sparkles size={24} color={theme.gold} />
            </View>
          </View>

          {isGuest ? (
            <Pressable
              onPress={() => router.push('/auth')}
              style={{ backgroundColor: theme.sage }}
              className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 mt-2 active:opacity-85"
            >
              <LogIn size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-bold">
                تسجيل الدخول بحساب جوجل أو البريد
              </Text>
            </Pressable>
          ) : (
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="rounded-2xl p-3 mt-2 flex-row items-center justify-end gap-2"
            >
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                الصلاحية الموثقة حالياً: {role.toUpperCase()}
              </Text>
              <CheckCircle2 size={16} color={theme.sage} />
            </View>
          )}
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-5 mb-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-bold text-right mb-3"
          >
            حالة الأنظمة الحرجة (المرحلة 1)
          </Text>

          <View className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                نظيف 100%
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs">
                التصفير الشامل وحارس الأخطاء الذاتي (ErrorBoundary)
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                مؤمّن
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs">
                حارس حظر الأجهزة وصلاحيات (owner / moderator) الحصرية
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                نشط (15 ثانية)
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs">
                محرك منع اللاعب الشبح وتنظيف AppState الفوري
              </Text>
            </View>
          </View>

          <View
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="mt-4 rounded-2xl border p-3 flex-row items-center justify-between"
          >
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] font-mono"
              numberOfLines={1}
            >
              {deviceId ? `${deviceId.slice(0, 14)}...` : 'جارٍ التوليد'}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs font-semibold"
              >
                بصمة الجهاز الآمنة
              </Text>
              <Smartphone size={14} color={theme.textMuted} />
            </View>
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-4"
        >
          <Text
            style={{ color: theme.gold }}
            className="text-xs font-bold text-right mb-1"
          >
            القادم في المرحلة 2:
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs text-right leading-5"
          >
            مشهد الشخصية التفاعلي العميق بـ Skia (بدون ملامح وجه نهائياً)، والبث
            المباشر لليوم النبوي والمواقيت والسنن والأوراد الذكية حسب الوقت.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
