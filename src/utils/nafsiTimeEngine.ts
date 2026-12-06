import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  PrayerTimes,
  SunnahTimes,
} from 'adhan';
import { TimeSlotKey } from '../data/dailyPropheticRoutine';
import {
  TimeLinkedDhikrAlert,
  buildTimeLinkedDhikrAlert,
  formatHoursAndMinutesRemaining,
} from '../data/timeLinkedDhikr';
import {
  HijriDateInfo,
  RamadanCountdownInfo,
  computeRamadanCountdown,
  getArabicWeekday,
  getGregorianFormattedAr,
  getHijriDateInfo,
} from './hijriCalendar';

export type { TimeLinkedDhikrAlert };
export { formatHoursAndMinutesRemaining };

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type VisualPeriodKey = 'dawn' | 'day' | 'afternoon' | 'sunset' | 'night';
export type SuggestedMoodKey = 'resting' | 'heavy' | 'steady' | 'serene';

export interface RoutineTimeConfig {
  autoTimeSync: boolean;
  sleepStartHour: number;
  wakeHour: number;
}

export interface CityPreset {
  id: string;
  nameAr: string;
  latitude: number;
  longitude: number;
}

export interface PrayerEntry {
  key: PrayerKey;
  label: string;
  timestamp: number;
  timeFormatted: string;
}

export interface NafsiTimeSnapshot {
  nowTimestamp: number;
  city: CityPreset;
  prayers: PrayerEntry[];
  sunriseTimestamp: number;
  sunriseFormatted: string;
  middleOfNightTimestamp: number;
  middleOfNightFormatted: string;
  lastThirdStartTimestamp: number;
  lastThirdFormatted: string;
  isLastThirdNow: boolean;
  isSleepWindow: boolean;
  isWakeWindow: boolean;
  isFriday: boolean;
  suggestedMood: SuggestedMoodKey;
  visualPeriod: VisualPeriodKey;
  routineSlot: TimeSlotKey;
  periodLabel: string;
  nextEventLabel: string;
  nextPrayerKey: PrayerKey;
  remainingMs: number;
  countdownText: string;
  periodProgress: number;
  celestialIsSun: boolean;
  celestialArcProgress: number;
  arabicWeekday: string;
  liveClockTime: string;
  gregorianFormatted: string;
  hijriInfo: HijriDateInfo;
  ramadanCountdown: RamadanCountdownInfo;
  dhikrAlert: TimeLinkedDhikrAlert;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'makkah', nameAr: 'مكة المكرمة', latitude: 21.4225, longitude: 39.8262 },
  { id: 'madinah', nameAr: 'المدينة المنورة', latitude: 24.4672, longitude: 39.6111 },
  { id: 'riyadh', nameAr: 'الرياض', latitude: 24.7136, longitude: 46.6753 },
  { id: 'jeddah', nameAr: 'جدة', latitude: 21.4858, longitude: 39.1925 },
  { id: 'dammam', nameAr: 'الدمام', latitude: 26.4207, longitude: 50.0888 },
  { id: 'abha', nameAr: 'أبها', latitude: 18.2164, longitude: 42.5053 },
  { id: 'aseer', nameAr: 'منطقة عسير', latitude: 18.2164, longitude: 42.5053 },
  { id: 'cairo', nameAr: 'القاهرة', latitude: 30.0444, longitude: 31.2357 },
  { id: 'dubai', nameAr: 'دبي', latitude: 25.2048, longitude: 55.2708 },
  { id: 'quds', nameAr: 'القدس', latitude: 31.7683, longitude: 35.2137 },
  { id: 'amman', nameAr: 'عمّان', latitude: 31.9454, longitude: 35.9284 },
];

export const DEFAULT_CITY_ID = 'makkah';
const MS_PER_HOUR = 3600 * 1000;
const MS_PER_MINUTE = 60 * 1000;

export function getCityById(cityId: string): CityPreset {
  return CITY_PRESETS.find((item) => item.id === cityId) || CITY_PRESETS[0];
}

function resolveCalculationParams(
  cityId: string,
  isRamadan: boolean
): CalculationParameters {
  if (cityId === 'cairo') {
    return CalculationMethod.Egyptian();
  }
  if (cityId === 'dubai') {
    return CalculationMethod.Dubai();
  }
  const params = CalculationMethod.UmmAlQura();
  if (isRamadan) {
    params.ishaInterval = 120;
  }
  return params;
}

export function formatClockTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

export function formatLiveClockWithSeconds(timestamp: number): string {
  const date = new Date(timestamp);
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes}:${seconds} ${period}`;
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function buildNafsiTimeSnapshot(
  now: Date = new Date(),
  cityId: string = DEFAULT_CITY_ID,
  routine?: RoutineTimeConfig
): NafsiTimeSnapshot {
  const city = getCityById(cityId);
  const hijriInfo = getHijriDateInfo(now);
  const ramadanCountdown = computeRamadanCountdown(now);
  const coords = new Coordinates(city.latitude, city.longitude);
  const params = resolveCalculationParams(city.id, hijriInfo.month === 9);

  const nowTs = now.getTime();
  const yesterdayDate = new Date(nowTs - 24 * MS_PER_HOUR);
  const tomorrowDate = new Date(nowTs + 24 * MS_PER_HOUR);

  const yesterdayPt = new PrayerTimes(coords, yesterdayDate, params);
  const todayPt = new PrayerTimes(coords, now, params);
  const tomorrowPt = new PrayerTimes(coords, tomorrowDate, params);

  const yesterdaySunnah = new SunnahTimes(yesterdayPt);
  const todaySunnah = new SunnahTimes(todayPt);

  const fajrTs = todayPt.fajr.getTime();
  const sunriseTs = todayPt.sunrise.getTime();
  const dhuhrTs = todayPt.dhuhr.getTime();
  const asrTs = todayPt.asr.getTime();
  const maghribTs = todayPt.maghrib.getTime();
  const ishaTs = todayPt.isha.getTime();
  const tomorrowFajrTs = tomorrowPt.fajr.getTime();

  const prayers: PrayerEntry[] = [
    { key: 'fajr', label: 'الفجر', timestamp: fajrTs, timeFormatted: formatClockTime(fajrTs) },
    { key: 'dhuhr', label: 'الظهر', timestamp: dhuhrTs, timeFormatted: formatClockTime(dhuhrTs) },
    { key: 'asr', label: 'العصر', timestamp: asrTs, timeFormatted: formatClockTime(asrTs) },
    { key: 'maghrib', label: 'المغرب', timestamp: maghribTs, timeFormatted: formatClockTime(maghribTs) },
    { key: 'isha', label: 'العشاء', timestamp: ishaTs, timeFormatted: formatClockTime(ishaTs) },
  ];

  const activeSunnah = nowTs < fajrTs ? yesterdaySunnah : todaySunnah;
  const middleOfNightTimestamp = activeSunnah.middleOfTheNight.getTime();
  const lastThirdStartTimestamp = activeSunnah.lastThirdOfTheNight.getTime();
  const nightEndTs = nowTs < fajrTs ? fajrTs : tomorrowFajrTs;
  const nightStartTs = nowTs < fajrTs ? yesterdayPt.maghrib.getTime() : maghribTs;
  const nightDuration = Math.max(MS_PER_MINUTE, nightEndTs - nightStartTs);
  const isLastThirdNow = nowTs >= lastThirdStartTimestamp && nowTs < nightEndTs;

  const currentHour = now.getHours();
  const sleepStartHour = routine ? routine.sleepStartHour : 22;
  const wakeHour = routine ? routine.wakeHour : 4;
  const isSleepWindow =
    (sleepStartHour > wakeHour
      ? currentHour >= sleepStartHour || currentHour < wakeHour
      : currentHour >= sleepStartHour && currentHour < wakeHour) && !isLastThirdNow;
  const isWakeWindow = currentHour >= wakeHour && nowTs < sunriseTs;
  const isFriday = now.getDay() === 5;

  let visualPeriod: VisualPeriodKey = 'night';
  let routineSlot: TimeSlotKey = 'night';
  let periodLabel = 'سكون الليل';
  let nextEventLabel = 'صلاة الفجر';
  let nextPrayerKey: PrayerKey = 'fajr';
  let currentWindowStart = ishaTs;
  let currentWindowEnd = tomorrowFajrTs;
  let celestialIsSun = false;
  let celestialArcProgress = 0.5;

  if (nowTs < fajrTs) {
    visualPeriod = 'night';
    routineSlot = 'night';
    periodLabel = isLastThirdNow ? 'الثلث الأخير من الليل' : 'جوف الليل';
    nextEventLabel = 'صلاة الفجر';
    nextPrayerKey = 'fajr';
    currentWindowStart = yesterdayPt.isha.getTime();
    currentWindowEnd = fajrTs;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - yesterdayPt.maghrib.getTime()) / nightDuration);
  } else if (nowTs < sunriseTs) {
    visualPeriod = 'dawn';
    routineSlot = 'dawn';
    periodLabel = 'إشراقة الفجر';
    nextEventLabel = 'الشروق';
    nextPrayerKey = 'dhuhr';
    currentWindowStart = fajrTs;
    currentWindowEnd = sunriseTs;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - fajrTs) / Math.max(MS_PER_MINUTE, sunriseTs - fajrTs)) * 0.12;
  } else if (nowTs < dhuhrTs) {
    visualPeriod = 'day';
    routineSlot = 'dawn';
    periodLabel = 'الضحى وبداية النهار';
    nextEventLabel = 'صلاة الظهر';
    nextPrayerKey = 'dhuhr';
    currentWindowStart = sunriseTs;
    currentWindowEnd = dhuhrTs;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - sunriseTs) / Math.max(MS_PER_MINUTE, maghribTs - sunriseTs));
  } else if (nowTs < asrTs) {
    visualPeriod = 'day';
    routineSlot = 'day';
    periodLabel = 'الظهيرة والعمل';
    nextEventLabel = 'صلاة العصر';
    nextPrayerKey = 'asr';
    currentWindowStart = dhuhrTs;
    currentWindowEnd = asrTs;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - sunriseTs) / Math.max(MS_PER_MINUTE, maghribTs - sunriseTs));
  } else if (nowTs < maghribTs) {
    visualPeriod = 'afternoon';
    routineSlot = 'evening';
    periodLabel = 'العصر واقتراب الغروب';
    nextEventLabel = 'صلاة المغرب';
    nextPrayerKey = 'maghrib';
    currentWindowStart = asrTs;
    currentWindowEnd = maghribTs;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - sunriseTs) / Math.max(MS_PER_MINUTE, maghribTs - sunriseTs));
  } else if (nowTs < ishaTs) {
    visualPeriod = 'sunset';
    routineSlot = 'evening';
    periodLabel = 'شفق المغرب والمساء';
    nextEventLabel = 'صلاة العشاء';
    nextPrayerKey = 'isha';
    currentWindowStart = maghribTs;
    currentWindowEnd = ishaTs;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - maghribTs) / nightDuration);
  } else {
    visualPeriod = 'night';
    routineSlot = 'night';
    periodLabel = isLastThirdNow ? 'الثلث الأخير من الليل' : 'سكون الليل والوتر';
    nextEventLabel = 'صلاة الفجر';
    nextPrayerKey = 'fajr';
    currentWindowStart = ishaTs;
    currentWindowEnd = tomorrowFajrTs;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - maghribTs) / nightDuration);
  }

  let suggestedMood: SuggestedMoodKey = 'heavy';
  if (isSleepWindow) {
    suggestedMood = 'resting';
  } else if (isLastThirdNow || isWakeWindow) {
    suggestedMood = 'serene';
  } else if ((nowTs >= fajrTs && nowTs < sunriseTs) || (nowTs >= maghribTs && nowTs < ishaTs)) {
    suggestedMood = 'steady';
  } else if (isFriday && nowTs >= asrTs && nowTs < maghribTs) {
    suggestedMood = 'serene';
  }

  const remainingMs = Math.max(0, currentWindowEnd - nowTs);
  const windowTotal = Math.max(MS_PER_MINUTE, currentWindowEnd - currentWindowStart);
  const periodProgress = clampUnit((nowTs - currentWindowStart) / windowTotal);

  return {
    nowTimestamp: nowTs,
    city,
    prayers,
    sunriseTimestamp: sunriseTs,
    sunriseFormatted: formatClockTime(sunriseTs),
    middleOfNightTimestamp,
    middleOfNightFormatted: formatClockTime(middleOfNightTimestamp),
    lastThirdStartTimestamp,
    lastThirdFormatted: formatClockTime(lastThirdStartTimestamp),
    isLastThirdNow,
    isSleepWindow,
    isWakeWindow,
    isFriday,
    suggestedMood,
    visualPeriod,
    routineSlot,
    periodLabel,
    nextEventLabel,
    nextPrayerKey,
    remainingMs,
    countdownText: formatCountdown(remainingMs),
    periodProgress,
    celestialIsSun,
    celestialArcProgress,
    arabicWeekday: getArabicWeekday(now),
    liveClockTime: formatLiveClockWithSeconds(nowTs),
    gregorianFormatted: getGregorianFormattedAr(now),
    hijriInfo,
    ramadanCountdown,
    dhikrAlert: buildTimeLinkedDhikrAlert({
      nowTs,
      fajr: fajrTs,
      sunrise: sunriseTs,
      dhuhr: dhuhrTs,
      asr: asrTs,
      maghrib: maghribTs,
      isha: ishaTs,
      tomorrowFajr: tomorrowFajrTs,
      lastThirdStartTimestamp,
      isLastThirdNow,
      isSleepWindow,
      isWakeWindow,
      isFriday,
    }),
  };
}
