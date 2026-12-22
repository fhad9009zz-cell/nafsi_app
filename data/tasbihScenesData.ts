import type { VisualSceneAsset } from '@/types/adhkar';
import type { AfterPrayerFormula, TasbihScenePreset, TasbihVisualSceneId } from '@/types/phase4';

export const AFTER_PRAYER_ROTATION_FORMULAS: readonly AfterPrayerFormula[] = [
  {
    id: 'prayer_formula_10',
    index: 0,
    titleAr: 'الصيغة الأولى (المهجورة): العشرية',
    badgeAr: '10 × 3 = 30 كلمة',
    totalCount: 30,
    steps: [
      { phraseAr: 'سبحان الله', targetCount: 10 },
      { phraseAr: 'الحمد لله', targetCount: 10 },
      { phraseAr: 'الله أكبر', targetCount: 10 },
    ],
    sceneId: 'heavy_scale',
    sourceCitation: 'حديث عبد الله بن عمرو — صحيح أبي داود والترمذي (خصلتان)',
    shariaRuleNoteAr:
      'سنة مهجورة عظيمة تجتمع مع مئة النوم فتبلغ 2,500 حسنة في الميزان يومياً.',
  },
  {
    id: 'prayer_formula_25',
    index: 1,
    titleAr: 'الصيغة الثانية (المهجورة): الخمس وعشرون',
    badgeAr: '25 × 4 = 100 كلمة',
    totalCount: 100,
    steps: [
      { phraseAr: 'سبحان الله', targetCount: 25 },
      { phraseAr: 'الحمد لله', targetCount: 25 },
      { phraseAr: 'لا إله إلا الله', targetCount: 25 },
      { phraseAr: 'الله أكبر', targetCount: 25 },
    ],
    sceneId: 'paradise_plants',
    sourceCitation: 'صحيح النسائي والترمذي من حديث زيد بن ثابت رضي الله عنه',
    shariaRuleNoteAr:
      'صيغة نبوية ثابتة قليلة الاستخدام؛ إحياؤها يحيي السنة ويزيد خشوع القلب.',
  },
  {
    id: 'prayer_formula_99_1',
    index: 2,
    titleAr: 'الصيغة الثالثة: التسع والتسعون وختم المئة',
    badgeAr: '33 × 3 + 1 = 100',
    totalCount: 100,
    steps: [
      { phraseAr: 'سبحان الله', targetCount: 33 },
      { phraseAr: 'الحمد لله', targetCount: 33 },
      { phraseAr: 'الله أكبر', targetCount: 33 },
      {
        phraseAr:
          'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
        targetCount: 1,
      },
    ],
    sceneId: 'sea_foam',
    sourceCitation: 'صحيح مسلم (597) عن أبي هريرة رضي الله عنه',
    shariaRuleNoteAr:
      'غُفرت خطاياه وإن كانت مثل زبد البحر. تنبيه: لا يُجمع هنا بين التكبير 34 وزيادة التهليل تمام المئة.',
  },
  {
    id: 'prayer_formula_33_34',
    index: 3,
    titleAr: 'الصيغة الرابعة: المعقبات (33 + 33 + 34)',
    badgeAr: '33 + 33 + 34 = 100',
    totalCount: 100,
    steps: [
      { phraseAr: 'سبحان الله', targetCount: 33 },
      { phraseAr: 'الحمد لله', targetCount: 33 },
      { phraseAr: 'الله أكبر', targetCount: 34 },
    ],
    sceneId: 'heaven_treasure',
    sourceCitation: 'صحيح مسلم (596) عن كعب بن عجرة رضي الله عنه',
    shariaRuleNoteAr:
      'معقّبات لا يخيب قائلهن. ولا يُزاد معها التهليل في نفس الجلسة التزاماً بالعدد النبوي.',
  },
] as const;

export const TASBIH_VISUAL_SCENES: readonly TasbihScenePreset[] = [
  {
    id: 'scene_sea_foam',
    sceneId: 'sea_foam',
    titleAr: 'تلاشي زبد البحر',
    subtitleAr: 'سبحان الله وبحمده — 100 مرة',
    dhikrTextAr: 'سبحان الله وبحمده',
    targetCount: 100,
    promisedRewardAr:
      'حُطّت خطاياه وإن كانت مثل زبد البحر، ولم يأتِ أحد بأفضل مما جاء به إلا من زاد.',
    sourceCitation: 'متفق عليه: صحيح البخاري (6405) وصحيح مسلم (2692)',
    grade: 'sahih',
    sceneStartDescAr: 'أمواج بحر داكنة تعلوها رغوة زبد أبيض كثيف عند الغسق.',
    sceneEndDescAr: 'يتلاشى الزبد تدريجياً ليصفو الماء كالمرآة الهادئة.',
  },
  {
    id: 'scene_paradise_plants',
    sceneId: 'paradise_plants',
    titleAr: 'غراس الجنة (القيعان)',
    subtitleAr: 'الباقيات الصالحات — وصية إبراهيم عليه السلام',
    dhikrTextAr: 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر',
    targetCount: 33,
    promisedRewardAr:
      'إن الجنة طيبة التربة، عذبة الماء، وأنها قيعان، وغراسها: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر.',
    sourceCitation: 'سنن الترمذي (3462) وحسنه الألباني بشواهده (الصحيحة 105)',
    grade: 'sahih',
    sceneStartDescAr: 'أرض منبسطة رحبة (قاع) مع جدول ماء عذب وضوء فجر ناعم.',
    sceneEndDescAr: 'تنبثق البراعم وتنمو أشجار باسقة ونخيل وارفة الظلال.',
  },
  {
    id: 'scene_autumn_tree',
    sceneId: 'autumn_tree',
    titleAr: 'نفض أوراق الشجرة اليابسة',
    subtitleAr: 'الكلمات الأربع تنفض الخطايا (عدد الجلسة اختياري)',
    dhikrTextAr: 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر',
    targetCount: 25,
    promisedRewardAr:
      'إن سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر تنفض الخطايا كما تنفض الشجرة ورقها.',
    sourceCitation: 'مسند أحمد (12534) والأدب المفرد (634) — الصحيحة (3168)',
    grade: 'hasan_disputed',
    disputeNote:
      'أصل فضل الكلمات الأربع ثابت في صحيح مسلم بأنها أحب الكلام إلى الله، وهذا التمثيل بنفض الورق حسّنه الألباني، والعدد (25) هنا هدف تيسيري للجلسة لا قيد شرعي.',
    sceneStartDescAr: 'شجرة كبيرة وسط سهل هادئ بأوراق خريفية يابسة.',
    sceneEndDescAr: 'تسقط الأوراق الجافة مع النسمة وتظهر براعم خضراء نضرة.',
  },
  {
    id: 'scene_heaven_treasure',
    sceneId: 'heaven_treasure',
    titleAr: 'كنز من كنوز الجنة',
    subtitleAr: 'لا حول ولا قوة إلا بالله',
    dhikrTextAr: 'لا حول ولا قوة إلا بالله',
    targetCount: 33,
    promisedRewardAr:
      '«ألا أدلك على كنز من كنوز الجنة؟ لا حول ولا قوة إلا بالله».',
    sourceCitation: 'متفق عليه: صحيح البخاري (4205) وصحيح مسلم (2704)',
    grade: 'sahih',
    sceneStartDescAr: 'صندوق كنز أثري مفتوح جزئياً وسط روضة نضرة هادئة.',
    sceneEndDescAr: 'يشع منه ضوء زمردي وذهبي هادئ يضيء أرجاء الروضة.',
  },
  {
    id: 'scene_broken_chain',
    sceneId: 'broken_chain',
    titleAr: 'عتق الرقاب (التهليل عشراً)',
    subtitleAr: 'كمن أعتق أربعة أنفس من ولد إسماعيل',
    dhikrTextAr: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
    targetCount: 10,
    promisedRewardAr:
      '«كان كمن أعتق أربعة أنفس من ولد إسماعيل» (أما ثواب عدل عشر رقاب وكتابة مئة حسنة ومحو مئة سيئة وحرز اليوم من الشيطان فثابت لمن قالها مئة مرة في اليوم).',
    sourceCitation:
      'صحيح مسلم (2693) وأصله في صحيح البخاري (6404) بلفظ «رقبة» في العشر؛ وصحيح البخاري (3293، 6403) ومسلم (2691) في المئة',
    grade: 'sahih',
    sceneStartDescAr: 'حلقة قيد حديدية صلبة تنكسر تلقائياً مع انبعاث خيط ضياء.',
    sceneEndDescAr: 'قبة هندسية بلورية مضيئة تحيط بالمكان بالأمن والحرز.',
  },
  {
    id: 'scene_heavy_scale',
    sceneId: 'heavy_scale',
    titleAr: 'الكلمتان الثقيلتان في الميزان',
    subtitleAr: 'خفيفتان على اللسان، ثقيلتان في الميزان',
    dhikrTextAr: 'سبحان الله وبحمده، سبحان الله العظيم',
    targetCount: 33,
    promisedRewardAr:
      'كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن.',
    sourceCitation: 'متفق عليه: صحيح البخاري (6406) وصحيح مسلم (2694)',
    grade: 'sahih',
    sceneStartDescAr: 'ميزان ذهبي أثري موقر متزن في فضاء داكن فخم.',
    sceneEndDescAr: 'ترجح الكفة المضيئة بإشعاع ذهبي هادئ وثبات ووقار.',
  },
  {
    id: 'scene_rain_bloom',
    sceneId: 'rain_bloom',
    titleAr: 'غيث الاستغفار',
    subtitleAr: 'أستغفر الله وأتوب إليه — 100 مرة',
    dhikrTextAr: 'أستغفر الله وأتوب إليه',
    targetCount: 100,
    promisedRewardAr:
      'كان النبي ﷺ يتوب إلى الله في اليوم مئة مرة؛ وبالاستغفار تنشرح الصدور ويرسل الله السماء مدراراً.',
    sourceCitation: 'متفق عليه: صحيح البخاري (6307) وصحيح مسلم (2702)',
    grade: 'sahih',
    sceneStartDescAr: 'أرض جدباء هادئة تحت غيم خفيف ينتظر الغيث.',
    sceneEndDescAr: 'يهطل الغيث الصافي فتخضرّ الأرض وتنبت البراعم.',
  },
  {
    id: 'scene_salawat_lanterns',
    sceneId: 'salawat_lanterns',
    titleAr: 'تضاعف النور بالصلاة ﷺ',
    subtitleAr: 'صلاة واحدة بعشر صلوات',
    dhikrTextAr: 'اللهم صلّ وسلّم على نبينا محمد',
    targetCount: 10,
    promisedRewardAr: 'من صلى عليّ واحدة صلى الله عليه عشراً.',
    sourceCitation: 'صحيح مسلم (408) عن أبي هريرة رضي الله عنه',
    grade: 'sahih',
    sceneStartDescAr: 'مشكاة هندسية هادئة في سكون الليل.',
    sceneEndDescAr: 'يتضاعف حولها عشر أنوار ذهبية متناسقة.',
  },
  {
    id: 'scene_card_scale',
    sceneId: 'card_scale',
    titleAr: 'رجحان بطاقة التوحيد',
    subtitleAr: 'ثقل لا إله إلا الله في الميزان (عدد الجلسة اختياري)',
    dhikrTextAr: 'أشهد أن لا إله إلا الله وأشهد أن محمداً عبده ورسوله',
    targetCount: 10,
    promisedRewardAr:
      'تُخرج له بطاقة التوحيد فتثقل أمام تسعة وتسعين سجلاً ولا يثقل مع اسم الله شيء.',
    sourceCitation: 'سنن الترمذي (2639) وابن ماجه وصححه الألباني',
    grade: 'sahih',
    sceneStartDescAr: 'ميزان ذهبي موقر بين سجلات متراكمة وبطاقة واحدة.',
    sceneEndDescAr: 'تشع البطاقة بنور التوحيد وترجح كفتها بثبات ووقار.',
  },
] as const;

export const ENCYCLOPEDIA_VISUAL_SCENES_12: readonly VisualSceneAsset[] = [
  {
    id: 'vs_sea_foam',
    dhikrId: 'dhikr_subhanallah_100',
    titleAr: 'تلاشي زبد البحر (سبحان الله وبحمده)',
    hadithBasis: 'متفق عليه (البخاري 6405 ومسلم 2692): «حُطّت خطاياه وإن كانت مثل زبد البحر».',
    localAssetPath: 'assets/images/scenes/sea_foam.png',
    dominantHex: '#4E926E',
    animationMode: 'FADE_FOAM',
    imagen4Prompt:
      '3D stylized digital art, tranquil deep teal ocean at twilight, gentle crystalline wave rolling onto a dark smooth shoreline, thick white sea foam dissolving cleanly into clear mirror-like water under soft moonlight and warm gold rim reflections, serene atmosphere, Unreal Engine 5 render, Octane lighting, dark obsidian and muted gold palette, pure landscape environment, minimalist composition',
  },
  {
    id: 'vs_paradise_plants',
    dhikrId: 'dhikr_baqiyat_ghiras',
    titleAr: 'غراس الجنة في القيعان (الباقيات الصالحات)',
    hadithBasis: 'الترمذي وحسنه الألباني: «إن الجنة طيبة التربة عذبة الماء وأنها قيعان وغراسها سبحان الله...».',
    localAssetPath: 'assets/images/scenes/paradise_plants.png',
    dominantHex: '#4E926E',
    animationMode: 'GROW_TREES',
    imagen4Prompt:
      '3D architectural and botanical render, vast fertile flat emerald-green meadow stretching to the horizon, crystal-clear sweet stream flowing gently through the center, young palm trees and lush fruit trees sprouting gracefully across the plain under soft golden dawn rays, peaceful pure paradise garden aesthetic, dark emerald and warm gold color grading, uninhabited natural landscape, ultra-clean Octane render',
  },
  {
    id: 'vs_autumn_tree',
    dhikrId: 'dhikr_baqiyat_leaves',
    titleAr: 'نفض الخطايا كأوراق الشجر',
    hadithBasis: 'أحمد (12534) والألباني (الصحيحة 3168): «تنفض الخطايا كما تنفض الشجرة ورقها».',
    localAssetPath: 'assets/images/scenes/autumn_tree.png',
    dominantHex: '#C5A059',
    animationMode: 'DROP_LEAVES',
    imagen4Prompt:
      '3D atmospheric nature render, a single majestic ancient tree standing in a calm dark slate valley, golden soft breeze sweeping gently through the branches causing dry withered autumn leaves to detach and drift away while fresh vibrant emerald buds remain on the branches, dramatic warm gold backlight against deep charcoal sky, symbolic stillness, Unreal Engine 5 photorealistic stylized look, pure uninhabited scenery',
  },
  {
    id: 'vs_heavy_scale',
    dhikrId: 'dhikr_kalimatan',
    titleAr: 'الميزان الذهبي (سبحان الله وبحمده، سبحان الله العظيم)',
    hadithBasis: 'متفق عليه: «كلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن».',
    localAssetPath: 'assets/images/scenes/heavy_scale.png',
    dominantHex: '#C5A059',
    animationMode: 'TILT_SCALE',
    imagen4Prompt:
      '3D luxury studio still-life render, an ornate balanced antique brass and brushed gold weighing scale resting on a dark matte obsidian pedestal, the right pan gently tilting downward weighted by a subtle soft warm golden glow representing immense spiritual weight, dramatic volumetric spotlighting in a deep charcoal void, ultra-sharp metallic textures, clean minimalist object-only composition',
  },
  {
    id: 'vs_heaven_treasure',
    dhikrId: 'dhikr_hawqalah',
    titleAr: 'كنز من كنوز الجنة (لا حول ولا قوة إلا بالله)',
    hadithBasis: 'متفق عليه: «ألا أدلك على كنز من كنوز الجنة؟ لا حول ولا قوة إلا بالله».',
    localAssetPath: 'assets/images/scenes/heaven_treasure.png',
    dominantHex: '#4E926E',
    animationMode: 'GLOW_CHEST',
    imagen4Prompt:
      '3D stylized still life, a finely crafted antique wooden and carved brass treasure chest slightly ajar resting in a lush dark green mossy glade, soft emerald and warm gold light radiating softly upward from inside the chest illuminating surrounding ferns and smooth stones, peaceful twilight garden backdrop, Octane render, dark green and gold palette, pure object and foliage scene',
  },
  {
    id: 'vs_broken_chain',
    dhikrId: 'dhikr_tahlil_100',
    titleAr: 'عتق الرقاب والحرز والحصن',
    hadithBasis:
      'متفق عليه (البخاري 3293 و6403 ومسلم 2691): «كانت له عدل عشر رقاب... وكانت له حرزاً من الشيطان» (عند قولها مائة مرة في اليوم).',
    localAssetPath: 'assets/images/scenes/broken_chain.png',
    dominantHex: '#C5A059',
    animationMode: 'BREAK_CHAIN',
    imagen4Prompt:
      '3D symbolic studio render, a heavy dark wrought-iron shackle snapping cleanly apart in mid-air at the center, surrounded by a translucent glowing geometric Islamic star-lattice dome barrier made of frosted crystal and fine gold filigree, dark obsidian studio background, high-contrast warm gold and emerald rim lighting, symbol of liberation and sanctuary, pure object art',
  },
  {
    id: 'vs_rain_bloom',
    dhikrId: 'dhikr_sayyid_istighfar',
    titleAr: 'الغيث والأرض الجدباء (سيد الاستغفار)',
    hadithBasis: 'قوله تعالى ﴿فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ... يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا﴾ [نوح: 10–11].',
    localAssetPath: 'assets/images/scenes/rain_bloom.png',
    dominantHex: '#4E926E',
    animationMode: 'RAIN_BLOOM',
    imagen4Prompt:
      '3D cinematic nature render, cracked dry desert earth transitioning seamlessly as crystal-clear silver raindrops fall steadily from soft dark slate clouds, forming a pure flowing stream that brings fresh tiny emerald grass shoots out of the soil, soft golden horizon light breaking through, high-detail atmospheric render, uninhabited natural landscape',
  },
  {
    id: 'vs_salawat_lanterns',
    dhikrId: 'dhikr_salawat',
    titleAr: 'تضاعف النور (الصلاة على النبي ﷺ)',
    hadithBasis: 'صحيح مسلم: «من صلى عليّ صلاةً صلى الله عليه بها عشراً».',
    localAssetPath: 'assets/images/scenes/salawat_lanterns.png',
    dominantHex: '#C5A059',
    animationMode: 'RADIATE_LANTERNS',
    imagen4Prompt:
      '3D minimalist geometric luxury render, a central warm golden lantern node surrounded harmoniously by ten softly glowing golden geometric floral light petals arranged in Islamic radial symmetry over a dark obsidian background, calm ambient volumetric glow, ultra-clean architectural aesthetic',
  },
  {
    id: 'vs_dawn_horizon',
    dhikrId: 'dhikr_morning_asbahna',
    titleAr: 'انبلاج الفجر (أذكار الصباح)',
    hadithBasis: 'أذكار الاستفتاح والانطلاق في نور الطاعة صباحاً.',
    localAssetPath: 'assets/images/scenes/dawn_horizon.png',
    dominantHex: '#C5A059',
    animationMode: 'DAWN_HORIZON',
    imagen4Prompt:
      '3D minimalist landscape render, dark rugged desert mountain silhouettes at true dawn Fajr, a crisp horizontal ribbon of warm amber and rose-gold light spreading smoothly across the deep indigo sky, tranquil morning mist in the valley below, pure scenery, Unreal Engine 5',
  },
  {
    id: 'vs_dusk_sanctuary',
    dhikrId: 'dhikr_evening_amsayna',
    titleAr: 'حصن السكينة (أذكار المساء)',
    hadithBasis: 'الحصن والوقاية الليلية ﴿وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ﴾ [الفلق: 3].',
    localAssetPath: 'assets/images/scenes/dusk_sanctuary.png',
    dominantHex: '#8E79B8',
    animationMode: 'DUSK_SANCTUARY',
    imagen4Prompt:
      '3D architectural render, a serene geometric sandstone Islamic courtyard archway and protective stone wall at sunset dusk, soft warm lantern glow inside casting calm patterns across a dark floor while deep violet twilight settles peacefully outside, uninhabited architectural space',
  },
  {
    id: 'vs_still_lake',
    dhikrId: 'dhikr_sleep_bismika',
    titleAr: 'سكون البحيرة (أذكار النوم)',
    hadithBasis: 'النوم والسكون ﴿وَجَعَلْنَا نَوْمَكُمْ سُبَاتًا﴾ [النبأ: 9].',
    localAssetPath: 'assets/images/scenes/still_lake.png',
    dominantHex: '#5A85A6',
    animationMode: 'STILL_LAKE',
    imagen4Prompt:
      '3D tranquil nightscape, a completely still glass-like mountain lake reflecting a clear deep midnight-blue sky sprinkled with sharp distant stars and a thin crescent moon, absolute stillness and serenity, dark obsidian and muted gold accents',
  },
  {
    id: 'vs_card_scale',
    dhikrId: 'dhikr_bitaqah',
    titleAr: 'ميزان البطاقة والتوحيد (حديث البطاقة)',
    hadithBasis: 'الترمذي وابن ماجه (صححه الألباني): رجحان بطاقة لا إله إلا الله على تسعة وتسعين سجلاً.',
    localAssetPath: 'assets/images/scenes/card_scale.png',
    dominantHex: '#C5A059',
    animationMode: 'WEIGHT_CARD',
    imagen4Prompt:
      '3D dramatic still-life render, a grand antique golden balance scale in a dark obsidian hall; on the left pan rests a tall stack of ninety-nine rolled aged parchment scrolls, while the right pan holds a single small luminous parchment card glowing warmly and outweighing the left pan firmly to the floor, clean symbolic still-life render, soft golden dust motes',
  },
];

const VALID_SCENE_IDS: readonly TasbihVisualSceneId[] = [
  'sea_foam', 'paradise_plants', 'autumn_tree', 'heaven_treasure',
  'broken_chain', 'heavy_scale', 'rain_bloom', 'salawat_lanterns',
  'dawn_horizon', 'dusk_sanctuary', 'still_lake', 'card_scale',
];
export function resolveCosmicSceneId(rawId?: string | null): TasbihVisualSceneId {
  const clean = (rawId ?? '').replace(/^vs_/, '') as TasbihVisualSceneId;
  return VALID_SCENE_IDS.includes(clean) ? clean : 'sea_foam';
}
export function getEncyclopediaSceneMeta(rawId?: string | null): VisualSceneAsset {
  const id = resolveCosmicSceneId(rawId);
  return ENCYCLOPEDIA_VISUAL_SCENES_12.find((s) => s.id === 'vs_' + id) ?? ENCYCLOPEDIA_VISUAL_SCENES_12[0];
}