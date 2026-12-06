import { UserMoodState } from '../storage/serenityStorage';

export type DhikrPresetId =
  | 'time-wird'
  | 'tasbih-bihamdih'
  | 'istighfar'
  | 'hawqalah'
  | 'salawat'
  | 'dua-jame';

export type DhikrEffectType =
  | 'dawn-ray'
  | 'sea-ripple'
  | 'mist-clear'
  | 'shield-expand'
  | 'golden-bloom'
  | 'ascending-light';

export interface StageDhikrPreset {
  id: DhikrPresetId;
  shortLabel: string;
  title: string;
  dhikrText: string;
  meaning: string;
  source: string;
  recommendedCount: number;
  suggestedMood: UserMoodState;
  effectType: DhikrEffectType;
  effectColor: string;
}

export const STAGE_DHIKR_PRESETS: readonly StageDhikrPreset[] = [
  {
    id: 'time-wird',
    shortLabel: 'ورد الوقت',
    title: 'ذكر الوقت الحالي',
    dhikrText: '',
    meaning: 'يتبدل تلقائيا ليناسب وقتك الحالي من الفجر والضحى والعصر والمساء والمبيت والثلث الأخير.',
    source: 'مستند إلى أذكار الصباح والمساء والمبيت الثابتة في الصحيحين والسنن.',
    recommendedCount: 0,
    suggestedMood: 'steady',
    effectType: 'dawn-ray',
    effectColor: '#F5C451',
  },
  {
    id: 'tasbih-bihamdih',
    shortLabel: 'التسبيح',
    title: 'سبحان الله وبحمده',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    meaning: 'تنزيه الله وحمده؛ تصفو بها النفس وتحط الخطايا وإن كانت مثل زبد البحر.',
    source: 'متفق عليه: صحيح البخاري (6405)، وصحيح مسلم (2691) في فضل المئة.',
    recommendedCount: 100,
    suggestedMood: 'steady',
    effectType: 'sea-ripple',
    effectColor: '#38BDF8',
  },
  {
    id: 'istighfar',
    shortLabel: 'الاستغفار',
    title: 'أستغفر الله وأتوب إليه',
    dhikrText: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    meaning: 'رجوع صادق إلى الله يزيل غيم الغفلة وضيق الصدر ويجدد التوبة.',
    source: 'صحيح البخاري (6307) «أكثر من سبعين مرة»، وصحيح مسلم (2702) في المئة.',
    recommendedCount: 100,
    suggestedMood: 'steady',
    effectType: 'mist-clear',
    effectColor: '#A78BFA',
  },
  {
    id: 'hawqalah',
    shortLabel: 'الحوقلة',
    title: 'لا حول ولا قوة إلا بالله',
    dhikrText: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    meaning: 'تبرؤ من الحول والقوة الذاتية وتفويض تام للاستعانة بالله في مجاهدة النفس.',
    source: 'كنز من كنوز الجنة • متفق عليه: صحيح البخاري (4205)، وصحيح مسلم (2704).',
    recommendedCount: 33,
    suggestedMood: 'heavy',
    effectType: 'shield-expand',
    effectColor: '#2DD4BF',
  },
  {
    id: 'salawat',
    shortLabel: 'الصلاة على النبي ﷺ',
    title: 'الصلاة والسلام على النبي ﷺ',
    dhikrText: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    meaning: 'من صلى عليه واحدة صلى الله عليه عشرا، ويتأكد الإكثار منها يوم الجمعة.',
    source: 'صحيح مسلم (408)، وفضل الإكثار منها يوم الجمعة في سنن أبي داود (1047) وصححه الألباني.',
    recommendedCount: 10,
    suggestedMood: 'steady',
    effectType: 'golden-bloom',
    effectColor: '#FBBF24',
  },
  {
    id: 'dua-jame',
    shortLabel: 'الدعاء الجامع',
    title: 'جوامع الخير والسكينة',
    dhikrText: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    meaning: 'أكثر دعاء النبي ﷺ؛ يجمع صلاح الدنيا وعافيتها والفوز بالآخرة والنجاة.',
    source: 'سورة البقرة (201) • متفق عليه: صحيح البخاري (6389)، وصحيح مسلم (2690).',
    recommendedCount: 7,
    suggestedMood: 'serene',
    effectType: 'ascending-light',
    effectColor: '#818CF8',
  },
];

export function getStageDhikrPreset(id: DhikrPresetId): StageDhikrPreset {
  return STAGE_DHIKR_PRESETS.find((item) => item.id === id) || STAGE_DHIKR_PRESETS[0];
}
