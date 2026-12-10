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

export interface MajlisSafePing {
  id: string;
  senderName: string;
  phrase: string;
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
  quranRef?: { surah: number; ayah: number };
}

export const SAFE_MAJLIS_PINGS: readonly string[] = [
  'السلام عليكم ورحمة الله وبركاته',
  'بارك الله فيكم ونفع بكم',
  'سبحان الله وبحمده سبحان الله العظيم',
  'جزاكم الله خيراً على الصحبة الصالحة',
  'أحسنتم، ثبتنا الله وإياكم على الحق',
];

export const MAJLIS_CREATE_TEMPLATES: readonly { titleAr: string; topicAr: string; category: 'quran' | 'quiz' | 'family' }[] = [
  { titleAr: 'حلقة تدبر سورة الكهف', topicAr: 'مسابقة وتأمل في معاني سورة الكهف والسنن النبوية', category: 'quran' },
  { titleAr: 'مسابقة العقيدة والسنن', topicAr: 'أسئلة تفاعلية منضبطة في التوحيد والأسماء الحسنى والسنن', category: 'quiz' },
  { titleAr: 'مجلس العائلة والذكر', topicAr: 'صحبة عائلية هادئة للتشجيع المنضبط على الأذكار والأوراد', category: 'family' },
];

export const DEFAULT_MAJLIS_ROOMS: MajlisRoomItem[] = [
  {
    id: 'majlis-quran-kahf',
    titleAr: 'حلقة مدارسة القرآن والتدبر',
    topicAr: 'مسابقات التفسير الميسر وعلامات الوقف والتشجيع المنضبط بلا محادثة حرة',
    category: 'quran',
    ownerId: '16785863-83b3-4e48-ab30-8c1014e3b862',
    ownerName: 'المشرف العلمي 1',
    maxSeats: 7,
  },
  {
    id: 'majlis-quiz-prophets',
    titleAr: 'ساحة المسابقات والسنن المصوّرة',
    topicAr: 'سلسلة مسابقات قرآنية وعقدية موثقة لصحبة الخير والتنافس المحمود',
    category: 'quiz',
    ownerId: 'c321c3a2-135d-45b7-8569-087d2c6a004c',
    ownerName: 'المشرف العلمي 2',
    maxSeats: 7,
  },
  {
    id: 'majlis-family-circle',
    titleAr: 'مجلس العائلة — صحبة ومتابعة يومية',
    topicAr: 'مساحة عائلية هادئة للمسابقات النافعة والتذكير بالسنن بلا شات حر',
    category: 'family',
    ownerId: 'system-family',
    ownerName: 'المشرف العائلي',
    maxSeats: 7,
  },
];

export const MAJLIS_CATEGORY_TABS: { id: MajlisCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'my_room', label: 'مجلسي' },
  { id: 'quran', label: 'قرآن وتلاوة' },
  { id: 'quiz', label: 'مسابقات وعلم' },
  { id: 'family', label: 'مجلس العائلة' },
];

export const VISUAL_RIDDLES_BANK: VisualRiddleItem[] = [
  {
    id: 'r1', level: 1, categoryLabel: 'مسابقة قرآنية • ١', visualSceneTitle: 'سفينة تستقر فوق الجبل بعد انحسار الموج',
    visualClueSummary: 'نجاة مؤمنين ودعاء مأثور عند النزول والبركة.', gradientColors: ['#1C3D5A', '#4E8098'], badgeIcon: 'compass',
    question: 'ما الدعاء القرآني الذي دعا به نبي الله نوح عليه السلام عند نزول السفينة؟',
    options: ['ربّ أنزلني منزلاً مباركاً وأنت خير المنزلين', 'ربّ إني لما أنزلت إليّ من خير فقير', 'ربّ اشرح لي صدري ويسر لي أمري'],
    correctIdx: 0, explanationAr: 'ثبت في سورة المؤمنون (آية 29)؛ وهو دعاء جامع لبركة المنزل والمقام.', quranRef: { surah: 23, ayah: 29 },
  },
  {
    id: 'r2', level: 2, categoryLabel: 'مسابقة قرآنية • ٢', visualSceneTitle: 'ثلاث ظلمات في أعماق البحر تتصاعد منها أنوار التوحيد',
    visualClueSummary: 'ظلمة الليل والبحر وبطن الحوت؛ وكلمة تسبيح أنجت صاحبها.', gradientColors: ['#0E1C36', '#284B70'], badgeIcon: 'moon',
    question: 'ما الدعوة التي استجاب الله بها في بطن الحوت ولا يدعو بها مسلم إلا استجيب له؟',
    options: ['لا حول ولا قوة إلا بالله', 'لا إله إلا أنت سبحانك إني كنت من الظالمين', 'حسبنا الله ونعم الوكيل'],
    correctIdx: 1, explanationAr: 'دعوة ذي النون يونس عليه السلام في سورة الأنبياء (آية 87)، وصح الحديث بفضلها.', quranRef: { surah: 21, ayah: 87 },
  },
  {
    id: 'r3', level: 3, categoryLabel: 'علامات المصحف • ٣', visualSceneTitle: 'مصحف مفتوح يضيء فيه رمز صغير يأمرك بالوقف',
    visualClueSummary: 'موضع إذا وصلت فيه القراءة أوهم معنىً غير المراد.', gradientColors: ['#4D3B1E', '#B8924A'], badgeIcon: 'book',
    question: 'أي علامة وقف في مصحف المدينة تلزمك بالوقف لأن الوصل يوهم خلاف المراد؟',
    options: ['صلى (الوصل أولى)', 'ج (الوقف الجائز)', 'مـ (الوقف اللازم)'],
    correctIdx: 2, explanationAr: 'علامة الوقف اللازم في سورة الأنعام (آية 36) تفصل استجابة المؤمنين عن بعث الله للموتى.', quranRef: { surah: 6, ayah: 36 },
  },
  {
    id: 'r4', level: 4, categoryLabel: 'السنن الثابتة • ٤', visualSceneTitle: 'كفتا ميزان ترجح إحداهما بعشر أمثالها',
    visualClueSummary: 'صيغة قصيرة دبر كل صلاة مفروضة تبلغ مئةً وخمسين في اللسان وألفاً وخمسمئة في الميزان.', gradientColors: ['#254E3E', '#5E8C72'], badgeIcon: 'sparkles',
    question: 'ما عدد التكرارات في الصيغة العشرية الثابتة دبر كل صلاة؟',
    options: ['10 تسبيحات + 10 تحميدات + 10 تكبيرات', '11 تسبيحة + 11 تحميدة + 11 تكبيرة', '33 + 33 + 34 مع التهليل في جلسة واحدة'],
    correctIdx: 0, explanationAr: 'العشرية ثابتة في السنن وصححها أهل العلم كالألباني وابن باز، بينما صيغة 11×3 لا تثبت.',
  },
  {
    id: 'r5', level: 5, categoryLabel: 'قصص الأنبياء • ٥', visualSceneTitle: 'ظل شجرة وعين ماء صافية في أرض مدين',
    visualClueSummary: 'نبي سقى للمرأتين ثم أوى إلى الظل معلناً افتقاره التام لربه.', gradientColors: ['#6E4D2E', '#C49A5B'], badgeIcon: 'sun',
    question: 'بماذا دعا موسى عليه السلام في ذلك الموقف في سورة القصص؟',
    options: ['ربّ إني لما أنزلت إليّ من خير فقير', 'ربّ هب لي من الصالحين', 'ربّ أوزعني أن أشكر نعمتك'],
    correctIdx: 0, explanationAr: 'في سورة القصص (آية 24)؛ أعلن حاجته إلى ربه فأبدله الله المأوى والأهل والعمل.', quranRef: { surah: 28, ayah: 24 },
  },
  {
    id: 'r6', level: 6, categoryLabel: 'العقيدة والتوحيد • ٦', visualSceneTitle: 'أفق هادئ يتلألأ بالأسماء الحسنى التوقيفية',
    visualClueSummary: 'قاعدة أهل السنة أن أسماء الله توقيفية لا تثبت إلا بالكتاب أو صحيح السنة.', gradientColors: ['#3F2E56', '#7E6B9E'], badgeIcon: 'sparkles',
    question: 'أيّ اسمين من الأسماء التالية ثبتا بالنص الصحيح لله تعالى؟',
    options: ['الستار والعاطي', 'الستير والمعطي', 'الناصر والستار'],
    correctIdx: 1, explanationAr: 'ثبت «الستير» في حديث أبي داود وصححه الألباني و«المعطي» في صحيح البخاري، ولم يثبت الستار ولا العاطي.',
  },
  {
    id: 'r7', level: 7, categoryLabel: 'فضل السور والآيات • ٧', visualSceneTitle: 'أعظم آية في كتاب الله تحفظ العبد بإذنه',
    visualClueSummary: 'فيها إثبات وحدانية الله والقيومية والعلم المحيط والكرسي العظيم.', gradientColors: ['#1D4037', '#5E8C72'], badgeIcon: 'book',
    question: 'ما أعظم آية في كتاب الله كما أخبر النبي ﷺ أُبي بن كعب رضي الله عنه؟',
    options: ['آية الدين', 'آية الكرسي', 'خواتيم الحشر'],
    correctIdx: 1, explanationAr: 'آية الكرسي في سورة البقرة (آية 255)؛ وهي أعظم آية في القرآن بنص صحيح مسلم.', quranRef: { surah: 2, ayah: 255 },
  },
  {
    id: 'r8', level: 8, categoryLabel: 'كنوز الذكر • ٨', visualSceneTitle: 'ذكر عظيم هو كنز من كنوز الجنة',
    visualClueSummary: 'كلمة تسليم وتبرؤ من الحول والطول إلا بإعانة الله وتوفيقه.', gradientColors: ['#3B4C2A', '#7A8C4A'], badgeIcon: 'sparkles',
    question: 'ما الكلمة التي أخبر النبي ﷺ أنها كنز من كنوز الجنة (متفق عليه)؟',
    options: ['لا حول ولا قوة إلا بالله', 'أستغفر الله العظيم', 'سبحان الله والحمد لله'],
    correctIdx: 0, explanationAr: 'أوصى النبي ﷺ أبا موسى الأشعري بها؛ وهي كلمة استسلام وتفويض وتوكّل على الله وحده.',
  },
  {
    id: 'r9', level: 9, categoryLabel: 'السنن الأسبوعية • ٩', visualSceneTitle: 'نور يمتد للمسلم ما بين الجمعتين',
    visualClueSummary: 'سورة مكية عظيمة فيها قصة الفتية وموسى والخضر وذي القرنين.', gradientColors: ['#243B55', '#5C7B99'], badgeIcon: 'sun',
    question: 'ما السورة التي من قرأها يوم الجمعة أضاء له من النور ما بين الجمعتين؟',
    options: ['سورة الواقعة', 'سورة الكهف', 'سورة الدخان'],
    correctIdx: 1, explanationAr: 'سورة الكهف؛ وفيها دعاء الفتية بالهداية والرشاد في آية 10، وقد صح حديث قراءتها يوم الجمعة.', quranRef: { surah: 18, ayah: 10 },
  },
  {
    id: 'r10', level: 10, categoryLabel: 'الأذكار اليومية • ١٠', visualSceneTitle: 'سيد الاستغفار في الصباح والمساء',
    visualClueSummary: 'جمع بين توحيد الله والاعتراف بالنعمة والإقرار بالذنب وطلب المغفرة.', gradientColors: ['#4A2E35', '#8C5E66'], badgeIcon: 'moon',
    question: 'ما شَرْط نيل وعد الجنة لمن قال سيد الاستغفار في يومه أو ليلته (في صحيح البخاري)؟',
    options: ['أن يقوله موقناً به صادقاً من قلبه', 'أن يكرره مئة مرة بلفظ معين', 'أن يقرأه في صلاة الضحى فقط'],
    correctIdx: 0, explanationAr: 'في صحيح البخاري: «من قالها من النهار موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة».',
  },
];
