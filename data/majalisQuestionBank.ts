import { MAJALIS_EXTRA_QUESTIONS } from '@/data/majalisQuestionsExtra';
export type QaSceneType = 'mihrab' | 'scroll' | 'crescent' | 'lantern' | 'balance' | 'shield';
export type QaCategoryId = 'all' | 'aqeedah_fiqh' | 'debates_hikmah' | 'prophets_wits' | 'visual_riddles' | 'quran_aqeedah' | 'fiqh_seerah' | 'tajweed_waqf' | 'verify_hadith';
export type MajalisGameMode = 'quiz' | 'riddles' | 'verify';
export type MajalisTier = 'beginner' | 'intermediate' | 'team';

export interface VisualRiddlePayload {
  equationStepsAr: readonly string[];
  hintKind: 'time' | 'journey' | 'book' | 'charity';
}

export interface MajalisQuestionItem {
  id: string;
  category: Exclude<QaCategoryId, 'all'>;
  mode: MajalisGameMode;
  tier: MajalisTier;
  levelLabelAr: string;
  sceneType?: QaSceneType;
  promptAr: string;
  symbolsAr?: readonly string[];
  visualRiddle?: VisualRiddlePayload;
  options: readonly string[];
  correctIndex: number;
  referenceAr: string;
}

export const QA_CATEGORIES: readonly { id: QaCategoryId; titleAr: string; subtitleAr: string }[] = [
  { id: 'all', titleAr: 'مسابقة شاملة متنوعة', subtitleAr: 'جولة متوازنة من القرآن والسنة والعقيدة والفقه' },
  { id: 'aqeedah_fiqh', titleAr: 'أصول العقيدة والتوحيد', subtitleAr: 'مسائل الإيمان والتوحيد على منهج السلف الصالح' },
  { id: 'debates_hikmah', titleAr: 'رد الشبهات بالحجة والبيان', subtitleAr: 'معالجة الإشكالات العقدية بالأدلة الشرعية والعقلية' },
  { id: 'prophets_wits', titleAr: 'من مواقف الأنبياء والصحابة', subtitleAr: 'دروس في الحكمة والاستنباط من السيرة والقصص الحق' },
  { id: 'visual_riddles', titleAr: 'المسائل الاستنتاجية والألغاز الفقهية', subtitleAr: 'استنباط الأحكام الشرعية من القرائن الميسّرة' },
  { id: 'quran_aqeedah', titleAr: 'علوم القرآن وأصول الإيمان', subtitleAr: 'مدارسة السور والآيات وأسماء الله الحسنى' },
  { id: 'fiqh_seerah', titleAr: 'فقه العبادات والسيرة النبوية', subtitleAr: 'أحكام الطهارة والصلاة والصيام والسفر والسيرة' },
  { id: 'tajweed_waqf', titleAr: 'أحكام التجويد والوقف والابتداء', subtitleAr: 'تطبيق عملي في المخارج والصفات والمدود والسكت' },
  { id: 'verify_hadith', titleAr: 'نقد المرويات وتمييز الصحيح', subtitleAr: 'التفريق بين الثابت والضعيف وفق قواعد المحدّثين' },
];

const MAJALIS_BASE_QUESTIONS: readonly MajalisQuestionItem[] = [
  { id: 'qa_1', category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'ما السورة التي تعدل ثلث القرآن الكريم؟', options: ['سورة الفلق', 'سورة الإخلاص', 'سورة الكوثر', 'سورة الفاتحة'], correctIndex: 1, referenceAr: 'صحيح البخاري (٥٠١٣) ومسلم (٨١١) في فضل «قل هو الله أحد».' },
  { id: 'qa_2', category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'من هي زوجة إبراهيم وأم إسحاق عليهما السلام؟', options: ['سارة', 'هاجر', 'حفصة', 'آسية'], correctIndex: 0, referenceAr: 'القرآن الكريم (هود: ٧١) — بشّرتها الملائكة بإسحاق ومن وراء إسحاق يعقوب.' },
  { id: 'qa_3', category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'كم عدد سور القرآن الكريم في مصحف المدينة المنورة؟', options: ['١١٠ سور', '١١٤ سورة', '١٢٠ سورة', '١٠٠ سورة'], correctIndex: 1, referenceAr: 'مصحف المدينة المنورة: ١١٤ سورة و٦٢٣٦ آية على العد الكوفي.' },
  { id: 'qa_4', category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'أي الاسمين ثبت اسماً توقيفياً لله تعالى في السنة الصحيحة؟', options: ['السِّتِّير', 'الستّار', 'العاطي', 'المُعافي'], correctIndex: 0, referenceAr: 'حديث يعلى بن أمية: «إن الله حَيِيٌّ سِتِّيرٌ» (أبو داود ٤٠١٢ وصححه الألباني وابن باز).' },
  { id: 'qa_5', category: 'quran_aqeedah', mode: 'riddles', tier: 'beginner', levelLabelAr: 'ألغاز الرموز', promptAr: 'استنتج القصة القرآنية من هذه المشاهد غير الحية:', symbolsAr: ['بئر عميقة', 'قميص مشهود', 'رؤيا الكواكب'], options: ['نبي الله يوسف عليه السلام', 'نبي الله موسى عليه السلام', 'أصحاب الكهف', 'نبي الله داود عليه السلام'], correctIndex: 0, referenceAr: 'سورة يوسف عليه السلام — نموذج للعفة والصبر والتمكين.' },
  { id: 'qa_6', category: 'quran_aqeedah', mode: 'riddles', tier: 'beginner', levelLabelAr: 'ألغاز الرموز', promptAr: 'ما القصة القرآنية التي تشير إليها هذه المشاهد؟', symbolsAr: ['سفينة بألواح ودُسر', 'موج كالجبال', 'استواء على الجودي'], options: ['نبي الله سليمان عليه السلام', 'نبي الله نوح عليه السلام', 'نبي الله إبراهيم عليه السلام', 'نبي الله هود عليه السلام'], correctIndex: 1, referenceAr: 'سورة هود وسورة القمر — نجاة نوح عليه السلام ومن آمن معه.' },
  { id: 'qa_7', category: 'fiqh_seerah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'ما مقدار زكاة الفطر الواجبة عن كل مسلم في فتاوى ابن باز؟', options: ['صاع من قوت البلد (~٣ كجم)', 'نصف صاع فقط', 'نقداً فقط', 'عشرون ريالاً ثابتة'], correctIndex: 0, referenceAr: 'فتاوى ابن باز: صاع من قوت البلد (~٣ كجم أو ٤ حفنات) ولا تجزئ نقوداً.' },
  { id: 'qa_8', category: 'fiqh_seerah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'ما مسافة السفر التي يُشرع عندها القصر والجمع للمسافر؟', options: ['نحو ٢٠ كم', 'نحو ٨٠ كم فأكثر', 'نحو ١٠ كم', '٣٠ كم فقط'], correctIndex: 1, referenceAr: 'فتاوى ابن باز (١٢/٢٦٣): تقارب ٨٠ كم مع نية إقامة ٤ أيام فأقل أو حاجة غير محددة.' },
  { id: 'qa_9', category: 'fiqh_seerah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'ما حكم الاعتكاف في العشر الأواخر لمن لم يصم؟', options: ['لا يصح إلا بصوم', 'يصح ولا يُشترط له الصوم', 'خاص بالرجال فقط', 'يبطل بالكلام المباح'], correctIndex: 1, referenceAr: 'فتاوى ابن باز (١٥/٤٤١): سنة مؤكدة في المساجد ولا يُشترط له الصوم على الصحيح.' },
  { id: 'qa_10', category: 'fiqh_seerah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'كم سنةً تُصلى من الرواتب للمسافر حسب هدي النبي ﷺ؟', options: ['١٢ ركعة كاملة', 'سنة الفجر والوتر فقط', 'الظهر والعصر فقط', 'يُترك الوتر في السفر'], correctIndex: 1, referenceAr: 'صحيح البخاري ومسلم — حافظ ﷺ في السفر على ركعتي الفجر والوتر.' },
  { id: 'qa_11', category: 'fiqh_seerah', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'معادلة رمزية', promptAr: 'أكمل المعادلة الفقهية التالية للجمع والقصر:', visualRiddle: { equationStepsAr: ['🛣️ ٨٠ كم+', '+', '⏳ ≤ ٤ أيام', '=', '؟'], hintKind: 'journey' }, options: ['قصر الرباعية + الجمع عند الحاجة', 'قصر الفجر والمغرب', 'إسقاط الفجر', 'ترك الوتر وجوباً'], correctIndex: 0, referenceAr: 'ثبت في الصحيحين وفتاوى ابن باز قصر الرباعية في السفر الذي يقارب ٨٠ كم فأكثر.' },
  { id: 'qa_12', category: 'fiqh_seerah', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'معادلة رمزية', promptAr: 'ما العمل الذي يعادل أجر حجة وعمرة تامة في هذه المعادلة؟', visualRiddle: { equationStepsAr: ['🕌 الفجر جماعة', '+', '📿 ذكر للشروق', '+', '🤲 الضحى', '=', '؟'], hintKind: 'book' }, options: ['أجر كحجة وعمرة تامة بإذن الله', 'صيام ست من شوال', 'كفارة يمين', 'صلاة الخسوف'], correctIndex: 0, referenceAr: 'سنن الترمذي (٥٨٦) وحسّنه الألباني.' },
  { id: 'qa_13', category: 'tajweed_waqf', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'تجويد', promptAr: 'من أي مخرج كلي تخرج حروف المد الثلاثة (ا، و، ي المدية)؟', options: ['الجوف', 'الشفتان', 'الخيشوم', 'أقصى اللسان'], correctIndex: 0, referenceAr: 'علم التجويد: الجوف هو الخلاء الممتد في الحلق والفم وتخرج منه حروف المد الثلاثة.' },
  { id: 'qa_14', category: 'tajweed_waqf', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'تجويد', promptAr: 'ما الحكم التجويدي إذا جاءت الباء بعد النون الساكنة أو التنوين؟', options: ['إظهار حلقي', 'إقلاب بغنة', 'إدغام بغير غنة', 'إخفاء شفوي'], correctIndex: 1, referenceAr: 'أحكام النون الساكنة: تُقلب ميماً مخفاة بغنة حركتين مثل ﴿مِنۢ بَعْدِ﴾.' },
  { id: 'qa_15', category: 'tajweed_waqf', mode: 'quiz', tier: 'team', levelLabelAr: 'تجويد', promptAr: 'كم مقدار المد اللازم الكلمي المثقل نحو ﴿وَلَا الضَّآلِّينَ﴾؟', options: ['حركتان فقط', '٤ حركات فقط', '٦ حركات لزوماً', 'حركة واحدة'], correctIndex: 2, referenceAr: 'أجمع القراء على مد المد اللازم ست حركات كاملة بلا نقصان.' },
  { id: 'qa_16', category: 'tajweed_waqf', mode: 'quiz', tier: 'team', levelLabelAr: 'وقف وسكت', promptAr: 'ما علامة الوقف اللازم في مصحف المدينة؟', options: ['صلى', 'قلى', 'مـ', 'ج'], correctIndex: 2, referenceAr: 'علامة «مـ» تعني لزوم الوقف لأن الوصل يوهم معنىً غير مراد.' },
  { id: 'qa_17', category: 'verify_hadith', mode: 'verify', tier: 'team', levelLabelAr: 'تحقق حديثي', promptAr: 'ما درجة حديث: «من أفطر يوماً من رمضان من غير عذر لم يقضه صيام الدهر»؟', options: ['صحيح متفق عليه', 'ضعيف الإسناد (مع عِظم ذنب الفطر)', 'موضوع بالاتفاق', 'حسن صحيح عند مسلم'], correctIndex: 1, referenceAr: 'تنبيه ابن باز والألباني: الحديث ضعيف السند، لكن الفطر عمداً من كبائر الذنوب.' },
  { id: 'qa_18', category: 'verify_hadith', mode: 'verify', tier: 'team', levelLabelAr: 'تحقق حديثي', promptAr: 'ما درجة عبارة «اطلبوا العلم ولو بالصين»؟', options: ['متفق عليه', 'ضعيف جداً / موضوع', 'حديث قدسي صحيح', 'من صحيح مسلم'], correctIndex: 1, referenceAr: 'الدرر السنية والألباني (السلسلة الضعيفة ٤١٦): ضعيف جداً وحكم عليه جمع بالوضع.' },
  { id: 'qa_19', category: 'verify_hadith', mode: 'verify', tier: 'team', levelLabelAr: 'تحقق حديثي', promptAr: 'ما الصيغة الصحيحة الثابتة في الحديث في فضل الدعاء مقابل «الدعاء مخ العبادة»؟', options: ['الدعاء هو العبادة', 'الدعاء نصف الإيمان', 'الدعاء روح الصلاة', 'لم يرد شيء في ذلك'], correctIndex: 0, referenceAr: 'سنن أبي داود والترمذي (صحيح): «الدعاء هو العبادة»؛ وأما «مخ العبادة» فضعيف الإسناد.' },
  { id: 'qa_20', category: 'verify_hadith', mode: 'verify', tier: 'team', levelLabelAr: 'تحقق فقهي', promptAr: 'هل يصح صوم من استعمل قطرة العين أو الكحل في نهار رمضان على القول الراجح؟', options: ['يفطر مطلقاً', 'لا يفطر على الراجح وحديث المنع ضعيف', 'يفسد النفل دون الفرض', 'يجب القضاء احتياطاً دائماً'], correctIndex: 1, referenceAr: 'فتاوى الشيخ ابن باز: حديث المنع من الاكتحال ضعيف ولا يفطر الصائم بالقطرة والكحل.' },
  { id: 'qa_21', category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'الأذان والفجر', sceneType: 'mihrab',
    promptAr: 'إذا سمعت المؤذن في صلاة الفجر يقول: «الصلاة خير من النوم»، فما السنة في إجابته؟',
    options: ['صدقت وبررت', 'الصلاة خير من النوم', 'لا حول ولا قوة إلا بالله', 'آمين'], correctIndex: 1,
    referenceAr: 'يُتابعه السامع بمثل قوله تماماً: «الصلاة خير من النوم»، بخلاف الحيعلتين فيقول «لا حول ولا قوة إلا بالله».' },
  { id: 'qa_22', category: 'fiqh_seerah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'فقه دبر الصلاة', sceneType: 'lantern',
    promptAr: 'ما الموضع الصحيح لقراءة الأذكار المشروعة في الصلوات التي تليها سنة راتبة كالظهر والمغرب؟',
    options: ['بعد الفراغ من الراتبة', 'بعد الفريضة مباشرةً وقبل الراتبة', 'في الركعة الأخيرة', 'يُخيّر'], correctIndex: 1,
    referenceAr: 'بعد الفريضة مباشرة وقبل الراتبة؛ لأن النبي ﷺ كان يأتي بالأذكار بمجرد انصرافه من الفريضة.' },
  { id: 'qa_23', category: 'fiqh_seerah', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'لغز فقهي', sceneType: 'crescent',
    promptAr: 'يوم اختلف العلماء في إفراده بصيام التطوع؛ فضعّف الشيخ ابن باز حديث النهي وأجاز صيامه، وصححه الألباني ومنع إفراده إلا في فرض، فما هو؟',
    options: ['الجمعة منفرداً', 'السبت', 'الأربعاء', 'الأحد'], correctIndex: 1,
    referenceAr: 'يوم السبت؛ وضعّف الشيخ ابن باز حديث النهي ووصفه بالشذوذ، بينما صحّحه الإمام الألباني ومنع إفراده تطوعاً.' },
  { id: 'qa_24', category: 'fiqh_seerah', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'لغز عبادي', sceneType: 'mihrab',
    promptAr: 'ركعتان خفيفتان واظب الصحابة عليهما بين الأذان والإقامة وليستا من الرواتب الـ 12، فمتى وقتهما؟',
    options: ['قبل الفجر', 'قبل المغرب', 'بعد العصر', 'بعد الشروق'], correctIndex: 1,
    referenceAr: 'قبل المغرب؛ لقوله ﷺ «صلوا قبل المغرب» وشهادة ابن مغفل وعقبة بن عامر في صحيح البخاري وأنس في صحيح مسلم.' },
  { id: 'qa_25', category: 'quran_aqeedah', mode: 'riddles', tier: 'beginner', levelLabelAr: 'لغز موسمي', sceneType: 'crescent',
    promptAr: 'ثلاث ليالٍ متتابعة عُرفت بالأيام البيض، فما أرقامها وما الصيام الأسبوعي الأكثر أجراً منها؟',
    options: ['1 و2 و3 والجمعة', '13 و14 و15 والإثنين والخميس', '27 و28 و29 وعاشوراء', '10 و11 و12 والأحد'], correctIndex: 1,
    referenceAr: '13 و14 و15 هجرياً؛ وصيام الإثنين والخميس أكثر أجراً لتكررهما أسبوعياً وعرض الأعمال فيهما.' },
];

const MAJALIS_SMART_QUESTIONS_2026: readonly MajalisQuestionItem[] = [
  { id: 'smart_26', category: 'debates_hikmah', mode: 'quiz', tier: 'team', levelLabelAr: 'بيان عقدي', sceneType: 'shield',
    promptAr: 'إذا سألك ملحد: «من خلق الله؟» فما الرد العقلي والقرآني المحكم؟',
    options: ['السؤال متناقض؛ لأن المخلوق حادث والله هو الأول الذي لا بداية له', 'نتوقف عن التفكير', 'لكل شيء خالق بلا نهاية', 'الطبيعة أوجدت نفسها'], correctIndex: 0,
    referenceAr: 'سورة الطور (٣٥) ومجموع الفتاوى لابن تيمية وفتاوى اللجنة الدائمة.' },
  { id: 'smart_27', category: 'debates_hikmah', mode: 'quiz', tier: 'team', levelLabelAr: 'بيان عقدي', sceneType: 'balance',
    promptAr: 'إذا قال مشكك: «لماذا لم يمنع الله الشر والألم في الدنيا؟» فما الجواب المؤصل؟',
    options: ['الدنيا دار ابتلاء وتمحيص، وفي الشر الجزئي حِكم بالغة كالتوبة والرفعة', 'الله لا يرى الشر', 'الألم بلا حكمة', 'الشر أقوى من الخير'], correctIndex: 0,
    referenceAr: 'سورة الملك (٢) وفتاوى الشيخ ابن عثيمين في الحكمة الإلهية.' },
  { id: 'smart_28', category: 'debates_hikmah', mode: 'quiz', tier: 'team', levelLabelAr: 'رد الشبهات', sceneType: 'shield',
    promptAr: 'لو احتج عاصٍ بالقدر وقال: «الله كتب عليّ المعصية!»، فما الجواب الشرعي والعقلي المنضبط؟',
    options: ['لا يعلم أحد ما قُدر له قبل العمل، وهو يختار في دنياه ما ينفعه بمحض إرادته', 'نصدقه ونترك النصح', 'القدر يجبر الإنسان كالريشة', 'العمل لا أثر له'], correctIndex: 0,
    referenceAr: 'العقيدة الواسطية وشرح ابن عثيمين: يُحتج بالقدر عند المصائب لا عند المعائب.' },
  { id: 'smart_29', category: 'prophets_wits', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'حكمة الأنبياء', sceneType: 'crescent',
    promptAr: 'لماذا انتقل إبراهيم عليه السلام مع النمرود فوراً إلى «الإتيان بالشمس من المشرق»؟',
    options: ['لإفحام الخصم بحجة واضحة لا يقدر على تلبيسها ولا يملك لها جواباً', 'لأنه نسي حجته الأولى', 'لأن الشمس أكبر من الأرض', 'ليرضي القوم'], correctIndex: 0,
    referenceAr: 'سورة البقرة (٢٥٨) وتفسير ابن كثير والسعدي ﴿فَبُهِتَ الَّذِي كَفَرَ﴾.' },
  { id: 'smart_30', category: 'prophets_wits', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'حكمة نبوية', sceneType: 'scroll',
    promptAr: 'ما التدبير الاقتصادي الذكي الذي اقترحه يوسف عليه السلام لإنقاذ مصر من القحط؟',
    options: ['تخزين القمح في سنبله خلال ٧ سنوات خصبة والترشيد عند الحاجة', 'توزيع كل المحصول فوراً', 'إغلاق التجارة', 'ترك الزراعة'], correctIndex: 0,
    referenceAr: 'سورة يوسف (٤٧–٤٨) وتفسير السعدي.' },
  { id: 'smart_31', category: 'prophets_wits', mode: 'quiz', tier: 'team', levelLabelAr: 'فقه الصحابة', sceneType: 'mihrab',
    promptAr: 'من الصحابية الجليلة التي أشارت على النبي ﷺ يوم الحديبية بأن يبدأ هو بالنحر والحلق؟',
    options: ['أم المؤمنين أم سلمة رضي الله عنها', 'عائشة رضي الله عنها', 'خديجة رضي الله عنها', 'أسماء بنت أبي بكر'], correctIndex: 0,
    referenceAr: 'صحيح البخاري (٢٧٣١).' },
  { id: 'smart_32', category: 'fiqh_seerah', mode: 'quiz', tier: 'team', levelLabelAr: 'مسألة فقهية', sceneType: 'balance',
    promptAr: 'صلاةٌ من ثلاث ركعات يجلس فيها المصلي ثلاث مراتٍ ويتشهد ثلاثة تشهدات؛ متى تقع بهذه الصورة؟',
    options: ['من أدرك الركعة الثانية من صلاة المغرب فقضى الأولى بعد سلام الإمام', 'صلاة الفجر إذا سها فيها', 'صلاة الوتر بركعة واحدة', 'صلاة الكسوف دائماً'], correctIndex: 0,
    referenceAr: 'فقه المسبوق في صلاة المغرب (الملخص الفقهي للشيخ الفوزان): تشهد مع الإمام في ثانيته، ثم في ثالثته الأخيرة، ثم تشهده الأخير بعد قضاء ركعته الفائتة.' },
  { id: 'smart_33', category: 'quran_aqeedah', mode: 'quiz', tier: 'team', levelLabelAr: 'لغز قرآني', sceneType: 'scroll',
    promptAr: 'آية في القرآن الكريم جمعت كل حروف الهجاء العربية الـ ٢٨ (وتشاركها في ذلك آية آل عمران: ١٥٤)، ما هي؟',
    options: ['آخر آية في سورة الفتح: ﴿مُّحَمَّدٌ رَّسُولُ اللَّهِ...﴾', 'آية الكرسي', 'سورة الإخلاص', 'أول البقرة'], correctIndex: 0,
    referenceAr: 'سورة الفتح (٢٩) — وتشاركها في جمع حروف الهجاء العربية سورة آل عمران (١٥٤) على ما ذكره أهل التفسير واللغة.' },
];

export const MAJALIS_QUESTIONS_BANK: readonly MajalisQuestionItem[] = [...MAJALIS_BASE_QUESTIONS, ...MAJALIS_EXTRA_QUESTIONS, ...MAJALIS_SMART_QUESTIONS_2026];