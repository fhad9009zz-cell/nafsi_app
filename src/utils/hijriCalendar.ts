import moment from 'moment-hijri';

export interface HijriDateInfo {
  day: number;
  month: number;
  year: number;
  monthNameAr: string;
  formattedAr: string;
  isUmmAlQuraVerified: boolean;
  isWhiteDays: boolean;
  isMondayOrThursday: boolean;
  isFriday: boolean;
  virtuousBadges: string[];
}

export interface RamadanCountdownInfo {
  daysRemaining: number;
  isRamadanNow: boolean;
  ramadanDayNumber: number;
  targetHijriYear: number;
  expectedGregorianLabel: string;
  noteAr: string;
}

export const HIJRI_MONTH_NAMES_AR: readonly string[] = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export const GREGORIAN_MONTH_NAMES_AR: readonly string[] = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ARABIC_WEEKDAYS: readonly string[] = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function getArabicWeekday(date: Date = new Date()): string {
  return ARABIC_WEEKDAYS[date.getDay()] ?? 'الأحد';
}

export function getGregorianFormattedAr(date: Date = new Date()): string {
  const day = date.getDate();
  const monthName = GREGORIAN_MONTH_NAMES_AR[date.getMonth()] ?? '';
  const year = date.getFullYear();
  return `${day} ${monthName} ${year} م`;
}

export function getHijriDateInfo(date: Date = new Date()): HijriDateInfo {
  const m = moment(date);
  const year = m.iYear();
  const monthZero = m.iMonth(); // 0..11 في moment-hijri
  const month = monthZero + 1;
  const day = m.iDate();
  const monthNameAr = HIJRI_MONTH_NAMES_AR[monthZero] ?? 'محرم';

  const dayOfWeek = date.getDay();
  const isWhiteDays = day === 13 || day === 14 || day === 15;
  const isMondayOrThursday = dayOfWeek === 1 || dayOfWeek === 4;
  const isFriday = dayOfWeek === 5;

  const virtuousBadges: string[] = [];
  if (isFriday) {
    virtuousBadges.push('يوم الجمعة • ساعة الإجابة');
  }
  if (isMondayOrThursday) {
    virtuousBadges.push(dayOfWeek === 1 ? 'الإثنين • تُعرض الأعمال' : 'الخميس • تُعرض الأعمال');
  }
  if (isWhiteDays) {
    virtuousBadges.push(`الأيام البيض (${day} ${monthNameAr})`);
  }

  return {
    day,
    month,
    year,
    monthNameAr,
    formattedAr: `${day} ${monthNameAr} ${year} هـ`,
    isUmmAlQuraVerified: true,
    isWhiteDays,
    isMondayOrThursday,
    isFriday,
    virtuousBadges,
  };
}

export function computeRamadanCountdown(
  date: Date = new Date()
): RamadanCountdownInfo {
  const m = moment(date).startOf('day');
  const currentYear = m.iYear();
  const currentMonthZero = m.iMonth();
  const currentDay = m.iDate();

  if (currentMonthZero === 8) {
    return {
      daysRemaining: 0,
      isRamadanNow: true,
      ramadanDayNumber: currentDay,
      targetHijriYear: currentYear,
      expectedGregorianLabel: getGregorianFormattedAr(date),
      noteAr: `نحن في شهر رمضان المبارك • اليوم ${currentDay} من الشهر الفضيل`,
    };
  }

  const targetHijriYear = currentMonthZero < 8 ? currentYear : currentYear + 1;
  const ramadanStart = moment(`${targetHijriYear}/9/1`, 'iYYYY/iM/iD').startOf('day');
  const daysRemaining = Math.max(1, ramadanStart.diff(m, 'days'));
  const expectedDate = ramadanStart.toDate();
  const expectedGregorianLabel = getGregorianFormattedAr(expectedDate);

  return {
    daysRemaining,
    isRamadanNow: false,
    ramadanDayNumber: 0,
    targetHijriYear,
    expectedGregorianLabel,
    noteAr: `المتوقع فلكياً ${expectedGregorianLabel} (أم القرى • يثبت بالرؤية الشرعية)`,
  };
}
