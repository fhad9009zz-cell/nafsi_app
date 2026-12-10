import type { HadithGrade, QuranVerseRef } from '@/types/adhkar';

export type VerifyCategory = 'fiqh_worship' | 'shubuhat' | 'hadith_check';

export interface SaudiOfficialPortal {
  id: string;
  nameAr: string;
  descAr: string;
  url: string;
}

export interface SaudiVerifyEntry {
  id: string;
  category: VerifyCategory;
  subTopicAr: string;
  questionOrTitleAr: string;
  summaryVerdictAr: string;
  evidenceDetailsAr: string;
  scholarRefAr: string;
  officialUrl: string;
  grade: HadithGrade;
  quranRef?: QuranVerseRef;
  keywordsAr: string;
}

export const SAUDI_OFFICIAL_PORTALS: readonly SaudiOfficialPortal[] = [
  { id: 'dorar', nameAr: 'موسوعة الدرر السنية', descAr: 'التحقق الحديثي والعقدي والفقهي الموثق', url: 'https://dorar.net' },
  { id: 'binbaz', nameAr: 'موقع الشيخ ابن باز', descAr: 'فتاوى ونور على الدرب وشروح العقيدة والفقه', url: 'https://binbaz.org.sa' },
  { id: 'alifta', nameAr: 'اللجنة الدائمة للإفتاء', descAr: 'فتاوى الرئاسة العامة للبحوث العلمية والإفتاء', url: 'https://www.alifta.gov.sa' },
  { id: 'uthaymeen', nameAr: 'موقع الشيخ ابن عثيمين', descAr: 'الشرح الممتع وفتاوى العقيدة والعبادات', url: 'https://binothaimeen.net' },
  { id: 'fawzan', nameAr: 'موقع الشيخ صالح الفوزان', descAr: 'الملخص الفقهي ودروس التوحيد والفتاوى', url: 'https://www.alfawzan.af.org.sa' },
  { id: 'islamqa', nameAr: 'الإسلام سؤال وجواب', descAr: 'فتاوى مؤصلة بإشراف الشيخ محمد المنجد', url: 'https://islamqa.info/ar' },
  { id: 'kfqc', nameAr: 'مجمع الملك فهد للمصحف', descAr: 'مصدر نص مصحف المدينة والتفاسير المعتمدة', url: 'https://qurancomplex.gov.sa' },
];

export const SAUDI_VERIFY_KB_ITEMS: readonly SaudiVerifyEntry[] = [
  {
    id: 'fiqh_wudu_pillars', category: 'fiqh_worship', subTopicAr: 'الطهارة والوضوء',
    questionOrTitleAr: 'فروض الوضوء الستة ونواقضه المجمع عليها',
    summaryVerdictAr: 'فروض الوضوء: غسل الوجه (ومنه المضمضة والاستنشاق)، واليدين إلى المرفقين، ومسح الرأس (ومنه الأذنان)، وغسل الرجلين إلى الكعبين، والترتيب، والموالاة.',
    evidenceDetailsAr: 'يُبطل الوضوء: الخارج من السبيلين، وزوال العقل بنوم مستغرق أو إغماء، ومس الفرج باليد مباشرة بلا حائل على الراجح، وأكل لحم الإبل لحديث جابر بن سمرة في صحيح مسلم.',
    scholarRefAr: 'فتاوى اللجنة الدائمة والملخص الفقهي للشيخ الفوزان (مسلم 360)',
    officialUrl: 'https://www.alifta.gov.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 5, ayah: 6 },
    keywordsAr: 'وضوء طهارة فروض نواقض لحم ابل نوم مسح خفين',
  },
  {
    id: 'fiqh_salah_pillars', category: 'fiqh_worship', subTopicAr: 'صفة الصلاة',
    questionOrTitleAr: 'الأركان التي لا تسقط في الصلاة والواجبات التي يجبرها السهو',
    summaryVerdictAr: 'أركان الصلاة 14 منها: القيام مع القدرة، تكبيرة الإحرام، قراءة الفاتحة، الركوع، الرفع منه، السجود على الأعضاء السبعة، الجلسة بين السجدتين، الطمأنينة، والتشهد الأخير والتسليم.',
    evidenceDetailsAr: 'الركن لا يسقط سهواً بل يجب الإتيان به وبما بعده ثم سجود السهو؛ أما الواجب (كالتسبيح في الركوع والسجود والتشهد الأول) فيسقط سهواً ويُجبر بسجود السهو قبل السلام أو بعده.',
    scholarRefAr: 'صفة صلاة النبي ﷺ لابن باز، والشرح الممتع لابن عثيمين',
    officialUrl: 'https://binbaz.org.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 2, ayah: 238 },
    keywordsAr: 'صلاة اركان واجبات فاتحة طمانينة ركوع سجود خشوع',
  },
  {
    id: 'fiqh_sujud_sahw', category: 'fiqh_worship', subTopicAr: 'سجود السهو',
    questionOrTitleAr: 'متى يكون سجود السهو قبل السلام ومتى يكون بعده؟',
    summaryVerdictAr: 'يُسن سجود السهو قبل السلام عند النقص (كترك التشهد الأول) أو الشك الذي لم يترجح فيه شيء؛ وبعد السلام عند الزيادة (كركعة أو سجدة زائدة) أو الشك مع غلبة الظن.',
    evidenceDetailsAr: 'وإن سجد للكل قبل السلام أو بعده أجزأت صلاته، والأفضل التفصيل الوارد في حديث أبي سعيد وابن مسعود وذي اليدين في الصحيحين.',
    scholarRefAr: 'رسالة سجود السهو للشيخ ابن عثيمين وفتاوى اللجنة الدائمة',
    officialUrl: 'https://binothaimeen.net', grade: 'SAHIH_THABIT',
    keywordsAr: 'سجود السهو نقص زيادة شك صلاة قبل بعد السلام',
  },
  {
    id: 'fiqh_fasting_rules', category: 'fiqh_worship', subTopicAr: 'الصيام',
    questionOrTitleAr: 'أحكام صيام الفرض والنفل ومبطلات الصيام المعاصرة',
    summaryVerdictAr: 'تجب تبييت النية لصيام الفرض من الليل، ولا يفطر الصائم بالأكل أو الشرب ناسياً بل يتم صومه، ومن النوافل المؤكدة: الإثنين والخميس والبيض وعرفة وعاشوراء.',
    evidenceDetailsAr: 'قررت المجامع الفقهية وكبار العلماء أن الإبر غير المغذية، وقطرة العين والأذن، وتحليل الدم اليسير، وبخاخ الربو لا تفطر الصائم، بخلاف الإبر المغذية والغسيل الكلوي.',
    scholarRefAr: 'فتاوى ابن باز وابن عثيمين واللجنة الدائمة (صحيح البخاري 1933)',
    officialUrl: 'https://binbaz.org.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 2, ayah: 183 },
    keywordsAr: 'صيام رمضان مفطرات بخاخ ابرة نية اثنين خميس عرفة عاشوراء',
  },
  {
    id: 'fiqh_zakah_nisab', category: 'fiqh_worship', subTopicAr: 'الزكاة',
    questionOrTitleAr: 'شروط وجوب الزكاة ومقدارها في النقود والذهب والراتب',
    summaryVerdictAr: 'تجب الزكاة في المال إذا بلغ النصاب (ما يعادل 85 غراماً من الذهب عيار 24 أو 595 غراماً من الفضة والأحظ للفقراء) وحال عليه الحول الهجري بمقدار 2.5%.',
    evidenceDetailsAr: 'ولا تُصرف الزكاة إلا في المصارف الثمانية المنصوصة في سورة التوبة، ولا تُدفع للأصول والفروع ممن تجب نفقتهم.',
    scholarRefAr: 'فتاوى اللجنة الدائمة والشيخ صالح الفوزان',
    officialUrl: 'https://www.alifta.gov.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 9, ayah: 60 },
    keywordsAr: 'زكاة مال نصاب حول ذهب فضة رواتب مصارف صدقة واجبة',
  },
  {
    id: 'shub_tawassul_shirk', category: 'shubuhat', subTopicAr: 'العقيدة والتوحيد',
    questionOrTitleAr: 'شبهة دعاء غير الله أو التوسل بالذوات والمقامات',
    summaryVerdictAr: 'الدعاء عبادة خالصة لله لا يجوز صرفها لنبي أو وليّ، والتوسل المشروع محصور في: أسماء الله وصفاته، والعمل الصالح، ودعاء الحي الحاضر الصالح.',
    evidenceDetailsAr: 'أما التوسل بجاه النبي ﷺ أو ذات الصالحين فبدعة محدثة، وأما دعاؤهم والاستغاثة بهم في الغيب فينافي أصل التوحيد لقوله تعالى ﴿وَمَنْ أَضَلُّ مِمَّن يَدْعُو مِن دُونِ اللَّهِ﴾.',
    scholarRefAr: 'فتاوى الشيخ ابن باز، اللجنة الدائمة، وكتاب التوحيد للشيخ الفوزان',
    officialUrl: 'https://binbaz.org.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 46, ayah: 5 },
    keywordsAr: 'شرك توسل دعاء قبر ولي شفاعة بدعة توحيد عقيدة',
  },
  {
    id: 'shub_qadar_excuse', category: 'shubuhat', subTopicAr: 'القدر والإيمان',
    questionOrTitleAr: 'شبهة الاحتجاج بالقدر على ترك الطاعة أو فعل المعصية',
    summaryVerdictAr: 'للإنسان مشيئة وقدرة حقيقية يختار بها عمله وهي تابعة لمشيئة الله؛ فلا يجوز الاحتجاج بالقدر على الذنوب، وإنما يُحتج بالقدر عند المصائب لا عند المعائب.',
    evidenceDetailsAr: 'قال أهل السنة: لو كان العبد مجبراً لما عُوقب على مخالفته ولا فرّق هو نفسه بين حركته الاختيارية وارتعاشه الاضطراري، والمؤمن يعمل بالأسباب المشروعة ويتوكل على الله.',
    scholarRefAr: 'العقيدة الواسطية لابن عثيمين وموسوعة الدرر السنية',
    officialUrl: 'https://binothaimeen.net', grade: 'SAHIH_THABIT', quranRef: { surah: 81, ayah: 28, ayahEnd: 29 },
    keywordsAr: 'قدر جبر معصية مشيئة توكل اسباب شبهة',
  },
  {
    id: 'shub_sunnah_authority', category: 'shubuhat', subTopicAr: 'حجية السنة',
    questionOrTitleAr: 'شبهة الاكتفاء بالقرآن وترك السنة النبوية الصحيحة',
    summaryVerdictAr: 'القرآن والسنة وحيٌ متلازم، والسنة مبينة لمجمل القرآن ومفصّلة لعدد ركعات الصلاة ومقادير الزكاة، وقد حذر النبي ﷺ من المتكئ على أريكته يرد السنة.',
    evidenceDetailsAr: 'ثبت في صحيح السنن: «ألا إني أوتيت الكتاب ومثله معه»، والعمل بالحديث الصحيح واجب كوجوب العمل بالقرآن لقوله تعالى ﴿وَمَا آتَاكُمُ الرَّسُولُ فَخُذُوهُ﴾.',
    scholarRefAr: 'فتاوى اللجنة الدائمة وموقع الإسلام سؤال وجواب (115125)',
    officialUrl: 'https://islamqa.info/ar', grade: 'SAHIH_THABIT', quranRef: { surah: 59, ayah: 7 },
    keywordsAr: 'سنة قران قرانيين حديث حجية وحي طاعة رسول',
  },
  {
    id: 'shub_hijab_honor', category: 'shubuhat', subTopicAr: 'العفة والحجاب',
    questionOrTitleAr: 'شبهة أن الحجاب عادة أو تقييد للمرأة وليس حكماً شرعياً',
    summaryVerdictAr: 'الحجاب الشرعي تشريع قرآني محكم لحفظ الكرامة وطهارة القلوب وصيانة المجتمع، وليس عادة قبلية؛ وقد استجابت له أمهات المؤمنين والصحابيات فور نزوله.',
    evidenceDetailsAr: 'فرض الله الجلباب والخمار على نساء المؤمنين في سورتي النور والأحزاب بنص قطعي الدلالة، والفتوى المعتمدة في المملكة وجوب ستر الوجه والكفين عند الأجانب.',
    scholarRefAr: 'فتاوى اللجنة الدائمة وابن باز وابن عثيمين',
    officialUrl: 'https://www.alifta.gov.sa', grade: 'SAHIH_THABIT', quranRef: { surah: 33, ayah: 59 },
    keywordsAr: 'حجاب نقاب عفة تبرج ستر مرأة شبهة',
  },
  {
    id: 'had_work_worship', category: 'hadith_check', subTopicAr: 'الأحاديث المنتشرة',
    questionOrTitleAr: 'فحص عبارة: «العمل عبادة» و«اطلبوا العلم ولو بالصين»',
    summaryVerdictAr: 'عبارة «العمل عبادة» ليست حديثاً مرفوعاً، والعمل المباح يصير قربة بالنية الصالحة وإخلاص الكسب الحلال؛ وأما «اطلبوا العلم ولو بالصين» فضعيف جداً بل حكم عليه جمع بالوضع.',
    evidenceDetailsAr: 'البديل الصحيح في فضل طلب العلم: «من سلك طريقاً يلتمس فيه علماً سهل الله له به طريقاً إلى الجنة» (صحيح مسلم 2699).',
    scholarRefAr: 'الدرر السنية وفتاوى اللجنة الدائمة والسلسلة الضعيفة للألباني (416)',
    officialUrl: 'https://dorar.net', grade: 'DAIF_WARNING',
    keywordsAr: 'عمل عبادة اطلبوا العلم ولو بالصين مكذوب ضعيف حديث',
  },
  {
    id: 'had_hubb_watan', category: 'hadith_check', subTopicAr: 'الأحاديث المنتشرة',
    questionOrTitleAr: 'فحص حديث: «حب الوطن من الإيمان» و«اختلاف أمتي رحمة»',
    summaryVerdictAr: 'كلا اللفظين موضوع ولا يصح نسبته إلى النبي ﷺ؛ وحب الأوطان فطرة جبلية مشروعة إذا لم يتعارض مع الولاء للدين، والاختلاف المذموم شرعاً هو التفرق في الدين لا رحمة.',
    evidenceDetailsAr: 'نبه أهل العلم على بطلان نسبة «اختلاف أمتي رحمة» للنبي ﷺ لقوله تعالى ﴿وَلَا تَنَازَعُوا فَتَفْشَلُوا﴾ ووجوب الاجتماع على الحق.',
    scholarRefAr: 'الدرر السنية وفتاوى الشيخ ابن عثيمين والألباني (الضعيفة 57 و36)',
    officialUrl: 'https://dorar.net', grade: 'DAIF_WARNING', quranRef: { surah: 8, ayah: 46 },
    keywordsAr: 'حب الوطن من الايمان اختلاف امتي رحمة موضوع مكذوب',
  },
  {
    id: 'had_jannah_mothers', category: 'hadith_check', subTopicAr: 'الأحاديث المنتشرة',
    questionOrTitleAr: 'فحص: «الجنة تحت أقدام الأمهات» وما صح في بر الأم',
    summaryVerdictAr: 'هذا اللفظ بتمامه ضعيف بهذا السياق؛ والحديث الصحيح الثابت الذي يغني عنه: «الزم رجلها فثم الجنة» عند النسائي وابن ماجه وصححه الألباني.',
    evidenceDetailsAr: 'وثبت في الصحيحين أن الأم أحق الناس بحسن الصحبة ثلاث مرات قبل الأب، والبر بهما من أعظم أبواب الجنة.',
    scholarRefAr: 'موسوعة الدرر السنية وصحيح سنن النسائي (3104)',
    officialUrl: 'https://dorar.net', grade: 'HASAN_OR_DISPUTED',
    keywordsAr: 'الجنة تحت اقدام الامهات الزم رجلها بر الوالدين ام',
  },
];

export const SAUDI_VERIFY_KB_VERSION = 'nafsi_verify_kb_2026_12_v1';

export function buildLibrarySearchUrl(portalId: string, rawQuery: string): string {
  const q = rawQuery.trim();
  if (!q) return SAUDI_OFFICIAL_PORTALS.find((x) => x.id === portalId)?.url ?? 'https://dorar.net';
  const enc = encodeURIComponent(q);
  if (portalId === 'dorar') return `https://dorar.net/hadith/search?q=${enc}`;
  if (portalId === 'binbaz') return `https://binbaz.org.sa/search?q=${enc}`;
  if (portalId === 'islamqa') return `https://islamqa.info/ar/search?q=${enc}`;
  if (portalId === 'alifta') return `https://www.google.com/search?q=${encodeURIComponent('site:alifta.gov.sa ' + q)}`;
  if (portalId === 'uthaymeen') return `https://www.google.com/search?q=${encodeURIComponent('site:binothaimeen.net ' + q)}`;
  if (portalId === 'fawzan') return `https://www.google.com/search?q=${encodeURIComponent('site:alfawzan.af.org.sa ' + q)}`;
  return 'https://qurancomplex.gov.sa';
}
