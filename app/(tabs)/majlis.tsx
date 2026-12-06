import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Radio, Trophy } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function MajlisTab(): React.JSX.Element {
  const { colors } = useTheme();
  const deviceId = useAuthStore((s) => s.deviceId);
  const isBanned = useAuthStore((s) => s.isBanned);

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
          المجالس والمسابقات
        </Text>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.secondary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 items-end gap-2"
        >
          <View className="flex-row-reverse items-center gap-2">
            <Trophy size={20} color={colors.primary} />
            <Text style={{ color: colors.textPrimary }} className="text-base font-bold">
              بنية الأونلاين الجديدة جاهزة
            </Text>
          </View>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5"
          >
            في المرحلة 5 سيتم ربط غرف المجالس اللحظية عبر Supabase Realtime مع نبض اتصال كل 15 ثانية وإلغاء اللاعب الشبح وإزالة شاشة «استعد» في اللعب الفردي.
          </Text>
          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="flex-row-reverse items-center gap-2 rounded-xl px-3 py-2 mt-1"
          >
            <Radio size={14} color={isBanned ? '#EF4444' : '#34D399'} />
            <Text style={{ color: colors.textPrimary }} className="text-xs">
              {isBanned
                ? 'حالة الجهاز: محظور'
                : `حالة الجهاز: موثوق (${deviceId.slice(0, 14)}...)`}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
