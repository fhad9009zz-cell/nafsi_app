import type { VisualPeriodKey } from '../utils/nafsiTimeEngine';
import type { NafsiShariaState } from '../store/useAppStore';

export interface JourneyStepItem {
  stepNumber: 1 | 2 | 3;
  title: string;
  actionHint: string;
  evidence: string;
}

export interface PropheticLiveWindow {
  period: VisualPeriodKey;
  liveTitle: string;
  propheticPractice: string;
  sourceRef: string;
  balanceNote: string;
  steps: [JourneyStepItem, JourneyStepItem, JourneyStepItem];
}

export interface VoidBreakMission {
  id: string;
  title: string;
  durationSec: number;
  instruction: string;
  propheticAnchor: string;
  sourceRef: string;
}

export interface ShariaSoulStateMeta {
  key: NafsiShariaState;
  label: string;
  shortTag: string;
  description: string;
  verseRef: string;
  auraColor: string;
  treatmentTip: string;
}

export const SHARIA_SOUL_STATES: readonly ShariaSoulStateMeta[] = [
  {
    key: 'ammarah',
    label: 'النفس الأمارة بالسوء',
    shortTag: 'ظل الغفلة • وقت المجاهدة',
    description:
      'حال تقع فيه النفس عند الغفلة أو الفراغ أو ميل الهوى؛ تحتاج فوراً إلى استعاذة وكسر للفراغ بعمل صالح.',
    verseRef: '﴿إِنَّ النَّفْسَ لَأَمَّارَةٌ بِالسُّوءِ إِلَّا مَا رَحِمَ رَبِّي﴾ (يوسف: 53)',
    auraColor: '#64748B',
    treatmentTip: 'اكسر الخلوة السلبية فوراً بوضوء أو ذكر أو مهمة دقيقتين.',
  },
  {
    key: 'lawwamah',
    label: 'النفس اللوامة',
    shortTag: 'بوصلة التنبيه المحمودة',
    description:
      'حال يقظة ومحاسبة محمودة تلوم فيها النفس صاحبها على التقصير لتعود بسرعة إلى الصواب دون قنوط.',
    verseRef: '﴿وَلَا أُقْسِمُ بِالنَّفْسِ اللَّوَّامَةِ﴾ (القيامة: 2)',
    auraColor: '#38BDF8',
    treatmentTip: 'استثمر هذا التنبيه في التوبة وتجديد النية والبدء بأقرب خطوة.',
  },
  {
    key: 'mutmainnah',
    label: 'النفس المطمئنة',
    shortTag: 'هالة السكينة والرضا',
    description:
      'حال سكون القلب بذكر الله والرضا بقضائه والاعتدال في الطاعة والراحة المباحة دون تكلف.',
    verseRef: '﴿يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ۝ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً﴾ (الفجر: 27-28)',
    auraColor: '#F5C451',
    auraColorAlt: '#F5C451',
    treatmentTip: 'احمد الله واسأله الثبات، وحافظ على وردك باعتدال واستمرار.',
  } as ShariaSoulStateMeta,
];

export const PROPHETIC_LIVE_WINDOWS: Record<VisualPeriodKey, PropheticLiveWindow> = {
  dawn: {
    period: 'dawn',
    liveTitle: 'بث حي: هدي النبي ﷺ عند الفجر والغداة',
    propheticPractice:
      'كان النبي ﷺ يذكر الله فور استيقاظه، ثم يستاك ويتوضأ، ويصلي سنة الفجر خفيفتين، ثم الفجر، ويجلس في مصلاه يذكر الله حتى تطلع الشمس.',
    sourceRef: 'صحيح البخاري (6312) وصحيح مسلم (670، 725)',
    balanceNote: 'اعطِ صباحك بدايته المباركة بالذكر ثم انطلق لسعيك ورزقك بنشاط.',
    steps: [
      {
        stepNumber: 1,
        title: 'ذكر الاستيقاظ والوضوء',
        actionHint: 'قل: «الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور» وأسبغ الوضوء.',
        evidence: 'صحيح البخاري (6312)',
      },
      {
        stepNumber: 2,
        title: 'سنة الفجر والفريضة',
        actionHint: 'صلّ ركعتي السنة ثم صلاة الفجر، وحافظ على أذكار الصباح.',
        evidence: 'صحيح مسلم (725)',
      },
      {
        stepNumber: 3,
        title: 'نية صالحة لعمل اليوم',
        actionHint: 'قف وقفة نية: «هل عملي اليوم لله؟» واحتسب سعيك لرزقك وأهلك.',
        evidence: 'صحيح البخاري (1)',
      },
    ],
  },
  day: {
    period: 'day',
    liveTitle: 'بث حي: هدي النبي ﷺ في الضحى والظهيرة',
    propheticPractice:
      'كان النبي ﷺ يحافظ على صلاة الضحى، ويدبر شؤون الأهل والأمة بالتوازن، ويحفظ وقت الظهر بأربع قبلها واثنتين بعدها، مع قيلولة خفيفة تقوي البدن.',
    sourceRef: 'صحيح مسلم (720، 728) وسنن أبي داود',
    balanceNote: '«إن لنفسك عليك حقاً» — اجمع بين العمل والراحة المباحة والذكر الخفيف.',
    steps: [
      {
        stepNumber: 1,
        title: 'ركعتا الضحى أو ذكر السعي',
        actionHint: 'صلّ ركعتين في الضحى أو رطب لسانك بـ «سبحان الله وبحمده».',
        evidence: 'صحيح مسلم (720)',
      },
      {
        stepNumber: 2,
        title: 'صلاة الظهر والسنن الرواتب',
        actionHint: 'أدِّ صلاة الظهر في وقتها وتفقد قلبك من التشتت والضغط.',
        evidence: 'صحيح مسلم (728)',
      },
      {
        stepNumber: 3,
        title: 'حفظ اللسان والبصر في العمل',
        actionHint: 'راقب جوارحك أثناء الاختلاط والعمل وتجنب مفسدات القلب.',
        evidence: 'صحيح البخاري (6474)',
      },
    ],
  },
  afternoon: {
    period: 'afternoon',
    liveTitle: 'بث حي: هدي النبي ﷺ في العصر وقبل الغروب',
    propheticPractice:
      'كان النبي ﷺ يعظّم شأن صلاة العصر (الصلاة الوسطى)، ويكثر من الذكر والاستغفار قبل الغروب، وإذا كان يوم جمعة تحرى ساعة الإجابة.',
    sourceRef: 'صحيح مسلم (627، 852) وصحيح البخاري (935)',
    balanceNote: 'لا تترك الفراغ آخر النهار يتسلل إليك؛ املأه بذكر هادئ أو صلة رحم.',
    steps: [
      {
        stepNumber: 1,
        title: 'المحافظة على صلاة العصر',
        actionHint: 'بادر إلى صلاة العصر فور الأذان بخشوع وطمأنينة.',
        evidence: 'صحيح مسلم (627)',
      },
      {
        stepNumber: 2,
        title: 'أذكار المساء والاستغفار',
        actionHint: 'اقرأ المعوذات وأذكار المساء قبل غروب الشمس.',
        evidence: 'سنن أبي داود (5082)',
      },
      {
        stepNumber: 3,
        title: 'مراجعة جوارح اليوم',
        actionHint: 'تفقد عينك ولسانك وقلبك قبل غروب الشمس وتب مما زللت فيه.',
        evidence: 'سورة ق (18)',
      },
    ],
  },
  sunset: {
    period: 'sunset',
    liveTitle: 'بث حي: هدي النبي ﷺ عند المغرب والشفق',
    propheticPractice:
      'كان النبي ﷺ يبادر بصلاة المغرب إذا غربت الشمس، ويؤدي راتبتها، ويوصي بكفّ الصبيان وإغلاق الأبواب وتغطية الآنية مع التسمية عند دخول الليل.',
    sourceRef: 'صحيح البخاري (5623) وصحيح مسلم (2012)',
    balanceNote: 'ساعات المساء حق لأهلك وبيتك والسكينة بعيداً عن صخب الشاشات.',
    steps: [
      {
        stepNumber: 1,
        title: 'صلاة المغرب وراتبتها',
        actionHint: 'أدِّ الفريضة والركعتين بعدها بهدوء وحضور قلب.',
        evidence: 'صحيح مسلم (728)',
      },
      {
        stepNumber: 2,
        title: 'تحصين البيت والمساء',
        actionHint: 'سمّ الله عند إغلاق الأبواب وقل أذكار المساء كاملة.',
        evidence: 'صحيح البخاري (5623)',
      },
      {
        stepNumber: 3,
        title: 'صلة الأهل وكلمة طيبة',
        actionHint: 'ادخل السرور على أهلك بابتسامة وكلمة طيبة محتسباً الأجر.',
        evidence: 'صحيح مسلم (2626)',
      },
    ],
  },
  night: {
    period: 'night',
    liveTitle: 'بث حي: هدي النبي ﷺ في الليل والوتر والمبيت',
    propheticPractice:
      'كان النبي ﷺ يكره النوم قبل العشاء والحديث بعدها بلا حاجة، ويتوضأ قبل نومه، وينام على شقه الأيمن بعد آية الكرسي وخواتيم البقرة، ويحافظ على الوتر وثلث الليل.',
    sourceRef: 'صحيح البخاري (568، 2311، 6311) وصحيح مسلم (758)',
    balanceNote: 'نم مبكراً لتعطي بدنك حقه وتستيقظ للفجر بقلب صافٍ.',
    steps: [
      {
        stepNumber: 1,
        title: 'صلاة العشاء والوتر',
        actionHint: 'صلّ العشاء واختم ليلك بركعة وتر على الأقل قبل النوم.',
        evidence: 'صحيح البخاري (1981)',
      },
      {
        stepNumber: 2,
        title: 'محاسبة النفس قبل المنام',
        actionHint: 'حاسب نفسك بعد العمل: ما الذي أخلصت فيه وما الذي تحتاج التوبة منه؟',
        evidence: 'جامع الترمذي (2459)',
      },
      {
        stepNumber: 3,
        title: 'الوضوء وأذكار النوم على الأيمن',
        actionHint: 'توضأ واقرأ آية الكرسي والمعوذات ونم على شقك الأيمن.',
        evidence: 'صحيح البخاري (247، 5017)',
      },
    ],
  },
};

export const VOID_BREAK_MISSIONS: readonly VoidBreakMission[] = [
  {
    id: 'void-wudu',
    title: 'تبديد الضيق بالوضوء وركعتين',
    durationSec: 120,
    instruction:
      'قم الآن خلال دقيقتين: اغسل وجهك ويديك وتوضأ بهدوء، ثم تنفس بعمق وقل: «أشهد أن لا إله إلا الله وحده لا شريك له...»، فالماء والوضوء يطفئان فورة القلق والشيطان.',
    propheticAnchor: '«إن الغضب من الشيطان، وإن الشيطان خلق من النار، وإنما تطفأ النار بالماء»',
    sourceRef: 'سنن أبي داود (4784) وحسنه ابن حجر',
  },
  {
    id: 'void-istighfar',
    title: 'جلاء الهم بالاستغفار والانكسار',
    durationSec: 120,
    instruction:
      'اجلس معتدلاً وضع هاتفك جانباً لدقيقتين، وردد بهدوء وحضور قلب: «لا إله إلا أنت سبحانك إني كنت من الظالمين» أو «أستغفر الله وأتوب إليه».',
    propheticAnchor: '«دعوة ذي النون... لم يدع بها رجل مسلم في شيء قط إلا استجاب الله له»',
    sourceRef: 'جامع الترمذي (3505) وصححه الألباني',
  },
  {
    id: 'void-baqiyat',
    title: 'كسر الفراغ بالباقيات الصالحات',
    durationSec: 120,
    instruction:
      'املأ فراغ هذه الدقيقتين بأحب الكلام إلى الله: «سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر» عشراً عشراً مع استشعار عظمة الله.',
    propheticAnchor: '«أحب الكلام إلى الله أربع: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر»',
    sourceRef: 'صحيح مسلم (2137)',
  },
  {
    id: 'void-silah',
    title: 'بركة الوقت برسالة صلة رحم أو إحسان',
    durationSec: 120,
    instruction:
      'اقطع التشتت فوراً بإرسال رسالة دعاء دافئة لوالديك أو أخيك أو صديق صالح؛ فإدخال السرور على مسلم يطرد الوحشة من القلب.',
    propheticAnchor: '«من سره أن يبسط له في رزقه وأن ينسأ له في أثره فليصل رحمه»',
    sourceRef: 'متفق عليه: البخاري (5986) ومسلم (2557)',
  },
];

export const SEVEN_LIMBS_LIST = [
  { id: 'eye', name: 'العين', guidance: 'غض البصر عما لا يحل في الواقع والشاشات.' },
  { id: 'ear', name: 'الأذن', guidance: 'حفظ السمع عن الغيبة واللغو والمحرمات.' },
  { id: 'tongue', name: 'اللسان', guidance: 'الصدق، حفظ السر، وترك الفضول والأذى.' },
  { id: 'heart', name: 'القلب', guidance: 'تطهيره من الحسد والكبر والرياء والتعلق.' },
  { id: 'stomach', name: 'البطن', guidance: 'تحري الحلال الطيب والاعتدال في الطعام.' },
  { id: 'hand', name: 'اليد', guidance: 'كفها عن الأذى وبذلها في العطاء والإحسان.' },
  { id: 'foot', name: 'الرجل', guidance: 'السير بها إلى المساجد وصلة الرحم والرزق الحلال.' },
] as const;

export const FIVE_HEART_CORRUPTORS = [
  {
    id: 'khultah',
    title: '1. كثرة الخلطة بلا فائدة',
    fix: 'الزم الصحبة الصالحة وخفف من التجمعات والمحتوى الفارغ.',
  },
  {
    id: 'tamanni',
    title: '2. ركوب بحر التمني وأحلام اليقظة',
    fix: 'استبدل التمني العاجز بالعمل الواقعي والاستعانة بالله.',
  },
  {
    id: 'taalluq',
    title: '3. التعلق بغير الله',
    fix: 'تذكر أن القلوب والأسباب بيد الله وحده فلا تعلّق قلبك بمخلوق.',
  },
  {
    id: 'shiba',
    title: '4. الشبع المفرط',
    fix: 'ثلث لطعامك وثلث لشرابك وثلث لنَفَسك ليخف الجسد للطاعة.',
  },
  {
    id: 'nawm',
    title: '5. كثرة النوم والكسل',
    fix: 'اعتدل في نومك؛ لا سهر يضيع الفجر ولا كسل يضيع النهار.',
  },
] as const;

export const MODERATION_PRINCIPLE = {
  hadith: '«إن لربك عليك حقاً، ولنفسك عليك حقاً، ولأهلك عليك حقاً، فأعط كل ذي حق حقه»',
  source: 'صحيح البخاري (1968)',
  summary:
    'المنهج النبوي وسطية واعتدال: لا انقياد للشهوات والغفلة، ولا رهبانية متشددة ترهق النفس فتجعلها تمل وتنقطع.',
};
