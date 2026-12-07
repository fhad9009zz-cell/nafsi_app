import type { ContemplativeTone, WaqfMarkInfo } from '@/types/quran';

export const WAQF_GLOSSARY: readonly WaqfMarkInfo[] = [
  {
    id: 'lazim',
    symbol: 'مـ',
    unicodeChars: ['\u06D8'],
    termAr: 'الوقف اللازم',
    rulingAr: 'يلزم الوقف هنا؛ لأن الوصل يوهم خلاف المراد.',
    exampleAr: '﴿إِنَّمَا يَسْتَجِيبُ الَّذِينَ يَسْمَعُونَ ۘ وَالْمَوْتَىٰ يَبْعَثُهُمُ اللَّهُ﴾ [الأنعام: 36]',
    interactiveTipAr: 'قف هنا؛ فالوصل يغير المعنى، والتوقف يعين على التدبر.',
  },
  {
    id: 'qala',
    symbol: 'قلى',
    unicodeChars: ['\u06D7'],
    termAr: 'الوقف أولى',
    rulingAr: 'الوقف جائز وهو الأرجح؛ لتمام معنى الجملة.',
    exampleAr: '﴿قُل رَّبِّي أَعْلَمُ بِعِدَّتِهِم مَّا يَعْلَمُهُمْ إِلَّا قَلِيلٌ ۗ فَلَا تُمَارِ فِيهِمْ﴾ [الكهف: 22]',
    interactiveTipAr: 'يُستحسن الوقف لتمام الجملة، ويجوز الوصل.',
  },
  {
    id: 'jaiz',
    symbol: 'ج',
    unicodeChars: ['\u06DA'],
    termAr: 'الوقف الجائز',
    rulingAr: 'جواز الوقف والوصل بالتساوي دون ترجيح.',
    exampleAr: '﴿نَّحْنُ نَقُصُّ عَلَيْكَ نَبَأَهُم بِالْحَقِّ ۚ إِنَّهُمْ فِتْيَةٌ آمَنُوا بِرَبِّهِمْ﴾ [الكهف: 13]',
    interactiveTipAr: 'الوقف والاستمرار متساويان؛ افعل ما يوافق نفسك.',
  },
  {
    id: 'sala',
    symbol: 'صلى',
    unicodeChars: ['\u06D6'],
    termAr: 'الوصل أولى',
    rulingAr: 'يجوز الوقف، لكن الاستمرار أولى لتعلق المعنى بما بعده.',
    exampleAr: '﴿وَإِن يَمْسَسْكَ اللَّهُ بِضُرٍّ فَلَا كَاشِفَ لَهُ إِلَّا هُوَ ۖ وَإِن يَمْسَسْكَ بِخَيْرٍ...﴾ [الأنعام: 17]',
    interactiveTipAr: 'استمر في التلاوة لترابط المعنى ما دام نفسك يسمح.',
  },
  {
    id: 'laa',
    symbol: 'لا',
    unicodeChars: ['\u06D9'],
    termAr: 'النهي عن الوقف',
    rulingAr: 'يُوصل الكلام؛ والوقف يقطع المعنى (حُذفت العلامة في طبعات المجمع الحديثة).',
    exampleAr: '﴿الَّذِينَ تَتَوَفَّاهُمُ الْمَلَائِكَةُ طَيِّبِينَ ۙ يَقُولُونَ سَلَامٌ عَلَيْكُمُ﴾ [النحل: 32]',
    interactiveTipAr: 'لا تتعمد الوقف؛ وإن انقطع نفسك فأعد من كلمة قبلها.',
  },
  {
    id: 'muanaqah',
    symbol: '∴ ∴',
    unicodeChars: ['\u06DB'],
    termAr: 'تعانق الوقف',
    rulingAr: 'يصح الوقف على أحد الموضعين فقط دون الجمع بينهما.',
    exampleAr: '﴿ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ﴾ [البقرة: 2]',
    interactiveTipAr: 'قف على إحدى العلامتين فقط دون الوقف على كلتيهما معاً.',
  },
] as const;

export function detectWaqfMarksInText(uthmaniText: string): WaqfMarkInfo[] {
  const found: WaqfMarkInfo[] = [];
  for (const item of WAQF_GLOSSARY) {
    if (item.unicodeChars.some((ch) => uthmaniText.includes(ch))) {
      found.push(item);
    }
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
