import {
  CalculationMethod, Coordinates, HighLatitudeRule, Madhab, Prayer, PrayerTimes,
  SunnahTimes, type CalculationParameters,
} from 'adhan';
import moment from 'moment-hijri';
import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import { getCityPresetById } from '@/data/cities';
import type {
  AnswerWindowInfo, CalculationPresetKey, CharacterPosture, HighLatitudeRulePreset,
  DayAtmospherePhase, ProhibitedPrayerWindowInfo,
  PropheticDaySnapshot, SmartActionWindow,
} from '@/types/phase2';

const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
] as const;

export type EngineSmartActionWindow = SmartActionWindow & {
  whyAndHowAr?: string;
  timeWindowHintAr?: string;
};

export type EnginePropheticDaySnapshot = PropheticDaySnapshot & {
  activeWindows: EngineSmartActionWindow[];
};

type EngineWindowId =
  | SmartActionWindow['id']
  | 'fajr_sunnah_qabliyah'
  | 'fajr_right_side_rest'
  | 'juwayriyah_dhikr'
  | 'dhuhr_rawatib'
  | 'asr_before_four'
  | 'maghrib_ratibah'
  | 'isha_ratibah'
  | 'witr_prayer'
  | 'monday_thursday_fast'
  | 'white_days_fast';

type EngineSmartWindowDraft = Omit<SmartActionWindow, 'id'> & {
  id: EngineWindowId;
  whyAndHowAr?: string;
  timeWindowHintAr?: string;
};

function makeSmartWindow(draft: EngineSmartWindowDraft): EngineSmartActionWindow {
  return {
    ...draft,
    id: draft.id as SmartActionWindow['id'],
  };
}

function resolveCalculationParams(
  key: CalculationPresetKey,
  date: Date = new Date(),
  hijriDayOffset = 0
): CalculationParameters {
  switch (key) {
    case 'UmmAlQura': {
      const params = CalculationMethod.UmmAlQura();
      const hijriMonth = getUmmAlQuraHijriParts(date, hijriDayOffset).monthNumber;
      if (hijriMonth === 9) {
        params.ishaInterval = 120;
      }
      return params;
    }
    case 'Egyptian': return CalculationMethod.Egyptian();
    case 'Dubai': return CalculationMethod.Dubai();
    case 'Kuwait': return CalculationMethod.Kuwait();
    case 'Qatar': return CalculationMethod.Qatar();
    case 'Turkey': return CalculationMethod.Turkey();
    case 'Singapore': return CalculationMethod.Singapore();
    case 'NorthAmerica': return CalculationMethod.NorthAmerica();
    case 'Karachi': return CalculationMethod.Karachi();
    case 'Tehran': return CalculationMethod.Tehran();
    case 'MoonsightingCommittee': return CalculationMethod.MoonsightingCommittee();
    default: return CalculationMethod.MuslimWorldLeague();
  }
}

export function formatTimeAr(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const isPm = hours >= 12;
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hour12}:${minStr} ${isPm ? 'م' : 'ص'}`;
}

export function formatGregorianDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCountdownAr(targetMs: number, nowMs: number): string {
  const diffMin = Math.max(1, Math.round((targetMs - nowMs) / 60_000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs > 0 && mins > 0) return `بعد ${hrs} س و ${mins} د`;
  if (hrs > 0) return `بعد ${hrs} ساعة`;
  return `بعد ${mins} دقيقة`;
}

function formatDurationAr(durationMs: number): string {
  const totalMin = Math.max(1, Math.round(durationMs / 60_000));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs > 0 && mins > 0) return `${hrs} س و ${mins} د`;
  if (hrs > 0) return `${hrs} ساعة`;
  return `${mins} دقيقة`;
}

function getPrayerNameAr(prayer: (typeof Prayer)[keyof typeof Prayer]): string {
  switch (prayer) {
    case Prayer.Fajr: return 'الفجر';
    case Prayer.Sunrise: return 'الشروق';
    case Prayer.Dhuhr: return 'الظهر';
    case Prayer.Asr: return 'العصر';
    case Prayer.Maghrib: return 'المغرب';
    case Prayer.Isha: return 'العشاء';
    default: return 'الفجر';
  }
}

function detectProhibitedPrayerWindow(
  nowMs: number, fajrMs: number, sunriseMs: number, dhuhrMs: number, asrMs: number, maghribMs: number
): ProhibitedPrayerWindowInfo | null {
  const afterFajrEnd = sunriseMs + 15 * 60_000;
  if (nowMs >= fajrMs && nowMs < afterFajrEnd) {
    return {
      id: 'after_fajr',
      titleAr: 'وقت نهي عن النافلة المطلقة (بعد الفجر)',
      guidanceAr: 'تُمنع النافلة المطلقة حتى ترتفع الشمس قيد رمح؛ ركّز الآن على أذكار الصباح والقرآن والتسبيح، وتُباح ذوات الأسباب (وسنة الفجر القبلية قبل الفريضة).',
      timeRangeLabel: `${formatTimeAr(new Date(fajrMs))} - ${formatTimeAr(new Date(afterFajrEnd))}`,
    };
  }
  const zawalStart = dhuhrMs - 12 * 60_000;
  if (nowMs >= zawalStart && nowMs < dhuhrMs) {
    return {
      id: 'before_dhuhr',
      titleAr: 'وقت نهي عن الصلاة (قبيل الزوال)',
      guidanceAr: 'توقف عن النافلة المطلقة قبيل قيام الشمس في كبد السماء، واشتغل بالذكر والاستغفار وتلاوة القرآن حتى يؤذن الظهر.',
      timeRangeLabel: `${formatTimeAr(new Date(zawalStart))} - ${formatTimeAr(new Date(dhuhrMs))}`,
    };
  }
  const afterAsrStart = asrMs + 25 * 60_000;
  if (nowMs >= afterAsrStart && nowMs < maghribMs) {
    return {
      id: 'after_asr',
      titleAr: 'وقت نهي عن النافلة المطلقة (بعد العصر)',
      guidanceAr: 'لا نافلة مطلقة بعد صلاة العصر حتى تغرب الشمس (أما ٤ ركعات قبل الفريضة فمستحبة بين الأذان والإقامة)؛ اغتنم وقتك بأذكار المساء والتسبيح والقرآن.',
      timeRangeLabel: `${formatTimeAr(new Date(afterAsrStart))} - ${formatTimeAr(new Date(maghribMs))}`,
    };
  }
  return null;
}

function detectAnswerWindow(
  nowMs: number,
  isInLastThird: boolean,
  isFridayLastHour: boolean,
  nightEndMs: number,
  todayPrayers: PrayerTimes
): AnswerWindowInfo | null {
  if (isInLastThird) {
    return {
      id: 'last_third',
      titleAr: 'ساعة الإجابة في الثلث الأخير من الليل',
      subtitleAr: 'ينزل ربنا كل ليلة حين يبقى ثلث الليل الآخر؛ أدعُ ربك بخشوع وتضرع.',
      countdownAr: formatCountdownAr(nightEndMs, nowMs),
      targetTab: 'duas',
    };
  }
  if (isFridayLastHour) {
    return {
      id: 'friday_last_hour',
      titleAr: 'ساعة الإجابة آخر يوم الجمعة',
      subtitleAr: 'ساعة عظيمة قبل غروب شمس الجمعة لا يوافقها عبد مسلم يسأل الله إلا أعطاه.',
      countdownAr: formatCountdownAr(todayPrayers.maghrib.getTime(), nowMs),
      targetTab: 'duas',
    };
  }
  const fardList = [
    { name: 'الفجر', ms: todayPrayers.fajr.getTime() },
    { name: 'الظهر', ms: todayPrayers.dhuhr.getTime() },
    { name: 'العصر', ms: todayPrayers.asr.getTime() },
    { name: 'المغرب', ms: todayPrayers.maghrib.getTime() },
    { name: 'العشاء', ms: todayPrayers.isha.getTime() },
  ];
  for (const p of fardList) {
    const endMs = p.ms + 15 * 60_000;
    if (nowMs >= p.ms && nowMs < endMs) {
      return {
        id: 'between_adhan_iqamah',
        titleAr: `نافذة ما بين الأذان والإقامة (${p.name})`,
        subtitleAr: '«الدعاء لا يُرد بين الأذان والإقامة» — بادر بدعاءٍ خاشع قبل إقامة الصلاة.',
        countdownAr: formatCountdownAr(endMs, nowMs),
        targetTab: 'duas',
      };
    }
  }
  return null;
}

export interface HijriDateParts {
  year: number;
  monthIndex: number;
  monthNumber: number;
  day: number;
}

export function getUmmAlQuraHijriParts(date: Date = new Date(), hijriDayOffset = 0): HijriDateParts {
  const safeOffset = Math.max(-2, Math.min(2, Math.round(hijriDayOffset || 0)));
  const shifted = safeOffset !== 0 ? new Date(date.getTime() + safeOffset * 86_400_000) : date;
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(shifted);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    const monthNumber = Number(parts.find((p) => p.type === 'month')?.value);
    const year = Number((parts.find((p) => p.type === 'year')?.value ?? '').replace(/[^\d]/g, ''));
    if (
      Number.isFinite(day) && day >= 1 && day <= 30 &&
      Number.isFinite(monthNumber) && monthNumber >= 1 && monthNumber <= 12 &&
      Number.isFinite(year) && year >= 1300
    ) {
      return { year, monthIndex: monthNumber - 1, monthNumber, day };
    }
  } catch {}
  const m = moment(shifted);
  const monthIndex = m.iMonth();
  return { year: m.iYear(), monthIndex, monthNumber: monthIndex + 1, day: m.iDate() };
}

export function formatHijriWithOffset(date: Date = new Date(), hijriDayOffset = 0): string {
  const h = getUmmAlQuraHijriParts(date, hijriDayOffset);
  const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;
  const monthName = HIJRI_MONTHS_AR[h.monthIndex] ?? HIJRI_MONTHS_AR[0];
  return `${WEEKDAYS_AR[date.getDay()] ?? ''} • ${h.day} ${monthName} ${h.year} هـ`;
}

export function getDaysUntilRamadan(date: Date = new Date(), hijriDayOffset = 0): number {
  const today = getUmmAlQuraHijriParts(date, hijriDayOffset);
  if (today.monthNumber === 9) return 0;
  for (let i = 1; i <= 360; i += 1) {
    const probe = getUmmAlQuraHijriParts(new Date(date.getTime() + i * 86_400_000), hijriDayOffset);
    if (probe.monthNumber === 9 && probe.day === 1) return i;
  }
  return 0;
}

export function formatTaskCountdownAr(expiresAtMs?: number, nowMs: number = Date.now()): string | null {
  if (typeof expiresAtMs !== 'number' || !Number.isFinite(expiresAtMs)) return null;
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) return 'ينتهي الآن';
  const totalSec = Math.ceil(diffMs / 1000);
  if (totalSec < 60) return `متبقي ${totalSec} ث`;
  const totalMin = Math.ceil(diffMs / 60_000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs > 0 && mins > 0) return `متبقي ${hrs} س و ${mins} د`;
  if (hrs > 0) return `متبقي ${hrs} س`;
  return `متبقي ${mins} د`;
}

const COMPLETION_PRAISE_BANK = [
  'تقبّل الله طاعتك وزادك سكينةً وإيماناً — «ربنا تقبل منا إنك أنت السميع العليم»',
  'أحسنتَ وبُورك في سعيك — «أحب الأعمال إلى الله أدومها وإن قلّ»',
  'كتب الله لك أجرها ورفع بها درجتك — «اللهم أعني على ذكرك وشكرك وحسن عبادتك»',
  'هنيئاً لك ثباتك اليوم — «ولئن شكرتم لأزيدنكم»',
  'نوّر الله قلبك بالإيمان — «اللهم إني أسألك الثبات في الأمر والعزيمة على الرشد»',
  'خطوة مباركة في تزكية النفس — «قد أفلح من زكاها»',
] as const;

export function getTaskCompletionPraiseAr(taskTitleAr: string, seed = 0): string {
  const idx = Math.abs(seed + taskTitleAr.length) % COMPLETION_PRAISE_BANK.length;
  return `«${taskTitleAr}» • ${COMPLETION_PRAISE_BANK[idx]}`;
}

export interface PropheticTimeOverrides {
  hijriDayOffset?: number;
  customCoords?: { latitude: number; longitude: number; labelAr?: string } | null;
  calculationMethod?: 'auto_city' | CalculationPresetKey;
  asrJuristic?: 'shafi' | 'hanafi';
  highLatitudeRule?: HighLatitudeRulePreset;
  manualMinuteOffsets?: { fajr: number; dhuhr: number; asr: number; maghrib: number; isha: number };
  isTraveler?: boolean;
  isExcuseMode?: boolean;
}

export function computePropheticDaySnapshot(
  cityId: string,
  now: Date = new Date(),
  overrides?: PropheticTimeOverrides
): EnginePropheticDaySnapshot {
  const city = getCityPresetById(cityId);
  const c = overrides?.customCoords;
  const coordinates = c ? new Coordinates(c.latitude, c.longitude) : new Coordinates(city.latitude, city.longitude);
  const methodKey = overrides?.calculationMethod && overrides.calculationMethod !== 'auto_city' ? overrides.calculationMethod : city.method;
  const hijriOffset = overrides?.hijriDayOffset ?? 0;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0, 0);

  const buildParamsForDate = (targetDate: Date): CalculationParameters => {
    const params = resolveCalculationParams(methodKey, targetDate, hijriOffset);
    params.madhab = overrides?.asrJuristic === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
    const hl = overrides?.highLatitudeRule ?? 'auto';
    if (hl === 'MiddleOfTheNight') params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    else if (hl === 'SeventhOfTheNight') params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
    else if (hl === 'TwilightAngle') params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
    else if (Math.abs(coordinates.latitude) >= 48) params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
    if (overrides?.manualMinuteOffsets) {
      const o = overrides.manualMinuteOffsets;
      params.adjustments.fajr = Math.max(-15, Math.min(15, o.fajr || 0));
      params.adjustments.dhuhr = Math.max(-15, Math.min(15, o.dhuhr || 0));
      params.adjustments.asr = Math.max(-15, Math.min(15, o.asr || 0));
      params.adjustments.maghrib = Math.max(-15, Math.min(15, o.maghrib || 0));
      params.adjustments.isha = Math.max(-15, Math.min(15, o.isha || 0));
    }
    return params;
  };

  const todayPrayers = new PrayerTimes(coordinates, now, buildParamsForDate(now));
  const tomorrowPrayers = new PrayerTimes(coordinates, tomorrow, buildParamsForDate(tomorrow));
  const yesterdayPrayers = new PrayerTimes(coordinates, yesterday, buildParamsForDate(yesterday));
  const sunnahTimes = new SunnahTimes(todayPrayers);

  const nowMs = now.getTime();
  const fajrMs = todayPrayers.fajr.getTime();
  const sunriseMs = todayPrayers.sunrise.getTime();
  const dhuhrMs = todayPrayers.dhuhr.getTime();
  const asrMs = todayPrayers.asr.getTime();
  const maghribMs = todayPrayers.maghrib.getTime();
  const ishaMs = todayPrayers.isha.getTime();
  const tomorrowFajrMs = tomorrowPrayers.fajr.getTime();
  const tomorrowMaghribMs = tomorrowPrayers.maghrib.getTime();

  const duhaStartMs = sunriseMs + 15 * 60_000;
  const duhaEndMs = dhuhrMs - 15 * 60_000;
  const duhaIshraqEndMs = Math.min(duhaEndMs, duhaStartMs + 45 * 60_000);
  const duhaAwabunStartMs = Math.min(duhaEndMs, Math.max(duhaStartMs + 45 * 60_000, dhuhrMs - 120 * 60_000));

  const isBeforeFajr = nowMs < fajrMs;
  const nightStartMs = isBeforeFajr ? yesterdayPrayers.maghrib.getTime() : maghribMs;
  const nightEndMs = isBeforeFajr ? fajrMs : tomorrowFajrMs;
  const nightDurationMs = Math.max(1, nightEndMs - nightStartMs);
  const activeMiddleOfNightMs = nightStartMs + nightDurationMs / 2;
  const activeLastThirdStartMs = nightStartMs + (nightDurationMs * 2) / 3;
  const isInLastThird = nowMs >= activeLastThirdStartMs && nowMs < nightEndMs;
  const isNightSleepTime = nowMs >= ishaMs || isBeforeFajr;

  const hParts = getUmmAlQuraHijriParts(now, hijriOffset);
  const tomorrowHParts = getUmmAlQuraHijriParts(tomorrow, hijriOffset);
  const hijriDay = hParts.day;
  const hijriMonthIndex = hParts.monthIndex;
  const hijriYear = hParts.year;
  const weekday = now.getDay();
  const hijriFormattedAr = formatHijriWithOffset(now, hijriOffset);
  const isThursdayNight = weekday === 4 && nowMs >= maghribMs;
  const isFridayWindow = isThursdayNight || (weekday === 5 && nowMs < maghribMs);
  const isFridayLastHour = weekday === 5 && nowMs >= asrMs && nowMs < maghribMs;
  const isMondayOrThursday = weekday === 1 || weekday === 4;
  const isPrepMondayOrThursday = (weekday === 0 && nowMs >= maghribMs) || (weekday === 3 && nowMs >= maghribMs);
  const isWhiteDay = hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
  const isPrepWhiteDay = (hijriDay === 12 || hijriDay === 13 || hijriDay === 14) && nowMs >= maghribMs;

  const isDhulHijjahTen = hijriMonthIndex === 11 && hijriDay >= 1 && hijriDay <= 9;
  const isArafahDay = hijriMonthIndex === 11 && hijriDay === 9;
  const isAshuraWindow = hijriMonthIndex === 0 && (hijriDay === 9 || hijriDay === 10);
  const isShawwalSixWindow = hijriMonthIndex === 9 && hijriDay >= 2;
  const isEidOrTashreeqToday =
    (hijriMonthIndex === 9 && hijriDay === 1) ||
    (hijriMonthIndex === 11 && (hijriDay >= 10 && hijriDay <= 13));
  const isEidOrTashreeqTomorrow =
    (tomorrowHParts.monthIndex === 9 && tomorrowHParts.day === 1) ||
    (tomorrowHParts.monthIndex === 11 && (tomorrowHParts.day >= 10 && tomorrowHParts.day <= 13));

  const specialDayBadges: string[] = [];
  if (isArafahDay) specialDayBadges.push('يوم عرفة');
  else if (isDhulHijjahTen) specialDayBadges.push('عشر ذي الحجة');
  if (isAshuraWindow) specialDayBadges.push('عاشوراء');
  if (weekday === 4) specialDayBadges.push(isThursdayNight ? 'الخميس • ليلة الجمعة' : 'الخميس (تُعرض الأعمال)');
  else if (weekday === 5 && nowMs < maghribMs) specialDayBadges.push('يوم الجمعة المبارك');
  else if (weekday === 1) specialDayBadges.push('الإثنين (سنة الصيام)');
  else if (weekday === 0 && nowMs >= maghribMs) specialDayBadges.push('ليلة الإثنين (استعداد للصيام)');
  else if (weekday === 3 && nowMs >= maghribMs) specialDayBadges.push('ليلة الخميس (استعداد للصيام)');
  if (isFridayLastHour) specialDayBadges.push('ساعة الإجابة');
  if (isWhiteDay) specialDayBadges.push('الأيام البيض');
  else if (isPrepWhiteDay) specialDayBadges.push('ليلة الأيام البيض (صيام الغد)');
  if (overrides?.isTraveler) specialDayBadges.unshift('وضع المسافر (رخصة القصر)');
  if (overrides?.isExcuseMode) specialDayBadges.unshift('العذر الشرعي (الذكر والدعاء)');

  let atmospherePhase: DayAtmospherePhase = 'night';
  let characterPosture: CharacterPosture = 'sitting';

  if (isInLastThird) {
    atmospherePhase = 'last_third_night';
    characterPosture = 'standing';
  } else if (nowMs >= fajrMs && nowMs < sunriseMs + 20 * 60_000) {
    atmospherePhase = 'fajr_dawn';
    characterPosture = 'sitting';
  } else if (nowMs >= sunriseMs + 20 * 60_000 && nowMs < dhuhrMs) {
    atmospherePhase = 'morning_duha';
    characterPosture = nowMs >= duhaStartMs && nowMs <= duhaEndMs ? 'standing' : 'walking';
  } else if (nowMs >= dhuhrMs && nowMs < maghribMs - 20 * 60_000) {
    atmospherePhase = 'midday_asr';
    characterPosture = nowMs >= asrMs ? 'sitting' : 'walking';
  } else if (nowMs >= maghribMs - 20 * 60_000 && nowMs < ishaMs) {
    atmospherePhase = 'maghrib_sunset';
    characterPosture = 'sitting';
  } else {
    atmospherePhase = 'night';
    characterPosture = 'sleeping';
  }

  const nextPrayerEnum = todayPrayers.nextPrayer(now);
  let nextPrayerTime = todayPrayers.timeForPrayer(nextPrayerEnum);
  let nextPrayerNameAr = getPrayerNameAr(nextPrayerEnum);
  if (!nextPrayerTime || nextPrayerEnum === Prayer.None) {
    nextPrayerTime = tomorrowPrayers.fajr;
    nextPrayerNameAr = 'الفجر';
  }
  const nextPrayerCountdownAr = formatCountdownAr(nextPrayerTime.getTime(), nowMs);
  const prohibitedPrayerWindow = detectProhibitedPrayerWindow(nowMs, fajrMs, sunriseMs, dhuhrMs, asrMs, maghribMs);
  const answerWindow = detectAnswerWindow(nowMs, isInLastThird, isFridayLastHour, nightEndMs, todayPrayers);

  const isTraveler = Boolean(overrides?.isTraveler);
  const isExcuseMode = Boolean(overrides?.isExcuseMode);
  const activeWindows: EngineSmartActionWindow[] = [];

  const fardToday = [
    { name: 'الفجر', ms: fajrMs }, { name: 'الظهر', ms: dhuhrMs }, { name: 'العصر', ms: asrMs },
    { name: 'المغرب', ms: maghribMs }, { name: 'العشاء', ms: ishaMs },
  ];
  for (const p of fardToday) {
    if (nowMs >= p.ms && nowMs < p.ms + 10 * 60_000) {
      activeWindows.push(makeSmartWindow({
        id: 'adhan_response',
        titleAr: `ترديد أذان ${p.name} وسؤال الوسيلة`,
        subtitleAr: 'ردد مثل المؤذن وقل «لا حول ولا قوة إلا بالله» عند الحيعلتين ثم سل الله الوسيلة للنبي ﷺ',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms))} - ${formatTimeAr(new Date(p.ms + 10 * 60_000))}`,
        expiresAtMs: p.ms + 10 * 60_000,
        hadithText: '«إذا سمعتم المؤذن فقولوا مثل ما يقول، ثم صلوا عليّ، ثم سلوا الله لي الوسيلة...»',
        sourceCitation: 'صحيح مسلم (384) وصحيح البخاري (614)',
        grade: 'sahih',
        accentTone: 'gold',
        whyAndHowAr: 'يوجب هذا الذكر شفاعة النبي ﷺ؛ وببساطة: أول ما يأذن ردد ورا المؤذن حرفياً، وعند حي على الصلاة والفلاح قل لا حول ولا قوة إلا بالله، ثم صلِّ على النبي ﷺ وقل اللهم رب هذه الدعوة التامة.',
        timeWindowHintAr: `تستمر نافذة ترديد الأذان حتى ${formatTimeAr(new Date(p.ms + 10 * 60_000))}، وتليها نافذة الدعاء بين الأذان والإقامة.`,
        actionRoute: '/duas',
        actionTab: 'adhkar',
        actionParams: { tab: 'adhkar' },
        actionLabelAr: 'أذكار الأذان',
      }));
    }
    if (nowMs >= p.ms && nowMs < p.ms + 15 * 60_000) {
      activeWindows.push(makeSmartWindow({
        id: 'between_adhan_iqamah',
        titleAr: `الدعاء بين أذان ${p.name} والإقامة`,
        subtitleAr: 'وقت إجابة عظيم لا يُرد فيه الدعاء قبل إقامة الصلاة',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms))} - ${formatTimeAr(new Date(p.ms + 15 * 60_000))}`,
        expiresAtMs: p.ms + 15 * 60_000,
        hadithText: '«الدعاء لا يُرد بين الأذان والإقامة»',
        sourceCitation: 'أبو داود (521) والترمذي وصححه الألباني',
        grade: 'sahih',
        accentTone: 'gold',
        whyAndHowAr: 'ساعة إجابة متكررة خمس مرات يومياً؛ وببساطة: استغل دقايق الانتظار قبل الإقامة وارفع يديك وادعُ بخيري الدنيا والآخرة بدل الانشغال بالجوال.',
        timeWindowHintAr: `تنتهي هذه النافذة بإقامة الصلاة (قرابة ${formatTimeAr(new Date(p.ms + 15 * 60_000))}).`,
        actionRoute: '/duas',
        actionTab: 'duas',
        actionParams: { tab: 'duas' },
        actionLabelAr: 'ادعُ الآن',
      }));
    }
    if (nowMs >= p.ms + 5 * 60_000 && nowMs < p.ms + 40 * 60_000) {
      activeWindows.push(makeSmartWindow({
        id: 'post_prayer_adhkar',
        titleAr: `أذكار دبر صلاة ${p.name} وتدوير التسبيح`,
        subtitleAr: 'استغفر ثلاثاً ثم أذكار السلام وآية الكرسي والمعوذات والتسبيح بالأنامل',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms + 5 * 60_000))} - ${formatTimeAr(new Date(p.ms + 40 * 60_000))}`,
        expiresAtMs: p.ms + 40 * 60_000,
        hadithText: '«من سبح الله في دبر كل صلاة ثلاثاً وثلاثين... غفرت خطاياه وإن كانت مثل زبد البحر».',
        sourceCitation: 'صحيح مسلم (597)',
        grade: 'sahih',
        accentTone: 'sage',
        whyAndHowAr: 'تجبر نقص الصلاة وتغفر الخطايا وتحفظك بآية الكرسي؛ وببساطة: لا تقوم بعد السلام مباشرة، استغفر ثلاثاً وقل اللهم أنت السلام وسبّح ٣٣ وحمد ٣٣ وكبّر ٣٣ واختم بالتهليل.',
        timeWindowHintAr: `يمتد وقت الذكر دبر الفريضة حتى ${formatTimeAr(new Date(p.ms + 40 * 60_000))}.`,
        actionRoute: '/tasbih',
        actionLabelAr: 'التسبيح بالأنامل',
      }));
    }
  }

  // 1. وقت الفجر: سنة الفجر القبلية + الاضطجاع على الشق الأيمن بالبيت
  if (nowMs >= fajrMs && nowMs < sunriseMs) {
    activeWindows.push(makeSmartWindow({
      id: 'fajr_sunnah_qabliyah',
      titleAr: 'سنة الفجر القبلية (ركعتا الفجر)',
      subtitleAr: 'ركعتان خفيفتان قبل الفريضة تُقرأ فيهما «الكافرون» و«الإخلاص» — وتُشرع حضراً وسفراً',
      timeRangeLabel: `${formatTimeAr(todayPrayers.fajr)} - ${formatTimeAr(todayPrayers.sunrise)}`,
      expiresAtMs: sunriseMs,
      hadithText: 'ثبت محافظته ﷺ على: «ثِنْتَيْنِ قَبْلَ صَلَاةِ الصُّبْحِ» (متفق عليه)، وكانَ ﷺ «يَقْرَأُ فِيهِمَا بِـ ﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ﴾ فِي الأُولَى، وَ﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ فِي الثَّانِيَةِ».',
      sourceCitation: 'متفق عليه (حديث ابن عمر) وصحيح مسلم',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'هي آكد السنن الرواتب؛ حافظ عليها النبي ﷺ حتى في السفر، وفي قراءة الكافرون والإخلاص استفتاحٌ للنهار بالتوحيد والبراءة من الشرك. ببساطة ووش تسوي اليوم: أول ما يأذن الفجر صلِّ ركعتين خفيفتين بالبيت قبل تطلع للمسجد (الكافرون بالأولى والإخلاص بالثانية بعد الفاتحة)، ولو رحت للمسجد على طول صلِّها فيه وتغنيك عن تحية المسجد، ولا تتركها حتى بالسفر.',
      timeWindowHintAr: `يبدأ وقتها من أذان الفجر (${formatTimeAr(todayPrayers.fajr)}) وتُؤدى قبل الفريضة، وينتهي وقت صلاة الفجر بالشروق (${formatTimeAr(todayPrayers.sunrise)}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار الفجر',
    }));

    activeWindows.push(makeSmartWindow({
      id: 'fajr_right_side_rest',
      titleAr: 'سنة مهجورة: الاضطجاع على الشق الأيمن بعد ركعتي الفجر',
      subtitleAr: 'التمدد دقايق على الجنب الأيمن في البيت فقط بعد سنة الفجر وقبل القيام للفريضة',
      timeRangeLabel: `في البيت بعد سنة الفجر • قبل الفريضة (حتى ${formatTimeAr(todayPrayers.sunrise)})`,
      expiresAtMs: sunriseMs,
      hadithText: '«كَانَ النَّبِيُّ ﷺ إِذَا صَلَّى رَكْعَتَيِ الْفَجْرِ، اضْطَجَعَ عَلَى شِقِّهِ الْأَيْمَنِ» و«إِذَا صَلَّى أَحَدُكُمْ رَكْعَتَيِ الْفَجْرِ فَلْيَضْطَجِعْ عَلَى يَمِينِهِ».',
      sourceCitation: 'صحيح البخاري، وأبو داود والترمذي بأسانيد صحيحة • فتاوى ابن باز',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'سنة مستحبة عامة لمن تهجّد بالليل ومن لم يتهجّد، وقرّر الشيخ ابن باز أن فعلها في البيت فقط ولا أصل لفعلها في المسجد. ببساطة ووش تسوي اليوم: إذا صليت سنة الفجر في بيتك وباقي وقت على الإقامة، تمدّد على جنبك اليمين دقايق بسيطة ترتاح قبل تروح للمسجد (مو شرط تكون قايم الليل)، وإذا كنت بالمسجد فلا تسويها لأن مكانها البيت بس.',
      timeWindowHintAr: `يبدأ فور الفراغ من سنة الفجر في البيت وينتهي بالقيام لصلاة فريضة الفجر (ويمتد وقت الفجر إلى الشروق ${formatTimeAr(todayPrayers.sunrise)}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'سنن الفجر',
    }));
  }

  // الثلث الأخير من الليل: التهجد والاستغفار بالأسحار
  if (isInLastThird) {
    const nightDurationLabel = formatDurationAr(nightDurationMs);
    const thirdDurationLabel = formatDurationAr(nightDurationMs / 3);
    activeWindows.push(makeSmartWindow({
      id: 'last_third',
      titleAr: isExcuseMode
        ? 'الثلث الأخير من الليل: الاستغفار والدعاء بالأسحار'
        : 'الثلث الأخير من الليل: التهجد والاستغفار بالأسحار',
      subtitleAr: isExcuseMode
        ? 'وقت النزول الإلهي وإجابة الدعاء • أكثرِي من الاستغفار والمناجاة والذكر'
        : 'قيام الليل مثنى مثنى وختامها بالوتر، والإكثار من الدعاء والاستغفار بالأسحار',
      timeRangeLabel: `${formatTimeAr(new Date(activeLastThirdStartMs))} - ${formatTimeAr(new Date(nightEndMs))}`,
      expiresAtMs: nightEndMs,
      hadithText: '«يَنْزِلُ رَبُّنَا إِلَى سَمَاءِ الدُّنْيَا كُلَّ لَيْلَةٍ حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الآخِرُ فَيَقُولُ: مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ؟ مَنْ يَسْأَلُنِي فَأُعْطِيَهُ؟ مَنْ يَسْتَغْفِرُنِي فَأَغْفِرَ لَهُ؟».',
      sourceCitation: 'متفق عليه: البخاري (1145) ومسلم (758) مع إثبات النزول بلا كيف ولا تمثيل',
      grade: 'sahih',
      accentTone: 'violet',
      whyAndHowAr: isExcuseMode
        ? 'أشرف أوقات الليل وأرجى أوقات الإجابة؛ تتنزل الرحمة وتُفتح أبواب السماء ويُقبل الدعاء والاستغفار. ببساطة ووش تسوين اليوم: اغتنمي آخر الليل قبل أذان الفجر بالاستغفار والمناجاة والدعاء بخشوع دون صلاة.'
        : 'أشرف أوقات الليل وأرجى أوقات الإجابة وفيه صلاة التهجد التي هي أفضل التطوع بالصلاة مطلقاً. ببساطة ووش تسوي اليوم: احسب الساعات من المغرب للفجر واقسمها على ٣، واضبط منبهك قبل الفجر بنص أو ربع ساعة، توضّ وصلِّ ركعتين أو أكثر مثنى مثنى واختمها بالوتر (إلا لو أوترت قبل النوم)، وأكثر من الدعاء والاستغفار لأن هذا وقت الإجابة الذهبي.',
      timeWindowHintAr: `مدة الليل الليلة ${nightDurationLabel} (مقدار الثلث ${thirdDurationLabel})؛ بدأ الثلث الأخير الساعة ${formatTimeAr(new Date(activeLastThirdStartMs))} وينتهي بطلوع الفجر ${formatTimeAr(new Date(nightEndMs))}.`,
      actionRoute: '/duas',
      actionTab: 'duas',
      actionParams: { tab: 'duas' },
      actionLabelAr: 'دعاء ومناجاة',
    }));
  }

  if (nowMs >= fajrMs && nowMs < sunriseMs + 90 * 60_000) {
    activeWindows.push(makeSmartWindow({
      id: 'wakeup_sunnah',
      titleAr: 'سنن الاستيقاظ: الحمد والسواك والاستنثار',
      subtitleAr: '«الحمد لله الذي أحيانا...» ثم غسل اليدين والاستنثار ثلاثاً في الوضوء',
      timeRangeLabel: `حتى ${formatTimeAr(new Date(sunriseMs + 90 * 60_000))}`,
      expiresAtMs: sunriseMs + 90 * 60_000,
      hadithText: '«إذا استيقظ أحدكم من منامه فتوضأ فليستنثر ثلاث مرات؛ فإن الشيطان يبيت على خياشيمه».',
      sourceCitation: 'متفق عليه: البخاري (3295) ومسلم (238)',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'استفتاح اليوم بشكر الله على نعمة الحياة وطرد أثر الشيطان بالسواك والاستنثار؛ وببساطة: أول ما تقوم من النوم احمد الله الذي أحيانا بعد ما أماتنا، وتسوك واغسل يدينك واستنثر ثلاثاً في الوضوء.',
      timeWindowHintAr: `مناسبة لبداية يومك بعد الاستيقاظ وحتى ${formatTimeAr(new Date(sunriseMs + 90 * 60_000))}.`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'سنن الصباح',
    }));
  }

  // أذكار الصباح + ذكر جويرية المهجور
  if (nowMs >= fajrMs && nowMs < dhuhrMs) {
    activeWindows.push(makeSmartWindow({
      id: 'morning_adhkar',
      titleAr: 'أذكار الصباح والتحصين النبوي',
      subtitleAr: 'سيد الاستغفار، المعوذات ثلاثاً، «بسم الله الذي لا يضر...» ثلاثاً، و«رضيت بالله رباً...»',
      timeRangeLabel: `من الفجر حتى ${formatTimeAr(todayPrayers.dhuhr)}`,
      expiresAtMs: dhuhrMs,
      hadithText: '«من قالها من النهار موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة» • ﴿وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ﴾.',
      sourceCitation: 'صحيح البخاري (6306) والترمذي • فتاوى ابن باز وابن عثيمين',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'تفتتح النهار بذكر الله وحفظه وتحصين النفس. ببساطة ووش تسوي اليوم: بعد صلاة الفجر (أو وأنت رايح لدوامك لو انشغلت) حافظ على أذكار الصباح ومنها المعوذات ٣ مرات و«بسم الله الذي لا يضر مع اسمه شيء...» ٣ مرات و«رضيت بالله رباً...» ٣ مرات.',
      timeWindowHintAr: nowMs < sunriseMs
        ? `أفضل وقتها الآن بين صلاة الفجر وطلوع الشمس (${formatTimeAr(todayPrayers.sunrise)})، وتمتد بسعة إلى الضحى (ابن عثيمين) أو قبيل الزوال ${formatTimeAr(todayPrayers.dhuhr)} (ابن باز).`
        : `انتهى وقت الأفضلية الأول بالشروق، ويمتد وقت أذكار الصباح بسعة حتى قبيل الظهر (${formatTimeAr(todayPrayers.dhuhr)}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار الصباح',
    }));

    activeWindows.push(makeSmartWindow({
      id: 'juwayriyah_dhikr',
      titleAr: 'سنة مهجورة: ذكر جويرية في أذكار الصباح',
      subtitleAr: '«سبحان الله وبحمده، عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته» ثلاث مرات',
      timeRangeLabel: `من الفجر • الأفضل قبل الشروق ${formatTimeAr(todayPrayers.sunrise)} ويمتد للزوال`,
      expiresAtMs: dhuhrMs,
      hadithText: '«لَقَدْ قُلْتُ بَعْدَكِ أَرْبَعَ كَلِمَاتٍ، ثَلَاثَ مَرَّاتٍ، لَوْ وُزِنَتْ بِمَا قُلْتِ مُنْذُ الْيَوْمِ لَوَزَنَتْهُنَّ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ».',
      sourceCitation: 'صحيح مسلم (2726) وصححه الألباني في صحيح الجامع (5139) • شرح رياض الصالحين لابن عثيمين',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'يجمع بين تنزيه الله وحمده بأعظم معاني الكثرة والعظم والدوام، مما يجعله يزن أذكاراً طويلة من الفجر إلى الضحى. ببساطة ووش تسوي اليوم: لا يفوتك ذكر جويرية بعد الفجر أو في طريق الدوام: قل «سبحان الله وبحمده عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته» ثلاث مرات متتابعة (وذكر ابن عثيمين أن تكرار كل جملة ثلاثاً بمجموع ١٢ مرة حسن أيضاً)، كلمات سهلة وأجرها ثقيل بالميزان.',
      timeWindowHintAr: nowMs < sunriseMs
        ? `أفضل وقتها الآن قبل طلوع الشمس (${formatTimeAr(todayPrayers.sunrise)})، ويمتد بسعة إلى الضحى أو قبيل الظهر (${formatTimeAr(todayPrayers.dhuhr)}).`
        : `يمكنك الإتيان به الآن ضمن أذكار الصباح الممتدة حتى قبيل الزوال (${formatTimeAr(todayPrayers.dhuhr)}).`,
      actionRoute: '/tasbih',
      actionLabelAr: 'سبّح ثلاثاً',
    }));
  }

  // 2. وقت الضحى: صلاة الضحى وصلاة الأوابين
  if (nowMs >= duhaStartMs && nowMs <= duhaEndMs) {
    const isIshraqPhase = nowMs <= duhaIshraqEndMs;
    const isAwabunPeak = nowMs >= duhaAwabunStartMs;
    const duhaTitle = isAwabunPeak
      ? 'صلاة الضحى (أفضل وقتها: صلاة الأوابين)'
      : isIshraqPhase
        ? 'صلاة الضحى (أول وقتها: صلاة الإشراق)'
        : 'صلاة الضحى (صلاة الأوابين)';

    activeWindows.push(makeSmartWindow({
      id: 'duha_prayer',
      titleAr: duhaTitle,
      subtitleAr: isAwabunPeak
        ? 'وقت اشتداد الحر وارتفاع الضحى (حين ترمض الفصال) — صلِّ ركعتين إلى ثمان مثنى مثنى'
        : 'ركعتان فأكثر مثنى مثنى شكر ٣٦٠ مفصلاً (ولا تُشرك نيتها مع السنة الراتبة)',
      timeRangeLabel: `${formatTimeAr(new Date(duhaStartMs))} - ${formatTimeAr(new Date(duhaEndMs))}`,
      expiresAtMs: duhaEndMs,
      hadithText: '«صَلَاةُ الأَوَّابِينَ حِينَ تَرْمَضُ الفِصَالُ» (مسلم 748)، و«أَوْصَانِي رَسُولُ اللَّهِ ﷺ بِثَلَاثٍ: صِيَامِ ثَلَاثَةِ أَيَّامٍ مِنْ كُلِّ شَهْرٍ، وَرَكْعَتَيِ الضُّحَى...» (متفق عليه)، و«يجزئ من ذلك ركعتان يركعهما من الضحى» (مسلم 720).',
      sourceCitation: 'صحيح مسلم (748 و720) ومتفق عليه',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'سنة مؤكدة أوصى بها النبي ﷺ وهي شعار الأوابين (الراجعين إلى الله) في وقت انشغال الناس بأعمالهم، أقلها ركعتان وللمسلم أن يصلي أربعاً أو ستاً أو ثمانياً (كفعل النبي ﷺ يوم الفتح) يسلم من كل اثنتين. ببساطة ووش تسوي اليوم: من بعد الشروق بربع ساعة لين قبيل الظهر كلّه وقت ضحى؛ ولو قدرت تصلي ركعتين أو أربع بنص الصبح وقت ما تحتر الشمس (مثلاً ١٠–١١ صباحاً وقت استراحة الدوام) فهذا أفضل وقتها، ولا تفرط في ركعتين خفيفات يومياً.',
      timeWindowHintAr: isAwabunPeak
        ? `أنت الآن في أفضل أوقات صلاة الأوابين، وينتهي وقت الضحى قبيل الزوال الساعة ${formatTimeAr(new Date(duhaEndMs))}.`
        : `بدأ وقت الضحى بعد الشروق بربع ساعة، ويدخل أفضل وقتها (حين ترمض الفصال) قرابة ${formatTimeAr(new Date(duhaAwabunStartMs))}، وينتهي قبيل الزوال ${formatTimeAr(new Date(duhaEndMs))}.`,
      actionRoute: '/tasbih',
      actionLabelAr: 'تسبيح وشكر',
    }));
  }

  // 3. وقت الظهر: السنن الرواتب للظهر (أربع قبلها وركعتان بعدها)
  if (nowMs >= dhuhrMs && nowMs < asrMs && !isTraveler && !isExcuseMode) {
    const isBeforeOrAroundIqamah = nowMs < dhuhrMs + 25 * 60_000;
    activeWindows.push(makeSmartWindow({
      id: 'dhuhr_rawatib',
      titleAr: 'السنن الرواتب للظهر (٤ قبلها و٢ بعدها)',
      subtitleAr: isBeforeOrAroundIqamah
        ? 'صلِّ ٤ ركعات قبل الظهر (تسليمتين: مثنى مثنى)، وبعد الفريضة والأذكار صلِّ ركعتين'
        : 'صلِّ ركعتين بعد الظهر (وإن فاتتك الأربع القبلية لإقامة الصلاة فاقضها بعد الفريضة والأذكار ثم البعدية)',
      timeRangeLabel: `${formatTimeAr(todayPrayers.dhuhr)} - ${formatTimeAr(todayPrayers.asr)}`,
      expiresAtMs: asrMs,
      hadithText: 'ثبت محافظته ﷺ في الحضر على ١٢ ركعة راتبة: «أَرْبَعٍ قَبْلَ صَلَاةِ الظُّهْرِ بَعْدَ الزَّوَالِ يُسَلِّمُ مِنْ كُلِّ ثِنْتَيْنِ، وَثِنْتَيْنِ بَعْدَ الظُّهْرِ...» وفي الصحيحين من حديث ابن عمر المحافظة على ١٠ ركعات.',
      sourceCitation: 'الصحيحان (البخاري ومسلم) والسنن الصحيحة',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'النوافل والرواتب تجبر نقص الفرائض وتكملها يوم القيامة، والمحافظة عليها في الحضر من أعظم أسباب الأجر والبركة (وتُترك في السفر عدا سنة الفجر والوتر). ببساطة ووش تسوي اليوم: إذا أذن الظهر صلِّ ٤ ركعات قبل الفريضة (ثنتين وتسلم، وثنتين وتسلم)، وبعد صلاة الظهر وأذكارك صلِّ ركعتين بعدية. ولو جيت والمسجد مقيم، ادخل معهم على طول وبعد ما تسلم وتقول أذكارك اقضِ الأربع القبلية ثم صلِّ الركعتين البعدية.',
      timeWindowHintAr: `يبدأ وقت القبلية من الزوال ودخول الظهر (${formatTimeAr(todayPrayers.dhuhr)}) إلى إقامة الفريضة، ويمتد وقت البعدية والقضاء حتى أذان العصر (${formatTimeAr(todayPrayers.asr)}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار الظهر',
    }));
  }

  // 4. وقت العصر: أربع ركعات قبل العصر (سنة مهجورة)
  const asrBeforeEndMs = Math.min(maghribMs, asrMs + 25 * 60_000);
  if (nowMs >= asrMs && nowMs < asrBeforeEndMs && !isTraveler && !isExcuseMode) {
    activeWindows.push(makeSmartWindow({
      id: 'asr_before_four',
      titleAr: 'سنة مهجورة: أربع ركعات قبل العصر',
      subtitleAr: 'أربع ركعات بتسليمتين (مثنى مثنى) بين أذان العصر والإقامة لنيل دعوة الرحمة النبوية',
      timeRangeLabel: `${formatTimeAr(todayPrayers.asr)} - ${formatTimeAr(new Date(asrBeforeEndMs))}`,
      expiresAtMs: asrBeforeEndMs,
      hadithText: 'قَالَ رَسُولُ اللَّهِ ﷺ: «رَحِمَ اللَّهُ امْرَأً صَلَّى قَبْلَ الْعَصْرِ أَرْبَعًا».',
      sourceCitation: 'رواه أبو داود والترمذي وأحمد بسند جيد',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'سنة مستحبة غير راتبة (لم يواظب عليها النبي ﷺ مواظبة الرواتب)، لكنها تحمل دعوة نبوية عظيمة بالرحمة لمن أداها قبل الفريضة، ولا تُصلى بعد العصر لأن بعد العصر وقت نهي. ببساطة ووش تسوي اليوم: بين أذان العصر والإقامة وقت قصير وغالباً يروح بالجوال أو السوالف؛ اغتنمه ولو مرّات في الأسبوع وصلِّ ٤ ركعات (ثنتين وتسلم، وثنتين وتسلم) عشان تدخل في دعوة النبي ﷺ بالرحمة.',
      timeWindowHintAr: `يبدأ من أذان العصر (${formatTimeAr(todayPrayers.asr)}) وينتهي بإقامة صلاة العصر (قرابة ${formatTimeAr(new Date(asrBeforeEndMs))})؛ ولا صلاة بعدها لدخول وقت النهي حتى المغرب.`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'سنن العصر',
    }));
  }

  // ساعة الاستجابة يوم الجمعة بعد العصر
  if (isFridayLastHour) {
    activeWindows.push(makeSmartWindow({
      id: 'friday_last_hour',
      titleAr: 'ساعة الإجابة آخر يوم الجمعة',
      subtitleAr: 'أرجى مواضع ساعة الإجابة بعد صلاة العصر إلى غروب الشمس — تحرَّ الدعاء بيقين',
      timeRangeLabel: `${formatTimeAr(todayPrayers.asr)} - ${formatTimeAr(todayPrayers.maghrib)}`,
      expiresAtMs: maghribMs,
      hadithText: '«إن في الجمعة لساعةً لا يوافقها عبد مسلم وهو قائم يصلي يسأل الله شيئاً إلا أعطاه إياه» • وثبت أيضاً: «مَا بَيْنَ أَنْ يَجْلِسَ الْإِمَامُ إِلَى أَنْ تُقْضَى الصَّلَاةُ».',
      sourceCitation: 'صحيح البخاري (935) وصحيح مسلم (852) وفتاوى ابن باز',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'ميزة عظيمة خصّ الله بها يوم الجمعة ليُجاب فيها الدعاء؛ وبيّن الشيخ ابن باز أن الجلوس بعد العصر على وضوء بانتظار صلاة المغرب والدعاء ليس بدعة بل صاحبه في حكم المصلي لأن منتظر الصلاة في صلاة. ببساطة ووش تسوي اليوم: إذا أذن العصر يوم الجمعة وصليت، خصص لك وقتاً قبل المغرب وأنت متوضّ وجالس تدعي ربك وتتحرى الإجابة لين يأذن المغرب.',
      timeWindowHintAr: `أرجى ساعة الاستجابة الآن بعد العصر (${formatTimeAr(todayPrayers.asr)}) وتنتهي بغروب شمس الجمعة (${formatTimeAr(todayPrayers.maghrib)}).`,
      actionRoute: '/duas',
      actionTab: 'duas',
      actionParams: { tab: 'duas' },
      actionLabelAr: 'دعاء الإجابة',
    }));
  }

  // قراءة سورة الكهف يوم الجمعة (من مغرب الخميس إلى مغرب الجمعة)
  if (isFridayWindow) {
    const kahfEndMs = weekday === 5 ? maghribMs : tomorrowMaghribMs;
    activeWindows.push(makeSmartWindow({
      id: 'kahf_friday',
      titleAr: weekday === 4 ? 'ليلة الجمعة (مساء الخميس): سورة الكهف والصلاة على النبي ﷺ' : 'نور يوم الجمعة: سورة الكهف والصلاة على النبي ﷺ',
      subtitleAr: 'قراءة سورة الكهف (ولو مقسّمة على اليوم أو من الجوال) والإكثار من الصلاة الإبراهيمية',
      timeRangeLabel: weekday === 4 ? `من مغرب الخميس حتى مغرب الجمعة ${formatTimeAr(new Date(kahfEndMs))}` : `يوم الجمعة حتى المغرب ${formatTimeAr(new Date(kahfEndMs))}`,
      expiresAtMs: kahfEndMs,
      hadithText: '«إِنَّ مَنْ قَرَأَ سُورَةَ الْكَهْفِ يَوْمَ الْجُمُعَةِ أَضَاءَ لَهُ مِنَ النُّورِ مَا بَيْنَ الْجُمُعَتَيْنِ»، وثبت في صحيح مسلم (809): «مَنْ حَفِظَ عَشْرَ آيَاتٍ مِنْ أَوَّلِ سُورَةِ الْكَهْفِ عُصِمَ مِنَ الدَّجَّالِ».',
      sourceCitation: 'صححه الألباني في إرواء الغليل (626) وصحيح الجامع (6470)، وصحيح مسلم (809)',
      grade: 'hasan_disputed',
      disputeNote: 'نبّه الشيخ ابن باز رحمه الله إلى أن المرفوع لا يخلو من ضعف لكن يشد بعضه بعضاً، فيما رجّح النسائي والبيهقي والذهبي وابن القيم أن المحفوظ وقفه على أبي سعيد الخدري بإسناد صحيح وله حكم المرفوع لأن مثله لا يُقال بالرأي.',
      accentTone: 'gold',
      whyAndHowAr: 'تضيء لصاحبها من النور ما بين الجمعتين وتعصم بحفظ عشر آيات من أولها من فتنة الدجال، وتعالج قصصها الأربع فتن الدين والمال والعلم والسلطة. ببساطة ووش تسوي اليوم: كل خميس بعد المغرب أو يوم الجمعة اقرأ سورة الكهف كاملة ولو من جوالك، وإذا استثقلتها دفعة وحدة قسّمها: جزء بعد الفجر، وجزء قبل الصلاة، وجزء بعد العصر، وجزء قبل المغرب.',
      timeWindowHintAr: weekday === 5 && nowMs < asrMs
        ? `ينتهي وقت قراءة الكهف بغروب شمس الجمعة (${formatTimeAr(todayPrayers.maghrib)})، وتبدأ ساعة الاستجابة المرجوة بعد العصر (${formatTimeAr(todayPrayers.asr)}).`
        : `بدأ وقتها من غروب شمس الخميس وينتهي بغروب شمس الجمعة (${formatTimeAr(new Date(kahfEndMs))}).`,
      actionRoute: '/quran',
      actionParams: { surah: '18' },
      actionLabelAr: 'سورة الكهف',
    }));
  }

  // 5. وقت المغرب: السنن الرواتب البعدية للمغرب
  if (nowMs >= maghribMs && nowMs < ishaMs && !isTraveler && !isExcuseMode) {
    activeWindows.push(makeSmartWindow({
      id: 'maghrib_ratibah',
      titleAr: 'راتبة المغرب البعدية (ركعتان)',
      subtitleAr: 'ركعتان بعد فريضة المغرب وأذكارها (وفي البيت أفضل)، ويُستحب في الثانية «قل هو الله أحد»',
      timeRangeLabel: `${formatTimeAr(todayPrayers.maghrib)} - ${formatTimeAr(todayPrayers.isha)}`,
      expiresAtMs: ishaMs,
      hadithText: 'ثبت في الصحيحين من حديث ابن عمر في الرواتب العشر والروايات الثابتة في الاثنتي عشرة ركعة: «وَثِنْتَيْنِ بَعْدَ الْمَغْرِبِ، وَثِنْتَيْنِ بَعْدَ الْعِشَاءِ».',
      sourceCitation: 'صحيح البخاري وصحيح مسلم والسنن',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'من السنن المؤكدة في الحضر التي يكمل بها المسلم عقد الرواتب اليومية (١٢ ركعة) وجبر نقص الفرائض، وتُترك في السفر تأسياً بالنبي ﷺ. ببساطة ووش تسوي اليوم: لا تستعجل وتطلع بعد سلام الإمام؛ خلّص أذكارك وصلِّ الركعتين البعدية (وفي البيت أفضل)، واقرأ في الركعة الثانية سورة الإخلاص.',
      timeWindowHintAr: `يبدأ وقتها بعد الفراغ من فريضة المغرب وأذكارها، وينتهي بدخول وقت العشاء (${formatTimeAr(todayPrayers.isha)}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار المغرب',
    }));
  }

  // وقت العشاء: السنن الرواتب البعدية للعشاء
  const isIshaRatibahWindow = nowMs >= ishaMs || (isBeforeFajr && nowMs < activeMiddleOfNightMs);
  if (isIshaRatibahWindow && !isTraveler && !isExcuseMode) {
    activeWindows.push(makeSmartWindow({
      id: 'isha_ratibah',
      titleAr: 'راتبة العشاء البعدية (ركعتان)',
      subtitleAr: 'ركعتان بعد فريضة العشاء وأذكارها (وفي البيت أفضل) إكمالاً للسنن الرواتب الاثنتي عشرة',
      timeRangeLabel: isBeforeFajr
        ? `حتى منتصف الليل ${formatTimeAr(new Date(activeMiddleOfNightMs))}`
        : `${formatTimeAr(todayPrayers.isha)} - ${formatTimeAr(new Date(activeMiddleOfNightMs))}`,
      expiresAtMs: activeMiddleOfNightMs,
      hadithText: 'ثبت في الصحيحين من حديث ابن عمر في الرواتب العشر والروايات الثابتة في الاثنتي عشرة ركعة: «وَثِنْتَيْنِ بَعْدَ الْمَغْرِبِ، وَثِنْتَيْنِ بَعْدَ الْعِشَاءِ».',
      sourceCitation: 'صحيح البخاري وصحيح مسلم والسنن',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'تُكمل بها عقد الرواتب المؤكدة في الحضر وتجبر نقص الفريضة، وتُترك في السفر تأسياً بالنبي ﷺ (مع بقاء سنة الفجر والوتر في السفر). ببساطة ووش تسوي اليوم: بعد فريضة العشاء وأذكارها صلِّ ركعتين بعدية في البيت أو المسجد، ثم اختم ليلك بالوتر إن خشيت ألا تقوم آخر الليل.',
      timeWindowHintAr: `تُؤدى بعد صلاة العشاء وأذكارها، ويمتد وقت العشاء المختار حتى منتصف الليل (${formatTimeAr(new Date(activeMiddleOfNightMs))}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار العشاء',
    }));
  }

  // صلاة الوتر (من بعد العشاء وسنتها إلى طلوع الفجر الصادق — وتُشرع حضراً وسفراً)
  if ((nowMs >= ishaMs || isBeforeFajr) && !isExcuseMode) {
    activeWindows.push(makeSmartWindow({
      id: 'witr_prayer',
      titleAr: isInLastThird ? 'صلاة الوتر (أفضل وقتها: ختام قيام الليل)' : 'صلاة الوتر (آكد النوافل حضراً وسفراً)',
      subtitleAr: isInLastThird
        ? 'اختم تهجدك بركعة أو ثلاث وتر قبل أذان الفجر (وإن كنت أوترت قبل النوم فلا تعده)'
        : 'صلِّ ركعة أو ثلاثاً أو أكثر بعد العشاء وسنتها — ولا تنم بلا وتر إن خشيت فوات آخر الليل',
      timeRangeLabel: isBeforeFajr
        ? `يمتد حتى الفجر ${formatTimeAr(new Date(nightEndMs))}`
        : `${formatTimeAr(todayPrayers.isha)} - ${formatTimeAr(new Date(nightEndMs))}`,
      expiresAtMs: nightEndMs,
      hadithText: '«إِنَّ اللَّهَ زَادَكُمْ صَلَاةً، وَهِيَ الْوِتْرُ، فَصَلُّوهَا بَيْنَ صَلَاةِ الْعِشَاءِ إِلَى صَلَاةِ الْفَجْرِ» (صححه الألباني)، وحديث أبي هريرة: «وَأَنْ أُوتِرَ قَبْلَ النَّوْمِ» (متفق عليه).',
      sourceCitation: 'متفق عليه وصحيح السنن (الألباني) وفتاوى ابن باز',
      grade: 'sahih',
      accentTone: 'violet',
      whyAndHowAr: 'هي آكد النوافل في الحضر والسفر على السواء (لا تُترك في السفر بخلاف الرواتب الأخرى)، وتُختم بها صلاة الليل لتكون وتراً، وتُقضى ضحىً شفعاً إذا فاتت. ببساطة ووش تسوي اليوم: لو خايف تنام وما تقوم قبل الفجر لا تنم إلا وأنت موتر ولو بركعة وحدة أو ٣ ركعات بعد العشاء (الأولى بالأعلى والثانية بالكافرون والثالثة بالإخلاص)، ولو قمت آخر الليل صلِّ مثنى مثنى قد ما تقدر ولا تعيد الوتر لو أوترت أول الليل.',
      timeWindowHintAr: isInLastThird
        ? `أنت الآن في أفضل أوقات الوتر (الثلث الأخير)، وينتهي وقته بطلوع الفجر الصادق (${formatTimeAr(new Date(nightEndMs))}).`
        : `بدأ وقته بعد العشاء ويمتد حتى طلوع الفجر الصادق (${formatTimeAr(new Date(nightEndMs))})؛ ويدخل الثلث الأخير الساعة ${formatTimeAr(new Date(activeLastThirdStartMs))}.`,
      actionRoute: '/duas',
      actionTab: 'duas',
      actionParams: { tab: 'duas' },
      actionLabelAr: 'دعاء القنوت',
    }));
  }

  // أذكار المساء (تبدأ من العصر وتفضل قبل الغروب وتمتد بسعة إلى منتصف الليل)
  const eveningEndMs = activeMiddleOfNightMs;
  if (nowMs >= asrMs && nowMs < eveningEndMs) {
    activeWindows.push(makeSmartWindow({
      id: 'evening_adhkar',
      titleAr: 'أذكار المساء والسكينة',
      subtitleAr: 'حصّن مساءك بصيغة «وإليك المصير»، المعوذات ٣ مرات، و«بسم الله الذي لا يضر...» ٣ مرات',
      timeRangeLabel: `من العصر حتى ${formatTimeAr(new Date(eveningEndMs))}`,
      expiresAtMs: eveningEndMs,
      hadithText: '﴿فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ﴾ • «مَا مِنْ عَبْدٍ يَقُولُ فِي صَبَاحِ كُلِّ يَوْمٍ وَمَسَاءِ كُلِّ لَيْلَةٍ: بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ... ثَلَاثَ مَرَّاتٍ، فَيَضُرُّهُ شَيْءٌ» (حسن صحيح).',
      sourceCitation: 'أبو داود والترمذي وصححه ابن باز والألباني',
      grade: 'sahih',
      disputeNote: 'تنبيه حديثي: ضعّف الشيخ ابن باز رحمه الله حديث تكرار «حسبي الله لا إله إلا هو عليه توكلت...» سبع مرات.',
      accentTone: 'sky',
      whyAndHowAr: 'حصنٌ للمسلم في ختام نهاره وبداية ليله يحفظه من الأذى والضرر ويثبّته على الرضا بالله ورسوله ودينه. ببساطة ووش تسوي اليوم: بعد صلاة العصر وقبل غروب الشمس (ولو نسيتها أو انشغلت عادي تقولها بعد المغرب)، مرّ على أذكار المساء ومعها المعوذات ٣ مرات و«رضيت بالله رباً...» ثم آية الكرسي وآخر آيتين من البقرة أول الليل.',
      timeWindowHintAr: nowMs < maghribMs
        ? `الأفضل قولها قبل غروب الشمس (${formatTimeAr(todayPrayers.maghrib)}) ليُختم النهار بالخير (ابن باز)، ويمتد وقتها بسعة إلى منتصف الليل ${formatTimeAr(new Date(eveningEndMs))} (ابن عثيمين).`
        : `انتهى وقت الفضيلة قبل الغروب، ويمتد وقت أذكار المساء بسعة حتى منتصف الليل (${formatTimeAr(new Date(eveningEndMs))}).`,
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار المساء',
    }));
  }

  // 6. العبادات الأسبوعية والشهرية والموسمية: صيام الإثنين والخميس
  const isMonThuPrepNight =
    !isEidOrTashreeqTomorrow &&
    ((weekday === 0 && nowMs >= maghribMs) || (weekday === 3 && nowMs >= maghribMs));
  const isMonThuPrepPreFajr =
    !isEidOrTashreeqToday &&
    ((weekday === 1 && nowMs < fajrMs) || (weekday === 4 && nowMs < fajrMs));
  const isMonThuFastingDay =
    !isEidOrTashreeqToday &&
    (weekday === 1 || weekday === 4) &&
    nowMs >= fajrMs &&
    nowMs < maghribMs;

  if ((isMonThuPrepNight || isMonThuPrepPreFajr || isMonThuFastingDay) && !isExcuseMode) {
    const isPrepOnly = isMonThuPrepNight || isMonThuPrepPreFajr;
    const targetFajrMs = isMonThuPrepNight ? tomorrowFajrMs : fajrMs;
    const targetDayLabel = (weekday === 0 || weekday === 1) ? 'الإثنين' : 'الخميس';
    activeWindows.push(makeSmartWindow({
      id: 'monday_thursday_fast',
      titleAr: isPrepOnly
        ? `الاستعداد لصيام ${targetDayLabel}: السحور وتبييت النية`
        : `صيام يوم ${targetDayLabel} (تُعرض فيه الأعمال)`,
      subtitleAr: isPrepOnly
        ? `تسحّر قبل طلوع الفجر (${formatTimeAr(new Date(targetFajrMs))}) وانوِ صيام ${targetDayLabel} لله`
        : `من طلوع الفجر إلى غروب الشمس (${formatTimeAr(todayPrayers.maghrib)}) • مع تنبيه النهي عن إفراد الجمعة بالصوم`,
      timeRangeLabel: isPrepOnly
        ? `يبدأ الصيام بالفجر ${formatTimeAr(new Date(targetFajrMs))}`
        : `${formatTimeAr(todayPrayers.fajr)} - ${formatTimeAr(todayPrayers.maghrib)}`,
      expiresAtMs: isPrepOnly ? targetFajrMs : maghribMs,
      hadithText: 'سُئِلَ ﷺ عَنْ صَوْمِ يَوْمِ الِاثْنَيْنِ فَقَالَ: «ذَلِكَ يَوْمٌ وُلِدْتُ فِيهِ، وَبُعِثْتُ فِيهِ، وَأُنْزِلَ عَلَيَّ فِيهِ» (مسلم)، و«تُعرض الأعمال يوم الإثنين والخميس فأحب أن يُعرض عملي وأنا صائم» (الترمذي).',
      sourceCitation: 'صحيح مسلم والترمذي (747 - صحيح) وفتاوى ابن باز',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'رجّح الشيخ ابن باز أن صيام الإثنين والخميس أكثر أجراً وأفضل من الاقتصار على الأيام البيض لأنه يجمع كثرة الصيام وموافقة عرض الأعمال على الله وشكر نعمة بعثة النبي ﷺ. ببساطة ووش تسوي اليوم: حاول تجعل لك عادة أسبوعية تصوم الإثنين والخميس (أو واحد منها لو ما تقدر)، تسحّر قبل الفجر وانوِ الصيام لله عشان تُرفع أعمالك وأنت صايم.',
      timeWindowHintAr: isPrepOnly
        ? `ينتهي وقت السحور ويبدأ الصيام بطلوع الفجر الصادق الساعة ${formatTimeAr(new Date(targetFajrMs))}.`
        : `يستمر صيام اليوم حتى غروب الشمس وأذان المغرب الساعة ${formatTimeAr(todayPrayers.maghrib)}.`,
      actionRoute: '/fasting',
      actionLabelAr: 'متابعة الصيام',
    }));
  }

  // صيام الأيام البيض (13 - 14 - 15 هجري، مع استثناء 13 ذي الحجة لأنه من أيام التشريق)
  const isWhiteDayPrepNight =
    nowMs >= maghribMs &&
    !isEidOrTashreeqTomorrow &&
    ((hijriDay === 12 && hijriMonthIndex !== 11) || hijriDay === 13 || hijriDay === 14);
  const isWhiteDayPrepPreFajr =
    nowMs < fajrMs &&
    !isEidOrTashreeqToday &&
    ((hijriDay === 13 && hijriMonthIndex !== 11) || hijriDay === 14 || hijriDay === 15);
  const isWhiteDayFastingDay =
    nowMs >= fajrMs &&
    nowMs < maghribMs &&
    !isEidOrTashreeqToday &&
    ((hijriDay === 13 && hijriMonthIndex !== 11) || hijriDay === 14 || hijriDay === 15);

  if ((isWhiteDayPrepNight || isWhiteDayPrepPreFajr || isWhiteDayFastingDay) && !isExcuseMode) {
    const isPrepOnly = isWhiteDayPrepNight || isWhiteDayPrepPreFajr;
    const targetFajrMs = isWhiteDayPrepNight ? tomorrowFajrMs : fajrMs;
    const targetHijriDay = isWhiteDayPrepNight ? hijriDay + 1 : hijriDay;
    const monthName = HIJRI_MONTHS_AR[hijriMonthIndex] ?? HIJRI_MONTHS_AR[0];
    const dhulHijjahNote = hijriMonthIndex === 11
      ? ' (تنبيه: ١٣ ذي الحجة من أيام التشريق المحرم صومها، فيُكتفى في ذي الحجة بصوم ١٤ و١٥ و١٦)'
      : '';

    activeWindows.push(makeSmartWindow({
      id: 'white_days_fast',
      titleAr: isPrepOnly
        ? `ليلة الأيام البيض: استعداد لصيام ${targetHijriDay} ${monthName}`
        : `صيام الأيام البيض (اليوم ${hijriDay} من ${monthName})`,
      subtitleAr: isPrepOnly
        ? `تبييت النية والسحور قبل الفجر (${formatTimeAr(new Date(targetFajrMs))})${dhulHijjahNote}`
        : `صيام اليوم من الفجر إلى المغرب (${formatTimeAr(todayPrayers.maghrib)}) لنيل أجر صيام الدهر${dhulHijjahNote}`,
      timeRangeLabel: isPrepOnly
        ? `يبدأ الصيام بالفجر ${formatTimeAr(new Date(targetFajrMs))}`
        : `${formatTimeAr(todayPrayers.fajr)} - ${formatTimeAr(todayPrayers.maghrib)}`,
      expiresAtMs: isPrepOnly ? targetFajrMs : maghribMs,
      hadithText: 'عَنْ أَبِي ذَرٍّ رَضِيَ اللَّهُ عَنْهُ قَالَ: «أَمَرَنَا رَسُولُ اللَّهِ ﷺ أَنْ نَصُومَ مِنَ الشَّهْرِ ثَلَاثَةَ أَيَّامٍ: ثَلَاثَ عَشْرَةَ، وَأَرْبَعَ عَشْرَةَ، وَخَمْسَ عَشْرَةَ».',
      sourceCitation: 'رواه النسائي والترمذي وصححه ابن حبان والألباني',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'سُمّيت بيضاً لأن ليلها أبيض بالقمر ونهارها أبيض بالشمس، وهي وصية نبوية ثابتة لمن أراد أجر صيام الدهر عند المداومة عليها (وتجزئ أي ثلاثة أيام من الشهر لمن شقّت عليه البيض). ببساطة ووش تسوي اليوم: صم ١٣ و١٤ و١٥ من كل شهر هجري (ما عدا ١٣ ذي الحجة)، ولو فاتتك لأي ظرف تقدر تصوم أي ثلاثة أيام ثانية قبل ما يخلص الشهر.',
      timeWindowHintAr: isPrepOnly
        ? `يبدأ الصيام بطلوع الفجر الصادق الساعة ${formatTimeAr(new Date(targetFajrMs))}.`
        : `يستمر صيام اليوم حتى غروب الشمس وأذان المغرب الساعة ${formatTimeAr(todayPrayers.maghrib)}.`,
      actionRoute: '/fasting',
      actionLabelAr: 'الأيام البيض',
    }));
  }

  // الصيام الموسمي: الست من شوال وعاشوراء وعرفة وعشر ذي الحجة
  if (isDhulHijjahTen || isAshuraWindow || isShawwalSixWindow) {
    activeWindows.push(makeSmartWindow({
      id: 'seasonal_fiqh_fast',
      titleAr: isArafahDay
        ? 'يوم عرفة: صيام وتكفير سنتين (لغير الحاج)'
        : isAshuraWindow
          ? 'عاشوراء وتاسوعاء: صيام وتكفير سنة ماضية'
          : isShawwalSixWindow
            ? 'الست من شوال: إكمال أجر صيام الدهر'
            : 'عشر ذي الحجة الفاضلة: صيام وذكر وتكبير',
      subtitleAr: isExcuseMode
        ? 'أحكام الطهارة والذكر في المواسم الفاضلة (دليل اللجنة الدائمة وابن باز وابن عثيمين)'
        : 'أحكام الصيام والنية وقضاء رمضان في المواسم الفاضلة من فتاوى اللجنة الدائمة وابن باز وابن عثيمين',
      timeRangeLabel: specialDayBadges.join(' • ') || 'موسم طاعة وصيام',
      expiresAtMs: nowMs < maghribMs ? maghribMs : undefined,
      hadithText: '«مَنْ صَامَ رَمَضَانَ، ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ؛ كَانَ كَصِيَامِ الدَّهْرِ» • وصيام عرفة «يُكَفِّرُ السَّنَةَ الْمَاضِيَةَ وَالْبَاقِيَةَ» وعاشوراء «يُكَفِّرُ السَّنَةَ الْمَاضِيَةَ».',
      sourceCitation: 'صحيح مسلم وفتاوى اللجنة الدائمة وابن باز',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'في الست من شوال إكمال لأجر صيام الدهر (وقضاء رمضان يجزئ في عاشوراء أو عرفة أو البيض إذا نوى القضاء)، وفي عاشوراء وعرفة تكفير الصغائر باجتناب الكبائر. ببساطة ووش تسوي اليوم: لا تفوتك المواسم الثلاثة: ستة أيام من شوال (متتابعة أو متفرقة)، وعاشوراء في المحرم، ويوم عرفة لغير الحاج.',
      timeWindowHintAr: nowMs < maghribMs
        ? `يمتد وقت صيام اليوم من طلوع الفجر حتى غروب الشمس (${formatTimeAr(todayPrayers.maghrib)}).`
        : 'اغتنم ليلتك بتبييت النية والسحور قبل الفجر إذا نويت صيام الغد في هذا الموسم الفاضل.',
      actionRoute: '/verify',
      actionParams: { cat: 'fiqh_worship' },
      actionLabelAr: 'دليلك الفقهي',
    }));
  }

  if (isNightSleepTime) {
    activeWindows.push(makeSmartWindow({
      id: 'sleep_wird',
      titleAr: 'روتين النوم النبوي: الملك وآية الكرسي والمعوذات',
      subtitleAr: 'الوضوء، آية الكرسي، آخر آيتين من البقرة، النفث بالمعوذات ٣، سورة الملك، والتسبيح ٣٣-٣٣-٣٤',
      timeRangeLabel: 'قبل النوم ليلاً • يمتد حتى الفجر',
      expiresAtMs: nightEndMs,
      hadithText: '«إذا أويت إلى فراشك فاقرأ آية الكرسي...» و«من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه» وسورة الملك المنجية من عذاب القبر.',
      sourceCitation: 'البخاري (2311 و5009) والترمذي (2892 - حسن صحيح)',
      grade: 'sahih',
      disputeNote: 'سورة الملك مرجوة النفع والنجاة مع التحذير من المعاصي؛ ولم يثبت أثر أن من مات عليها فهو شهيد.',
      accentTone: 'violet',
      whyAndHowAr: 'حفظٌ من الشيطان وكفاية من كل سوء ونجاة من عذاب القبر وختامٌ لليوم على طهارة؛ وببساطة: قبل تنام توضّ واقرأ آية الكرسي وآخر آيتين من البقرة وسورة الملك، وانفث بيديك بالمعوذات ٣ مرات وامسح جسمك وسبّح ٣٣ واحمد ٣٣ وكبّر ٣٤.',
      timeWindowHintAr: `ممتد طوال الليل حتى طلوع الفجر الصادق (${formatTimeAr(new Date(nightEndMs))}).`,
      actionRoute: '/quran',
      actionParams: { surah: '67' },
      actionLabelAr: 'سورة الملك',
    }));
  }

  const dailyAsma = ASMA_ALLAH_99[Math.abs(hijriDay + hijriMonthIndex * 30) % ASMA_ALLAH_99.length];
  activeWindows.push(
    makeSmartWindow({
      id: 'daily_wird',
      titleAr: 'وردك اليومي ورحلة القارئ المتقن',
      subtitleAr: 'تابع قراءتك وتجويدك ليزهر قلبك بالسكينة (أحب الدين إليه ما دام)',
      timeRangeLabel: 'ورد اليوم والليلة',
      hadithText: '«اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعاً لأصحابه».',
      sourceCitation: 'صحيح مسلم (804)',
      grade: 'sahih',
      accentTone: 'sage',
      whyAndHowAr: 'أحب الأعمال إلى الله أدومها وإن قل؛ والمداومة على ورد ثابت يومياً تشرح الصدر وتنير القبر. ببساطة ووش تسوي اليوم: خصّص ولو صفحتين أو أربع صفحات يومياً في وقت ثابت ما تتخلى عنه، ولو فاتك عوضه في الليل.',
      timeWindowHintAr: 'متاح طوال اليوم والليلة؛ والأفضل ربطه بدبر إحدى الصلوات كالفجر أو المغرب لتثبيته.',
      actionRoute: '/quran',
      actionLabelAr: 'فتح المصحف',
    }),
    makeSmartWindow({
      id: 'asma_contemplation',
      titleAr: `تدبر اسم الله اليوم: ${dailyAsma.nameDiacritized}`,
      subtitleAr: dailyAsma.simpleMeaning,
      timeRangeLabel: 'بطاقة التدبر اليومي',
      hadithText: `${dailyAsma.evidenceText}\nدعاء مقترح: «${dailyAsma.lifeApplicationDuas.guidance}»`,
      sourceCitation: `${dailyAsma.evidenceRef} — بمرجعية السعدي وابن عثيمين والبدر`,
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'معرفة أسماء الله الحسنى وإحصاؤها وفهمها والدعاء بها أعظم أبواب تعظيم الله ومحبته واليقين به. ببساطة ووش تسوي اليوم: اقرأ معنى اسم اليوم في دقيقة، واستحضره في صلاتك وادعُ الله به في سجودك.',
      timeWindowHintAr: 'تتجدد بطاقة اسم الله اليومي تلقائياً كل يوم هجري على مدار اليوم والليلة.',
      actionRoute: '/duas',
      actionTab: 'asma',
      actionParams: { tab: 'asma', q: dailyAsma.namePlain },
      actionLabelAr: 'تدبر وادعُ',
    })
  );

  let finalProhibited = prohibitedPrayerWindow;
  if (overrides?.isTraveler) {
    activeWindows.push(makeSmartWindow({
      id: 'travel_fiqh',
      titleAr: 'وضع المسافر: أذكار السفر والقصر',
      subtitleAr: 'تُترك السنن الرواتب عدا سنة الفجر والوتر، وتُقصر الرباعية مع إتمامها خلف الإمام المقيم',
      timeRangeLabel: 'رخصة السفر (٨٠ كم فأكثر)',
      hadithText: '«سبحان الذي سخر لنا هذا وما كنا له مقرنين... اللهم إنا نسألك في سفرنا هذا البر والتقوى».',
      sourceCitation: 'صحيح مسلم (1342) وفتاوى الشيخ ابن باز',
      grade: 'sahih',
      accentTone: 'sky',
      whyAndHowAr: 'تخفيف من الله ورحمة بالمسافر في الصلاة، مع بقاء آكد السنن (سنة الفجر القبلية وصلاة الوتر). ببساطة ووش تسوي اليوم: اترك رواتب الظهر والمغرب والعشاء في سفرك، وحافظ على ركعتي الفجر القبلية والوتر وأذكار السفر.',
      timeWindowHintAr: 'تبقى أحكام الرخصة مفعّلة طوال تفعيل وضع السفر وحتى العودة للإقامة.',
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار السفر',
    }));
  }
  if (overrides?.isExcuseMode) {
    finalProhibited = null;
    const hideInExcuse = new Set([
      'adhan_response',
      'between_adhan_iqamah',
      'post_prayer_adhkar',
      'duha_prayer',
      'fajr_sunnah_qabliyah',
      'fajr_right_side_rest',
      'dhuhr_rawatib',
      'asr_before_four',
      'maghrib_ratibah',
      'isha_ratibah',
      'witr_prayer',
      'monday_thursday_fast',
      'white_days_fast',
    ]);
    for (let i = activeWindows.length - 1; i >= 0; i -= 1) {
      if (hideInExcuse.has(activeWindows[i].id)) activeWindows.splice(i, 1);
    }
    activeWindows.push(makeSmartWindow({
      id: 'excuse_adhkar',
      titleAr: 'ورد الطمأنينة والذكر والدعاء',
      subtitleAr: 'المهام متكيفة مع وضع العذر: أذكار الصباح والمساء، التسبيح، الدعاء، وسماع القرآن',
      timeRangeLabel: 'الوضع الخاص الصامت',
      hadithText: '«ألا بذكر الله تطمئن القلوب» — يجوز للحائض الذكر والدعاء وسماع القرآن وقراءته دون مس المصحف.',
      sourceCitation: 'سورة الرعد (28) وفتاوى الشيخ ابن باز',
      grade: 'sahih',
      accentTone: 'gold',
      whyAndHowAr: 'العبادة لا تنقطع في العذر الشرعي؛ بل تتحول إلى ذكر الله والدعاء والاستغفار وسماع القرآن وتدبره. ببساطة ووش تسوين اليوم: حافظي على أذكار الصباح والمساء وذكر جويرية والدعاء في أوقات الإجابة دون صلاة أو صيام.',
      timeWindowHintAr: 'يستمر هذا التكييف تلقائياً طوال فترة تفعيل وضع العذر الشرعي.',
      actionRoute: '/duas',
      actionTab: 'duas',
      actionParams: { tab: 'duas' },
      actionLabelAr: 'مناجاة وذكر',
    }));
  }

  const WIN_ORDER: Record<string, number> = {
    travel_fiqh: 0,
    excuse_adhkar: 0,
    adhan_response: 1,
    between_adhan_iqamah: 2,
    post_prayer_adhkar: 3,
    last_third: 4,
    fajr_sunnah_qabliyah: 5,
    fajr_right_side_rest: 6,
    wakeup_sunnah: 7,
    morning_adhkar: 8,
    juwayriyah_dhikr: 9,
    duha_prayer: 10,
    dhuhr_rawatib: 11,
    asr_before_four: 12,
    friday_last_hour: 13,
    maghrib_ratibah: 14,
    isha_ratibah: 15,
    evening_adhkar: 16,
    witr_prayer: 17,
    kahf_friday: 18,
    monday_thursday_fast: 19,
    white_days_fast: 20,
    seasonal_fiqh_fast: 21,
    sleep_wird: 22,
    daily_wird: 23,
    asma_contemplation: 24,
    tajweed_journey: 25,
  };
  activeWindows.sort((a, b) => (WIN_ORDER[a.id] ?? 99) - (WIN_ORDER[b.id] ?? 99));

  return {
    gregorianDateKey: formatGregorianDateKey(now),
    hijriFormattedAr,
    hijriDay,
    hijriMonthIndex,
    hijriYear,
    isFridayWindow,
    isFridayLastHour,
    isMondayOrThursday,
    isWhiteDay,
    isNightSleepTime,
    specialDayBadges,
    atmospherePhase,
    characterPosture,
    prayerTimes: {
      fajr: todayPrayers.fajr, sunrise: todayPrayers.sunrise,
      dhuhr: todayPrayers.dhuhr, asr: todayPrayers.asr,
      maghrib: todayPrayers.maghrib, isha: todayPrayers.isha,
      middleOfNight: sunnahTimes.middleOfTheNight,
      lastThirdOfNight: sunnahTimes.lastThirdOfTheNight,
    },
    nextPrayerNameAr,
    nextPrayerTime,
    nextPrayerCountdownAr,
    prohibitedPrayerWindow: finalProhibited,
    answerWindow,
    activeWindows,
  };
}