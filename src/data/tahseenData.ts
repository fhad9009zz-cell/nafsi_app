import { KnowledgeItem } from '../components/DualKnowledgeCard';

export type TahseenCategory = 'all' | 'tahseen' | 'ruqyah';

export type TahseenSceneType =
  | 'three-domes-shield'
  | 'earth-sky-barrier'
  | 'kursi-night-fortress'
  | 'healing-breeze-relief'
  | 'tammat-camping-light'
  | 'seven-pain-fade';

export interface TahseenItem {
  id: string;
  group: 'tahseen' | 'ruqyah';
  shortTitle: string;
  title: string;
  timeWindow: string;
  dhikrText: string;
  targetCount: number;
  effectText: string;
  sourceAndGrading: string;
  practicalApplication: string;
  sceneType: TahseenSceneType;
  sceneHint: string;
  accentKey: 'tahseen' | 'quran' | 'tasbih' | 'duas' | 'nafsi' | 'sleep';
}

export const TAHSEEN_ITEMS: readonly TahseenItem[] = [
  {
    id: 'tahseen-muawwidhat',
    group: 'tahseen',
    shortTitle: 'الإخلاص والمعوذتان',
    title: 'سورة الإخلاص والمعوذتان صباحا ومساء',
    timeWindow: '3 مرات في الصباح والمساء',
    dhikrText: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    targetCount: 3,
    effectText: 'من قرأها ثلاث مرات حين يصبح وحين يمسي كفته من كل شيء بإذن الله.',
    sourceAndGrading: 'سنن أبي داود (5082)، وجامع الترمذي (3575)، وصححه الألباني.',
    practicalApplication: 'اقرأ السور الثلاث ثلاث مرات بعد الفجر وثلاثا بعد المغرب.',
    sceneType: 'three-domes-shield',
    sceneHint: 'ثلاث قباب نورانية متتالية تتكامل عند القراءة الثالثة لتكفي النفس من كل سوء.',
    accentKey: 'tahseen',
  },
  {
    id: 'tahseen-bismillah',
    group: 'tahseen',
    shortTitle: 'لا يضر مع اسمه شيء',
    title: 'التحصين من الضرر المفاجئ',
    timeWindow: '3 مرات صباحا ومساء',
    dhikrText:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    targetCount: 3,
    effectText: 'من قالها ثلاثا صباحا لم تصبه فجأة بلاء حتى يمسي، ومن قالها مساء لم تصبه فجأة بلاء حتى يصبح.',
    sourceAndGrading: 'سنن أبي داود (5088)، وجامع الترمذي (3388)، وصححه الألباني.',
    practicalApplication: 'حافظ عليها ثلاث مرات في بداية الصباح وثلاثا مع دخول المساء.',
    sceneType: 'earth-sky-barrier',
    sceneHint: 'حاجز ضوئي يمتد بين السماء والأرض فتتكسر عنده سهام الكدر والأذى.',
    accentKey: 'quran',
  },
  {
    id: 'tahseen-kursi',
    group: 'tahseen',
    shortTitle: 'آية الكرسي',
    title: 'آية الكرسي وحفظ الله المتواصل',
    timeWindow: 'دبر كل صلاة وعند النوم (مرة)',
    dhikrText:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ... وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    targetCount: 1,
    effectText: 'من قرأها عند نومه لم يزل عليه من الله حافظ حتى يصبح، ومن قرأها دبر كل صلاة لم يمنعه من دخول الجنة إلا أن يموت.',
    sourceAndGrading: 'سورة البقرة (255) • صحيح البخاري (2311، 5010)، وصحيح الجامع للنسائي (6464).',
    practicalApplication: 'اقرأها كاملة دبر كل فريضة وقبل إغماض عينيك كل ليلة.',
    sceneType: 'kursi-night-fortress',
    sceneHint: 'نور التوحيد في سكون الليل يغلف المحيط بهالة أمان رباني حتى الفجر.',
    accentKey: 'sleep',
  },
  {
    id: 'ruqyah-shifa',
    group: 'ruqyah',
    shortTitle: 'أذهب الباس',
    title: 'الرقية النبوية لطلب الشفاء وكشف البأس',
    timeWindow: 'عند المرض والألم',
    dhikrText:
      'أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، وَاشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
    targetCount: 3,
    effectText: 'كان النبي ﷺ يعوذ بعض أهله ويمسح بيده اليمنى داعيا بالشفاء التام الذي لا يغادر مرضا.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (5743)، وصحيح مسلم (2191) عن عائشة رضي الله عنها.',
    practicalApplication: 'ضع يدك على موضع الألم أو ارق نفسك وأهلك بهذا الدعاء الثابت مع اليقين بالله.',
    sceneType: 'healing-breeze-relief',
    sceneHint: 'وهج الألم الداكن يتبدد وتنساب مكانه موجات شفاء باردة وعافية.',
    accentKey: 'tasbih',
  },
  {
    id: 'ruqyah-tammat',
    group: 'ruqyah',
    shortTitle: 'كلمات الله التامات',
    title: 'التعوذ بكلمات الله التامات من الشرور',
    timeWindow: '3 مرات في المساء وعند نزول مكان',
    dhikrText: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    targetCount: 3,
    effectText: 'من نزل منزلا فقالها لم يضره شيء حتى يرتحل من منزله ذلك، وتحفظ المسلم في مسائه.',
    sourceAndGrading: 'صحيح مسلم (2708)، وتعويذ الحسن والحسين في صحيح البخاري (3371).',
    practicalApplication: 'عوذ بها نفسك وأهلك في المساء وعند السفر أو دخول مكان جديد.',
    sceneType: 'tammat-camping-light',
    sceneHint: 'نور خيمة الأمان يتسع في المساء وتنزاح الظلال عن محيطها.',
    accentKey: 'duas',
  },
  {
    id: 'ruqyah-seven-pain',
    group: 'ruqyah',
    shortTitle: 'رقية موضع الألم (7)',
    title: 'التعوذ بالله وقدرته على موضع الألم',
    timeWindow: 'عند الشعور بوجع في الجسد (7 مرات)',
    dhikrText: 'بِسْمِ اللَّهِ (ثلاثا) • أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (سبعا)',
    targetCount: 7,
    effectText: 'وصية نبوية لعثمان بن أبي العاص حين اشتكى وجعا في جسده، فأذهب الله ما به.',
    sourceAndGrading: 'صحيح مسلم رقم (2202).',
    practicalApplication: 'ضع يدك على مكان الألم وقل: بسم الله ثلاثا، ثم قل الدعاء سبع مرات.',
    sceneType: 'seven-pain-fade',
    sceneHint: 'سبع عقد توتر وألم تتفكك الواحدة تلو الأخرى حتى يصفو المحيط.',
    accentKey: 'nafsi',
  },
];

export function toTahseenKnowledgeItem(item: TahseenItem): KnowledgeItem {
  return {
    id: item.id,
    title: item.title,
    category: item.group === 'tahseen' ? 'التحصين اليومي' : 'الرقية الشرعية',
    badgeText: item.timeWindow,
    simpleSummary: item.dhikrText,
    detailedExplanation: item.effectText,
    sourceAndGrading: item.sourceAndGrading,
    practicalApplication: item.practicalApplication,
  };
}
