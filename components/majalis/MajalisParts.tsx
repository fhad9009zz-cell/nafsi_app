import { Crown, Lock, Users } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

export type MajlisCategory = 'my_room' | 'all' | 'quran' | 'quiz' | 'family';

export interface MajlisRoomItem {
  id: string;
  titleAr: string;
  topicAr: string;
  category: Exclude<MajlisCategory, 'all' | 'my_room'>;
  ownerId: string;
  ownerName: string;
  maxSeats: number;
}

export interface MajlisChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
}

export interface VisualRiddleItem {
  id: string;
  level: number;
  categoryLabel: string;
  visualSceneTitle: string;
  visualClueSummary: string;
  gradientColors: [string, string];
  badgeIcon: 'compass' | 'book' | 'sun' | 'moon' | 'sparkles';
  question: string;
  options: string[];
  correctIdx: number;
  explanationAr: string;
}

export const DEFAULT_MAJLIS_ROOMS: MajlisRoomItem[] = [
  {
    id: 'majlis-quran-kahf',
    titleAr: 'مجلس مدارسة القرآن والتدبر',
    topicAr: 'تبادل الفوائد والتفسير الميسر وعلامات الوقف عبر الشات المنظم',
    category: 'quran',
    ownerId: '16785863-83b3-4e48-ab30-8c1014e3b862',
    ownerName: 'مطور نفسي 1',
    maxSeats: 7,
  },
  {
    id: 'majlis-quiz-prophets',
    titleAr: 'ساحة الألغاز والمسابقات المصورة',
    topicAr: 'سلسلة ألغاز قرآنية وتأملية متتابعة النقاط في الشات الجماعي والفردي',
    category: 'quiz',
    ownerId: 'c321c3a2-135d-45b7-8569-087d2c6a004c',
    ownerName: 'مطور نفسي 2',
    maxSeats: 7,
  },
  {
    id: 'majlis-family-circle',
    titleAr: 'مجلس العائلة — تذكير ومتابعة يومية',
    topicAr: 'مساحة عائلية هادئة لمتابعة الأذكار والأوراد والألغاز النافعة',
    category: 'family',
    ownerId: 'system-family',
    ownerName: 'المشرف العائلي',
    maxSeats: 7,
  },
];

export const QUICK_CHAT_PHRASES = [
  'السلام عليكم ورحمة الله',
  'جزاكم الله خيراً',
  'سبحان الله وبحمده',
  'ما شاء الله تبارك الله',
  'أحسنت، بارك الله فيك',
];

export const MAJLIS_CATEGORY_TABS: { id: MajlisCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'my_room', label: 'غرفتي' },
  { id: 'quran', label: 'قرآن وتلاوة' },
  { id: 'quiz', label: 'مسابقات وألغاز' },
  { id: 'family', label: 'مجلس العائلة' },
];

export const VISUAL_RIDDLES_BANK: VisualRiddleItem[] = [
  {
    id: 'r1',
    level: 1,
    categoryLabel: 'لغز قرآني مصوّر • المرحلة 1',
    visualSceneTitle: 'سفينة خشبية تستقر فوق قمة جبل بعد انحسار الموج',
    visualClueSummary: 'أمواج عظيمة تهدأ، ومشهد جبل الجودي بعد النجاة وبداية حياة جديدة.',
    gradientColors: ['#1C3D5A', '#4E8098'],
    badgeIcon: 'compass',
    question: 'ما الدعاء القرآني الذي دعا به نبي الله نوح عليه السلام عند نزول السفينة؟',
    options: [
      'ربّ أنزلني منزلاً مباركاً وأنت خير المنزلين',
      'ربّ إني لما أنزلت إليّ من خير فقير',
      'ربّ اشرح لي صدري ويسر لي أمري',
    ],
    correctIdx: 0,
    explanationAr: 'قال تعالى في سورة المؤمنون (29): ﴿وَقُل رَّبِّ أَنزِلْنِي مُنزَلًا مُّبَارَكًا وَأَنتَ خَيْرُ الْمُنزِلِينَ﴾.',
  },
  {
    id: 'r2',
    level: 2,
    categoryLabel: 'لغز كوني مصوّر • المرحلة 2',
    visualSceneTitle: 'ثلاث ظلمات في أعماق محيط هادئ تتصاعد منه فقاعات نور',
    visualClueSummary: 'ظلمة الليل، وظلمة البحر، وظلمة بطن الحوت؛ وكلمة تسبيح أنجت صاحبها.',
    gradientColors: ['#0E1C36', '#284B70'],
    badgeIcon: 'moon',
    question: 'ما الدعوة التي استجاب الله بها في بطن الحوت ولا يدعو بها مسلم إلا استجيب له؟',
    options: [
      'لا حول ولا قوة إلا بالله',
      'لا إله إلا أنت سبحانك إني كنت من الظالمين',
      'حسبنا الله ونعم الوكيل',
    ],
    correctIdx: 1,
    explanationAr: 'دعوة ذي النون يونس عليه السلام في سورة الأنبياء (87)، وقد صح الحديث أن الله يستجيب لمن دعا بها.',
  },
  {
    id: 'r3',
    level: 3,
    categoryLabel: 'لغز علامات المصحف • المرحلة 3',
    visualSceneTitle: 'مصحف مفتوح يضيء فيه رمز صغير أعلى الكلمة يأمرك بالتوقف',
    visualClueSummary: 'موضع في القرآن الكريم إذا وصلت فيه القراءة تغير المعنى المقصود تماماً.',
    gradientColors: ['#4D3B1E', '#B8924A'],
    badgeIcon: 'book',
    question: 'أي علامة وقف في مصحف المدينة تلزمك بالوقف لأن الوصل يوهم خلاف المراد؟',
    options: ['صلى (الوصل أولى)', 'ج (الوقف الجائز)', 'مـ (الوقف اللازم)'],
    correctIdx: 2,
    explanationAr: 'مثل قوله تعالى: ﴿إِنَّمَا يَسْتَجِيبُ الَّذِينَ يَسْمَعُونَ ۘ وَالْمَوْتَىٰ يَبْعَثُهُمُ اللَّهُ﴾.',
  },
  {
    id: 'r4',
    level: 4,
    categoryLabel: 'لغز السنن المهجورة • المرحلة 4',
    visualSceneTitle: 'كفتا ميزان ذهبي ترجح فيها الكفة اليمنى بنور عشر أمثالها',
    visualClueSummary: 'صيغة قصيرة جداً دبر كل صلاة مفروضة تبلغ مع مئة النوم ألفين وخمسمئة حسنة في الميزان.',
    gradientColors: ['#254E3E', '#5E8C72'],
    badgeIcon: 'sparkles',
    question: 'ما عدد التكرارات في الصيغة العشرية المهجورة بعد كل صلاة؟',
    options: [
      '10 تسبيحات + 10 تحميدات + 10 تكبيرات (30 كلمة)',
      '11 تسبيحة + 11 تحميدة + 11 تكبيرة',
      '33 + 33 + 34 مع التهليل معاً',
    ],
    correctIdx: 0,
    explanationAr: 'العشرية ثابتة صحيحة، بينما صيغة 11×3 غير محفوظة عن النبي ﷺ، ولا يُجمع بين 34 والتهليل في جلسة واحدة.',
  },
  {
    id: 'r5',
    level: 5,
    categoryLabel: 'لغز طبيعة وآفاق • المرحلة 5',
    visualSceneTitle: 'شجرة في صحراء تتفجر تحتها عين ماء صافية وسط أرض رملية',
    visualClueSummary: 'نبي سقى للمرأتين ثم أوى إلى الظل معلناً افتقاره التام لربه.',
    gradientColors: ['#6E4D2E', '#C49A5B'],
    badgeIcon: 'sun',
    question: 'بماذا دعا موسى عليه السلام في ذلك الموقف في سورة القصص؟',
    options: [
      'ربّ إني لما أنزلت إليّ من خير فقير',
      'ربّ هب لي من الصالحين',
      'ربّ أوزعني أن أشكر نعمتك',
    ],
    correctIdx: 0,
    explanationAr: 'في سورة القصص (24): ﴿رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ﴾ فأبدله الله المأوى والأهل والعمل.',
  },
  {
    id: 'r6',
    level: 6,
    categoryLabel: 'لغز العقيدة والدعاء • المرحلة 6',
    visualSceneTitle: 'أفق سماوي رحب يتلألأ بنور الفجر والأسماء الحسنى الثابتة',
    visualClueSummary: 'قاعدة أهل العلم أن أسماء الله توقيفية لا يُسمى إلا بما ثبت في الكتاب أو صحيح السنة.',
    gradientColors: ['#3F2E56', '#7E6B9E'],
    badgeIcon: 'sparkles',
    question: 'أيّ اسمين من الأسماء التالية ثبتا بالنص الصحيح لله تعالى؟',
    options: [
      'الستار والعاطي',
      'الستير والمعطي',
      'الناصر والستار',
    ],
    correctIdx: 1,
    explanationAr: 'ثبت «الستير» في حديث أبي داود و«المعطي» في صحيح البخاري، ولم يثبت الستار ولا العاطي.',
  },
];

export function FacelessSeatAvatar({
  occupied,
  isModerator,
  isLocked,
  accentColor,
  bgColor,
}: {
  occupied: boolean;
  isModerator: boolean;
  isLocked: boolean;
  accentColor: string;
  bgColor: string;
}) {
  return (
    <View
      style={{
        backgroundColor: occupied ? bgColor : 'transparent',
        borderColor: isLocked
          ? '#C26D5B'
          : occupied
            ? accentColor
            : 'rgba(148,163,184,0.35)',
        borderWidth: occupied ? 2 : 1.5,
      }}
      className="w-12 h-12 rounded-full items-center justify-center overflow-hidden"
    >
      {isLocked ? (
        <Lock size={16} color="#C26D5B" />
      ) : occupied ? (
        <View className="items-center justify-end w-full h-full pt-1.5">
          <View
            style={{ backgroundColor: accentColor }}
            className="w-3.5 h-3.5 rounded-full mb-0.5"
          />
          <View
            style={{ backgroundColor: accentColor }}
            className="w-7 h-5 rounded-t-full opacity-90"
          />
        </View>
      ) : (
        <Users size={16} color="rgba(148,163,184,0.65)" />
      )}
      {isModerator && occupied ? (
        <View
          style={{ backgroundColor: '#B8924A' }}
          className="absolute -top-0.5 right-0 w-4 h-4 rounded-full items-center justify-center"
        >
          <Crown size={9} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}
