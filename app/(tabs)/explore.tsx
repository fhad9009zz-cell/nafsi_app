import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookCheck,
  HandHeart,
  Moon,
  Shield,
  Sun,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';

const EXPLORE_CARDS = [
  {
    id: 'fingers',
    title: 'التسبيح بالأنامل',
    desc: 'يد متحركة بالأنامل بدون سبحة خرز مع موجة نورانية هادئة.',
    Icon: HandHeart,
  },
  {
    id: 'adhkar-tahseen',
    title: 'الأذكار والتحصين والرقية',
    desc: 'أذكار الصباح والمساء والرقية الثابتة بدرع نوراني تفاعلي.',
    Icon: Shield,
  },
  {
    id: 'sleep-dreams',
    title: 'النوم والرؤيا والأحلام',
    desc: 'آداب المبيت على الشق الأيمن وفقه الرؤى والأحلام.',
    Icon: Moon,
  },
  {
    id: 'sunan-modesty',
    title: 'السنن المهجورة والستر',
    desc: 'إحياء السنن الثابتة وغض البصر والحياء.',
    Icon: Sun,
  },
  {
    id: 'hadith-filter',
    title: 'التأصيل الشرعي وفلتر الأحاديث',
    desc: 'تحذير علمي واضح من الأحاديث الموضوعة والضعيفة.',
    Icon: BookCheck,
  },
] as const;

export default function ExploreTab(): React.JSX.Element {
  const { colors } = useTheme();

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
          الاكتشاف
        </Text>
        <Text
          style={{ color: colors.textSecondary }}
          className="text-xs text-right mb-1"
        >
          الأقسام المدمجة والمنظمة — تُفعّل شاشاتها التفاعلية في المراحل 3 و 4
        </Text>

        {EXPLORE_CARDS.map((card) => {
          const IconComponent = card.Icon;
          return (
            <View
              key={card.id}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-2xl p-4 flex-row-reverse items-center gap-3"
            >
              <View
                style={{
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.primary,
                  borderWidth: 1,
                }}
                className="w-11 h-11 rounded-2xl items-center justify-center"
              >
                <IconComponent size={20} color={colors.primary} />
              </View>
              <View className="flex-1 items-end">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-sm font-bold text-right"
                >
                  {card.title}
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-xs text-right mt-1 leading-5"
                >
                  {card.desc}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
