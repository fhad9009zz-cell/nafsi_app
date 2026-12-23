export interface GharibWordEntry {
  word: string;
  rootHint: string;
  meaningAr: string;
  sourceAr: string;
}

export interface MutashabihEntry {
  id: string;
  phraseAr: string;
  refs: readonly { surah: number; ayah: number; noteAr: string }[];
  distinctionTipAr: string;
}

export const GHARIB_QURAN_BANK: readonly GharibWordEntry[] = [
  { word: 'صيب', rootHint: 'صوب', meaningAr: 'المطر الغزير النازل من السماء.', sourceAr: 'غريب القرآن ومفردات الألفاظ' },
  { word: 'غلف', rootHint: 'غلف', meaningAr: 'مغطاة في أكنة عن قبول الحق (أو أوعية للعلم في زعمهم).', sourceAr: 'تفسير غريب القرآن لابن قتيبة والموسوعة' },
  { word: 'يكلؤكم', rootHint: 'كلأ', meaningAr: 'يحفظكم ويحرسكم بالليل والنهار.', sourceAr: 'تفسير غريب القرآن' },
  { word: 'وأكدى', rootHint: 'كدى', meaningAr: 'قطع عطيته وأمسك عن البذل (من كدية البئر الصخرية).', sourceAr: 'تفسير غريب القرآن' },
  { word: 'ضريع', rootHint: 'ضرع', meaningAr: 'شجر ذو شوك مرّ منتن في النار.', sourceAr: 'الإتقان وغريب القرآن' },
  { word: 'نمارق', rootHint: 'نمرق', meaningAr: 'المرافق والوسائد المصفوفة.', sourceAr: 'الإتقان وغريب القرآن' },
  { word: 'بمصيطر', rootHint: 'سيطر', meaningAr: 'بجبّار مسلّط عليهم تُكرههم على الإيمان (بالصاد الخالصة في مصحف المدينة برواية حفص).', sourceAr: 'الإتقان وغريب القرآن ومصحف المدينة' },
  { word: 'لبالمرصاد', rootHint: 'رصد', meaningAr: 'يسمع ويرى ويراقب أعمال العباد ولا يفوته شيء.', sourceAr: 'تفسير غريب القرآن' },
  { word: 'جما', rootHint: 'جمم', meaningAr: 'كثيراً شديداً لا يشبع.', sourceAr: 'غريب القرآن' },
  { word: 'النجدين', rootHint: 'نجد', meaningAr: 'طريقا الخير والشر (الهدى والضلالة).', sourceAr: 'غريب القرآن' },
  { word: 'القارعة', rootHint: 'قرع', meaningAr: 'اسم من أسماء يوم القيامة تقرع القلوب بأهوالها.', sourceAr: 'مفردات ألفاظ القرآن' },
  { word: 'مسد', rootHint: 'مسد', meaningAr: 'حبل محكم الفتل من ليف خشن.', sourceAr: 'غريب القرآن' },
  { word: 'الصمد', rootHint: 'صمد', meaningAr: 'السيد الكامل الذي يُقصد ويُصمد إليه في الحوائج كلها.', sourceAr: 'تفسير غريب القرآن' },
  { word: 'كفواً', rootHint: 'كفأ', meaningAr: 'مثيلاً ونظيراً وشبيهاً.', sourceAr: 'تفسير غريب القرآن' },
  { word: 'الفلق', rootHint: 'فلق', meaningAr: 'الصبح الذي ينفلق عن ظلمة الليل.', sourceAr: 'تفسير غريب القرآن' },
  { word: 'غاسق', rootHint: 'غسق', meaningAr: 'الليل إذا اشتدت ظلمته، وقيل القمر إذا خسف.', sourceAr: 'غريب القرآن لابن قتيبة' },
  { word: 'وقب', rootHint: 'وقب', meaningAr: 'دخل في كل شيء وأظلم.', sourceAr: 'غريب القرآن' },
  { word: 'النفاثات', rootHint: 'نفث', meaningAr: 'السواحر اللاتي ينفثن في العُقد.', sourceAr: 'تفسير غريب القرآن' },
];

export const MUTASHABIHAT_BANK: readonly MutashabihEntry[] = [
  {
    id: 'mut_sujud_adam',
    phraseAr: 'وَإِذْ قُلْنَا لِلْمَلَائِكَةِ اسْجُدُوا لِآدَمَ فَسَجَدُوا إِلَّا إِبْلِيسَ...',
    refs: [
      { surah: 2, ayah: 34, noteAr: 'البقرة (٣٤): «أَبَىٰ وَاسْتَكْبَرَ وَكَانَ مِنَ الْكَافِرِينَ»' },
      { surah: 7, ayah: 11, noteAr: 'الأعراف (١١): «ثُمَّ قُلْنَا لِلْمَلَائِكَةِ اسْجُدُوا لِآدَمَ فَسَجَدُوا إِلَّا إِبْلِيسَ لَمْ يَكُن مِّنَ السَّاجِدِينَ»' },
      { surah: 15, ayah: 30, noteAr: 'الحجر (٣٠–٣١): «فَسَجَدَ الْمَلَائِكَةُ كُلُّهُمْ أَجْمَعُونَ ۝ إِلَّا إِبْلِيسَ أَبَىٰ أَن يَكُونَ مَعَ السَّاجِدِينَ»' },
      { surah: 17, ayah: 61, noteAr: 'الإسراء (٦١): «قَالَ أَأَسْجُدُ لِمَنْ خَلَقْتَ طِينًا»' },
      { surah: 18, ayah: 50, noteAr: 'الكهف (٥٠): «كَانَ مِنَ الْجِنِّ فَفَسَقَ عَنْ أَمْرِ رَبِّهِ»' },
      { surah: 20, ayah: 116, noteAr: 'طه (١١٦): «أَبَىٰ» فقط (بلا واو ولا استكبر)' },
      { surah: 38, ayah: 73, noteAr: 'ص (٧٣–٧٤): «فَسَجَدَ الْمَلَائِكَةُ كُلُّهُمْ أَجْمَعُونَ ۝ إِلَّا إِبْلِيسَ اسْتَكْبَرَ وَكَانَ مِنَ الْكَافِرِينَ»' },
    ],
    distinctionTipAr: 'ضابط الحفظ للمواضع السبعة: البقرة «أبى واستكبر»، والأعراف «لم يكن من الساجدين»، والحجر «كلهم أجمعون… أبى أن يكون مع الساجدين»، والإسراء «أأسجد لمن خلقت طيناً»، والكهف «كان من الجن ففسق»، وطه اختُصرت بـ «أبى»، وص «كلهم أجمعون… استكبر وكان من الكافرين».',
  },
  {
    id: 'mut_adam_sakn',
    phraseAr: 'اسْكُنْ أَنتَ وَزَوْجُكَ الْجَنَّةَ...',
    refs: [
      { surah: 2, ayah: 35, noteAr: 'البقرة (٣٥): «وَقُلْنَا يَا آدَمُ... وَكُلَا مِنْهَا رَغَدًا حَيْثُ شِئْتُمَا»' },
      { surah: 7, ayah: 19, noteAr: 'الأعراف (١٩): «وَيَا آدَمُ... فَكُلَا مِنْ حَيْثُ شِئْتُمَا» (بلا منها رغداً)' },
    ],
    distinctionTipAr: 'ضابط الحفظ: في البقرة «وكلا منها رغداً» بالواو، وفي الأعراف «فكلا» بالفاء دون «منها رغداً».',
  },
  {
    id: 'mut_huda_muflihun',
    phraseAr: 'أُولَٰئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ ۖ وَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
    refs: [
      { surah: 2, ayah: 5, noteAr: 'البقرة (٥): في صفات المتقين' },
      { surah: 31, ayah: 5, noteAr: 'لقمان (٥): في صفات المحسنين' },
    ],
    distinctionTipAr: 'تتطابق الآيتان حرفياً في البقرة للمتقين وفي لقمان للمحسنين.',
  },
];

function normalizeGharibText(raw: string): string {
  return raw
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

const GHARIB_EXACT_TOKEN_MAP: Record<string, readonly string[]> = {
  صيب: ['صيب', 'كصيب'],
  غلف: ['غلف'],
  يكلؤكم: ['يكلؤكم', 'يكلوكم', 'يكلكم'],
  وأكدى: ['واكدي', 'اكدي'],
  ضريع: ['ضريع'],
  نمارق: ['نمارق'],
  بمصيطر: ['بمصيطر', 'مصيطر'],
  لبالمرصاد: ['لبالمرصاد', 'بالمرصاد'],
  جما: ['جما'],
  النجدين: ['النجدين'],
  القارعة: ['القارعه'],
  مسد: ['مسد'],
  الصمد: ['الصمد'],
  كفواً: ['كفوا'],
  الفلق: ['الفلق'],
  غاسق: ['غاسق'],
  وقب: ['وقب'],
  النفاثات: ['النفاثات', 'النفثت'],
};

export function extractGharibForAyah(cleanText: string): GharibWordEntry[] {
  const normalizedAyah = normalizeGharibText(cleanText);
  const tokens = new Set(
    normalizedAyah.split(/[^\u0621-\u064A]+/).filter(Boolean)
  );
  if (tokens.size === 0) return [];

  return GHARIB_QURAN_BANK.filter((entry) => {
    const candidates = GHARIB_EXACT_TOKEN_MAP[entry.word] ?? [
      normalizeGharibText(entry.word),
    ];
    return candidates.some((tok) => tokens.has(tok));
  });
}

export function findMutashabihForAyah(surah: number, ayah: number): MutashabihEntry[] {
  return MUTASHABIHAT_BANK.filter((m) => m.refs.some((r) => r.surah === surah && r.ayah === ayah));
}