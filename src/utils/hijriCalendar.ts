export interface HijriDateInfo {
  day: number;
  month: number;
  year: number;
  monthNameAr: string;
  formattedAr: string;
  isUmmAlQuraVerified: boolean;
}

export interface RamadanCountdownInfo {
  daysRemaining: number;
  isRamadanNow: boolean;
  ramadanDayNumber: number;
  targetHijriYear: number;
  expectedGregorianLabel: string;
  noteAr: string;
}

interface VerifiedMonthStart {
  year: number;
  month: number;
  gregorianStartUtc: number;
}

interface VerifiedRamadanStart {
  hijriYear: number;
  utcMidnight: number;
  lengthDays: number;
  expectedGregorianLabel: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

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

const VERIFIED_UMM_AL_QURA_STARTS: readonly VerifiedMonthStart[] = [
  { year: 1448, month: 1, gregorianStartUtc: Date.UTC(2026, 5, 16) },
  { year: 1448, month: 2, gregorianStartUtc: Date.UTC(2026, 6, 15) },
  { year: 1448, month: 3, gregorianStartUtc: Date.UTC(2026, 7, 14) },
  { year: 1448, month: 4, gregorianStartUtc: Date.UTC(2026, 8, 12) },
  { year: 1448, month: 5, gregorianStartUtc: Date.UTC(2026, 9, 12) },
  { year: 1448, month: 6, gregorianStartUtc: Date.UTC(2026, 10, 11) },
  { year: 1448, month: 7, gregorianStartUtc: Date.UTC(2026, 11, 10) },
  { year: 1448, month: 8, gregorianStartUtc: Date.UTC(2027, 0, 9) },
  { year: 1448, month: 9, gregorianStartUtc: Date.UTC(2027, 1, 8) },
  { year: 1448, month: 10, gregorianStartUtc: Date.UTC(2027, 2, 9) },
  { year: 1448, month: 11, gregorianStartUtc: Date.UTC(2027, 3, 8) },
  { year: 1448, month: 12, gregorianStartUtc: Date.UTC(2027, 4, 7) },
  { year: 1449, month: 1, gregorianStartUtc: Date.UTC(2027, 5, 6) },
];

const VERIFIED_RAMADAN_STARTS: readonly VerifiedRamadanStart[] = [
  {
    hijriYear: 1447,
    utcMidnight: Date.UTC(2026, 1, 18),
    lengthDays: 30,
    expectedGregorianLabel: '18 فبراير 2026',
  },
  {
    hijriYear: 1448,
    utcMidnight: Date.UTC(2027, 1, 8),
    lengthDays: 29,
    expectedGregorianLabel: '8 فبراير 2027',
  },
  {
    hijriYear: 1449,
    utcMidnight: Date.UTC(2028, 0, 28),
    lengthDays: 29,
    expectedGregorianLabel: '28 يناير 2028',
  },
  {
    hijriYear: 1450,
    utcMidnight: Date.UTC(2029, 0, 16),
    lengthDays: 30,
    expectedGregorianLabel: '16 يناير 2029',
  },
  {
    hijriYear: 1451,
    utcMidnight: Date.UTC(2030, 0, 5),
    lengthDays: 30,
    expectedGregorianLabel: '5 يناير 2030',
  },
  {
    hijriYear: 1452,
    utcMidnight: Date.UTC(2030, 11, 26),
    lengthDays: 29,
    expectedGregorianLabel: '26 ديسمبر 2030',
  },
];

function getUtcMidnight(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function convertViaTabularIslamic(date: Date): HijriDateInfo {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  let m = month;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) {
    b = 0;
  }

  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const iYear = 10631 / 30;
  const epochAstro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochAstro;
  const cyc = Math.floor(z / 10631);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iYear);
  const hijriYear = 30 * cyc + j;
  z = z - Math.floor(j * iYear + shift1);
  let hijriMonth = Math.floor((z + 28.5001) / 29.5);
  if (hijriMonth === 13) {
    hijriMonth = 12;
  }
  const hijriDay = Math.max(
    1,
    Math.min(30, Math.round(z - Math.floor(29.5001 * hijriMonth - 29)))
  );

  const monthNameAr = HIJRI_MONTH_NAMES_AR[hijriMonth - 1] ?? 'محرم';
  return {
    day: hijriDay,
    month: hijriMonth,
    year: hijriYear,
    monthNameAr,
    formattedAr: `${hijriDay} ${monthNameAr} ${hijriYear} هـ`,
    isUmmAlQuraVerified: false,
  };
}

export function getHijriDateInfo(date: Date = new Date()): HijriDateInfo {
  const todayUtc = getUtcMidnight(date);

  for (let i = VERIFIED_UMM_AL_QURA_STARTS.length - 2; i >= 0; i -= 1) {
    const current = VERIFIED_UMM_AL_QURA_STARTS[i];
    const next = VERIFIED_UMM_AL_QURA_STARTS[i + 1];

    if (todayUtc >= current.gregorianStartUtc && todayUtc < next.gregorianStartUtc) {
      const hijriDay = Math.floor((todayUtc - current.gregorianStartUtc) / MS_PER_DAY) + 1;
      const monthNameAr = HIJRI_MONTH_NAMES_AR[current.month - 1] ?? 'محرم';
      return {
        day: hijriDay,
        month: current.month,
        year: current.year,
        monthNameAr,
        formattedAr: `${hijriDay} ${monthNameAr} ${current.year} هـ`,
        isUmmAlQuraVerified: true,
      };
    }
  }

  return convertViaTabularIslamic(date);
}

export function getArabicWeekday(date: Date = new Date()): string {
  return ARABIC_WEEKDAYS[date.getDay()] ?? 'الأحد';
}

export function getGregorianFormattedAr(date: Date = new Date()): string {
  const day = date.getDate();
  const monthName = GREGORIAN_MONTH_NAMES_AR[date.getMonth()] ?? '';
  const year = date.getFullYear();
  return `${day} ${monthName} ${year} م`;
}

export function computeRamadanCountdown(date: Date = new Date()): RamadanCountdownInfo {
  const todayUtc = getUtcMidnight(date);

  for (const entry of VERIFIED_RAMADAN_STARTS) {
    const ramadanEndUtc = entry.utcMidnight + entry.lengthDays * MS_PER_DAY;
    if (todayUtc >= entry.utcMidnight && todayUtc < ramadanEndUtc) {
      const ramadanDayNumber = Math.floor((todayUtc - entry.utcMidnight) / MS_PER_DAY) + 1;
      return {
        daysRemaining: 0,
        isRamadanNow: true,
        ramadanDayNumber,
        targetHijriYear: entry.hijriYear,
        expectedGregorianLabel: entry.expectedGregorianLabel,
        noteAr: `نحن في شهر رمضان المبارك • اليوم ${ramadanDayNumber} من الشهر الفضيل`,
      };
    }

    if (todayUtc < entry.utcMidnight) {
      const daysRemaining = Math.max(1, Math.round((entry.utcMidnight - todayUtc) / MS_PER_DAY));
      return {
        daysRemaining,
        isRamadanNow: false,
        ramadanDayNumber: 0,
        targetHijriYear: entry.hijriYear,
        expectedGregorianLabel: entry.expectedGregorianLabel,
        noteAr: `المتوقع فلكيا ${entry.expectedGregorianLabel} (أم القرى • يثبت بالرؤية الشرعية)`,
      };
    }
  }

  const lastKnown = VERIFIED_RAMADAN_STARTS[VERIFIED_RAMADAN_STARTS.length - 1];
  const yearsAfter = Math.max(
    1,
    Math.floor((todayUtc - lastKnown.utcMidnight) / (354.367 * MS_PER_DAY)) + 1
  );
  const estimatedNextUtc = lastKnown.utcMidnight + Math.round(yearsAfter * 354.367 * MS_PER_DAY);
  const daysRemaining = Math.max(1, Math.round((estimatedNextUtc - todayUtc) / MS_PER_DAY));

  return {
    daysRemaining,
    isRamadanNow: false,
    ramadanDayNumber: 0,
    targetHijriYear: lastKnown.hijriYear + yearsAfter,
    expectedGregorianLabel: 'تقدير فلكي',
    noteAr: 'حساب تقريبي، ويعتمد الدخول الرسمي بالرؤية الشرعية للهلال',
  };
}
