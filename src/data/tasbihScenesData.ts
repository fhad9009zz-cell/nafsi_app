export type TasbihSectionKey = 'majalis' | 'adhkar' | 'istighfar';

export type TasbihSceneArchetype =
  | 'race-drops'
  | 'living-heart-home'
  | 'majlis-five-effects'
  | 'ocean-foam'
  | 'sunrise-sunset-crown'
  | 'multiply-ten'
  | 'four-stage-shield'
  | 'four-chains-free'
  | 'golden-scale'
  | 'paradise-palms'
  | 'sun-over-earth'
  | 'storm-shore-wash'
  | 'royal-treasure'
  | 'twin-lighthouses'
  | 'cosmic-four-layers'
  | 'sayyid-gate'
  | 'heart-cloud-clear'
  | 'majlis-rain'
  | 'dust-storm-rain'
  | 'cracked-light-vessel'
  | 'mihrab-sujood'
  | 'between-sujood'
  | 'peaceful-sunset-scroll'
  | 'inner-outer-light';

export type SceneAccentName =
  | 'nafsi'
  | 'quran'
  | 'tasbih'
  | 'duas'
  | 'tahseen'
  | 'sleep'
  | 'favorites';

export interface TasbihSceneItem {
  id: string;
  section: TasbihSectionKey;
  archetype: TasbihSceneArchetype;
  shortTitle: string;
  title: string;
  timeWindow: string;
  dhikrText: string;
  countLabel: string;
  targetCount: number;
  isMutlaq: boolean;
  effectText: string;
  sourceAndGrading: string;
  accentKey: SceneAccentName;
  sceneHint: string;
}

export const MAJALIS_SCENES: TasbihSceneItem[] = [
  {
    id: 'majlis-wet-tongue',
    section: 'majalis',
    archetype: 'race-drops',
    shortTitle: 'رطوبة اللسان والسبق',
    title: 'الذكر المطلق ورطوبة اللسان وسبق المفردين',
    timeWindow: 'ذكر مطلق طوال اليوم',
    dhikrText: 'لَا يَزَالُ لِسَانُكَ رَطْبًا مِنْ ذِكْرِ اللَّهِ',
    countLabel: 'ذكر مطلق طوال اليوم',
    targetCount: 12,
    isMutlaq: true,
    effectText: 'سبق المفردون؛ والذكر خير الأعمال وأزكاها وأفضل ما يكنز: لسان ذاكر وقلب شاكر.',
    sourceAndGrading: 'جامع الترمذي (3375) وصححه الألباني، وصحيح مسلم (2676).',
    accentKey: 'quran',
    sceneHint: 'قطرات نور تروي أرضا جافة فتخضر، ومسار سباق نوراني يسبق فيه الذاكرون.',
  },
  {
    id: 'majlis-living-heart',
    section: 'majalis',
    archetype: 'living-heart-home',
    shortTitle: 'القلب الحي والبيت',
    title: 'القلب الحي والميت والبيت المعمور بالذكر',
    timeWindow: 'مطلق في القلب والبيت',
    dhikrText: 'مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لَا يَذْكُرُ رَبَّهُ مَثَلُ الْحَيِّ وَالْمَيِّتِ',
    countLabel: 'مطلق في القلب والبيت',
    targetCount: 10,
    isMutlaq: true,
    effectText: 'بالذكر ينبض القلب بالإيمان والطمأنينة، ويعمر البيت بالرحمة والسكينة وتبتعد الوحشة.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6407)، وصحيح مسلم (779).',
    accentKey: 'nafsi',
    sceneHint: 'تحول القلب الداكن والبيت الموحش إلى قلب نابض وبيت مضيء بالسكينة.',
  },
  {
    id: 'majlis-five-effects',
    section: 'majalis',
    archetype: 'majlis-five-effects',
    shortTitle: 'آثار مجالس الذكر الـ 5',
    title: 'مجالس الذكر وآثارها الخمسة المتتالية',
    timeWindow: 'في مجالس الذكر (5 آثار)',
    dhikrText: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    countLabel: '5 آثار نبوية متتالية',
    targetCount: 5,
    isMutlaq: true,
    effectText:
      '1) الحفظ والهالات المحيطة بالمجلس، 2) نزول السكينة وغشيان الرحمة، 3) الثناء في الملأ الأعلى، 4) المغفرة حتى للجليس، 5) تبديل السيئات حسنات وغنيمة الجنة.',
    sourceAndGrading:
      'صحيح البخاري (6408)، صحيح مسلم (2689، 2700)، حديث سهل بن الحنظلية (صححه الألباني)، وصحيح ابن حبان.',
    accentKey: 'tasbih',
    sceneHint: '5 مراحل نورانية حول جلساء بلا ملامح: هالات، سحابة سكينة، شعاع سماوي، اتساع للجليس، وتحول الحصى للآلئ.',
  },
];

export const ADHKAR_SCENES: TasbihSceneItem[] = [
  {
    id: 'adhkar-sea-foam',
    section: 'adhkar',
    archetype: 'ocean-foam',
    shortTitle: 'سبحان الله وبحمده (100)',
    title: 'حط الخطايا ولو كانت مثل زبد البحر',
    timeWindow: 'في اليوم والليلة (100 مرة)',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    countLabel: '100 مرة في اليوم',
    targetCount: 100,
    isMutlaq: false,
    effectText: 'حطت خطاياه ولو كانت مثل زبد البحر.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6405)، وصحيح مسلم (2691).',
    accentKey: 'quran',
    sceneHint: 'أمواج هائجة وزبد كثيف يتلاشى تدريجيا مع كل تسبيحة حتى يصفو البحر عند المئة.',
  },
  {
    id: 'adhkar-morning-evening-100',
    section: 'adhkar',
    archetype: 'sunrise-sunset-crown',
    shortTitle: 'صباحا ومساء (100)',
    title: 'أفضل ما جاء به أحد يوم القيامة',
    timeWindow: 'الصباح والمساء (100 مرة)',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    countLabel: '100 صباحا و100 مساء',
    targetCount: 100,
    isMutlaq: false,
    effectText: 'لم يأت أحد يوم القيامة بأفضل مما جاء به إلا أحد قال مثل ما قال أو زاد عليه.',
    sourceAndGrading: 'صحيح مسلم (2692).',
    accentKey: 'duas',
    sceneHint: 'مشهد تعاقب الشروق والغروب وتتويج هالة التفرد والنور.',
  },
  {
    id: 'adhkar-thousand-hasanat',
    section: 'adhkar',
    archetype: 'multiply-ten',
    shortTitle: '1000 حسنة (100)',
    title: 'التسبيح ومضاعفة العشر',
    timeWindow: 'في اليوم (100 تسبيحة)',
    dhikrText: 'سُبْحَانَ اللَّهِ',
    countLabel: '100 تسبيحة يوميا',
    targetCount: 100,
    isMutlaq: false,
    effectText: 'يكتب له 1,000 حسنة أو يحط عنه 1,000 خطيئة.',
    sourceAndGrading: 'صحيح مسلم (2698)، وجامع الترمذي (3463).',
    accentKey: 'nafsi',
    sceneHint: 'كل تسبيحة تطلق 10 نقاط نور ذهبية لتبلغ 1,000 عند المئة.',
  },
  {
    id: 'adhkar-tahlil-100',
    section: 'adhkar',
    archetype: 'four-stage-shield',
    shortTitle: 'التهليل (100) والحرز',
    title: 'العتق والحسنات والمحو والحرز من الشيطان',
    timeWindow: 'الأفضل أول النهار (100 مرة)',
    dhikrText: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    countLabel: '100 مرة في اليوم',
    targetCount: 100,
    isMutlaq: false,
    effectText: 'عدل 10 رقاب، و100 حسنة، ومحو 100 سيئة، وحرز من الشيطان يومه حتى يمسي.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (3293)، وصحيح مسلم (2691).',
    accentKey: 'tahseen',
    sceneHint: 'تفكك القيود وارتفاع الدرع النوراني الواقي حول الشخصية بلا ملامح.',
  },
  {
    id: 'adhkar-tahlil-10',
    section: 'adhkar',
    archetype: 'four-chains-free',
    shortTitle: 'التهليل (10 مرات)',
    title: 'كمن أعتق أربعة أنفس من ولد إسماعيل',
    timeWindow: 'في اليوم (10 مرات)',
    dhikrText: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    countLabel: '10 مرات في اليوم',
    targetCount: 10,
    isMutlaq: false,
    effectText: 'كمن أعتق 4 أنفس من ولد إسماعيل (وفي رواية البخاري: كمن أعتق رقبة من ولد إسماعيل).',
    sourceAndGrading: 'صحيح البخاري (6404) وصحيح مسلم (2693).',
    accentKey: 'sleep',
    sceneHint: '10 ضغطات تتفكك فيها 4 قيود ثقيلة وتتسع هالة النور.',
  },
  {
    id: 'adhkar-two-light-words',
    section: 'adhkar',
    archetype: 'golden-scale',
    shortTitle: 'كلمتان في الميزان',
    title: 'خفيفتان على اللسان ثقيلتان في الميزان',
    timeWindow: 'ذكر مطلق في كل وقت',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    countLabel: 'مطلق (بلا عدد)',
    targetCount: 10,
    isMutlaq: true,
    effectText: 'كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (6406) وصحيح مسلم (2694).',
    accentKey: 'nafsi',
    sceneHint: 'ميزان ذهبي تهبط فيه كفة الحسنات بثقل من النور مع كل ترديد.',
  },
  {
    id: 'adhkar-palm-tree',
    section: 'adhkar',
    archetype: 'paradise-palms',
    shortTitle: 'غراس النخيل',
    title: 'غرس نخلة في الجنة بكل تسبيحة',
    timeWindow: 'ذكر مطلق في كل وقت',
    dhikrText: 'سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ',
    countLabel: 'مطلق (بكل مرة)',
    targetCount: 7,
    isMutlaq: true,
    effectText: 'غرست له نخلة في الجنة.',
    sourceAndGrading: 'جامع الترمذي (3464) والحاكم، صححه الألباني والذهبي.',
    accentKey: 'tahseen',
    sceneHint: 'أرض طيبة تنبت فيها مع كل تسبيحة نخلة باسقة مثمرة لتتشكل واحة.',
  },
  {
    id: 'adhkar-four-beloved',
    section: 'adhkar',
    archetype: 'sun-over-earth',
    shortTitle: 'الباقيات الصالحات',
    title: 'أحب الكلام إلى الله ومما طلعت عليه الشمس',
    timeWindow: 'ذكر مطلق طوال اليوم',
    dhikrText: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    countLabel: 'مطلق (بأي ترتيب)',
    targetCount: 12,
    isMutlaq: true,
    effectText: 'أحب الكلام إلى الله أربع، وأحب إلى النبي ﷺ مما طلعت عليه الشمس، وهي من الباقيات الصالحات.',
    sourceAndGrading: 'صحيح مسلم (2137، 2695)، وأحمد وصححه ابن حبان.',
    accentKey: 'duas',
    sceneHint: 'شروق الشمس على أفق الأرض الواسع ونور الكلمات الأربع يغمر المشهد.',
  },
  {
    id: 'adhkar-kaffarah-beach',
    section: 'adhkar',
    archetype: 'storm-shore-wash',
    shortTitle: 'تكفير الزبد والخطايا',
    title: 'مغفرة الخطايا بالتوحيد والتكبير والحوقلة',
    timeWindow: 'ذكر مطلق في أي وقت',
    dhikrText: 'لَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    countLabel: 'مطلق (في أي وقت)',
    targetCount: 8,
    isMutlaq: true,
    effectText: 'كفرت عنه خطاياه ولو كانت مثل زبد البحر.',
    sourceAndGrading: 'جامع الترمذي (3460) وحسنه الألباني والمنذري.',
    accentKey: 'quran',
    sceneHint: 'شاطئ عاصف بزبد متراكم يغسله موج نوراني صاف.',
  },
  {
    id: 'adhkar-hawqalah-treasure',
    section: 'adhkar',
    archetype: 'royal-treasure',
    shortTitle: 'كنز الجنة (الحوقلة)',
    title: 'كنز من كنوز الجنة والاستعانة بالله',
    timeWindow: 'ذكر مطلق في كل وقت',
    dhikrText: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    countLabel: 'مطلق (بلا عدد)',
    targetCount: 10,
    isMutlaq: true,
    effectText: 'كنز من كنوز الجنة.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري (4205) وصحيح مسلم (2704).',
    accentKey: 'nafsi',
    sceneHint: 'صندوق كنز مزخرف ينفتح فتسطع منه جواهر النور والتوكل.',
  },
  {
    id: 'adhkar-best-dhikr-dua',
    section: 'adhkar',
    archetype: 'twin-lighthouses',
    shortTitle: 'أفضل الذكر والدعاء',
    title: 'منارة التوحيد ومنارة الحمد',
    timeWindow: 'ذكر مطلق في سائر الأحيان',
    dhikrText: 'لَا إِلَهَ إِلَّا اللَّهُ  •  الْحَمْدُ لِلَّهِ',
    countLabel: 'مطلق (في سائر الأحيان)',
    targetCount: 10,
    isMutlaq: true,
    effectText: 'أفضل الذكر لا إله إلا الله، وأفضل الدعاء الحمد لله.',
    sourceAndGrading: 'جامع الترمذي (3383) وابن ماجه (3800)، حسنه الألباني وصححه الحاكم.',
    accentKey: 'tasbih',
    sceneHint: 'منارتان مضيئتان للتوحيد والشكر يرتفع منهما شعاعان متوازيان إلى السماء.',
  },
  {
    id: 'adhkar-multiplied-3',
    section: 'adhkar',
    archetype: 'cosmic-four-layers',
    shortTitle: 'الذكر المضاعف (3)',
    title: 'عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته',
    timeWindow: 'صباحا أو مطلقا (3 مرات)',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',
    countLabel: '3 مرات (صباحا أو مطلقا)',
    targetCount: 3,
    isMutlaq: false,
    effectText: 'من الذكر المضاعف الذي يعظم ثوابه عن الذكر المفرد.',
    sourceAndGrading: 'صحيح مسلم (2726).',
    accentKey: 'sleep',
    sceneHint: 'مشهد كوني من 4 طبقات في 3 تكرارات: مجرات، سكينة، اتزان، ومداد ذهبي.',
  },
];
