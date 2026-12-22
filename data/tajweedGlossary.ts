import type {
  TajweedPaletteId,
  TajweedRuleKey,
  TajweedRuleMeta,
} from '@/types/quran';

export const TAJWEED_RULES_META: Record<TajweedRuleKey, TajweedRuleMeta> = {
  ghunnah: {
    key: 'ghunnah',
    category: 'ghunnah',
    titleAr: 'الغنة (نون وميم مشددتان)',
    countsAr: 'حركتان',
    reasonAr: 'صوت أغنّ يخرج من الخيشوم عند تشديد النون أو الميم.',
    exampleAr: '﴿إِنَّا﴾ • ﴿ثُمَّ﴾',
    underlineStyle: 'wavy',
  },
  idghaam_ghunnah: {
    key: 'idghaam_ghunnah',
    category: 'idghaam',
    titleAr: 'إدغام بغنة',
    countsAr: 'حركتان',
    reasonAr: 'إدخال النون الساكنة أو التنوين في حروف (ي ن م و) مع غنة كاملة.',
    exampleAr: '﴿مَن يَقُولُ﴾ • ﴿خَيْرٌ وَأَبْقَىٰ﴾',
    underlineStyle: 'wavy',
  },
  idghaam_no_ghunnah: {
    key: 'idghaam_no_ghunnah',
    category: 'idghaam',
    titleAr: 'إدغام بغير غنة',
    countsAr: 'بلا غنة',
    reasonAr: 'إدغام كامل للنون الساكنة أو التنوين في اللام أو الراء دون غنة.',
    exampleAr: '﴿مِن رَّبِّهِمْ﴾ • ﴿هُدًى لِّلْمُتَّقِينَ﴾',
    underlineStyle: 'none',
  },
  idghaam_shafawi: {
    key: 'idghaam_shafawi',
    category: 'idghaam',
    titleAr: 'إدغام شفوي (مثلين صغير)',
    countsAr: 'حركتان',
    reasonAr: 'إدغام الميم الساكنة في ميم متحركة بعدها مع غنة واضحة.',
    exampleAr: '﴿لَهُم مَّغْفِرَةٌ﴾',
    underlineStyle: 'wavy',
  },
  idghaam_mutajaanisain: {
    key: 'idghaam_mutajaanisain',
    category: 'idghaam',
    titleAr: 'إدغام متجانسين',
    countsAr: 'إدغام كامل',
    reasonAr: 'إدغام حرفين اتفقا مخرجاً واختلفا صفة مثل الدال في التاء.',
    exampleAr: '﴿قَد تَّبَيَّنَ﴾ • ﴿أَثْقَلَت دَّعَوَا﴾',
    underlineStyle: 'solid',
  },
  idghaam_mutaqaaribain: {
    key: 'idghaam_mutaqaaribain',
    category: 'idghaam',
    titleAr: 'إدغام متقاربين',
    countsAr: 'إدغام كامل',
    reasonAr: 'إدغام حرفين تقاربا مخرجاً وصفة مثل اللام في الراء أو القاف في الكاف.',
    exampleAr: '﴿قُل رَّبِّ﴾ • ﴿نَخْلُقكُّم﴾',
    underlineStyle: 'solid',
  },
  ikhfa: {
    key: 'ikhfa',
    category: 'ikhfa',
    titleAr: 'إخفاء حقيقي',
    countsAr: 'حركتان',
    reasonAr: 'النطق بالنون الساكنة أو التنوين بحالة بين الإظهار والإدغام مع غنة عند 15 حرفاً.',
    exampleAr: '﴿مِن قَبْلُ﴾ • ﴿أَنتُمْ﴾',
    underlineStyle: 'wavy',
  },
  ikhfa_shafawi: {
    key: 'ikhfa_shafawi',
    category: 'ikhfa',
    titleAr: 'إخفاء شفوي',
    countsAr: 'حركتان',
    reasonAr: 'إخفاء الميم الساكنة عند ملاقاتها الباء مع غنة وتلامس لطيف للشفتين.',
    exampleAr: '﴿تَرْمِيهِم بِحِجَارَةٍ﴾',
    underlineStyle: 'wavy',
  },
  iqlab: {
    key: 'iqlab',
    category: 'iqlab',
    titleAr: 'إقلاب',
    countsAr: 'حركتان',
    reasonAr: 'قلب النون الساكنة أو التنوين ميماً مخفاة بغنة عند حرف الباء (ويرمز له بميم صغيرة ۢ).',
    exampleAr: '﴿مِنۢ بَعْدِ﴾ • ﴿سَمِيعٌۢ بَصِيرٌ﴾',
    underlineStyle: 'solid',
  },
  qalqalah: {
    key: 'qalqalah',
    category: 'qalqalah',
    titleAr: 'قلقلة',
    countsAr: 'اضطراب المخرج',
    reasonAr: 'اهتزاز الصوت عند النطق بأحد حروف (ق ط ب ج د) حال سكونها.',
    exampleAr: '﴿يَدْخُلُونَ﴾ • ﴿أَحَدٌ﴾ (وقفاً)',
    underlineStyle: 'dotted',
  },
  madd_2: {
    key: 'madd_2',
    category: 'madd',
    titleAr: 'مد طبيعي / صلة صغرى',
    countsAr: 'حركتان',
    reasonAr: 'مد بمقدار حركتين فقط دون همز أو سكون بعده (يشمل الألف الخنجرية والصلة الصغرى).',
    exampleAr: '﴿مَٰلِكِ﴾ • ﴿إِنَّهُۥ كَانَ﴾',
    underlineStyle: 'double',
  },
  madd_246: {
    key: 'madd_246',
    category: 'madd',
    titleAr: 'مد عارض للسكون / لين',
    countsAr: '2 أو 4 أو 6 حركات',
    reasonAr: 'يُمدّ عند الوقف على الحرف الأخير من الكلمة بمقدار 2 أو 4 أو 6 حركات.',
    exampleAr: '﴿الْعَٰلَمِينَ﴾ • ﴿خَوْفٍ﴾ (وقفاً)',
    underlineStyle: 'double',
  },
  madd_muttasil: {
    key: 'madd_muttasil',
    category: 'madd',
    titleAr: 'مد واجب متصل',
    countsAr: '4 أو 5 حركات',
    reasonAr: 'اجتماع حرف المد والهمزة في كلمة واحدة؛ فيجب مده 4 أو 5 حركات.',
    exampleAr: '﴿إِذَا جَاءَ﴾ • ﴿أُو۟لَٰٓئِكَ﴾',
    underlineStyle: 'double',
  },
  madd_munfasil: {
    key: 'madd_munfasil',
    category: 'madd',
    titleAr: 'مد جائز منفصل / صلة كبرى',
    countsAr: '4 أو 5 حركات',
    reasonAr: 'حرف المد آخر الكلمة الأولى والهمزة أول الكلمة التالية (من طريق الشاطبية).',
    exampleAr: '﴿إِنَّآ أَعْطَيْنَٰكَ﴾ • ﴿بِمَآ أُنزِلَ﴾',
    underlineStyle: 'double',
  },
  madd_6: {
    key: 'madd_6',
    category: 'madd',
    titleAr: 'مد لازم',
    countsAr: '6 حركات',
    reasonAr: 'مجيء سكون أصلي أو حرف مشدد بعد حرف المد؛ فيجب مده ست حركات.',
    exampleAr: '﴿وَلَا الضَّآلِّينَ﴾ • ﴿الٓمٓ﴾',
    underlineStyle: 'double',
  },
  hamzat_wasl: {
    key: 'hamzat_wasl',
    category: 'silent',
    titleAr: 'همزة الوصل (ٱ)',
    countsAr: 'تسقط وصلاً',
    reasonAr: 'تُثبت في الابتداء وتسقط في درج الكلام عند وصلها بما قبلها.',
    exampleAr: '﴿بِسْمِ ٱللَّهِ﴾',
    underlineStyle: 'none',
  },
  lam_shamsiyyah: {
    key: 'lam_shamsiyyah',
    category: 'silent',
    titleAr: 'اللام الشمسية',
    countsAr: 'مدغمة لا تُنطق',
    reasonAr: 'لام التعريف المدغمة في الحرف الشمسي المشدد بعدها فتُكتب ولا تُنطق.',
    exampleAr: '﴿ٱلرَّحْمَٰنِ﴾ • ﴿ٱلشَّمْسُ﴾',
    underlineStyle: 'none',
  },
  silent: {
    key: 'silent',
    category: 'silent',
    titleAr: 'حرف مكتوب غير منطوق',
    countsAr: 'يُكتب ولا يُلفظ',
    reasonAr: 'حرف عليه الصفر المستدير (۟) (U+06DF) يُحفظ رسمه ولا يُنطق وصلاً ولا وقفاً، أو الصفر المستطيل (۠) (U+06E0) فيسقط وصلاً ويثبت وقفاً.',
    exampleAr: '﴿أُو۟لَٰٓئِكَ﴾ • ﴿كَفَرُوا۟﴾ • ﴿أَنَا۠﴾',
    underlineStyle: 'none',
  },
};

export interface TajweedPaletteMeta {
  id: TajweedPaletteId;
  labelAr: string;
  descAr: string;
}

export const TAJWEED_PALETTES_INFO: readonly TajweedPaletteMeta[] = [
  {
    id: 'calm_nafsi',
    labelAr: 'ألوان نفسي الهادئة',
    descAr: 'توازن مريح للعين بين النهار والليل دون تشتيت للخشوع.',
  },
  {
    id: 'open_arabic',
    labelAr: 'نظام الترميز اللوني المعتدل',
    descAr: 'أخضر للغنة والإخفاء، أزرق للقلقلة، أحمر للمدود، رمادي للصامت.',
  },
  {
    id: 'easy_quran',
    labelAr: 'نظام التدرج الملوّن الكلاسيكي',
    descAr: 'تمييز تدرجات المدود بالبرتقالي والقرمزي والقلقلة بالأزرق الفاتح.',
  },
];

type PaletteCategoryColors = {
  ghunnah: string;
  idghaamGhunnah: string;
  ikhfa: string;
  iqlab: string;
  qalqalah: string;
  maddStrong: string;
  maddSoft: string;
  silent: string;
};

const PALETTE_DAY: Record<TajweedPaletteId, PaletteCategoryColors> = {
  calm_nafsi: {
    ghunnah: '#2A7F54',
    idghaamGhunnah: '#367A73',
    ikhfa: '#B4691E',
    iqlab: '#745D99',
    qalqalah: '#2E679D',
    maddStrong: '#B5483B',
    maddSoft: '#9B752E',
    silent: '#8C96A3',
  },
  open_arabic: {
    ghunnah: '#15803D',
    idghaamGhunnah: '#16A34A',
    ikhfa: '#16A34A',
    iqlab: '#9333EA',
    qalqalah: '#2563EB',
    maddStrong: '#DC2626',
    maddSoft: '#EF4444',
    silent: '#9CA3AF',
  },
  easy_quran: {
    ghunnah: '#15803D',
    idghaamGhunnah: '#16A34A',
    ikhfa: '#16A34A',
    iqlab: '#7C3AED',
    qalqalah: '#0284C7',
    maddStrong: '#991B1B',
    maddSoft: '#EA580C',
    silent: '#9CA3AF',
  },
};

const PALETTE_NIGHT: Record<TajweedPaletteId, PaletteCategoryColors> = {
  calm_nafsi: {
    ghunnah: '#63C290',
    idghaamGhunnah: '#63BDB5',
    ikhfa: '#E5A852',
    iqlab: '#B39DDB',
    qalqalah: '#6CAEF0',
    maddStrong: '#EB786B',
    maddSoft: '#D7B368',
    silent: '#6F7A87',
  },
  open_arabic: {
    ghunnah: '#4ADE80',
    idghaamGhunnah: '#4ADE80',
    ikhfa: '#4ADE80',
    iqlab: '#C084FC',
    qalqalah: '#60A5FA',
    maddStrong: '#F87171',
    maddSoft: '#FCA5A5',
    silent: '#6B7280',
  },
  easy_quran: {
    ghunnah: '#4ADE80',
    idghaamGhunnah: '#4ADE80',
    ikhfa: '#4ADE80',
    iqlab: '#A78BFA',
    qalqalah: '#38BDF8',
    maddStrong: '#F87171',
    maddSoft: '#FB923C',
    silent: '#6B7280',
  },
};

export function getTajweedRuleColor(
  rule: TajweedRuleKey,
  paletteId: TajweedPaletteId,
  isNight: boolean
): string {
  const pal = isNight ? PALETTE_NIGHT[paletteId] : PALETTE_DAY[paletteId];
  switch (rule) {
    case 'ghunnah':
      return pal.ghunnah;
    case 'idghaam_ghunnah':
    case 'idghaam_shafawi':
      return pal.idghaamGhunnah;
    case 'ikhfa':
    case 'ikhfa_shafawi':
      return pal.ikhfa;
    case 'iqlab':
      return pal.iqlab;
    case 'qalqalah':
      return pal.qalqalah;
    case 'madd_6':
    case 'madd_muttasil':
    case 'madd_munfasil':
      return pal.maddStrong;
    case 'madd_2':
    case 'madd_246':
      return pal.maddSoft;
    case 'idghaam_no_ghunnah':
    case 'idghaam_mutajaanisain':
    case 'idghaam_mutaqaaribain':
    case 'hamzat_wasl':
    case 'lam_shamsiyyah':
    case 'silent':
      return pal.silent;
  }
}

export function getTajweedRuleMeta(rule: TajweedRuleKey): TajweedRuleMeta {
  return TAJWEED_RULES_META[rule];
}