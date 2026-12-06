import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Volume2, VolumeX } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import {
  type NafsiShariaState,
  useAppStore,
} from '../../src/store/useAppStore';
import { useAuthStore } from '../../src/store/useAuthStore';

const SHARIA_STATES: readonly {
  key: NafsiShariaState;
  title: string;
  desc: string;
}[] = [
  {
    key: 'ammarah',
    title: 'الأمارة بالسوء',
    desc: 'وقت التنبه والمجاهدة عند الغفلة أو ميل الهوى.',
  },
  {
    key: 'lawwamah',
    title: 'اللوامة (البوصلة)',
    desc: 'محاسبة محمودة وتنبيه داخلي للرجوع إلى الحق.',
  },
  {
    key: 'mutmainnah',
    title: 'المطمئنة',
    desc: 'سكينة القلب بذكر الله والرضا بقضائه.',
  },
];

export default function NafsiHomeTab(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const displayName = useAuthStore((s) => s.displayName);
  const nafsiState = useAppStore((s) => s.nafsiState);
  const isMuted = useAppStore((s) => s.isMuted);
  const todayDhikrCount = useAppStore((s) => s.todayDhikrCount);
  const setNafsiState = useAppStore((s) => s.setNafsiState);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const incrementTodayDhikr = useAppStore((s) => s.incrementTodayDhikr);

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row-reverse items-center justify-between">
          <View className="items-end">
            <Text style={{ color: colors.primary }} className="text-2xl font-bold">
              نَفْسِي
            </Text>
            <Text style={{ color: colors.textSecondary }} className="text-xs mt-0.5">
              {`مرحباً ${displayName} • المرحلة 1 مفعّلة بنجاح`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={toggleMute}
            activeOpacity={0.8}
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="w-11 h-11 rounded-2xl items-center justify-center"
          >
            {isMuted ? (
              <VolumeX size={20} color={colors.textMuted} />
            ) : (
              <Volume2 size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1.2,
          }}
          className="rounded-3xl p-4"
        >
          <Text
            style={{ color: colors.primary }}
            className="text-sm font-bold text-right mb-1"
          >
            أحوال النفس البشرية الواحدة (التأصيل الشرعي)
          </Text>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5 mb-3"
          >
            تتقلب النفس الواحدة في اليوم بين هذه الأحوال الثلاث فقط دون تقسيمات مبتدعة:
          </Text>

          <View className="gap-2">
            {SHARIA_STATES.map((item) => {
              const active = nafsiState === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => setNafsiState(item.key)}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: active ? colors.surfaceCard : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: active ? 1.5 : 1,
                  }}
                  className="rounded-2xl p-3 items-end"
                >
                  <Text
                    style={{ color: active ? colors.primary : colors.textPrimary }}
                    className="text-sm font-bold text-right"
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={{ color: colors.textSecondary }}
                    className="text-xs text-right mt-0.5"
                  >
                    {item.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-3xl p-4 items-center"
        >
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-center mb-1"
          >
            اختبار الحفظ المحلي المباشر في SQLite
          </Text>
          <Text
            style={{ color: colors.secondary }}
            className="text-3xl font-bold mb-3"
          >
            {todayDhikrCount}
          </Text>
          <TouchableOpacity
            onPress={() => incrementTodayDhikr(1)}
            activeOpacity={0.84}
            style={{ backgroundColor: colors.primary }}
            className="w-full py-3.5 rounded-2xl items-center"
          >
            <Text
              style={{ color: isDark ? '#050914' : '#FFFFFF' }}
              className="text-sm font-bold"
            >
              تسبيحة بالأنامل وحفظ فوري في SQLite
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
