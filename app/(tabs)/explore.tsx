import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import {
  Sparkles,
  ShieldCheck,
  Moon,
  BookOpen,
  Compass,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react-native';

type ExploreModuleKey =
  | 'tasbih'
  | 'tahseen'
  | 'sleep'
  | 'sunan_modesty'
  | 'sharia_filter';

interface ExploreCardItem {
  key: ExploreModuleKey;
  title: string;
  desc: string;
  badge: string;
  accent: string;
  bgSoft: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}

const EXPLORE_CARDS: ExploreCardItem[] = [
  {
    key: 'tasbih',
    title: 'التسبيح بالأنامل',
    desc: 'تتبع التسبيح والاستغفار على مفاصل الأصابع كما ورد عن النبي ﷺ',
    badge: 'سنة نبوية',
    accent: '#059669',
    bgSoft: '#ECFDF5',
    Icon: Sparkles,
  },
  {
    key: 'tahseen',
    title: 'الأذكار والتحصين',
    desc: 'أذكار الصباح والمساء والرقية الشرعية الثابتة لحفظ النفس',
    badge: 'وقاية يومية',
    accent: '#0284C7',
    bgSoft: '#F0F9FF',
    Icon: ShieldCheck,
  },
  {
    key: 'sleep',
    title: 'النوم والرؤيا',
    desc: 'آداب النوم على الشق الأيمن، المعوذات، وضوابط الرؤى والأحلام',
    badge: 'سكينة الليل',
    accent: '#4F46E5',
    bgSoft: '#EEF2FF',
    Icon: Moon,
  },
  {
    key: 'sunan_modesty',
    title: 'السنن المهجورة',
    desc: 'إحياء السنن اليومية الخفيفة في المعاملات والستر والحياء',
    badge: 'اقتداء عملي',
    accent: '#D97706',
    bgSoft: '#FFFBEB',
    Icon: Compass,
  },
  {
    key: 'sharia_filter',
    title: 'فلتر الأحاديث',
    desc: 'تمييز الأحاديث الصحيحة في تزكية النفس من الضعيفة والموضوعة',
    badge: 'تأصيل شرعي',
    accent: '#DC2626',
    bgSoft: '#FEF2F2',
    Icon: BookOpen,
  },
];

export default function ExploreTab(): React.JSX.Element {
  const [activeModule, setActiveModule] = useState<ExploreModuleKey | null>(null);
  const [fingerCount, setFingerCount] = useState<number>(0);

  const handleFingerTap = () => {
    setFingerCount((prev) => (prev >= 33 ? 1 : prev + 1));
  };

  if (activeModule) {
    const currentCard = EXPLORE_CARDS.find((c) => c.key === activeModule);

    return (
      <SafeAreaView className="flex-1 bg-slate-50">
        <StatusBar barStyle="dark-content" />
        <View className="flex-row items-center justify-between px-5 py-4 bg-white border-b border-slate-100">
          <TouchableOpacity
            onPress={() => setActiveModule(null)}
            className="flex-row items-center px-3 py-2 rounded-xl bg-slate-100"
          >
            <ArrowRight size={18} color="#334155" />
            <Text className="mr-1.5 text-sm font-bold text-slate-700">رجوع</Text>
          </TouchableOpacity>
          <Text className="text-lg font-extrabold text-slate-900">
            {currentCard?.title}
          </Text>
          <View className="w-16" />
        </View>

        <ScrollView className="flex-1 p-5" contentContainerStyle={{ paddingBottom: 40 }}>
          {activeModule === 'tasbih' && (
            <View className="items-center p-6 bg-white rounded-3xl shadow-sm border border-emerald-100">
              <Text className="text-base font-bold text-emerald-700 mb-2">
                التسبيح بالأنامل (عقد الأصابع)
              </Text>
              <Text className="text-xs text-slate-500 text-center mb-6 leading-5">
                كان النبي ﷺ يعقد التسبيح بيمينه؛ مرر إبهامك على مفاصل أصابعك مع كل نقرة.
              </Text>

              <TouchableOpacity
                onPress={handleFingerTap}
                activeOpacity={0.8}
                className="w-44 h-44 rounded-full bg-emerald-50 border-4 border-emerald-500 items-center justify-center mb-6"
              >
                <Text className="text-4xl font-black text-emerald-700">
                  {fingerCount}
                </Text>
                <Text className="text-xs font-semibold text-emerald-600 mt-1">
                  من 33 تسبيحة
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setFingerCount(0)}
                className="px-5 py-2.5 rounded-xl bg-slate-100"
              >
                <Text className="text-xs font-bold text-slate-600">تصفير العداد</Text>
              </TouchableOpacity>
            </View>
          )}

          {activeModule === 'sharia_filter' && (
            <View className="space-y-4">
              <View className="p-5 bg-emerald-50 rounded-2xl border border-emerald-200">
                <View className="flex-row items-center mb-2">
                  <CheckCircle2 size={20} color="#059669" />
                  <Text className="mr-2 text-base font-bold text-emerald-900">
                    حديث صحيح معتمد
                  </Text>
                </View>
                <Text className="text-sm font-bold text-slate-800 mb-1">
                  «المُجَاهِدُ مَنْ جَاهَدَ نَفْسَهُ فِي اللَّهِ»
                </Text>
                <Text className="text-xs text-slate-600 leading-5">
                  رواه الترمذي وصححه الألباني: أصل مجاهدة النفس هو ترويضها على طاعة الله.
                </Text>
              </View>

              <View className="p-5 bg-rose-50 rounded-2xl border border-rose-200 mt-3">
                <View className="flex-row items-center mb-2">
                  <XCircle size={20} color="#DC2626" />
                  <Text className="mr-2 text-base font-bold text-rose-900">
                    تنبيه: حديث لا يصح نسبته للنبي ﷺ
                  </Text>
                </View>
                <Text className="text-sm font-bold text-slate-800 mb-1">
                  «رجعنا من الجهاد الأصغر إلى الجهاد الأكبر»
                </Text>
                <Text className="text-xs text-slate-600 leading-5">
                  قال ابن تيمية وابن حجر: لا أصل له مرفوعاً، وإنما هو من كلام بعض التابعين.
                </Text>
              </View>
            </View>
          )}

          {activeModule !== 'tasbih' && activeModule !== 'sharia_filter' && (
            <View className="p-6 bg-white rounded-3xl border border-slate-100">
              <Text className="text-base font-bold text-slate-900 mb-2">
                {currentCard?.title}
              </Text>
              <Text className="text-sm text-slate-600 leading-6">
                {currentCard?.desc}
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <StatusBar barStyle="dark-content" />
      <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="mb-6">
          <Text className="text-2xl font-black text-slate-900 text-right">
            استكشف رحلة النفس
          </Text>
          <Text className="text-sm text-slate-500 text-right mt-1">
            أقسام عملية موثقة لإحياء السنن وضبط النفس
          </Text>
        </View>

        <View className="flex-row flex-wrap justify-between">
          {EXPLORE_CARDS.map((card) => {
            const IconComponent = card.Icon;
            return (
              <TouchableOpacity
                key={card.key}
                onPress={() => setActiveModule(card.key)}
                activeOpacity={0.85}
                className="w-[48%] bg-white rounded-3xl p-4 mb-4 border border-slate-100 shadow-sm"
              >
                <View
                  style={{ backgroundColor: card.bgSoft }}
                  className="w-12 h-12 rounded-2xl items-center justify-center mb-3"
                >
                  <IconComponent size={24} color={card.accent} />
                </View>

                <View className="self-start px-2.5 py-1 rounded-full bg-slate-100 mb-2">
                  <Text className="text-[10px] font-bold text-slate-600">
                    {card.badge}
                  </Text>
                </View>

                <Text className="text-base font-extrabold text-slate-900 text-right mb-1">
                  {card.title}
                </Text>
                <Text className="text-xs text-slate-500 text-right leading-4">
                  {card.desc}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
