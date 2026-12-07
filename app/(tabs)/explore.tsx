import { Compass } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

export default function ExploreTab() {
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
            style={{ backgroundColor: theme.sageSoftBg }}
            className="w-14 h-14 rounded-2xl items-center justify-center mb-4"
          >
            <Compass size={28} color={theme.sage} />
          </View>
          <Text
            style={{ color: theme.textPrimary }}
            className="text-xl font-bold mb-2"
          >
            بوابة الاكتشاف
          </Text>
          <Text
            style={{ color: theme.textSecondary }}
            className="text-sm text-center leading-6"
          >
            سيُبنى هنا في المراحل القادمة: المصحف الشريف الكامل بدون إنترنت،
            التسبيح بالأنامل (بدون سبحة خرز)، مشاهد الأذكار التفاعلية، وأدعية
            الأنبياء والأسماء الحسنى وميزان الأحاديث الثلاثي.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
