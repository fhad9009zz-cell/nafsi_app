import type {
  ContemplativeTone,
  QuranThemeCategory,
  SaktPositionInfo,
  WaqfCategoryInfo,
  WaqfMarkInfo,
} from '@/types/quran';

export const WAQF_GLOSSARY: readonly WaqfMarkInfo[] = [
  {
    id: 'lazim',
    symbol: 'مـ',
    unicodeChars: ['\u06D8'],
    termAr: 'الوقف اللازم',
    rulingAr: 'يلزم الوقف هنا؛ لأن الوصل يوهم معنى غير مراد.',
    exampleAr: '﴿إِنَّمَا يَسْتَجِيبُ الَّذِينَ يَسْمَعُونَ ۘ وَالْمَوْتَىٰ يَبْعَثُهُمُ اللَّهُ﴾ [الأنعام: 36]',
    interactiveTipAr: 'قف هنا؛ فالوصل يوهم أن الموتى يستجيبون مع الأحياء.',
    category: 'waqf',
  },
  {
    id: 'qala',
    symbol: 'قلى',
    unicodeChars: ['\u06D7'],
    termAr: 'الوقف أولى',
    rulingAr: 'يجوز الوصل، لكن الوقف أولى لتمام الجملة واستقلال معناها.',
    exampleAr: '﴿قُل رَّبِّي أَعْلَمُ بِعِدَّتِهِم مَّا يَعْلَمُهُمْ إِلَّا قَلِيلٌ ۗ فَلَا تُمَارِ فِيهِمْ﴾ [الكهف: 22]',
    interactiveTipAr: 'يُستحسن الوقف لتمام المعنى، ويجوز الوصل.',
    category: 'waqf',
  },
  {
    id: 'jaiz',
    symbol: 'ج',
    unicodeChars: ['\u06DA'],
    termAr: 'الوقف الجائز',
    rulingAr: 'جواز الوقف والوصل بالتساوي دون ترجيح لأحدهما.',
    exampleAr: '﴿نَّحْنُ نَقُصُّ عَلَيْكَ نَبَأَهُم بِالْحَقِّ ۚ إِنَّهُمْ فِتْيَةٌ آمَنُوا بِرَبِّهِمْ﴾ [الكهف: 13]',
    interactiveTipAr: 'الوقف والاستمرار متساويان؛ افعل ما يوافق نفسك.',
    category: 'waqf',
  },
  {
    id: 'sala',
    symbol: 'صلى',
    unicodeChars: ['\u06D6'],
    termAr: 'الوصل أولى',
    rulingAr: 'يجوز الوقف، ولكن الوصل أفضل لتعلق المعنى بما بعده.',
    exampleAr: '﴿وَإِن يَمْسَسْكَ اللَّهُ بِضُرٍّ فَلَا كَاشِفَ لَهُ إِلَّا هُوَ ۖ وَإِن يَمْسَسْكَ بِخَيْرٍ...﴾ [الأنعام: 17]',
    interactiveTipAr: 'استمر في التلاوة لترابط المعنى ما دام نفسك يسمح.',
    category: 'waqf',
  },
  {
    id: 'muanaqah',
    symbol: '∴ ∴',
    unicodeChars: ['\u06DB'],
    termAr: 'تعانق الوقف',
    rulingAr: 'توضع في موضعين؛ إذا وقف القارئ على أحدهما لم يقف على الآخر (ويجوز وصلهما).',
    exampleAr: '﴿ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ﴾ [البقرة: 2]',
    interactiveTipAr: 'قف على إحدى العلامتين فقط دون الوقف على كلتيهما معاً.',
    category: 'waqf',
  },
  {
    id: 'laa',
    symbol: 'لا',
    unicodeChars: ['\u06D9'],
    termAr: 'الوقف الممنوع (القديمة)',
    rulingAr: 'يُوصل الكلام ولا يُوقف عليه لتعلق اللفظ؛ وتُراعى إن جاءت في مصاحف قديمة، ولا تمنع الوقف على رأس الآية.',
    exampleAr: '﴿الَّذِينَ تَتَوَفَّاهُمُ الْمَلَائِكَةُ طَيِّبِينَ ۙ يَقُولُونَ سَلَامٌ عَلَيْكُمُ﴾ [النحل: 32]',
    interactiveTipAr: 'حُذفت من طبعات مصحف المدينة الحديثة لأن المواضع غير المكتملة كثيرة ووضعها انتقائياً قد يلتبس على القارئ.',
    category: 'waqf',
  },
] as const;

export const SPECIAL_MARKS_GLOSSARY: Record<
  'sakt' | 'sad_seen' | 'anfal_tawbah_sakt' | 'sajdah' | 'rub_hizb',
  WaqfMarkInfo
> = {
  sakt: {
    id: 'sakt',
    symbol: 'س',
    unicodeChars: ['\u06DC'],
    termAr: 'السكت اللطيف',
    rulingAr: 'قطع الصوت زمناً يسيراً (أقل من حركتين) دون تنفس بنية مواصلة القراءة حالاً مع الإظهار.',
    exampleAr: '﴿وَلَمْ يَجْعَل لَّهُ عِوَجَا ۜ * قَيِّمًا﴾ [الكهف: 1–2]',
    interactiveTipAr: 'اسكت سكتة لطيفة بلا تنفس عند الوصل، وإذا كان رأس آية جاز الوقف بالتنفس.',
    category: 'sakt',
  },
  sad_seen: {
    id: 'sad_seen',
    symbol: 'صۜ',
    unicodeChars: ['\u06DC'],
    termAr: 'السين فوق الصاد (ليس سكتاً)',
    rulingAr: 'السين الصغيرة فوق الصاد تعني نطقها سيناً خالصة في البقرة (245) والأعراف (69)، وأما في الطور (37) فالمقدّم الصاد وتجوز السين.',
    exampleAr: '﴿وَيَقْبِضُ وَيَبْصُۜطُ﴾ [البقرة: 245] • ﴿زَادَكُمْ فِي الْخَلْقِ بَصْۜطَةً﴾ [الأعراف: 69]',
    interactiveTipAr: 'تنبيه: ليست علامة سكت! تُنطق الصاد هنا سيناً عند حفص (ولا سكت في الكلمة).',
    category: 'sad_seen',
  },
  anfal_tawbah_sakt: {
    id: 'anfal_tawbah_sakt',
    symbol: 'س (الأنفال/التوبة)',
    unicodeChars: [],
    termAr: 'السكت الجائز بين الأنفال والتوبة',
    rulingAr: 'بين آخر الأنفال وبداية براءة ثلاثة أوجه جائزة: القطع، والسكت دون تنفس، والوصل مع إقلاب التنوين.',
    exampleAr: '﴿إِنَّ اللَّهَ بِكُلِّ شَيْءٍ عَلِيمٌ﴾ ← ﴿بَرَاءَةٌ مِّنَ اللَّهِ﴾ [الأنفال: 75 – التوبة: 1]',
    interactiveTipAr: 'لم تُرسم السين فوق «عليم»؛ ويجوز لك الوقف بالتنفس أو السكت بلا نفس أو الوصل.',
    category: 'sakt',
  },
  sajdah: {
    id: 'sajdah',
    symbol: '۩',
    unicodeChars: ['\u06E9'],
    termAr: 'موضع سجدة تلاوة',
    rulingAr: 'يُسن سجود التلاوة عند قراءة هذه الآية أو استماعها (في أحد المواضع الـ 15 في المصحف).',
    exampleAr: '﴿إِنَّمَا يُؤْمِنُ بِآيَاتِنَا الَّذِينَ إِذَا ذُكِّرُوا بِهَا خَرُّوا سُجَّدًا... ۩﴾ [السجدة: 15]',
    interactiveTipAr: 'عند انتهاء الآية يُسن سجود التلاوة استحباباً مع التكبير دون تشهد أو تسليم خارج الصلاة.',
    category: 'sajdah',
  },
  rub_hizb: {
    id: 'rub_hizb',
    symbol: '۞',
    unicodeChars: ['\u06DE'],
    termAr: 'بداية ربع الحزب',
    rulingAr: 'علامة تقسيمية لتجزئة المصحف إلى 240 ربعاً (كل جزء = حزبان، وكل حزب = 4 أرباع) لتيسير المراجعة والحفظ.',
    exampleAr: 'تظهر في مطلع كل ربع حزب في الهامش وداخل السطر.',
    interactiveTipAr: 'علامة تنظيمية للورد والمراجعة ولا تُنطق ولا تغيّر حكم الوقف.',
    category: 'hizb',
  },
};

export const SAKT_POSITIONS_HAFS: readonly SaktPositionInfo[] = [
  {
    id: 'kahf_1',
    surah: 18,
    ayah: 1,
    locationLabelAr: 'الكهف: 1–2',
    wordAr: 'عِوَجَا ۜ * قَيِّمًا',
    status: 'obligatory',
    hasSymbolInMushaf: true,
    explanationAr: 'رأس آية يُسن الوقف عليها بالتنفس؛ فإن وصلت وجب السكت بلا تنفس لئلا يُتوهم أن «قيماً» صفة لـ«عوجاً».',
  },
  {
    id: 'yasin_52',
    surah: 36,
    ayah: 52,
    locationLabelAr: 'يس: 52',
    wordAr: 'مَّرْقَدِنَا ۜ هَٰذَا',
    status: 'obligatory',
    hasSymbolInMushaf: true,
    explanationAr: 'يجب السكت حال الوصل لئلا يُظن أن «هذا ما وعد الرحمن» من كلام المنكرين للبعث، ويجوز الوقف التام عليها.',
  },
  {
    id: 'qiyamah_27',
    surah: 75,
    ayah: 27,
    locationLabelAr: 'القيامة: 27',
    wordAr: 'مَنۡ ۜ رَاقٍ',
    status: 'obligatory',
    hasSymbolInMushaf: true,
    explanationAr: 'لا يجوز الوقف التام على «مَن»، بل يجب السكت عند الوصل لإظهار النون ومنع إدغامها في الراء.',
  },
  {
    id: 'mutaffifin_14',
    surah: 83,
    ayah: 14,
    locationLabelAr: 'المطففين: 14',
    wordAr: 'بَلۡ ۜ رَانَ',
    status: 'obligatory',
    hasSymbolInMushaf: true,
    explanationAr: 'لا يجوز الوقف التام على «بَل»، بل يجب السكت عند الوصل لإظهار اللام ومنع إدغامها في الراء.',
  },
  {
    id: 'anfal_tawbah',
    surah: 8,
    ayah: 75,
    locationLabelAr: 'الأنفال: 75 ← التوبة: 1',
    wordAr: 'عَلِيمٌ * بَرَاءَةٌ',
    status: 'permissible',
    hasSymbolInMushaf: false,
    explanationAr: 'موضع جائز فيه القطع أو السكت بلا نفس أو الوصل (ولم تُرسم فيه السين الصغيرة في المصحف).',
  },
  {
    id: 'haqqah_28',
    surah: 69,
    ayah: 28,
    locationLabelAr: 'الحاقة: 28–29',
    wordAr: 'مَالِيَهْ ۜ * هَلَكَ',
    status: 'permissible',
    hasSymbolInMushaf: true,
    explanationAr: 'رأس آية يُسن الوقف عليها، وعند الوصل يجوز السكت (وهو المقدّم في الأداء) أو إدغام الهاءين.',
  },
];

export const OPTIONAL_WAQF_TYPES: readonly WaqfCategoryInfo[] = [
  {
    id: 'taam',
    titleAr: 'الوقف التام',
    definitionAr: 'الوقف على كلام تمّ معناه ولم يتعلق بما بعده لا لفظاً ولا معنى، كالوقف على رؤوس القصص والمواضيع.',
    exampleAr: '﴿وَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ﴾ [البقرة: 5]',
  },
  {
    id: 'kafi',
    titleAr: 'الوقف الكافي',
    definitionAr: 'الوقف على كلام تمّ معناه وتعلق بما بعده معنىً لا لفظاً (كانتهاء جملة وبداية أخرى في السياق نفسه).',
    exampleAr: '﴿وَمِمَّا رَزَقْنَاهُمْ يُنفِقُونَ﴾ [البقرة: 3]',
  },
  {
    id: 'hasan',
    titleAr: 'الوقف الحسن',
    definitionAr: 'كلام مفيد في ذاته لكنه يتعلق بما بعده لفظاً ومعنى؛ يُوقف عليه للتنفس ثم يُعاد من قبله إلا عند رأس الآية.',
    exampleAr: '﴿الْحَمْدُ لِلَّهِ﴾ من قوله ﴿الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ﴾',
  },
  {
    id: 'qabih',
    titleAr: 'الوقف القبيح',
    definitionAr: 'الوقف على ما لا يتم به معنى أو يوهم خلاف المراد؛ لا يُتعمّد الوقف عليه أبداً، وإن اضطر لضيق نفس أعاد من موضع يصلح.',
    exampleAr: 'الوقف على ﴿لَا تَقْرَبُوا الصَّلَاةَ﴾ دون إتمام الآية.',
  },
  {
    id: 'other_states',
    titleAr: 'أحوال القارئ (الاضطراري والاختباري والانتظاري)',
    definitionAr: 'الاضطراري لضيق نفس أو نسيان ثم الإعادة من كلمة صالحة؛ والاختباري للمتعلم؛ والانتظاري لجمع وجوه القراءات.',
    exampleAr: 'ضابط القاعدة: كل وقف جائز على رأس آية فهو سنة ثابتة.',
  },
];

export const LAA_OMISSION_EXPLANATION =
  'حذفت اللجنة العلمية لمجمع الملك فهد علامة «لا» من الطبعات الحديثة لمصحف المدينة لأن كل موضع لم يكتمل فيه المعنى هو موضع نهي عن الوقف أصلاً، ولو وُضعت في كلها لامتلأت الصفحات، بينما وضعها انتقائياً يوقع القارئ في اللبس. وتُنبّه كتب القراءات إلى أن وجود «لا» في الطبعات القديمة على رأس آية لا يمنع الوقف لثبوت سنة الوقف على رؤوس الآي.';

function isSadSeenPosition(surah?: number, ayah?: number): boolean {
  return (
    (surah === 2 && ayah === 245) ||
    (surah === 7 && ayah === 69) ||
    (surah === 52 && ayah === 37)
  );
}

export function detectWaqfMarksInText(
  uthmaniText: string,
  surah?: number,
  ayah?: number
): WaqfMarkInfo[] {
  const found: WaqfMarkInfo[] = [];
  for (const item of WAQF_GLOSSARY) {
    if (item.unicodeChars.some((ch) => uthmaniText.includes(ch))) {
      found.push(item);
    }
  }
  if (uthmaniText.includes('\u06DC')) {
    found.push(
      isSadSeenPosition(surah, ayah)
        ? SPECIAL_MARKS_GLOSSARY.sad_seen
        : SPECIAL_MARKS_GLOSSARY.sakt
    );
  }
  if (surah === 8 && ayah === 75) {
    found.push(SPECIAL_MARKS_GLOSSARY.anfal_tawbah_sakt);
  }
  if (uthmaniText.includes('\u06E9')) {
    found.push(SPECIAL_MARKS_GLOSSARY.sajdah);
  }
  if (uthmaniText.includes('\u06DE')) {
    found.push(SPECIAL_MARKS_GLOSSARY.rub_hizb);
  }
  return found;
}

export function classifyContemplativeTone(cleanText: string): ContemplativeTone {
  if (
    /^(ربنا|رب |ربي |اللهم|توفني|اهدنا|اغفر لنا)/.test(cleanText) ||
    /(ربنا اغفر|ربنا اتنا|ربنا لا تزغ|رب اشرح لي)/.test(cleanText)
  ) {
    return 'supplication';
  }
  if (/(جنات|الجنه|رحمت|غفور رحيم|مغفره|يبشر|بشري|رضوان|المتقين)/.test(cleanText)) {
    return 'mercy';
  }
  if (/(جهنم|عذاب اليم|عذابا|النار|بئس المصير|ويل ل|خاسرين)/.test(cleanText)) {
    return 'warning';
  }
  if (/(افلا يتدبرون|افلا تعقلون|افلا ينظرون|السماوات والارض|ايات لقوم|يتفكرون)/.test(cleanText)) {
    return 'reflection';
  }
  return 'neutral';
}

export function getToneVisualMeta(
  tone: ContemplativeTone,
  isNight: boolean
): { color: string; labelAr: string } | null {
  switch (tone) {
    case 'mercy':
      return {
        color: isNight ? '#6EA888' : '#5E8C72',
        labelAr: 'نبرة رحمة واستبشار',
      };
    case 'warning':
      return {
        color: isNight ? '#D48170' : '#C26D5B',
        labelAr: 'نبرة خشية وإنذار',
      };
    case 'reflection':
      return {
        color: isNight ? '#6BA3BE' : '#4E8098',
        labelAr: 'نبرة تفكر وتأمل كوني',
      };
    case 'supplication':
      return {
        color: isNight ? '#9E8CC2' : '#7E6B9E',
        labelAr: 'نبرة دعاء ومناجاة',
      };
    default:
      return null;
  }
}

export function classifyQuranTheme(
  cleanText: string,
  surah?: number
): QuranThemeCategory {
  if (
    /^(ربنا|رب |ربي |اللهم|اهدنا|اغفر لنا|سبحان)/.test(cleanText) ||
    /(ربنا اغفر|ربنا اتنا|ربنا لا تزغ|ربنا تقبل|رب اشرح لي|اني مسني|لا اله الا انت سبحانك)/.test(cleanText)
  ) {
    return 'dua';
  }
  if (
    /(كتب عليكم|حرمت عليكم|احل لكم|اقيموا الصلاه|اتوا الزكاه|فان طلقها|الميراث|الوصيه|القصاص|فكفارته|فديه|فاجلدوا|تلك حدود الله|واوفوا بالعهد|اذا تداينتم|يا ايها الذين امنوا اذا)/.test(cleanText)
  ) {
    return 'ahkam';
  }
  if (
    /(اذ قال|واذ قال|وناديناه|فاوحينا الي|موسي|عيسي|ابراهيم|نوح|يوسف|داوود|سليمان|يونس|فرعون|بني اسرائيل|القي عصاك|قالت نمله|اصحاب الكهف|ذي القرنين|لقمان)/.test(cleanText)
  ) {
    return 'stories';
  }
  if (
    /(خلق السماوات|والسماوات والارض|يجعل الليل|الشمس والقمر|والجبال|ينزل من السماء ماء|افلا ينظرون|افلا يتدبرون|افلا تعقلون|ايات لقوم|والفلك التي تجري|اختلاف الليل والنهار)/.test(cleanText)
  ) {
    return 'cosmic';
  }
  if (
    /(لا اله الا هو|لا اله الا الله|قل هو الله احد|توحيد|يعلم ما في السماوات|وهو علي كل شيء قدير|الرحمن الرحيم|الملك القدوس|يؤمنون بالغيب|البعث|القيامه|الحساب|جنات|جهنم|الملائكه)/.test(cleanText) ||
    surah === 112
  ) {
    return 'aqeedah';
  }
  if (
    /(وبالوالدين احسانا|الصدق|الصابرين|المتقين|المحسنين|ولا تجسسوا|ولا يغتب|قولا معروفا|ادفع بالتي هي احسن|ولا تمش في الارض مرحا|الامانات|العدل والاحسان|الرحمه|التقوي)/.test(cleanText)
  ) {
    return 'akhlaq';
  }
  return 'general';
}

export function getQuranThemeMeta(
  category: QuranThemeCategory | undefined,
  isNight: boolean
): { color: string; bgSoft: string; labelAr: string } | null {
  switch (category) {
    case 'aqeedah':
      return {
        color: isNight ? '#6BA3BE' : '#4E8098',
        bgSoft: isNight ? 'rgba(107, 163, 190, 0.14)' : 'rgba(78, 128, 152, 0.10)',
        labelAr: 'العقيدة والتوحيد',
      };
    case 'ahkam':
      return {
        color: isNight ? '#C8A45D' : '#B8924A',
        bgSoft: isNight ? 'rgba(200, 164, 93, 0.14)' : 'rgba(184, 146, 74, 0.10)',
        labelAr: 'الأحكام والتشريعات',
      };
    case 'stories':
      return {
        color: isNight ? '#C9956B' : '#9C6842',
        bgSoft: isNight ? 'rgba(201, 149, 107, 0.14)' : 'rgba(156, 104, 66, 0.10)',
        labelAr: 'القصص والعِبر',
      };
    case 'akhlaq':
      return {
        color: isNight ? '#6EA888' : '#5E8C72',
        bgSoft: isNight ? 'rgba(110, 168, 136, 0.14)' : 'rgba(94, 140, 114, 0.10)',
        labelAr: 'الأخلاق والسلوك',
      };
    case 'cosmic':
      return {
        color: isNight ? '#5EB5AE' : '#3B827C',
        bgSoft: isNight ? 'rgba(94, 181, 174, 0.14)' : 'rgba(59, 130, 124, 0.10)',
        labelAr: 'السنن الكونية والتفكر',
      };
    case 'dua':
      return {
        color: isNight ? '#9E8CC2' : '#7E6B9E',
        bgSoft: isNight ? 'rgba(158, 140, 194, 0.14)' : 'rgba(126, 107, 158, 0.10)',
        labelAr: 'الدعاء والمناجاة',
      };
    default:
      return null;
  }
}
