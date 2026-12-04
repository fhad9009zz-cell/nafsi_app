export type TimeSlotKey = 'dawn' | 'day' | 'evening' | 'night';

export interface DailyRoutineItem {
  slot: TimeSlotKey;
  timeLabel: string;
  symbol: '✦' | '❖' | '◈';
  title: string;
  dhikrText: string;
  practicalMeaning: string;
  sourceAndGrading: string;
  audioHint: string;
  cardBgDark: string;
  cardBgLight: string;
  accentDark: string;
  accentLight: string;
}

export interface PropheticDayPillar {
  id: string;
  title: string;
  symbol: '✦' | '❖' | '◈';
  shortCue: string;
  hadithText: string;
  sourceAndGrading: string;
  dailyStep: string;
}

export function getCurrentTimeSlot(date: Date = new Date()): TimeSlotKey {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) {
    return 'dawn';
  }
  if (hour >= 11 && hour < 16) {
    return 'day';
  }
  if (hour >= 16 && hour < 20) {
    return 'evening';
  }
  return 'night';
}

export const DAILY_ROUTINE_ITEMS: Record<TimeSlotKey, DailyRoutineItem> = {
  dawn: {
    slot: 'dawn',
    timeLabel: 'الفجر والصباح',
    symbol: '✦',
    title: 'استفتاح اليوم بالشكر والنشاط',
    dhikrText: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    practicalMeaning:
      'يستفتح المسلم يومه باستشعار نعمة الحياة وتجديد العهد مع الله، فتذهب عقدة الكسل ويبدأ يومه بانشراح.',
    sourceAndGrading: 'صحيح البخاري رقم (6312) من حديث حذيفة بن اليمان رضي الله عنه.',
    audioHint: 'مهيأ للتلاوة الصوتية لاحقاً • صباح هادئ',
    cardBgDark: '#162920',
    cardBgLight: '#FFFBEB',
    accentDark: '#E9C46A',
    accentLight: '#B45309',
  },
  day: {
    slot: 'day',
    timeLabel: 'النهار والعمل',
    symbol: '❖',
    title: 'تطهير القلب بين مشاغل الدنيا',
    dhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    practicalMeaning:
      'كلمتان خفيفتان على اللسان ثقيلتان في الميزان، تحفظان للقلب حضوره وسط الزحام وضغط المهام.',
    sourceAndGrading: 'متفق عليه: صحيح البخاري رقم (6406) وصحيح مسلم رقم (2694).',
    audioHint: 'مهيأ للتلاوة الصوتية لاحقاً • ضياء النهار',
    cardBgDark: '#0F2B26',
    cardBgLight: '#ECFDF5',
    accentDark: '#52B788',
    accentLight: '#15803D',
  },
  evening: {
    slot: 'evening',
    timeLabel: 'المساء والسكينة',
    symbol: '◈',
    title: 'تحصين المساء والرضا بالله',
    dhikrText:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    practicalMeaning:
      'انتقال هادئ من عناء النهار إلى سكون المساء مع تسليم الملك والرزق والليل كله لله رب العالمين.',
    sourceAndGrading: 'صحيح مسلم رقم (2723) من حديث عبد الله بن مسعود رضي الله عنه.',
    audioHint: 'مهيأ للتلاوة الصوتية لاحقاً • شفق بنفسجي هادئ',
    cardBgDark: '#1F1B33',
    cardBgLight: '#F5F3FF',
    accentDark: '#C4B5FD',
    accentLight: '#6D28D9',
  },
  night: {
    slot: 'night',
    timeLabel: 'الليل والقيام',
    symbol: '✦',
    title: 'سكون الليل بالنجوم وآداب المنام',
    dhikrText: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    practicalMeaning:
      'تختم يومك بالوضوء وآية الكرسي وهذا الذكر المبارك، وإذا قمت في الثلث الأخير ناجيت ربك بسكينة.',
    sourceAndGrading: 'صحيح البخاري رقم (6314) من حديث حذيفة رضي الله عنه.',
    audioHint: 'مهيأ للتلاوة الصوتية لاحقاً • ليل أزرق بنجوم',
    cardBgDark: '#0B1B30',
    cardBgLight: '#EFF6FF',
    accentDark: '#7DD3FC',
    accentLight: '#1D4ED8',
  },
};

export const PROPHETIC_DAY_PILLARS: PropheticDayPillar[] = [
  {
    id: 'pillar-wake',
    title: '1. الاستيقاظ والذكر',
    symbol: '✦',
    shortCue: 'الذكر ثم السواك والوضوء',
    hadithText: '«يَعْقِدُ الشَّيْطَانُ عَلَى قَافِيَةِ رَأْسِ أَحَدِكُمْ إِذَا هُوَ نَامَ ثَلَاثَ عُقَدٍ... فَإِنِ اسْتَيْقَظَ فَذَكَرَ اللَّهَ انْحَلَّتْ عُقْدَةٌ»',
    sourceAndGrading: 'متفق عليه: صحيح البخاري رقم (1142) وصحيح مسلم رقم (776).',
    dailyStep: 'اذكر الله فور فتح عينيك، ثم توضأ وصلِّ الفجر لتصبح نشيطاً طيب النفس.',
  },
  {
    id: 'pillar-wudu',
    title: '2. إسباغ الوضوء',
    symbol: '❖',
    shortCue: 'طهارة الجسد والقلب',
    hadithText: '«مَا مِنْكُمْ مِنْ أَحَدٍ يَتَوَضَّأُ فَيُبْلِغُ الْوُضُوءَ ثُمَّ يَقُولُ: أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ... إِلَّا فُتِحَتْ لَهُ أَبْوَابُ الْجَنَّةِ الثَّمَانِيَةُ»',
    sourceAndGrading: 'صحيح مسلم رقم (234) من حديث عمر بن الخطاب رضي الله عنه.',
    dailyStep: 'تأنَّ في وضوئك ولا تترك الدعاء المشروع بعده: «أشهد أن لا إله إلا الله...».',
  },
  {
    id: 'pillar-salah',
    title: '3. إقامة الصلاة',
    symbol: '◈',
    shortCue: 'غسل أدران اليوم خمس مرات',
    hadithText: '«أَرَأَيْتُمْ لَوْ أَنَّ نَهْرًا بِبَابِ أَحَدِكُمْ يَغْتَسِلُ فِيهِ كُلَّ يَوْمٍ خَمْسَ مَرَّاتٍ، هَلْ يَبْقَى مِنْ دَرَنِهِ شَيْءٌ»',
    sourceAndGrading: 'متفق عليه: صحيح البخاري رقم (528) وصحيح مسلم رقم (667).',
    dailyStep: 'اجعل الأذان محطة راحةٍ حقيقية تنفصل فيها عن التوتر وتخشع في صلاتك.',
  },
  {
    id: 'pillar-qiyam',
    title: '4. الوتر وقيام الليل',
    symbol: '✦',
    shortCue: 'شرف المؤمن وراحة الروح',
    hadithText: '«يَنْزِلُ رَبُّنَا تَبَارَكَ وَتَعَالَى كُلَّ لَيْلَةٍ إِلَى السَّمَاءِ الدُّنْيَا حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الآخِرُ...»',
    sourceAndGrading: 'متفق عليه: صحيح البخاري رقم (1145) وصحيح مسلم رقم (758).',
    dailyStep: 'لا تنم قبل أن توتر ولو بركعة، وإذا يسر الله لك القيام قبل الفجر فابثّ شكواك لله.',
  },
];
