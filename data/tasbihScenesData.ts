import type { AfterPrayerFormula, TasbihScenePreset } from '@/types/phase4';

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
      'صيغة نبوية ثابتة قليلة الاستخدام؛ إياؤها يحيي السنة ويزيد خشوع القلب.',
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
    sceneId: 'throne_treasure',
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
    dhikrTextAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    targetCount: 100,
    promisedRewardAr:
      'حُطّت خطاياه وإن كانت مثل زبد البحر، ولم يأتِ أحد بأفضل مما جاء به إلا من زاد.',
    sourceCitation: 'متفق عليه: صحيح البخاري (6405) وصحيح مسلم (2691)',
    grade: 'sahih',
    sceneStartDescAr: 'أمواج مضطربة تعلوها طبقة كثيفة من زبد البحر الرمادي.',
    sceneEndDescAr: 'بحر هادئ صافٍ كالمرآة يعكس السماء المشرقة.',
  },
  {
    id: 'scene_paradise_plants',
    sceneId: 'paradise_plants',
    titleAr: 'غراس الجنة (القيعان)',
    subtitleAr: 'الباقيات الصالحات — وصية إبراهيم عليه السلام',
    dhikrTextAr:
      'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    targetCount: 33,
    promisedRewardAr:
      'إن الجنة قيعان، وإن غراسها: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر.',
    sourceCitation: 'سنن الترمذي (3462) وحسنه الألباني',
    grade: 'sahih',
    sceneStartDescAr: 'سهل رملي مستوٍ (قاع) بلون ذهبي يوحي بالمسك والزعفران.',
    sceneEndDescAr: 'واحة خضراء متكاملة تتهادى فيها ظلال النخيل برفق.',
  },
  {
    id: 'scene_autumn_tree',
    sceneId: 'autumn_tree',
    titleAr: 'نفض أوراق الشجرة اليابسة',
    subtitleAr: 'الكلمات الأربع تنفض الخطايا',
    dhikrTextAr:
      'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    targetCount: 25,
    promisedRewardAr:
      'إن سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر تنفض الخطايا كما تنفض الشجرة ورقها.',
    sourceCitation: 'مسند أحمد (12534) وحسنه جمع من المحققين',
    grade: 'hasan_disputed',
    disputeNote:
      'أصل فضل الكلمات الأربع ثابت في صحيح مسلم بأنها أحب الكلام إلى الله، وهذا التمثيل بنفض الورق حسّنه الألباني.',
    sceneStartDescAr: 'غصن شجرة خريفية مثقلة بأوراق يابسة داكنة.',
    sceneEndDescAr: 'غصن نقي تفتحت عليه براعم خضراء ربيعية.',
  },
  {
    id: 'scene_throne_treasure',
    sceneId: 'throne_treasure',
    titleAr: 'كنز تحت العرش',
    subtitleAr: 'لا حول ولا قوة إلا بالله',
    dhikrTextAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    targetCount: 33,
    promisedRewardAr:
      '«ألا أدلك على كنز من كنوز الجنة؟ لا حول ولا قوة إلا بالله».',
    sourceCitation: 'متفق عليه: صحيح البخاري (4205) وصحيح مسلم (2704)',
    grade: 'sahih',
    sceneStartDescAr: 'جوهرة مضيئة محجوبة خلف طبقات من الضباب الكوني الداكن.',
    sceneEndDescAr: 'ينقشع الضباب وتغمر الشاشة أشعة ذهبية من باب مشرق.',
  },
  {
    id: 'scene_broken_ring',
    sceneId: 'broken_ring',
    titleAr: 'قصم الحلقة الكونية',
    subtitleAr: 'وصية نوح عليه السلام بالتوحيد',
    dhikrTextAr: 'لَا إِلَهَ إِلَّا اللَّهُ',
    targetCount: 33,
    promisedRewardAr:
      '«إن السماوات السبع والأرضين السبع لو كنّ حلقةً مبهمةً قصمتهن لا إله إلا الله».',
    sourceCitation: 'مسند أحمد والبزار — صححه ابن كثير والألباني (الصحيحة 134)',
    grade: 'sahih',
    sceneStartDescAr: 'حلقة معدنية صماء مغلقة تطوق سبع حلقات في الفضاء.',
    sceneEndDescAr: 'تنقسم الحلقة المغلقة ويتدفق النور الأبيض بحرية.',
  },
  {
    id: 'scene_heavy_scale',
    sceneId: 'heavy_scale',
    titleAr: 'الكلمتان الثقيلتان في الميزان',
    subtitleAr: 'خفيفتان على اللسان، ثقيلتان في الميزان',
    dhikrTextAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    targetCount: 33,
    promisedRewardAr:
      'كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن.',
    sourceCitation: 'متفق عليه: صحيح البخاري (6406) وصحيح مسلم (2694)',
    grade: 'sahih',
    sceneStartDescAr: 'كفتا ميزان معلقتان بخيوط نور في سكون.',
    sceneEndDescAr: 'تهبط الكفة المضيئة بثقلها محاطةً بهالة ذهبية.',
  },
] as const;
