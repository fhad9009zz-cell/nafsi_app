import type { HadithGrade, QuranVerseRef } from '@/types/adhkar';

export type SadaqahCategoryId = 'VIRTUES' | 'JARIYAH' | 'NON_FINANCIAL' | 'ETIQUETTE';

export interface SadaqahCategoryMeta {
  id: SadaqahCategoryId;
  titleAr: string;
  subtitleAr: string;
}

export interface SadaqahEntry {
  id: string;
  category: SadaqahCategoryId;
  titleAr: string;
  summaryAr: string;
  evidenceKind: 'QURAN' | 'HADITH';
  evidenceTextAr: string;
  sourceRef: string;
  grade: HadithGrade;
  gradeDetailsAr: string;
  quranRef?: QuranVerseRef;
  practicalIdeaAr: string;
}

export const SADAQAH_TYPES_BANK: SadaqahCategoryMeta[] = [
  { id: 'VIRTUES', titleAr: 'فضل الصدقة وبركتها', subtitleAr: 'نصوص قرآنية ونبوية ثابتة في مضاعفة الأجر وحفظ المال' },
  { id: 'JARIYAH', titleAr: 'الصدقة الجارية والوقف', subtitleAr: 'أعمالٌ يمتد نفعها وأجرها المستمر بعد انقطاع العمل' },
  { id: 'NON_FINANCIAL', titleAr: 'صدقات يومية بلا مال', subtitleAr: 'ركعتا الضحى والكلمة الطيبة والتبسم وإماطة الأذى' },
  { id: 'ETIQUETTE', titleAr: 'آداب الصدقة والتحقيق العلمي', subtitleAr: 'الإخلاص والأقربين وتحرير درجات الروايات المتداولة' },
];

export const SADAQAH_ENTRIES: SadaqahEntry[] = [
  {
    id: 'sad_virtue_baqarah261', category: 'VIRTUES', titleAr: 'مضاعفة الإنفاق إلى سبعمائة ضعف',
    summaryAr: 'الإخلاص في البذل يثمر بركةً عاجلة ومضاعفةً عظيمة للأجر عند الله.',
    evidenceKind: 'QURAN',
    evidenceTextAr: '﴿مَثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنبُلَةٍ مِّائَةُ حَبَّةٍ وَاللَّهُ يُضَاعِفُ لِمَن يَشَاءُ﴾',
    sourceRef: 'سورة البقرة: الآية 261', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'نص قرآني قطعي الثبوت', quranRef: { surah: 2, ayah: 261 },
    practicalIdeaAr: 'اجعل لك صدقة يسيرة دورية، ولو بشق تمرة أو ريال واحد خالصاً لله.',
  },
  {
    id: 'sad_virtue_no_decrease', category: 'VIRTUES', titleAr: 'ما نقصت صدقة من مال',
    summaryAr: 'الصدقة تزيد المال بركةً وخَلَفاً، ولا تنقصه حقيقةً وإن نقص في العدد الظاهر.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«ما نَقَصَتْ صَدَقَةٌ مِن مالٍ، وما زادَ اللهُ عَبْداً بعَفْوٍ إلَّا عِزّاً، وما تَواضَعَ أحَدٌ للَّهِ إلَّا رَفَعَهُ اللهُ»',
    sourceRef: 'صحيح مسلم (2588) — عن أبي هريرة رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح أخرجه مسلم في صحيحه',
    practicalIdeaAr: 'ادفع هاجس الشح عند العطاء باستحضار وعد الله بالخلف (سبأ: 39).',
  },
  {
    id: 'sad_jariyah_three', category: 'JARIYAH', titleAr: 'الأعمال الثلاثة الجارية بعد الموت',
    summaryAr: 'الصدقة الجارية والعلم النافع والدعاء الصالح من الولد أعمال لا تنقطع بالوفاة.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«إذا ماتَ الإنسانُ انقَطَعَ عنه عَمَلُهُ إلَّا مِن ثلاثةٍ: إلَّا مِن صَدَقَةٍ جاريةٍ، أو عِلْمٍ يُنتَفَعُ به، أو وَلَدٍ صالحٍ يَدعو له»',
    sourceRef: 'صحيح مسلم (1631) — عن أبي هريرة رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح أخرجه مسلم في صحيحه',
    practicalIdeaAr: 'ساهم في وقفٍ مائي أو نشر علمٍ نافع أو مصحفٍ يُقرأ فيه.',
  },
  {
    id: 'sad_jariyah_waqf_rule', category: 'JARIYAH', titleAr: 'أصل الوقف وحكم نقل منافعه عند تعطّلها',
    summaryAr: 'الأصل في الوقف ألا يباع ولا يوهب؛ فإن تعطلت منافعه في موضعه بيع وصُرف في بديل أنفع عبر الجهات الشرعية المختصة.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«تَصَدَّقْ بأصلِها، لا يُباعُ ولا يُوهَبُ ولا يُورَثُ، ولكن يُنفَقُ ثَمَرُهُ»',
    sourceRef: 'متفق عليه: البخاري (2737) ومسلم (1632) — وقف عمر رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح متفق عليه، مع ضابط العلماء (كالشيخ ابن باز) في جواز إبدال الوقف المتعطل بما هو أنفع بإذن القضاء الشرعي',
    practicalIdeaAr: 'تحرَّ الأوقاف الدائمة المعتمدة نظامياً التي يمتد نفعها بالماء والتعليم وطباعة المصاحف.',
  },
  {
    id: 'sad_jariyah_water', category: 'JARIYAH', titleAr: 'سقي الماء والصدقة عن الوالدين',
    summaryAr: 'أصل الصدقة عن الميت ثابت متفق عليه، وسقي الماء من أنفع أبواب الصدقة الجارية.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«يا رسولَ اللهِ إنَّ أُمِّي ماتت أفأتصدقُ عنها؟ قال: نعم، قلتُ: فأيُّ الصدقةِ أفضلُ؟ قال: سَقْيُ الماءِ»',
    sourceRef: 'سنن أبي داود (1681) والنسائي (3666)', grade: 'HASAN_OR_DISPUTED',
    gradeDetailsAr: 'أصل الصدقة عن الميت صحيح متفق عليه (البخاري 2756، مسلم 1630)، أما لفظ «سقي الماء» فحسّنه الألباني وضعّف بعض طرقه للانقطاع',
    practicalIdeaAr: 'وفّر سقيا ماء للمصلين أو العابرين أو العمال في الحر بنية الصدقة عن والديك.',
  },
  {
    id: 'sad_nonfin_every_joint', category: 'NON_FINANCIAL', titleAr: 'الإصلاح والإعانة والخطى إلى الصلاة',
    summaryAr: 'أبواب الصدقة اليومية تشمل العدل بين الناس وإعانة المحتاج والكلمة الطيبة والمشي للمسجد.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«كُلُّ سُلامَى مِنَ النَّاسِ عليه صَدَقَةٌ كُلَّ يَومٍ تَطْلُعُ فيه الشَّمْسُ: تَعْدِلُ بيْنَ الاثْنَيْنِ صَدَقَةٌ، وتُعِينُ الرَّجُلَ في دابَّتِهِ... والكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ، وبِكُلِّ خَطْوَةٍ تَمْشِيها إلى الصَّلاةِ صَدَقَةٌ»',
    sourceRef: 'متفق عليه: البخاري (2989) ومسلم (1009) — عن أبي هريرة رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح متفق عليه في الصحيحين',
    practicalIdeaAr: 'انفع زملاءك اليوم بإعانة صادقة أو إصلاح ذات البين، واحتسب خطواتك إلى المسجد.',
  },
  {
    id: 'sad_nonfin_duha', category: 'NON_FINANCIAL', titleAr: 'صدقة المفاصل اليومية وركعتا الضحى',
    summaryAr: 'على كل مفصل من الإنسان شكر يومي، وركعتا الضحى تجزئان عن هذه الصدقات.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«يُصبحُ على كلِّ سُلامى مِن أحدِكم صدقةٌ... ويجزئُ من ذلك ركعتانِ يركعُهما مِن الضُّحى»',
    sourceRef: 'صحيح مسلم (720) — عن أبي ذر رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح أخرجه مسلم في صحيحه',
    practicalIdeaAr: 'حافظ على ركعتي الضحى وأكثر من التسبيح والتحميد والتهليل والتكبير يومياً.',
  },
  {
    id: 'sad_nonfin_smile', category: 'NON_FINANCIAL', titleAr: 'التبسم وإماطة الأذى والأمر بالمعروف',
    summaryAr: 'الأخلاق الحسنة ونفع الناس وإبعاد الأذى عن الطريق صدقات متاحة لكل أحد بلا مال.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«تَبَسُّمُكَ في وَجْهِ أخيكَ لكَ صدقةٌ، وأمْرُكَ بالمعروفِ ونَهْيُكَ عنِ المنكرِ صدقةٌ... وإماطتُكَ الحَجَرَ والشَّوْكَ والعَظْمَ عنِ الطَّريقِ لكَ صدقةٌ»',
    sourceRef: 'سنن الترمذي (1956) — عن أبي ذر رضي الله عنه', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'صححه الألباني في صحيح الترمذي، وأصله في الصحيحين (البخاري 2989، مسلم 1009)',
    practicalIdeaAr: 'القَ أهلك وزملاءك بوجه طليق وكلمة جابرة للخواطر وأزل أي أذى عن المارة.',
  },
  {
    id: 'sad_etiquette_family_first', category: 'ETIQUETTE', titleAr: 'الأولوية للأقربين وسداد الدين قبل النافلة',
    summaryAr: 'تُقدَّم النفقة الواجبة على الأهل والعيال وسداد الديون المستحقة قبل التوسع في صدقات التطوع.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«خَيْرُ الصَّدَقَةِ ما كانَ عن ظَهْرِ غِنًى، وابْدَأْ بمَن تَعُولُ»',
    sourceRef: 'صحيح البخاري (1426 و5356) ومعناه في مسلم (1034)', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح أخرجه البخاري في صحيحه',
    practicalIdeaAr: 'تفقّد حاجة أهلك وأقاربك ذوي الحاجة أولاً، فالبذل عليهم صدقة وصلة رحم.',
  },
  {
    id: 'sad_etiquette_secret', category: 'ETIQUETTE', titleAr: 'فضل صدقة السر وحجبها عن الرياء',
    summaryAr: 'إسرار صدقة التطوع أبعد عن الرياء وأستر لحال الفقير، وصاحبها من السبعة المظلَّين.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«ورجلٌ تصدَّقَ بصدقةٍ فأخفاها حتى لا تعلمَ شمالُهُ ما تُنفقُ يمينُهُ»',
    sourceRef: 'متفق عليه: البخاري (660) ومسلم (1031)', grade: 'SAHIH_THABIT',
    gradeDetailsAr: 'حديث صحيح متفق عليه، ويؤيده قوله تعالى: ﴿وإن تخفوها وتؤتوها الفقراء فهو خير لكم﴾ [البقرة: 271]',
    quranRef: { surah: 2, ayah: 271 },
    practicalIdeaAr: 'اجعل لنفسك خبيئة خيرٍ لا يعلمها أحد من البشر إلا الله.',
  },
  {
    id: 'sad_etiquette_daawu', category: 'ETIQUETTE', titleAr: 'تحقيق رواية: «داووا مرضاكم بالصدقة»',
    summaryAr: 'الصدقة سبب شرعي لرجاء دفع البلاء مع الأخذ الكامل بالعلاج الطبي؛ والتطبيق ليس بديلاً عن الطبيب.',
    evidenceKind: 'HADITH',
    evidenceTextAr: '«داووا مرضاكم بالصدقة»',
    sourceRef: 'أخرجه أبو داود في المراسيل والطبراني والبيهقي', grade: 'HASAN_OR_DISPUTED',
    gradeDetailsAr: 'اختلف المحدثون في إسناده؛ ضعّفه جمع من الحفاظ، وحسّنه الألباني لشواهده (صحيح الجامع 3358). ويثبت أصل نفع الصدقة وتفريج الكرب في الصحيحين؛ تنبيه: هذا للتزكية ولا يغني عن الاستشارة والعلاج الطبي.',
    practicalIdeaAr: 'اجمع بين الدواء الطبي المشروع والدعاء والصدقة بنية الإحسان وتفريج كرب محتاج.',
  },
  {
    id: 'sad_warning_weak_isnad', category: 'ETIQUETTE', titleAr: 'تنبيه: روايات ضعيفة الإسناد في أبواب الصدقة',
    summaryAr: 'لا تصح نسبة الألفاظ الضعيفة أو الواهية إلى النبي ﷺ ولو كان معناها مرجواً؛ والأحاديث الصحيحة تغني عنها.',
    evidenceKind: 'HADITH',
    evidenceTextAr: 'لفظ: «حَصِّنُوا أموالَكم بالزَّكاةِ، وداووا مَرضاكم بالصَّدقةِ، وأعِدُّوا للبلاءِ الدُّعاءَ»',
    sourceRef: 'رواه الطبراني في الأوسط والبيهقي من طريق فضّال بن جبير (متهم)', grade: 'DAIF_WARNING',
    gradeDetailsAr: 'ضعيف جداً بهذا السياق؛ ضعّفه البيهقي والهيثمي والألباني لضعف فضّال بن جبير الشديد، ومثله الجزم بنسبة عبارة «الصدقة تدفع البلاء» مرفوعةً بهذا اللفظ دون تحقق؛ ويُغني عنه الثابت في البخاري ومسلم.',
    practicalIdeaAr: 'اعتمد في النشر والتعليم على نصوص الصحيحين والقرآن الكريم وتجنب تعميم الروايات الضعيفة.',
  },
];

export const DAILY_NON_FINANCIAL_SADAQAH = SADAQAH_ENTRIES.filter((e) => e.category === 'NON_FINANCIAL');
export const SADAQAH_JARIYAH_GUIDE = SADAQAH_ENTRIES.filter((e) => e.category === 'JARIYAH');
export function getSadaqahByCategory(category: SadaqahCategoryId): SadaqahEntry[] {
  return SADAQAH_ENTRIES.filter((e) => e.category === category);
}
