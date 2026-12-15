import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SihrFoundationsAndBidahSection } from '@/components/discovery/ModestyShieldSections';
import { RuqyahTrackerCard } from '@/components/discovery/RuqyahTrackerCard';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

type RuqyahTabId = 'ruqyah' | 'bidah';

const RUQYAH_TABS: { id: RuqyahTabId; label: string }[] = [
  { id: 'ruqyah', label: 'متتبع الرقية والسدر' },
  { id: 'bidah', label: 'السحر والتحصين والبدع' },
];

interface SihrVerseBlock {
  readonly id: string;
  readonly titleAr: string;
  readonly referenceAr: string;
  readonly noteAr: string;
  readonly textAr: string;
}

const SIHR_VERSES_BLOCKS: readonly SihrVerseBlock[] = [
  {
    id: 'araf_117_119',
    titleAr: 'آيات إبطال السحر من سورة الأعراف',
    referenceAr: 'سورة الأعراف (١١٧–١١٩)',
    noteAr: 'نصّ الشيخ ابن باز على قراءتها ضمن أخص وأنفَع آيات علاج السحر والعين والمس.',
    textAr:
      '﴿وَأَوْحَيْنَا إِلَى مُوسَى أَنْ أَلْقِ عَصَاكَ فَإِذَا هِيَ تَلْقَفُ مَا يَأْفِكُونَ ﴿١١٧﴾ فَوَقَعَ الْحَقُّ وَبَطَلَ مَا كَانُوا يَعْمَلُونَ ﴿١١٨﴾ فَغُلِبُوا هُنَالِكَ وَانْقَلَبُوا صَاغِرِينَ ﴿١١٩﴾﴾',
  },
  {
    id: 'yunus_79_82',
    titleAr: 'آيات إحقاق الحق وإبطال السحر من سورة يونس',
    referenceAr: 'سورة يونس (٧٩–٨٢)',
    noteAr: 'تُقرأ في الرقية المباشرة وعلى الماء المقروء لإبطال عمل المفسدين بإذن الله.',
    textAr:
      '﴿وَقَالَ فِرْعَوْنُ ائْتُونِي بِكُلِّ سَاحِرٍ عَلِيمٍ ﴿٧٩﴾ فَلَمَّا جَاءَ السَّحَرَةُ قَالَ لَهُمْ مُوسَى أَلْقُوا مَا أَنْتُمْ مُلْقُونَ ﴿٨٠﴾ فَلَمَّا أَلْقَوْا قَالَ مُوسَى مَا جِئْتُمْ بِهِ السِّحْرُ إِنَّ اللَّهَ سَيُبْطِلُهُ إِنَّ اللَّهَ لَا يُصْلِحُ عَمَلَ الْمُفْسِدِينَ ﴿٨١﴾ وَيُحِقُّ اللَّهُ الْحَقَّ بِكَلِمَاتِهِ وَلَوْ كَرِهَ الْمُجْرِمُونَ ﴿٨٢﴾﴾',
  },
  {
    id: 'taha_65_69',
    titleAr: 'آيات كشف تخييل السحرة من سورة طه',
    referenceAr: 'سورة طه (٦٥–٦٩)',
    noteAr: 'تُقرأ لإبطال كيد الساحر وتثبيت قلب المرقي على اليقين بالله.',
    textAr:
      '﴿قَالُوا يَا مُوسَى إِمَّا أَنْ تُلْقِيَ وَإِمَّا أَنْ نَكُونَ أَوَّلَ مَنْ أَلْقَى ﴿٦٥﴾ قَالَ بَلْ أَلْقُوا فَإِذَا حِبَالُهُمْ وَعِصِيُّهُمْ يُخَيَّلُ إِلَيْهِ مِنْ سِحْرِهِمْ أَنَّهَا تَسْعَى ﴿٦٦﴾ فَأَوْجَسَ فِي نَفْسِهِ خِيفَةً مُوسَى ﴿٦٧﴾ قُلْنَا لَا تَخَفْ إِنَّكَ أَنْتَ الْأَعْلَى ﴿٦٨﴾ وَأَلْقِ مَا فِي يَمِينِكَ تَلْقَفْ مَا صَنَعُوا إِنَّمَا صَنَعُوا كَيْدُ سَاحِرٍ وَلَا يُفْلِحُ السَّاحِرُ حَيْثُ أَتَى ﴿٦٩﴾﴾',
  },
  {
    id: 'shuara_43_48',
    titleAr: 'آيات غلبة آية موسى للسحرة من سورة الشعراء',
    referenceAr: 'سورة الشعراء (٤٣–٤٨)',
    noteAr: 'أشار الشيخ ابن باز إلى قراءتها مع نظائرها في الأعراف ويونس وطه كأنجع علاج للسحر.',
    textAr:
      '﴿قَالَ لَهُمْ مُوسَى أَلْقُوا مَا أَنْتُمْ مُلْقُونَ ﴿٤٣﴾ فَأَلْقَوْا حِبَالَهُمْ وَعِصِيَّهُمْ وَقَالُوا بِعِزَّةِ فِرْعَوْنَ إِنَّا لَنَحْنُ الْغَالِبُونَ ﴿٤٤﴾ فَأَلْقَى مُوسَى عَصَاهُ فَإِذَا هِيَ تَلْقَفُ مَا يَأْفِكُونَ ﴿٤٥﴾ فَأُلْقِيَ السَّحَرَةُ سَاجِدِينَ ﴿٤٦﴾ قَالُوا آمَنَّا بِرَبِّ الْعَالَمِينَ ﴿٤٧﴾ رَبِّ مُوسَى وَهَارُونَ ﴿٤٨﴾﴾',
  },
] as const;

interface GuidancePoint {
  readonly id: string;
  readonly titleAr: string;
  readonly bodyAr: string;
  readonly authorityAr: string;
}

const RUQYAH_GUIDANCE_POINTS: readonly GuidancePoint[] = [
  {
    id: 'nafth_masah',
    titleAr: '١. النفث والمسح وضوابط رقية النساء',
    bodyAr:
      'النفث نفخ لطيف مع ريق يسير يكون بعد القراءة لا قبلها، مع مسح الوجه وموضع الألم باليد اليمنى. ولا يجوز للراقي مس جسم المرأة الأجنبية أو وضع يده على رأسها من غير حائل إلا أن تكون من محارمه، ولا تُلزم بكشف وجهها للنفث، مع تحريم الخلوة بها.',
    authorityAr: 'الشيخ ابن باز والشيخ ابن عثيمين واللجنة الدائمة',
  },
  {
    id: 'water_sidr',
    titleAr: '٢. القراءة في الماء ووصفة ورق السدر',
    bodyAr:
      'تجوز القراءة والنفث في الماء للشرب والاغتسال. وفي علاج السحر والمحبوس عن زوجته أرشد ابن باز إلى دق سبع ورقات من السدر الأخضر وجعلها في ماء، والقراءة فيها بآية الكرسي والكافرون والإخلاص والمعوذتين وآيات السحر والأدعية المأثورة، ثم يشرب ثلاث حسوات ويغتسل بالباقي. ونبّهت اللجنة الدائمة إلى أن كتابة الآيات وشربها أو القراءة على ماء بالزعفران وتجفيف الأوراق لم يثبت عن النبي ﷺ وصحابته.',
    authorityAr: 'الشيخ ابن باز واللجنة الدائمة (فتوى ٦٧٧٩ و٢٠٣٦١)',
  },
  {
    id: 'olive_oil',
    titleAr: '٣. زيت الزيتون المقروء وحكم دخول الخلاء',
    bodyAr:
      'زيت الزيتون من شجرة مباركة والتداوي بدهنه بعد القراءة عليه نافع بإذن الله، ولا بأس بدهن الجسم بالزيت المقروء عليه ثم دخول الخلاء، كما يُستحب عند القدرة تنزيه ماء الغسل المقروء عن الجريان في مجاري البلاليع والحشوش.',
    authorityAr: 'الشيخ ابن باز واللجنة الدائمة (فتوى ٢٠٢٢٣)',
  },
  {
    id: 'aain_ghusl',
    titleAr: '٤. علاج العين باغتسال العائن للمعيون',
    bodyAr:
      'العين حق؛ فإذا عُرف العائن طُلب منه الاغتسال ووجب عليه الاستجابة لقوله ﷺ: «وَإِذَا اسْتُغْسِلْتُمْ فَاغْسِلُوا» (مسلم ٢١٨٨)؛ فيغسل وجهه ويديه ومرفقيه وركبتيه وأطراف رجليه وداخلة إزاره في قدح، ثم يُصب على المعيون من خلفه صبة واحدة، وإن لم يُعرف عُولج بالرقية والماء المقروء.',
    authorityAr: 'صحيح مسلم وفتاوى الشيخ ابن باز',
  },
  {
    id: 'tamaim_warning',
    titleAr: '٥. التحذير من التمائم والحروز والرقية بالمكبرات',
    bodyAr:
      'يحرم تعليق التمائم والحروز والدِّبل (إن اعتقد تقويتها للعلاقة) مطلقاً ولو كانت مكتوبة من القرآن الكريم؛ لعموم النهي وسد ذريعة الشرك وحماية القرآن من الامتهان في الخلاء والجماع. كما لا تجوز الرقية عبر مكبرات الصوت أو الهاتف أو التسجيلات أو الرقية الجماعية؛ بل تُقرأ على المريض مباشرة.',
    authorityAr: 'اللجنة الدائمة (١٢٥٧، ٤٧٩٨، ١٦٩٥١) وابن باز وابن عثيمين',
  },
] as const;

const SORCERER_SIGNS: readonly string[] = [
  'يسأل المريض عن اسمه واسم أمه أو عمره.',
  'يطلب أثراً شخصياً من ملابس المريض كقطعة ثوب أو شماغ أو فانيلة أو يأمر بتبييته عنده.',
  'يتمتم بكلام خفي أو يقرأ عزائم غير مفهومة أو ينادي الجن ويدعو غير الله.',
  'يكتب طلاسم وحروفاً مقطعة أو يعطي حجباً وتمائم فيها أسماء وكلمات مبهمة.',
  'يطلب ذبح حيوان بصفات وألوان معينة (كديك أسود) تقرباً للشياطين أو يأمر بالتلطيخ بالدم.',
  'يدعي علم الغيب أو يأمر المريض بإغماض عينيه ليخبره بما يرى من خيالات.',
] as const;

export default function RuqyahAndSihrScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [activeTab, setActiveTab] = useState<RuqyahTabId>('ruqyah');

  useEffect(() => {
    const t = params.tab;
    if (t === 'ruqyah' || t === 'bidah') setActiveTab(t);
  }, [params.tab]);

  const handleOpenInMushaf = (surah: number, ayah: number, page: number, label: string) => {
    const jump = prepareQuranJumpAndReturn({ surah, ayah, page }, label, '/ruqyah');
    router.push({ pathname: '/quran', params: jump });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
        <View className="flex-row items-center justify-center gap-2 flex-1">
          <ShieldCheck size={18} color={theme.coral} />
          <Text style={{ color: theme.textPrimary, lineHeight: 24 }} className="text-base font-black text-center">
            السحر والرقية الشرعية
          </Text>
        </View>
        <View className="w-9 h-9" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, borderBottomWidth: 1, borderBottomColor: theme.border }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' }}
      >
        {RUQYAH_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={{
                backgroundColor: active ? theme.coral : theme.surface,
                borderColor: active ? theme.coral : theme.border,
                minHeight: 40,
              }}
              className="rounded-full border px-4 py-2 justify-center items-center"
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, lineHeight: 20 }} className="text-xs font-bold">
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-3.5 mb-4">
          <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 font-medium">
            قسم مستقل للوقاية والتحصين بالرقية الشرعية المأثورة ووصفة السدر على منهج أهل السنة والجماعة، بعيداً عن الخرافات والبدع.
          </Text>
        </View>

        {activeTab === 'ruqyah' ? (
          <>
            <RuqyahTrackerCard onOpenInMushaf={handleOpenInMushaf} />

            {/* بطاقة آيات السحر مضبوطة بالشكل */}
            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 mt-4">
              <View className="flex-row items-center justify-between mb-2">
                <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-full border px-2.5 py-1">
                  <Text style={{ color: theme.coral }} className="text-[11px] font-bold">
                    مضبوطة بالشكل
                  </Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  آيات إبطال السحر الثابتة في الرقية
                </Text>
              </View>
              <Text style={{ color: theme.textPrimary, opacity: 0.8 }} className="text-xs text-right leading-5 mb-3">
                القرآن كله شفاء، وتُقرأ مع سورة الفاتحة (٧ مرات) وآية الكرسي وخواتيم البقرة والكافرون والإخلاص والمعوذتين (٣ مرات) الآيات الآتية:
              </Text>

              {SIHR_VERSES_BLOCKS.map((block) => (
                <View
                  key={block.id}
                  style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                  className="rounded-xl border p-3.5 mb-3"
                >
                  <View className="flex-row items-center justify-between mb-1.5">
                    <Text style={{ color: theme.coral }} className="text-[11px] font-bold">
                      {block.referenceAr}
                    </Text>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-extrabold text-right">
                      {block.titleAr}
                    </Text>
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-sm text-right leading-7 font-medium mb-2">
                    {block.textAr}
                  </Text>
                  <Text style={{ color: theme.textPrimary, opacity: 0.72 }} className="text-[11px] text-right leading-4">
                    {block.noteAr}
                  </Text>
                </View>
              ))}
            </View>

            {/* بطاقة إرشادية: صفة الرقية الشرعية الصحيحة عند ابن باز وابن عثيمين */}
            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 mt-4">
              <View className="flex-row items-center justify-between mb-2">
                <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-full border px-2.5 py-1">
                  <Text style={{ color: theme.coral }} className="text-[11px] font-bold">
                    منهج العلماء
                  </Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  صفة الرقية الشرعية الصحيحة وضوابطها
                </Text>
              </View>

              <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-xl border p-3 mb-3">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-extrabold text-right mb-1">
                  شروط جواز الرقية الثلاثة بالإجماع:
                </Text>
                <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                  ١) أن تكون بكلام الله أو أسمائه وصفاته أو الأدعية النبوية الصحيحة.{'\n'}
                  ٢) أن تكون باللسان العربي أو بما يُعرف معناه بلا ألفاظ مبهمة.{'\n'}
                  ٣) الاعتقاد بأنها سبب لا يؤثر بذاته بل بتقدير الله وإذنه وحده.
                </Text>
              </View>

              {RUQYAH_GUIDANCE_POINTS.map((point) => (
                <View
                  key={point.id}
                  style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                  className="rounded-xl border p-3.5 mb-2.5"
                >
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-extrabold text-right mb-1">
                    {point.titleAr}
                  </Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 mb-1.5">
                    {point.bodyAr}
                  </Text>
                  <Text style={{ color: theme.coral }} className="text-[11px] font-bold text-right">
                    المصدر: {point.authorityAr}
                  </Text>
                </View>
              ))}

              {/* علامات الساحر والمشعوذ */}
              <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-xl border p-3.5 mt-1">
                <Text style={{ color: theme.coral }} className="text-xs font-black text-right mb-1.5">
                  احذر الدجالين: أبرز علامات الساحر والمشعوذ المتستر بالرقية
                </Text>
                {SORCERER_SIGNS.map((sign, index) => (
                  <Text key={index} style={{ color: theme.textPrimary }} className="text-xs text-right leading-5 mb-1">
                    • {sign}
                  </Text>
                ))}
                <Text style={{ color: theme.textPrimary, opacity: 0.8 }} className="text-[11px] text-right leading-4 mt-1.5">
                  يحرم إتيان السحرة والكهنة والعرافين وحل السحر بالسحر؛ لقوله ﷺ: «مَنْ أَتَى عَرَّافًا فَسَأَلَهُ عَنْ شَيْءٍ لَمْ تُقْبَلْ لَهُ صَلَاةٌ أَرْبَعِينَ لَيْلَةً» (رواه مسلم).
                </Text>
              </View>
            </View>
          </>
        ) : null}

        {activeTab === 'bidah' ? <SihrFoundationsAndBidahSection /> : null}
        <SectionLinksStrip
          titleAr="أقسام مرتبطة بالتحصين والوقاية"
          links={[
            { labelAr: 'أذكار التحصين اليومية', pathname: '/duas', params: { tab: 'adhkar' }, tone: 'gold' },
            { labelAr: 'مرصد التحذير', pathname: '/duas', params: { tab: 'radar' }, tone: 'coral' },
            { labelAr: 'آداب الرؤيا والإسعاف', pathname: '/dreams', params: { tab: 'emergency', emergency: '1' }, tone: 'violet' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'sage' },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}