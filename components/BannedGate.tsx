import { RefreshCw, ShieldAlert, Smartphone } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export function BannedGate() {
  const theme = useNafsiTheme();
  const banInfo = useAuthStore((s) => s.banInfo);
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View className="flex-1 items-center justify-center px-6">
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="w-full max-w-md rounded-3xl border p-6 items-center"
        >
          <View
            style={{ backgroundColor: theme.coralSoftBg }}
            className="w-16 h-16 rounded-2xl items-center justify-center mb-4"
          >
            <ShieldAlert size={32} color={theme.coral} />
          </View>

          <Text
            style={{ color: theme.textPrimary }}
            className="text-xl font-bold text-center mb-2"
          >
            تم تقييد الوصول من هذا الجهاز
          </Text>

          <Text
            style={{ color: theme.textSecondary }}
            className="text-sm text-center leading-6 mb-5"
          >
            {banInfo.reason ??
              'تم رصد مخالفة لضوابط الآداب العامة في المجالس التفاعلية.'}
          </Text>

          <View
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="w-full rounded-2xl border p-4 mb-5"
          >
            <View className="flex-row items-center justify-end gap-2 mb-1">
              <Text
                style={{ color: theme.textMuted }}
                className="text-xs font-semibold"
              >
                معرّف الجهاز المرجعي للمراجعة
              </Text>
              <Smartphone size={14} color={theme.textMuted} />
            </View>
            <Text
              style={{ color: theme.textPrimary }}
              className="text-xs font-mono text-right"
              selectable
            >
              {banInfo.deviceId || 'غير متوفر'}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void refreshSecurityStatus();
            }}
            style={{ backgroundColor: theme.sage }}
            className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 px-5 active:opacity-85"
          >
            <RefreshCw size={18} color="#FFFFFF" />
            <Text className="text-sm font-bold text-white">
              إعادة التحقق من حالة الجهاز
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
