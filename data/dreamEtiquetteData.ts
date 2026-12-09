import type { HadithGrade } from '@/types/nafsi';

export interface DreamCategoryCard {
  id: 'good_dream' | 'bad_dream' | 'muddled_dreams';
  titleAr: string;
  sourceAr: string;
  rulingAr: string;
  tellOthersRuleAr: string;
  evidenceAr: string;
  grade: HadithGrade;
}

export interface NightmareStepItem {
  stepNumber: number;
  titleAr: string;
  actionAr: string;
  sourceAr: string;
}

export interface DreamModelItem {
  id: string;
  titleAr: string;
  summaryAr: string;
  sourceRefAr: string;
  quranRef?: { surah: number; ayah: number; labelAr: string };
}

export const DREAM_THREE_TYPES: readonly DreamCategoryCard[] = [
  {
    id: 'good_dream',
    titleAr: '1. الرؤيا الصالحة (البشارة)',
    sourceAr: 'من الله تعالى (جزء من 46 جزءاً من النبوة)',
    rulingAr: 'تسر المؤمن ولا تغرّه، ولا تُبنى عليها أحكام شرعية، ويزداد صدقها بصدق الحديث وأكل الحلال والطهارة والأسحار.',
    tellOthersRuleAr: 'يُحمد الله عليها، وتُخبر بها من تحب فقط دون من تخشى حسده أو عداوته.',
    evidenceAr: 'متفق عليه: «الرؤيا الصالحة من الله، والحلم من الشيطان» (البخاري 6986 ومسلم 2261).',
    grade: 'sahih',
  },
  {
    id: 'bad_dream',
    titleAr: '2. الحُلُم المكروه والمفزع',
    sourceAr: 'تلاعب من الشيطان وتخويف ليحزن المؤمن',
    rulingAr: 'يُهمل تماماً ويُتعامل معه بالخطوات النبوية الست؛ ولا يجوز التشاؤم منه أو سؤال معبّر عنه.',
    tellOthersRuleAr: 'الكتمان المطلق: لا يُحكى لأحد بتاتاً (لا لقريب ولا لعالم)، فإنها لا تضره بإذن الله.',
    evidenceAr: 'صحيح مسلم (2261): «فلا يحدث بها أحداً فإنها لن تضره» وزجر النبي ﷺ الأعرابي عن قص تلاعب الشيطان.',
    grade: 'sahih',
  },
  {
    id: 'muddled_dreams',
    titleAr: '3. أضغاث الأحلام (حديث النفس)',
    sourceAr: 'أخلاط الذاكرة والمخاوف والمشاغل اليومية',
    rulingAr: 'لا تأويل لها أصلاً ولا أثر لها في الواقع؛ فلا تنشغل بها ولا تدع الوسوسة تكدر يومك.',
    tellOthersRuleAr: 'تُترك وتُنسى، ويُقبل المؤمن على ذكر الله وأعماله النافعة في اليقظة.',
    evidenceAr: 'قول الله عن الملأ: ﴿أَضْغَاثُ أَحْلَامٍ﴾ [يوسف: 44] وتقرير الحافظ ابن حجر في الفتح.',
    grade: 'sahih',
  },
];

export const NIGHTMARE_SIX_STEPS: readonly NightmareStepItem[] = [
  { stepNumber: 1, titleAr: 'استحضر أنها من الشيطان', actionAr: 'تيقّن أن الحلم المزعج تلاعب من الشيطان ليحزنك، فلا تلتفت إليه ولا تتشاءم.', sourceAr: 'متفق عليه' },
  { stepNumber: 2, titleAr: 'انفث عن يسارك ثلاثاً', actionAr: 'انفث أو اتفل تفلاً يسيراً عن جهة يسارك ثلاث مرات.', sourceAr: 'صحيح مسلم (2261)' },
  { stepNumber: 3, titleAr: 'استعذ بالله ثلاثاً', actionAr: 'قل: أعوذ بالله من الشيطان الرجيم، ومن شر ما رأيت (3 مرات).', sourceAr: 'البخاري ومسلم' },
  { stepNumber: 4, titleAr: 'تحوّل عن جنبك', actionAr: 'انقلب من الجنب الذي كنت نائماً عليه إلى الجنب الآخر.', sourceAr: 'صحيح مسلم (2262)' },
  { stepNumber: 5, titleAr: 'اكتمها عن كل أحد', actionAr: 'لا تقصّها على أي شخص مطلقاً — لا عالم ولا قريب — فإنها لن تضرك بإذن الله.', sourceAr: 'صحيح مسلم (2261)' },
  { stepNumber: 6, titleAr: 'توضأ وصلِّ ركعتين', actionAr: 'قم وتوضأ وصلِّ لله ركعتين إن تيسّر ذلك، خاصة إن انقطع نومك في جوف الليل.', sourceAr: 'صحيح مسلم (2263)' },
];

export const DREAM_SCHOLAR_GUIDANCE = [
  {
    id: 'no_ai_interpreter',
    titleAr: 'منع مفسر الأحلام الآلي وكتب الرموز',
    bodyAr: 'يُمنع في «نفسي» أي مفسر آلي أو قاموس رموز أو مجالس تعبير؛ فقد قرر الشيخ ابن باز رحمه الله أن التعبير بغير علم إثم كالفتوى بغير علم، ونبّه الشيخ ابن عثيمين رحمه الله إلى خطأ الاعتماد على الكتب المنسوبة لابن سيرين، وأن تتبع المنامات يفتح باب تلاعب الشيطان.',
    sourceAr: 'فتاوى ابن باز وابن عثيمين رحمهما الله',
  },
  {
    id: 'specialist_distinction',
    titleAr: 'متى يُسأل العابر الصالح؟ ومتى يُحرم القص؟',
    bodyAr: 'في الحلم المكروه: يُحرم قصه أو الذهاب لمختص امتثالاً للأمر النبوي بالكتمان المطلق. أما الرؤيا الصالحة التي تكررت أو احتيج لفهمها: فيجوز سؤال «عابر صالح ذي علم وبصيرة بالكتاب والسنة ومجرَّب الإصابة» مع اليقين أنها تسر ولا تغر.',
    sourceAr: 'التأصيل الفقهي والفتاوى السعودية المعتمدة',
  },
] as const;

export const DREAM_QURAN_MODELS: readonly DreamModelItem[] = [
  {
    id: 'prophets_revelation',
    titleAr: 'رؤيا الأنبياء وحي معصوم',
    summaryAr: 'رؤيا إبراهيم عليه السلام في الصافات ورؤيا يوسف عليه السلام ودخول مكة للرسول ﷺ حق ووحي، وأما غير الأنبياء فتُعرض على الشرع.',
    sourceRefAr: 'سورة الصافات: 105 • يوسف: 100 • الفتح: 27',
    quranRef: { surah: 48, ayah: 27, labelAr: 'الفتح: 27' },
  },
  {
    id: 'seeing_prophet_and_creed',
    titleAr: 'رؤية النبي ﷺ وعقيدة التوحيد',
    summaryAr: 'رؤية النبي ﷺ حق لمن رآه على صورته الخِلقية الثابتة، ولا تغني عن اتباع سنته. والله تعالى ﴿لَيْسَ كَمِثْلِهِ شَيْءٌ﴾ ولا يُشبهه ما قد يتخيله النائم.',
    sourceRefAr: 'صحيح البخاري (6993) والشورى: 11',
    quranRef: { surah: 42, ayah: 11, labelAr: 'الشورى: 11' },
  },
];
