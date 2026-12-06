import { KnowledgeItem } from '../components/DualKnowledgeCard';

export type SleepSceneType =
  | 'wudu-right-side'
  | 'dust-bed-three'
  | 'three-kaff-light'
  | 'baqarah-shield-night'
  | 'good-dream-dawn'
  | 'bad-dream-turn';

export interface SleepTopicItem {
  id: string;
  group: 'sunnah' | 'dreams';
  shortTitle: string;
  title: string;
  timeWindow: string;
  dhikrOrAction: string;
  targetCount: number;
  effectText: string;
  sourceAndGrading: string;
  practicalApplication: string;
  sceneType: SleepSceneType;
  sceneHint: string;
  accentKey: 'sleep' | 'nafsi' | 'quran' | 'tasbih' | 'tahseen';
}

export const SLEEP_TOPICS: readonly SleepTopicItem[] = [
  {
    id: 'sleep-wudu',
    group: 'sunnah',
    shortTitle: 'الوضوء والشق الأيمن',
    title: 'الوضوء والنوم على الشق الأيمن وتفويض النفس',
    timeWindow: 'قبل النوم مباشرة (مرة واحدة)',
    dhikrOrAction:
      'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ',
    targetCount: 1,
    effectText: 'من بات على طهارة وقال هذا الدعاء فإن مات في ليلته مات على الفطرة، وإن أصبح أصاب خيرا.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (247) و(6311)، وصحيح مسلم (2710).',
    practicalApplication: 'توضأ وضوءك للصلاة ثم اضطجع على شقك الأيمن وقل هذا الدعاء واجعله آخر ما تتكلم به.',
    sceneType: 'wudu-right-side',
    sceneHint: 'طهارة الوضوء تغسل تعب اليوم ويسكن القلب على الشق الأيمن بأمان.',
    accentKey: 'quran',
  },
  {
    id: 'sleep-dust',
    group: 'sunnah',
    shortTitle: 'نفض الفراش (3)',
    title: 'نفض الفراش ثلاثا والذكر المأثور',
    timeWindow: 'عند الإيواء إلى الفراش (3 مرات)',
    dhikrOrAction:
      'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
    targetCount: 3,
    effectText: 'حفظ للفراش من الهوام والأذى، واستسلام كامل لرحمة الله وحفظه في المنام.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6320)، وصحيح مسلم (2714).',
    practicalApplication: 'انفض فراشك بطرف ثوبك ثلاث مرات مع التسمية ثم استلق قائلا هذا الذكر.',
    sceneType: 'dust-bed-three',
    sceneHint: 'ثلاث نقرات تنفض الغبار عن الفراش فيتألق نقيا مطمئنا.',
    accentKey: 'sleep',
  },
  {
    id: 'sleep-muawwidhat',
    group: 'sunnah',
    shortTitle: 'النفث بالمعوذات (3)',
    title: 'جمع الكفين والنفث بالإخلاص والمعوذتين',
    timeWindow: 'كل ليلة في الفراش (3 مرات)',
    dhikrOrAction: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    targetCount: 3,
    effectText: 'كان النبي ﷺ يجمع كفيه وينفث فيهما بالمعوذات الثلاث ويمسح ما استطاع من جسده ثلاث مرات.',
    sourceAndGrading: 'صحيح البخاري (5017) عن أم المؤمنين عائشة رضي الله عنها.',
    practicalApplication: 'اجمع كفيك، اقرأ السور الثلاث مع نفث لطيف، وامسح بهما رأسك ووجهك وجسدك ثلاث مرات.',
    sceneType: 'three-kaff-light',
    sceneHint: 'موجات نور السور الثلاث تمتد لتغمر السكينة محيطك كله.',
    accentKey: 'tahseen',
  },
  {
    id: 'sleep-baqarah-end',
    group: 'sunnah',
    shortTitle: 'خواتيم البقرة (2)',
    title: 'آخر آيتين من سورة البقرة في الليل',
    timeWindow: 'في الليل أو قبل النوم (آيتان)',
    dhikrOrAction:
      'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ... لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا... وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا',
    targetCount: 2,
    effectText: 'من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه من الشر والأذى وأجزأتاه في الأجر.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (5009)، وصحيح مسلم (807).',
    practicalApplication: 'اقرأ الآيتين (285 و286) من سورة البقرة بتدبر كل ليلة.',
    sceneType: 'baqarah-shield-night',
    sceneHint: 'قبة الكفاية والأمان تلتقي فيها الآيتان لحفظ ليلك.',
    accentKey: 'nafsi',
  },
  {
    id: 'dreams-good-vision',
    group: 'dreams',
    shortTitle: 'آداب الرؤيا الصالحة',
    title: 'كيف تتعامل مع الرؤيا الصالحة التي تسرّك؟',
    timeWindow: 'عند الاستيقاظ على رؤيا طيبة',
    dhikrOrAction: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ (حمد الله والاستبشار)',
    targetCount: 1,
    effectText: 'الرؤيا الصالحة من الله؛ فإذا رأى المؤمن ما يحب فليحمد الله عليها ولا يحدث بها إلا من يحب.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6985)، وصحيح مسلم (2261).',
    practicalApplication: 'اشكر الله على البشارة ولا تحدث بها إلا أهل الصلاح والمحبة.',
    sceneType: 'good-dream-dawn',
    sceneHint: 'فجر نقي وإشراقة مبشرة تبعث السكينة وحمد الله.',
    accentKey: 'nafsi',
  },
  {
    id: 'dreams-bad-dream',
    group: 'dreams',
    shortTitle: 'علاج الحلم المزعج (4)',
    title: 'الخطوات الأربع النبوية عند الحلم المزعج',
    timeWindow: 'عند الاستيقاظ من حلم مكروه (4 خطوات)',
    dhikrOrAction:
      '1. التعوذ بالله من الشيطان ومن شر ما رأى • 2. التفل اللطيف عن اليسار ثلاثا • 3. التحول عن الجنب • 4. عدم التحديث بها',
    targetCount: 4,
    effectText: 'من طبق هذه الخطوات النبوية الأربع لم تضره الرؤيا المكروهة بإذن الله أبدا.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6985، 6995)، وصحيح مسلم (2261، 2262).',
    practicalApplication: 'لا تبحث عن تفسيرات مقلقة للحلم السيئ؛ طبق السنن الأربع وعد إلى نومك مطمئنا.',
    sceneType: 'bad-dream-turn',
    sceneHint: 'سحابة الكابوس تنزاح مع كل خطوة نبوية حتى يعود الليل صافيا.',
    accentKey: 'tasbih',
  },
];

export function toSleepKnowledgeItem(item: SleepTopicItem): KnowledgeItem {
  return {
    id: item.id,
    title: item.title,
    category: item.group === 'sunnah' ? 'النوم والأحلام • سنن المنام' : 'النوم والأحلام • فقه الرؤيا',
    badgeText: item.timeWindow,
    simpleSummary: item.dhikrOrAction,
    detailedExplanation: item.effectText,
    sourceAndGrading: item.sourceAndGrading,
    practicalApplication: item.practicalApplication,
  };
}
