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

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const MS_PER_HOUR = 3600 * 1000;
const MS_PER_MINUTE = 60 * 1000;

function sinDeg(deg: number): number {
  return Math.sin(deg * DEG_TO_RAD);
}

function cosDeg(deg: number): number {
  return Math.cos(deg * DEG_TO_RAD);
}

function tanDeg(deg: number): number {
  return Math.tan(deg * DEG_TO_RAD);
}

function asinDeg(val: number): number {
  return Math.asin(Math.max(-1, Math.min(1, val))) * RAD_TO_DEG;
}

function acosDeg(val: number): number {
  return Math.acos(Math.max(-1, Math.min(1, val))) * RAD_TO_DEG;
}

function atanDeg(val: number): number {
  return Math.atan(val) * RAD_TO_DEG;
}

function atan2Deg(y: number, x: number): number {
  return Math.atan2(y, x) * RAD_TO_DEG;
}

function normalizeAngle(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

function normalizeHour(hour: number): number {
  const res = hour % 24;
  return res < 0 ? res + 24 : res;
}

interface DayPrayerTimestamps {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

function julianDayAtZeroUTC(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function computeSunParameters(jd: number): { decl: number; eqTime: number } {
  const d = jd - 2451545.0;
  const g = normalizeAngle(357.529 + 0.98560028 * d);
  const q = normalizeAngle(280.459 + 0.98564736 * d);
  const l = normalizeAngle(q + 1.915 * sinDeg(g) + 0.02 * sinDeg(2 * g));
  const e = 23.439 - 0.00000036 * d;

  const raHours = normalizeHour(atan2Deg(cosDeg(e) * sinDeg(l), cosDeg(l)) / 15);
  const decl = asinDeg(sinDeg(e) * sinDeg(l));
  let eqTime = q / 15 - raHours;
  if (eqTime > 12) {
    eqTime -= 24;
  } else if (eqTime < -12) {
    eqTime += 24;
  }

  return { decl, eqTime };
}

function computeHourAngleForAltitude(lat: number, decl: number, altitudeDeg: number): number {
  const numerator = sinDeg(altitudeDeg) - sinDeg(lat) * sinDeg(decl);
  const denominator = cosDeg(lat) * cosDeg(decl);
  if (Math.abs(denominator) < 1e-6) {
    return 6;
  }
  const cosH = Math.max(-1, Math.min(1, numerator / denominator));
  return acosDeg(cosH) / 15;
}

function computeDayPrayersUTC(year: number, month: number, day: number, city: CityPreset): DayPrayerTimestamps {
  const jd0 = julianDayAtZeroUTC(year, month, day);
  const jdNoonApprox = jd0 + (12 - city.longitude / 15) / 24;
  const { decl, eqTime } = computeSunParameters(jdNoonApprox);

  const noonUTC = 12 - eqTime - city.longitude / 15;
  const baseMidnightUTC = Date.UTC(year, month - 1, day, 0, 0, 0);

  const sunHorizonHourAngle = computeHourAngleForAltitude(city.latitude, decl, -0.833);
  const fajrHourAngle = computeHourAngleForAltitude(city.latitude, decl, -18.5);
  const asrAlt = atanDeg(1 / (1 + tanDeg(Math.abs(city.latitude - decl))));
  const asrHourAngle = computeHourAngleForAltitude(city.latitude, decl, asrAlt);

  return {
    fajr: baseMidnightUTC + Math.round((noonUTC - fajrHourAngle) * MS_PER_HOUR),
    sunrise: baseMidnightUTC + Math.round((noonUTC - sunHorizonHourAngle) * MS_PER_HOUR),
    dhuhr: baseMidnightUTC + Math.round((noonUTC + 2 / 60) * MS_PER_HOUR),
    asr: baseMidnightUTC + Math.round((noonUTC + asrHourAngle) * MS_PER_HOUR),
    maghrib: baseMidnightUTC + Math.round((noonUTC + sunHorizonHourAngle) * MS_PER_HOUR),
    isha: baseMidnightUTC + Math.round((noonUTC + sunHorizonHourAngle + 1.5) * MS_PER_HOUR),
  };
}

export function getCityById(cityId: string): CityPreset {
  return CITY_PRESETS.find((item) => item.id === cityId) || CITY_PRESETS[0];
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
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

export function buildNafsiTimeSnapshot(
  now: Date = new Date(),
  cityId: string = DEFAULT_CITY_ID,
  routine?: RoutineTimeConfig
): NafsiTimeSnapshot {
  const city = getCityById(cityId);
  const nowTs = now.getTime();
  const yesterdayDate = new Date(nowTs - 24 * MS_PER_HOUR);
  const tomorrowDate = new Date(nowTs + 24 * MS_PER_HOUR);

  const yesterday = computeDayPrayersUTC(yesterdayDate.getFullYear(), yesterdayDate.getMonth() + 1, yesterdayDate.getDate(), city);
  const today = computeDayPrayersUTC(now.getFullYear(), now.getMonth() + 1, now.getDate(), city);
  const tomorrow = computeDayPrayersUTC(tomorrowDate.getFullYear(), tomorrowDate.getMonth() + 1, tomorrowDate.getDate(), city);

  const prayers: PrayerEntry[] = [
    { key: 'fajr', label: 'الفجر', timestamp: today.fajr, timeFormatted: formatClockTime(today.fajr) },
    { key: 'dhuhr', label: 'الظهر', timestamp: today.dhuhr, timeFormatted: formatClockTime(today.dhuhr) },
    { key: 'asr', label: 'العصر', timestamp: today.asr, timeFormatted: formatClockTime(today.asr) },
    { key: 'maghrib', label: 'المغرب', timestamp: today.maghrib, timeFormatted: formatClockTime(today.maghrib) },
    { key: 'isha', label: 'العشاء', timestamp: today.isha, timeFormatted: formatClockTime(today.isha) },
  ];

  const nightStartTs = nowTs < today.fajr ? yesterday.maghrib : today.maghrib;
  const nightEndTs = nowTs < today.fajr ? today.fajr : tomorrow.fajr;
  const nightDuration = Math.max(MS_PER_MINUTE, nightEndTs - nightStartTs);
  const lastThirdStartTimestamp = nightEndTs - Math.round(nightDuration / 3);
  const isLastThirdNow = nowTs >= lastThirdStartTimestamp && nowTs < nightEndTs;

  const currentHour = now.getHours();
  const sleepStartHour = routine ? routine.sleepStartHour : 22;
  const wakeHour = routine ? routine.wakeHour : 4;
  const isSleepWindow =
    (sleepStartHour > wakeHour
      ? currentHour >= sleepStartHour || currentHour < wakeHour
      : currentHour >= sleepStartHour && currentHour < wakeHour) && !isLastThirdNow;
  const isWakeWindow = currentHour >= wakeHour && nowTs < today.sunrise;
  const isFriday = now.getDay() === 5;

  let visualPeriod: VisualPeriodKey = 'night';
  let routineSlot: TimeSlotKey = 'night';
  let periodLabel = 'سكون الليل';
  let nextEventLabel = 'صلاة الفجر';
  let nextPrayerKey: PrayerKey = 'fajr';
  let currentWindowStart = today.isha;
  let currentWindowEnd = tomorrow.fajr;
  let celestialIsSun = false;
  let celestialArcProgress = 0.5;

  if (nowTs < today.fajr) {
    visualPeriod = 'night';
    routineSlot = 'night';
    periodLabel = isLastThirdNow ? 'الثلث الأخير من الليل' : 'جوف الليل';
    nextEventLabel = 'صلاة الفجر';
    nextPrayerKey = 'fajr';
    currentWindowStart = yesterday.isha;
    currentWindowEnd = today.fajr;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - yesterday.maghrib) / nightDuration);
  } else if (nowTs < today.sunrise) {
    visualPeriod = 'dawn';
    routineSlot = 'dawn';
    periodLabel = 'إشراقة الفجر';
    nextEventLabel = 'الشروق';
    nextPrayerKey = 'dhuhr';
    currentWindowStart = today.fajr;
    currentWindowEnd = today.sunrise;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - today.fajr) / Math.max(MS_PER_MINUTE, today.sunrise - today.fajr)) * 0.12;
  } else if (nowTs < today.dhuhr) {
    visualPeriod = 'day';
    routineSlot = 'dawn';
    periodLabel = 'الضحى وبداية النهار';
    nextEventLabel = 'صلاة الظهر';
    nextPrayerKey = 'dhuhr';
    currentWindowStart = today.sunrise;
    currentWindowEnd = today.dhuhr;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - today.sunrise) / Math.max(MS_PER_MINUTE, today.maghrib - today.sunrise));
  } else if (nowTs < today.asr) {
    visualPeriod = 'day';
    routineSlot = 'day';
    periodLabel = 'الظهيرة والعمل';
    nextEventLabel = 'صلاة العصر';
    nextPrayerKey = 'asr';
    currentWindowStart = today.dhuhr;
    currentWindowEnd = today.asr;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - today.sunrise) / Math.max(MS_PER_MINUTE, today.maghrib - today.sunrise));
  } else if (nowTs < today.maghrib) {
    visualPeriod = 'afternoon';
    routineSlot = 'evening';
    periodLabel = 'العصر واقتراب الغروب';
    nextEventLabel = 'صلاة المغرب';
    nextPrayerKey = 'maghrib';
    currentWindowStart = today.asr;
    currentWindowEnd = today.maghrib;
    celestialIsSun = true;
    celestialArcProgress = clampUnit((nowTs - today.sunrise) / Math.max(MS_PER_MINUTE, today.maghrib - today.sunrise));
  } else if (nowTs < today.isha) {
    visualPeriod = 'sunset';
    routineSlot = 'evening';
    periodLabel = 'شفق المغرب والمساء';
    nextEventLabel = 'صلاة العشاء';
    nextPrayerKey = 'isha';
    currentWindowStart = today.maghrib;
    currentWindowEnd = today.isha;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - today.maghrib) / nightDuration);
  } else {
    visualPeriod = 'night';
    routineSlot = 'night';
    periodLabel = isLastThirdNow ? 'الثلث الأخير من الليل' : 'سكون الليل والوتر';
    nextEventLabel = 'صلاة الفجر';
    nextPrayerKey = 'fajr';
    currentWindowStart = today.isha;
    currentWindowEnd = tomorrow.fajr;
    celestialIsSun = false;
    celestialArcProgress = clampUnit((nowTs - today.maghrib) / nightDuration);
  }

  let suggestedMood: SuggestedMoodKey = 'heavy';
  if (isSleepWindow) {
    suggestedMood = 'resting';
  } else if (isLastThirdNow || isWakeWindow) {
    suggestedMood = 'serene';
  } else if ((nowTs >= today.fajr && nowTs < today.sunrise) || (nowTs >= today.maghrib && nowTs < today.isha)) {
    suggestedMood = 'steady';
  } else if (isFriday && nowTs >= today.asr && nowTs < today.maghrib) {
    suggestedMood = 'serene';
  }

  const remainingMs = Math.max(0, currentWindowEnd - nowTs);
  const windowTotal = Math.max(MS_PER_MINUTE, currentWindowEnd - currentWindowStart);
  const periodProgress = clampUnit((nowTs - currentWindowStart) / windowTotal);

  return {
    nowTimestamp: nowTs,
    city,
    prayers,
    sunriseTimestamp: today.sunrise,
    sunriseFormatted: formatClockTime(today.sunrise),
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
    hijriInfo: getHijriDateInfo(now),
    ramadanCountdown: computeRamadanCountdown(now),
    dhikrAlert: buildTimeLinkedDhikrAlert({
      nowTs,
      fajr: today.fajr,
      sunrise: today.sunrise,
      dhuhr: today.dhuhr,
      asr: today.asr,
      maghrib: today.maghrib,
      isha: today.isha,
      tomorrowFajr: tomorrow.fajr,
      lastThirdStartTimestamp,
      isLastThirdNow,
      isSleepWindow,
      isWakeWindow,
      isFriday,
    }),
  };
}
