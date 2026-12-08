import { CalculationMethod, Coordinates, Prayer, PrayerTimes } from 'adhan';

export type PrayerPeriod = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface SmartWirdPrompt {
  id: 'daily_wird' | 'kahf' | 'sleep_wird';
  title: string;
  targetSurah: number;
  hadithSource: string;
}

export interface DailyPrayerSnapshot {
  dateKey: string;
  period: PrayerPeriod;
  fajrText: string;
  dhuhrText: string;
  asrText: string;
  maghribText: string;
  ishaText: string;
  nextPrayerName: string;
  smartWirds: SmartWirdPrompt[];
}

const riyadhTimeFormatter = new Intl.DateTimeFormat('ar-SA', {
  timeZone: 'Asia/Riyadh',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const riyadhDateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Riyadh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const riyadhWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Riyadh',
  weekday: 'short',
});

const PRAYER_NAMES_AR: Record<string, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
  none: 'الفجر',
};

// كاش ليوم كامل في الذاكرة يمنع إعادة حساب المعادلات الفلكية عند كل رندر
let cachedKey = '';
let cachedPrayerTimes: PrayerTimes | null = null;

function getOrComputePrayerTimes(lat: number, lng: number, now: Date): PrayerTimes {
  const dayKey = `${riyadhDateKeyFormatter.format(now)}_${lat.toFixed(2)}_${lng.toFixed(2)}`;
  if (cachedPrayerTimes && cachedKey === dayKey) {
    return cachedPrayerTimes;
  }
  const coords = new Coordinates(lat, lng);
  const params = CalculationMethod.UmmAlQura();
  cachedPrayerTimes = new PrayerTimes(coords, now, params);
  cachedKey = dayKey;
  return cachedPrayerTimes;
}

export function getSaudiPrayerSnapshot(
  lat = 24.7136, // الرياض كإحداثي افتراضي آمن أوفلاين
  lng = 46.6753,
  now = new Date()
): DailyPrayerSnapshot {
  const pt = getOrComputePrayerTimes(lat, lng, now);
  const current = pt.currentPrayer(now);
  const next = pt.nextPrayer(now);

  let period: PrayerPeriod = 'isha';
  if (current === Prayer.Fajr || current === Prayer.Sunrise) period = 'fajr';
  else if (current === Prayer.Dhuhr) period = 'dhuhr';
  else if (current === Prayer.Asr) period = 'asr';
  else if (current === Prayer.Maghrib) period = 'maghrib';
  else period = 'isha';

  const weekday = riyadhWeekdayFormatter.format(now); // 'Thu' or 'Fri'
  const isFridayNight = weekday === 'Thu' && (period === 'maghrib' || period === 'isha');
  const isFridayDay = weekday === 'Fri' && period !== 'isha';
  const isNightBeforeSleep = period === 'isha';

  const smartWirds: SmartWirdPrompt[] = [
    {
      id: 'daily_wird',
      title: 'افتح وردك اليومي من القرآن',
      targetSurah: 2,
      hadithSource: '«اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعاً لأصحابه» (مسلم: 804)',
    },
  ];

  if (isFridayNight || isFridayDay) {
    smartWirds.unshift({
      id: 'kahf',
      title: 'نور جمعتك: سورة الكهف',
      targetSurah: 18,
      hadithSource:
        '«من قرأ سورة الكهف ليلة الجمعة أضاء له من النور...» (الدارمي والنسائي والحاكم وحسنه ابن حجر)',
    });
  }

  if (isNightBeforeSleep) {
    smartWirds.unshift({
      id: 'sleep_wird',
      title: 'ورد النوم: سورة الملك وآخر البقرة',
      targetSurah: 67,
      hadithSource:
        'سورة الملك تشفع لصاحبها (الترمذي 2891 وحسنه وصححه الألباني)، وآخر آيتين من البقرة تكفيانه (متفق عليه)',
    });
  }

  return {
    dateKey: riyadhDateKeyFormatter.format(now),
    period,
    fajrText: riyadhTimeFormatter.format(pt.fajr),
    dhuhrText: riyadhTimeFormatter.format(pt.dhuhr),
    asrText: riyadhTimeFormatter.format(pt.asr),
    maghribText: riyadhTimeFormatter.format(pt.maghrib),
    ishaText: riyadhTimeFormatter.format(pt.isha),
    nextPrayerName: PRAYER_NAMES_AR[next] ?? 'الفجر',
    smartWirds,
  };
}
