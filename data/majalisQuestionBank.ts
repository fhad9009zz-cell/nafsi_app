export type MajalisGameMode = 'quiz' | 'riddles' | 'verify';
export type MajalisTier = 'beginner' | 'intermediate' | 'team';

export interface VisualRiddlePayload {
  equationStepsAr: readonly string[];
  hintKind: 'time' | 'journey' | 'book' | 'charity';
}

export interface MajalisQuestionItem {
  id: string;
  mode: MajalisGameMode;
  tier: MajalisTier;
  levelLabelAr: string;
  promptAr: string;
  symbolsAr?: readonly string[];
  visualRiddle?: VisualRiddlePayload;
  options: readonly string[];
  correctIndex: number;
  referenceAr: string;
}

export const MAJALIS_SAFE_PHRASES = [
  'السلام عليكم ورحمة الله',
  'بارك الله في علمكم',
  'أحسنتم، جزاكم الله خيراً',
  'نفع الله بنا وبكم',
  'سبحان الله وبحمده',
] as const;

export const WIRD_NUDGE_PHRASES = [
  'ذكّر أخاك بورده اليوم مع القرآن',
  'أعانك الله على ختمتك وثبّت قلبك',
  'لا تنسَ نصيبك من تلاوة اليوم ولو صفحة',
] as const;

export const MAJALIS_QUESTIONS_BANK: readonly MajalisQuestionItem[] = [
  { id: 'qz_1', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'من هي زوجة إبراهيم وأم إسحاق عليهما السلام؟', options: ['سارة', 'حفصة', 'هاجر', 'عائشة'], correctIndex: 0, referenceAr: 'القرآن الكريم (هود: ٧١) — بشّرتها الملائكة بإسحاق ومن وراء إسحاق يعقوب.' },
  { id: 'qz_2', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'ما السورة التي تعدل ثلث القرآن الكريم؟', options: ['سورة الفلق', 'سورة الإخلاص', 'سورة الكوثر', 'سورة الفاتحة'], correctIndex: 1, referenceAr: 'صحيح البخاري (٥٠١٣) ومسلم (٨١١) في فضل «قل هو الله أحد».' },
  { id: 'qz_3', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'ما مقدار زكاة الفطر الواجبة عن كل مسلم في فتاوى ابن باز؟', options: ['صاع من قوت البلد (~٣ كجم)', 'نصف صاع فقط', 'نقداً فقط', 'عشرون ريالاً ثابتة'], correctIndex: 0, referenceAr: 'فتاوى ابن باز: صاع من قوت البلد (~٣ كجم أو ٤ حفنات) ولا تجزئ نقوداً.' },
  { id: 'qz_4', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'ما أول صلاة فُرضت على النبي ﷺ ليلة الإسراء أم الصبح؟', options: ['العصر', 'الظهر', 'المغرب', 'الفجر'], correctIndex: 1, referenceAr: 'صحيح البخاري (٣٥٠) — صلى جبريل بالنبي ﷺ الظهر أولاً حين زالت الشمس.' },
  { id: 'qz_5', mode: 'quiz', tier: 'beginner', levelLabelAr: 'مبتدئ', promptAr: 'كم عدد سور القرآن الكريم التي أُنزل بعضها بالمدينة ومكة؟', options: ['١١٠ سور', '١١٤ سورة', '١٢٠ سورة', '١٠٠ سورة'], correctIndex: 1, referenceAr: 'مصحف المدينة المنورة: ١١٤ سورة و٦٢٣٦ آية على العد الكوفي.' },
  { id: 'qz_6', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'ما مسافة السفر التي يُشرع عندها القصر والجمع للمسافر؟', options: ['نحو ٢٠ كم', 'نحو ٨٠ كم فأكثر', 'نحو ١٠ كم', '٣٠ كم فقط'], correctIndex: 1, referenceAr: 'فتاوى ابن باز (١٢/٢٦٣): تقارب ٨٠ كم مع نية إقامة ٤ أيام فأقل أو حاجة غير محددة.' },
  { id: 'qz_7', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'متوسط', promptAr: 'ما حكم الاعتكاف في العشر الأواخر لمن لم يصم؟', options: ['لا يصح إلا بصوم', 'يصح ولا يُشترط له الصوم', 'خاص بالرجال فقط', 'يبطل بالكلام المباح'], correctIndex: 1, referenceAr: 'فتاوى ابن باز (١٥/٤٤١): سنة مؤكدة في المساجد ولا يُشترط له الصوم على الصحيح.' },
  { id: 'rd_1', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'ألغاز الرموز', promptAr: 'استنتج القصة القرآنية من هذه المشاهد غير الحية:', symbolsAr: ['بئر عميقة', 'قميص مشهود', 'رؤيا الكواكب'], options: ['قصة نبي الله يوسف عليه السلام', 'قصة موسى عليه السلام', 'أصحاب الكهف', 'قصة داود عليه السلام'], correctIndex: 0, referenceAr: 'سورة يوسف عليه السلام — نموذج للصبر والعفة والتمكين.' },
  { id: 'rd_2', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'ألغاز الرموز', promptAr: 'ما القصة القرآنية التي تشير إليها هذه المشاهد؟', symbolsAr: ['سفينة بألواح ودُسر', 'طوفان وموج كالجبال', 'استواء على الجودي'], options: ['قصة سليمان عليه السلام', 'قصة نوح عليه السلام', 'قصة إبراهيم عليه السلام', 'قصة هود عليه السلام'], correctIndex: 1, referenceAr: 'سورة هود وسورة القمر — نجاة نوح عليه السلام ومن آمن معه.' },
  { id: 'rd_3', mode: 'riddles', tier: 'team', levelLabelAr: 'فريق 2v2', promptAr: 'استنتج القصة المرتبطة بهذه المشاهد الرمزية:', symbolsAr: ['عصا تلقف السحر', 'بحر منشق كالطود', 'طور ونار مقتبسة'], options: ['نبي الله موسى عليه السلام', 'نبي الله يونس عليه السلام', 'نبي الله صالح عليه السلام', 'ذو القرنين'], correctIndex: 0, referenceAr: 'سورة الشعراء وسورة طه — تأييد الله لنبيه موسى عليه السلام.' },
  { id: 'rd_4', mode: 'riddles', tier: 'team', levelLabelAr: 'فريق 2v2', promptAr: 'إلى أي نبي تشير هذه الرموز الخالية من الملامح؟', symbolsAr: ['ظلمات ثلاث متراكمة', 'تسبيح الكرب في الشدة', 'شجرة من يقطين'], options: ['نبي الله صالح', 'نبي الله يونس عليه السلام', 'نبي الله أيوب', 'نبي الله زكريا'], correctIndex: 1, referenceAr: 'الأنبياء (٨٧) والصافات (١٤٦): «لا إله إلا أنت سبحانك إني كنت من الظالمين».' },
  { id: 'vf_1', mode: 'verify', tier: 'team', levelLabelAr: 'اسأل وتحقق', promptAr: 'ما درجة حديث: «من أفطر يوماً من رمضان من غير عذر لم يقضه صيام الدهر وإن صامه»؟', options: ['صحيح متفق عليه', 'ضعيف الإسناد (مع عِظم جرم الفطر)', 'موضوع بالاتفاق', 'حسن غريب في الصحيح'], correctIndex: 1, referenceAr: 'تنبيه ابن باز والألباني: الحديث ضعيف السند، لكن الفطر عمداً من الكبائر.' },
  { id: 'vf_2', mode: 'verify', tier: 'team', levelLabelAr: 'اسأل وتحقق', promptAr: 'ما حكم الكحل وقطرة العين للصائم على القول الراجح في فتاوى ابن باز؟', options: ['يفطر مطلقاً', 'حديث المنع ضعيف ولا يفطر الصائم', 'يفسد القضاء فقط', 'ممنوع في النفل فقط'], correctIndex: 1, referenceAr: 'فتاوى الشيخ ابن باز: حديث الاكتحال ضعيف ولا يفطر الصائم بالكحل أو القطرة.' },
  { id: 'qz_8', mode: 'quiz', tier: 'team', levelLabelAr: 'فريق 2v2', promptAr: 'كم سنةً تُصلى من الرواتب للمسافر حسب سنة النبي ﷺ؟', options: ['١٢ ركعة كاملة', 'سنة الفجر والوتر فقط', 'الظهر والعصر فقط', 'لا يصلي الوتر في السفر'], correctIndex: 1, referenceAr: 'صحيح البخاري ومسلم — حافظ ﷺ في السفر على ركعتي الفجر والوتر وترك الرواتب.' },
{ id: 'rd_5', mode: 'riddles', tier: 'team', levelLabelAr: 'معادلة رمزية', promptAr: 'أكمل المعادلة الفقهية التالية للجمع والقصر:', symbolsAr: ['سفر ٨٠ كم+', 'نية إقامة ≤ ٤ أيام', 'رخصة شرعية'], visualRiddle: { equationStepsAr: ['🛣️ ٨٠ كم+', '+', '⏳ ≤ ٤ أيام', '=', '؟'], hintKind: 'journey' }, options: ['قصر الرباعية + الجمع عند الحاجة', 'قصر الفجر والمغرب', 'إسقاط السنن مع الفرض', 'ترك الوتر وجوباً'], correctIndex: 0, referenceAr: 'ثبت في الصحيحين وفتاوى ابن باز قصر الرباعية في السفر الذي يقارب ٨٠ كم فأكثر مع إقامة ٤ أيام فأقل.' },
  { id: 'rd_6', mode: 'riddles', tier: 'team', levelLabelAr: 'معادلة رمزية', promptAr: 'ما العبادة التي تجمع هذه المعادلة في ليلة واحدة؟', symbolsAr: ['١٠٠٠ شهر', 'سلام حتى الفجر', 'تحري الوتر'], visualRiddle: { equationStepsAr: ['🌙 العشر الأواخر', '+', '✨ الوتر', '=', 'خير من ١٠٠٠ شهر'], hintKind: 'time' }, options: ['ليلة القدر المباركة', 'ليلة النصف من شعبان', 'أول ليلة من رجب', 'ليلة الجمعة العادية'], correctIndex: 0, referenceAr: 'سورة القدر: ﴿لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ﴾ — وتُتحرى في أوتار العشر الأواخر.' },
  { id: 'rd_7', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'معادلة رمزية', promptAr: 'ما العمل الذي يعادل أجر حجة تامة في هذه المعادلة؟', symbolsAr: ['صلاة الفجر', 'ذكر حتى الشروق', 'ركعتان'], visualRiddle: { equationStepsAr: ['🕌 الفجر جماعة', '+', '📿 ذكر للشروق', '+', '🤲 ركعتا الضحى', '=', '؟'], hintKind: 'book' }, options: ['أجر كحجة وعمرة تامة (بإذن الله)', 'صيام ست من شوال', 'كفارة يمين', 'صلاة الخسوف'], correctIndex: 0, referenceAr: 'رواه الترمذي (٥٨٦) وحسّنه الألباني: «من صلى الغداة في جماعة ثم قعد يذكر الله حتى تطلع الشمس ثم صلى ركعتين كانت له كأجر حجة وعمرة تامة تامة تامة».' },
  { id: 'rd_8', mode: 'riddles', tier: 'intermediate', levelLabelAr: 'معادلة رمزية', promptAr: 'ما الصدقة اليومية التي تجزئ عن شكر كل مفاصل الجسد؟', symbolsAr: ['٣٦٠ مفصلاً', 'حمد وتسبيح', 'شكر يومي'], visualRiddle: { equationStepsAr: ['🤲 ٣٦٠ سلامى', '←', '🕌 ركعتا الضحى', '=', '؟'], hintKind: 'charity' }, options: ['تجزئ عن صدقات المفاصل اليومية', 'تغني عن صلاة الفجر', 'تُصلّى بعد المغرب', 'تجب على المسافر فقط'], correctIndex: 0, referenceAr: 'صحيح مسلم (٧٢٠): «يصبح على كل سلامى من أحدكم صدقة... ويجزئ من ذلك ركعتان يركعهما من الضحى».' },
];