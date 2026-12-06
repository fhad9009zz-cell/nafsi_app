import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Headphones, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function SupportTab(): React.JSX.Element {
  const { colors } = useTheme();
  const staffRole = useAuthStore((s) => s.staffRole);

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
          الدعم وخدمة المستفيدين
        </Text>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4 items-end gap-2"
        >
          <View className="flex-row-reverse items-center gap-2">
            <Headphones size={20} color={colors.secondary} />
            <Text style={{ color: colors.textPrimary }} className="text-base font-bold">
              قناة مخصصة للتواصل مع الإدارة فقط
            </Text>
          </View>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5"
          >
            هذا القسم محصور لخدمة العملاء والتواصل المباشر مع المالك والمشرفين مع أزرار ردود سريعة أفقية، ويمنع فيه التعارف أو الدردشة العامة.
          </Text>

          {staffRole && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.primary,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center gap-2 rounded-xl px-3 py-2 mt-1"
            >
              <ShieldCheck size={16} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-xs font-bold">
                {staffRole === 'owner'
                  ? 'صلاحية الإدارة الكاملة مفعلة (المالك - owner)'
                  : 'صلاحية الإشراف مفعلة (المشرف - moderator)'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
