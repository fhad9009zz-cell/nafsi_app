import type {
  QuranThemeCategory,
  ThematicIntensityMode,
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
    symbol: 'صۜ / صۣ',
    unicodeChars: ['\u06DC', '\u06E3'],
    termAr: 'السين فوق الصاد أو تحتها (ليس سكتاً)',
    rulingAr: 'السين الصغيرة فوق الصاد تعني نطقها سيناً خالصة في البقرة (245) والأعراف (69)، وأما السين السفلية في الطور (37) فالمقدّم الصاد وتجوز السين.',
    exampleAr: '﴿وَيَقْبِضُ وَيَبْصُۜطُ﴾ [البقرة: 245] • ﴿زَادَكُمْ فِي الْخَلْقِ بَصْۜطَةً﴾ [الأعراف: 69] • ﴿أَمْ هُمُ الْمُصَۣيْطِرُونَ﴾ [الطور: 37]',
    interactiveTipAr: 'تنبيه: ليست علامة سكت! تُنطق سيناً خالصة في البقرة والأعراف، والمقدّم الصاد مع جواز السين في الطور.',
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
  const hasSmallSeen =
    uthmaniText.includes('\u06DC') || uthmaniText.includes('\u06E3');
  if (hasSmallSeen) {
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

export const SIX_THEMATIC_AXES: readonly QuranThemeCategory[] = [
  'aqeedah',
  'ahkam',
  'stories',
  'paradise',
  'hellfire',
  'dua',
];

function normalizeForThemeClassification(raw: string): string {
  return raw
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function classifyQuranTheme(
  cleanText: string,
  surah?: number
): QuranThemeCategory {
  const norm = normalizeForThemeClassification(cleanText);
  if (
    /^(ربنا|رب |ربي |اللهم|اهدنا|اغفر لنا|سبحان)/.test(norm) ||
    /(ربنا اغفر|ربنا اتنا|ربنا لا تزغ|ربنا تقبل|رب اشرح لي|اني مسني|لا اله الا انت سبحانك)/.test(norm)
  ) {
    return 'dua';
  }
  if (
    /(اذ قال|واذ قال|وناديناه|فاوحينا الي|موسي|عيسي|ابراهيم|نوح|يوسف|داود|سليمان|يونس|فرعون|بني اسرائيل|القي عصاك|قالت نمله|اصحاب الكهف|ذي القرنين|لقمان|شعيب|لوط)/.test(norm) ||
    /(?:^|[^\u0621-\u064A])(?:هود|صالح|اخاهم هودا|اخوهم هود|يا ?هود|اخاهم صالحا|اخوهم صالح|يا ?صالح|نجينا صالحا|قوم هود|قوم صالح)(?=$|[^\u0621-\u064A])/.test(norm)
  ) {
    return 'stories';
  }
  if (
    /(جهنم|النار|السعير|الحطمه|سقر|الهاويه|عذاب اليم|عذاب مهين|عذاب عظيم|بئس المصير|ويل ل|الجحيم|الحميم|زقوم)/.test(norm)
  ) {
    return 'hellfire';
  }
  if (
    /(جنات|الجنه|الفردوس|النعيم|تبشر|بشري|طوبي|رضوان|المتقين لهم|اصحاب اليمين|لا خوف عليهم|نعم اجر|فاز|فوزا عظيما|حور عين)/.test(norm)
  ) {
    return 'paradise';
  }
  if (
    /(كتب عليكم|حرمت عليكم|احل لكم|اقيموا الصلاه|اتوا الزكاه|فان طلقها|الميراث|الوصيه|القصاص|فكفارته|فديه|فاجلدوا|تلك حدود الله|واوفوا بالعهد|اذا تداينتم|يا ايها الذين امنوا|وبالوالدين|الامانات|العدل|ولا تجسسوا|ولا يغتب|الصدق|الصابرين)/.test(norm)
  ) {
    return 'ahkam';
  }
  if (
    /(لا اله الا هو|لا اله الا الله|قل هو الله احد|توحيد|يعلم ما في السماوات|وهو علي كل شيء قدير|الرحمن الرحيم|الملك القدوس|يؤمنون بالغيب|البعث|القيامه|خلق السماوات|الشمس والقمر|يا ايها المزمل|يا ايها المدثر)/.test(norm) ||
    surah === 112
  ) {
    return 'aqeedah';
  }
  return 'aqeedah';
}

export function resolveThematicHighlightAlpha(isNight: boolean, intensity: ThematicIntensityMode = 'auto', paperBgHex = ''): number {
  if (intensity === 'soft') return 0.09;
  if (intensity === 'medium') return 0.18;
  if (intensity === 'strong') return 0.30;
  if (intensity === 'deep') return 0.44;
  if (isNight) return 0.26;
  const low = paperBgHex.toLowerCase();
  if (low === '#ffffff' || low === '#f9f6f0') return 0.19;
  return 0.23;
}

export function getQuranThemeMeta(
  category: QuranThemeCategory | undefined,
  isNight: boolean,
  intensity: ThematicIntensityMode = 'auto',
  paperBgHex = ''
): { color: string; bgSoft: string; labelAr: string } | null {
  const a = resolveThematicHighlightAlpha(isNight, intensity, paperBgHex);
  switch (category) {
    case 'aqeedah':
    case 'cosmic':
      return { color: isNight ? '#D1AC63' : '#B8924A', bgSoft: `rgba(${isNight ? '209, 172, 99' : '184, 146, 74'}, ${a})`, labelAr: 'العقيدة والتوحيد والأمر بالدعوة' };
    case 'ahkam':
    case 'akhlaq':
      return { color: isNight ? '#75B290' : '#4E8866', bgSoft: `rgba(${isNight ? '117, 178, 144' : '78, 136, 102'}, ${a})`, labelAr: 'الأحكام والفرائض والآداب' };
    case 'stories':
      return { color: isNight ? '#7DA7BE' : '#4A82A0', bgSoft: `rgba(${isNight ? '125, 167, 190' : '74, 130, 160'}, ${a})`, labelAr: 'القصص القرآني والأنبياء' };
    case 'paradise':
      return { color: isNight ? '#45BA8A' : '#2E8E68', bgSoft: `rgba(${isNight ? '69, 186, 138' : '46, 142, 104'}, ${a})`, labelAr: 'الجنة والنعيم والبشائر' };
    case 'hellfire':
      return { color: isNight ? '#BD6D79' : '#A84E5C', bgSoft: `rgba(${isNight ? '189, 109, 121' : '168, 78, 92'}, ${a})`, labelAr: 'النار والوعيد والإنذار' };
    case 'dua':
      return { color: isNight ? '#A18EC4' : '#7A6898', bgSoft: `rgba(${isNight ? '161, 142, 196' : '122, 104, 152'}, ${a})`, labelAr: 'الدعاء والمناجاة والرقائق' };
    default:
      return null;
  }
}