import { Headphones } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

export default function SupportTab() {
  const theme = useNafsiTheme();

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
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
            style={{ backgroundColor: theme.goldSoftBg }}
            className="w-14 h-14 rounded-2xl items-center justify-center mb-4"
          >
            <Headphones size={28} color={theme.gold} />
          </View>
          <Text
            style={{ color: theme.textPrimary }}
            className="text-xl font-bold mb-2"
          >
            الدعم وخدمة المستفيدين
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="text-sm text-center leading-6"
          >
            هذه القناة محصورة للتواصل المباشر مع المالك والمشرفين المعتمدين فقط
            (بلا دردشة خاصة عشوائية)، مع لوحة إدارة مخفية لحسابات الإدارة في
            المرحلة 6.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
