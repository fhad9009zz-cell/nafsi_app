import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowRight,
  BookCheck,
  HandHeart,
  Moon,
  Shield,
  Sun,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAppStore } from '../../src/store/useAppStore';
import { playNafsiInteraction } from '../../src/services/soundEngine';
import { DailyWirdScreen } from '../../src/screens/DailyWirdScreen';
import { TahseenScreen } from '../../src/screens/TahseenScreen';
import { SleepScreen } from '../../src/screens/SleepScreen';
import { TahseenShieldScene } from '../../src/components/visuals/TahseenShieldScene';
import { SleepRightSideScene } from '../../src/components/visuals/SleepRightSideScene';
import { UnifiedSunanModestyView } from '../../src/components/explore/UnifiedSunanModestyView';
import { ShariaFilterView } from '../../src/components/explore/ShariaFilterView';
import { HadithWarningModal } from '../../src/components/explore/HadithWarningModal';

type ExploreModuleKey =
  | 'tasbih'
  | 'tahseen'
  | 'sleep'
  | 'sunan_modesty'
  | 'sharia_filter';

const EXPLORE_CARDS: readonly {
  key: ExploreModuleKey;
  title: string;
  desc: string;
  badge: string;
  accent: string;
  Icon: typeof HandHeart;
}[] = [
  {
    key: 'tasbih',
    title: 'التسبيح بالأنامل والأذكار',
    desc: 'يد متحركة بالأنامل الـ 15 بدون سبحة خرز مع أوراد اليوم والاستغفار.',
    badge: 'التسبيح والذكر',
    accent: '#A78BFA',
    Icon: HandHeart,
  },
  {
    key: 'tahseen',
    title: 'الأذكار والتحصين والرقية',
    desc: 'التحصين اليومي والرقية الشرعية الثابتة مع الدرع النوراني التفاعلي.',
    badge: 'وقاية وحفظ',
    accent: '#2DD4BF',
    Icon: Shield,
  },
  {
    key: 'sleep',
    title: 'النوم والرؤيا والأحلام',
    desc: 'آداب المبيت على الشق الأيمن وفقه الرؤى الصالحة والأحلام.',
    badge: 'سكون الليل',
    accent: '#818CF8',
    Icon: Moon,
  },
  {
    key: 'sunan_modesty',
    title: 'السنن المهجورة والستر والأدعية',
    desc: 'إحياء السنن الثابتة، الستر وغض البصر والحياء، وأدعية الأنبياء.',
    badge: 'شامل وموحد',
    accent: '#F5C451',
    Icon: Sun,
  },
  {
    key: 'sharia_filter',
    title: 'التأصيل الشرعي وفلتر الأحاديث',
    desc: 'وحدة النفس الثلاثية، مبدأ الاعتدال، والتحذير من الأحاديث الموضوعة.',
    badge: 'نقاء المصدر',
    accent: '#FB923C',
    Icon: BookCheck,
  },
];

export default function ExploreTab(): React.JSX.Element {
  const { colors } = useTheme();
  const characterGender = useAppStore((s) => s.characterGender);
  const incrementTodayDhikr = useAppStore((s) => s.incrementTodayDhikr);

  const [activeModule, setActiveModule] = useState<ExploreModuleKey | null>(null);
  const [isHadithModalOpen, setIsHadithModalOpen] = useState<boolean>(false);
  const [shieldDemoCount, setShieldDemoCount] = useState<number>(0);
  const [sleepDemoCount, setSleepDemoCount] = useState<number>(0);

  useEffect(() => {
    if (!activeModule) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setActiveModule(null);
      return true;
    });
    return () => sub.remove();
  }, [activeModule]);

  const activeCardMeta = EXPLORE_CARDS.find((c) => c.key === activeModule);

  if (activeModule && activeCardMeta) {
    return (
      <SafeAreaView
        edges={['top']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            borderBottomWidth: 1,
          }}
          className="flex-row-reverse items-center justify-between px-4 py-3"
        >
          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('navigate');
              setActiveModule(null);
            }}
            activeOpacity={0.8}
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
              borderWidth: 1,
            }}
            className="flex-row-reverse items-center gap-1.5 px-3 py-1.5 rounded-xl"
          >
            <ArrowRight size={16} color={colors.primary} />
            <Text style={{ color: colors.primary }} className="text-xs font-bold">
              الاكتشاف
            </Text>
          </TouchableOpacity>

          <Text
            style={{ color: colors.textPrimary }}
            className="text-sm font-bold flex-1 text-left ml-3"
            numberOfLines={1}
          >
            {activeCardMeta.title}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          {activeModule === 'tasbih' && <DailyWirdScreen />}

          {activeModule === 'tahseen' && (
            <View style={{ flex: 1 }}>
              <View className="px-3.5 pt-3">
                <TahseenShieldScene
                  gender={characterGender}
                  count={shieldDemoCount}
                  target={3}
                  onTap={() => {
                    setShieldDemoCount((c) => (c >= 3 ? 0 : c + 1));
                    incrementTodayDhikr(1);
                  }}
                />
              </View>
              <TahseenScreen />
            </View>
          )}

          {activeModule === 'sleep' && (
            <View style={{ flex: 1 }}>
              <View className="px-3.5 pt-3">
                <SleepRightSideScene
                  gender={characterGender}
                  count={sleepDemoCount}
                  target={3}
                  onTap={() => {
                    setSleepDemoCount((c) => (c >= 3 ? 0 : c + 1));
                    incrementTodayDhikr(1);
                  }}
                />
              </View>
              <SleepScreen />
            </View>
          )}

          {activeModule === 'sunan_modesty' && <UnifiedSunanModestyView />}
          {activeModule === 'sharia_filter' && <ShariaFilterView />}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-end">
          <Text style={{ color: colors.primary }} className="text-2xl font-bold">
            الاكتشاف
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-xs mt-0.5 text-right">
            الأقسام العلمية والعملية الموحدة على الكتاب والسنة الصحيحة
          </Text>
        </View>

        {/* زر نافذة التنبيه السريعة للأحاديث الموضوعة والضعيفة */}
        <TouchableOpacity
          onPress={() => setIsHadithModalOpen(true)}
          activeOpacity={0.85}
          style={{
            backgroundColor: colors.surface,
            borderColor: '#FB923C',
            borderWidth: 1.3,
          }}
          className="rounded-2xl p-3.5 flex-row-reverse items-center justify-between"
        >
          <View className="flex-row-reverse items-center gap-2.5 flex-1">
            <AlertTriangle size={18} color="#FB923C" />
            <View className="items-end flex-1">
              <Text style={{ color: '#FB923C' }} className="text-xs font-bold">
                تنبيه مهم: فلتر الأحاديث الموضوعة والضعيفة
              </Text>
              <Text style={{ color: colors.textSecondary }} className="text-[11px] text-right mt-0.5">
                تحقق قبل نشر: «أعدى عدوك نفسك»، «من عرف نفسه»، «الجهاد الأكبر»
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* شبكة البطاقات التفاعلية (2 في الصف + بطاقة التأصيل العريضة) */}
        <View className="flex-row-reverse flex-wrap justify-between gap-y-3">
          {EXPLORE_CARDS.map((card, idx) => {
            const IconComponent = card.Icon;
            const isFullWidth = idx === EXPLORE_CARDS.length - 1;
            return (
              <TouchableOpacity
                key={card.key}
                onPress={() => {
                  void playNafsiInteraction('navigate');
                  setActiveModule(card.key);
                }}
                activeOpacity={0.84}
                style={{
                  width: isFullWidth ? '100%' : '48.5%',
                  backgroundColor: colors.surface,
                  borderColor: card.accent,
                  borderWidth: 1.2,
                }}
                className="rounded-3xl p-4 items-end justify-between"
              >
                <View className="w-full flex-row-reverse items-center justify-between mb-2.5">
                  <View
                    style={{
                      backgroundColor: colors.surfaceCard,
                      borderColor: card.accent,
                      borderWidth: 1,
                    }}
                    className="w-10 h-10 rounded-2xl items-center justify-center"
                  >
                    <IconComponent size={20} color={card.accent} />
                  </View>
                  <View
                    style={{ backgroundColor: colors.surfaceCard }}
                    className="px-2 py-0.5 rounded-full"
                  >
                    <Text style={{ color: card.accent }} className="text-[10px] font-bold">
                      {card.badge}
                    </Text>
                  </View>
                </View>

                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-sm font-bold text-right"
                >
                  {card.title}
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[11px] text-right leading-4 mt-1"
                >
                  {card.desc}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <HadithWarningModal
        visible={isHadithModalOpen}
        onClose={() => setIsHadithModalOpen(false)}
      />
    </SafeAreaView>
  );
}
