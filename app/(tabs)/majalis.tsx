import { Users } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

export default function MajalisEmptyTab() {
  const theme = useNafsiTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <View className="flex-1 px-5 pt-4 pb-8 justify-between">
        <View>
          <Text style={{ color: theme.textPrimary }} className="text-xl font-black text-right">المجالس</Text>
          <Text style={{ color: theme.textMuted }} className="text-xs text-right mt-1">مساحة المجالس مهيأة وفارغة حالياً</Text>
        </View>
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-6 items-center gap-3 my-auto">
          <View style={{ backgroundColor: theme.sageSoftBg }} className="w-14 h-14 rounded-2xl items-center justify-center">
            <Users size={26} color={theme.sage} />
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-center">تبويب المجالس</Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-6">
            هذا القسم فارغ ومهيأ بناءً على توجيهك، وجاهز للإعداد في المرحلة القادمة بإذن الله.
          </Text>
        </View>
        <View />
      </View>
    </SafeAreaView>
  );
}
