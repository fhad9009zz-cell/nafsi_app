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

function resolveCalculationParams(key: CalculationPresetKey): CalculationParameters {
  switch (key) {
    case 'UmmAlQura': return CalculationMethod.UmmAlQura();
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
      guidanceAr: 'تُمنع النافلة المطلقة حتى ترتفع الشمس قيد رمح؛ ركّز الآن على أذكار الصباح والقرآن والتسبيح، وتُباح ذوات الأسباب.',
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
  if (nowMs >= asrMs && nowMs < maghribMs) {
    return {
      id: 'after_asr',
      titleAr: 'وقت نهي عن النافلة المطلقة (بعد العصر)',
      guidanceAr: 'لا نافلة مطلقة بعد العصر حتى تغرب الشمس؛ اغتنم وقتك بأذكار المساء والتسبيح والقرآن.',
      timeRangeLabel: `${formatTimeAr(new Date(asrMs))} - ${formatTimeAr(new Date(maghribMs))}`,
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
export function computePropheticDaySnapshot(cityId: string, now: Date = new Date(), overrides?: PropheticTimeOverrides): PropheticDaySnapshot {
  const city = getCityPresetById(cityId);
  const c = overrides?.customCoords;
  const coordinates = c ? new Coordinates(c.latitude, c.longitude) : new Coordinates(city.latitude, city.longitude);
  const methodKey = overrides?.calculationMethod && overrides.calculationMethod !== 'auto_city' ? overrides.calculationMethod : city.method;
  const params = resolveCalculationParams(methodKey);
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

  const todayPrayers = new PrayerTimes(coordinates, now, params);
  const tomorrow = new Date(now.getTime() + 86_400_000);
  const tomorrowPrayers = new PrayerTimes(coordinates, tomorrow, params);
  const sunnahTimes = new SunnahTimes(todayPrayers);

  const nowMs = now.getTime();
  const fajrMs = todayPrayers.fajr.getTime();
  const sunriseMs = todayPrayers.sunrise.getTime();
  const dhuhrMs = todayPrayers.dhuhr.getTime();
  const asrMs = todayPrayers.asr.getTime();
  const maghribMs = todayPrayers.maghrib.getTime();
  const ishaMs = todayPrayers.isha.getTime();

  const duhaStartMs = sunriseMs + 15 * 60_000;
  const duhaEndMs = dhuhrMs - 15 * 60_000;

  const yesterday = new Date(now.getTime() - 86_400_000);
  const yesterdayPrayers = new PrayerTimes(coordinates, yesterday, params);
  const isBeforeFajr = nowMs < fajrMs;

  const nightStartMs = isBeforeFajr ? yesterdayPrayers.maghrib.getTime() : maghribMs;
  const nightEndMs = isBeforeFajr ? fajrMs : tomorrowPrayers.fajr.getTime();
  const nightDurationMs = Math.max(1, nightEndMs - nightStartMs);
  const activeLastThirdStartMs = nightStartMs + (nightDurationMs * 2) / 3;
  const isInLastThird = nowMs >= activeLastThirdStartMs && nowMs < nightEndMs;
  const isNightSleepTime = nowMs >= ishaMs || isBeforeFajr;

  const hParts = getUmmAlQuraHijriParts(now, overrides?.hijriDayOffset ?? 0);
  const hijriDay = hParts.day;
  const hijriMonthIndex = hParts.monthIndex;
  const hijriYear = hParts.year;
  const weekday = now.getDay();
  const hijriFormattedAr = formatHijriWithOffset(now, overrides?.hijriDayOffset ?? 0);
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

  const activeWindows: SmartActionWindow[] = [];
  const fardToday = [
    { name: 'الفجر', ms: fajrMs }, { name: 'الظهر', ms: dhuhrMs }, { name: 'العصر', ms: asrMs },
    { name: 'المغرب', ms: maghribMs }, { name: 'العشاء', ms: ishaMs },
  ];
  for (const p of fardToday) {
    if (nowMs >= p.ms && nowMs < p.ms + 10 * 60_000) {
      activeWindows.push({
        id: 'adhan_response', titleAr: `ترديد أذان ${p.name} وسؤال الوسيلة`,
        subtitleAr: 'ردد مثل المؤذن وقل «لا حول ولا قوة إلا بالله» عند الحيعلتين ثم سل الله الوسيلة للنبي ﷺ',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms))} - ${formatTimeAr(new Date(p.ms + 10 * 60_000))}`,
        expiresAtMs: p.ms + 10 * 60_000,
        hadithText: '«إذا سمعتم المؤذن فقولوا مثل ما يقول، ثم صلوا عليّ، ثم سلوا الله لي الوسيلة...»',
        sourceCitation: 'صحيح مسلم (384) وصحيح البخاري (614)', grade: 'sahih', accentTone: 'gold',
        actionRoute: '/duas', actionTab: 'adhkar', actionParams: { tab: 'adhkar' }, actionLabelAr: 'أذكار الأذان',
      });
    }
    if (nowMs >= p.ms && nowMs < p.ms + 15 * 60_000) {
      activeWindows.push({
        id: 'between_adhan_iqamah', titleAr: `الدعاء بين أذان ${p.name} والإقامة`,
        subtitleAr: 'وقت إجابة عظيم لا يُرد فيه الدعاء قبل إقامة الصلاة',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms))} - ${formatTimeAr(new Date(p.ms + 15 * 60_000))}`,
        expiresAtMs: p.ms + 15 * 60_000,
        hadithText: '«الدعاء لا يُرد بين الأذان والإقامة»',
        sourceCitation: 'أبو داود (521) والترمذي وصححه الألباني', grade: 'sahih', accentTone: 'gold',
        actionRoute: '/duas', actionTab: 'duas', actionParams: { tab: 'duas' }, actionLabelAr: 'ادعُ الآن',
      });
    }
    if (nowMs >= p.ms + 5 * 60_000 && nowMs < p.ms + 40 * 60_000) {
      activeWindows.push({
        id: 'post_prayer_adhkar', titleAr: `أذكار دبر صلاة ${p.name} وتدوير التسبيح`,
        subtitleAr: 'استغفر ثلاثاً ثم أذكار السلام وآية الكرسي والمعوذات والتسبيح بالأنامل',
        timeRangeLabel: `${formatTimeAr(new Date(p.ms + 5 * 60_000))} - ${formatTimeAr(new Date(p.ms + 40 * 60_000))}`,
        expiresAtMs: p.ms + 40 * 60_000,
        hadithText: '«من سبح الله في دبر كل صلاة ثلاثاً وثلاثين... غفرت خطاياه وإن كانت مثل زبد البحر».',
        sourceCitation: 'صحيح مسلم (597)', grade: 'sahih', accentTone: 'sage',
        actionRoute: '/tasbih', actionLabelAr: 'التسبيح بالأنامل',
      });
    }
  }
  if (isInLastThird) {
    activeWindows.push({
      id: 'last_third', titleAr: 'الثلث الأخير من الليل: قيام ومناجاة',
      subtitleAr: 'ساعة نزول إلهي ودعاء • من تعارّ (بعد نوم) وقرأ آخر 10 آيات من آل عمران',
      timeRangeLabel: `${formatTimeAr(new Date(activeLastThirdStartMs))} - ${formatTimeAr(new Date(nightEndMs))}`,
      expiresAtMs: nightEndMs,
      hadithText: '«ينزل ربنا تبارك وتعالى كل ليلة إلى السماء الدنيا حين يبقى ثلث الليل الآخر...»',
      sourceCitation: 'صحيح البخاري (1145) وصحيح مسلم (758)', grade: 'sahih', accentTone: 'violet',
      actionRoute: '/duas', actionTab: 'duas', actionParams: { tab: 'duas' }, actionLabelAr: 'دعاء ومناجاة',
    });
  }
  if (nowMs >= fajrMs && nowMs < sunriseMs + 90 * 60_000) {
    activeWindows.push({
      id: 'wakeup_sunnah', titleAr: 'سنن الاستيقاظ: الحمد والسواك والاستنثار',
      subtitleAr: '«الحمد لله الذي أحيانا...» ثم غسل اليدين والاستنثار ثلاثاً في الوضوء',
      timeRangeLabel: `حتى ${formatTimeAr(new Date(sunriseMs + 90 * 60_000))}`,
      expiresAtMs: sunriseMs + 90 * 60_000,
      hadithText: '«إذا استيقظ أحدكم من منامه فتوضأ فليستنثر ثلاث مرات؛ فإن الشيطان يبيت على خياشيمه».',
      sourceCitation: 'متفق عليه: البخاري (3295) ومسلم (238)', grade: 'sahih', accentTone: 'sage',
      actionRoute: '/duas', actionTab: 'adhkar', actionParams: { tab: 'adhkar' }, actionLabelAr: 'سنن الصباح',
    });
  }
  if (nowMs >= fajrMs && nowMs < dhuhrMs) {
    activeWindows.push({
      id: 'morning_adhkar', titleAr: 'أذكار الصباح والتحصين النبوي',
      subtitleAr: 'سيد الاستغفار، المعوذات، وبسم الله الذي لا يضر بصيغة «وإليك النشور»',
      timeRangeLabel: `من الفجر حتى ${formatTimeAr(todayPrayers.dhuhr)}`, expiresAtMs: dhuhrMs,
      hadithText: '«من قالها من النهار موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة».',
      sourceCitation: 'صحيح البخاري (6306)', grade: 'sahih', accentTone: 'sage',
      actionRoute: '/duas', actionTab: 'adhkar', actionParams: { tab: 'adhkar' }, actionLabelAr: 'أذكار الصباح',
    });
  }
  if (nowMs >= duhaStartMs && nowMs <= duhaEndMs) {
    activeWindows.push({
      id: 'duha_prayer', titleAr: 'صلاة الضحى (صلاة الأوابين)',
      subtitleAr: 'ركعتان على الأقل شكر 360 مفصلاً (ولا تُشرك مع السنة الراتبة)',
      timeRangeLabel: `${formatTimeAr(new Date(duhaStartMs))} - ${formatTimeAr(new Date(duhaEndMs))}`, expiresAtMs: duhaEndMs,
      hadithText: '«يصبح على كل سُلامى من أحدكم صدقة... ويجزئ من ذلك ركعتان يركعهما من الضحى».',
      sourceCitation: 'صحيح مسلم (720)', grade: 'sahih', accentTone: 'gold', actionRoute: '/tasbih', actionLabelAr: 'تسبيح وشكر',
    });
  }
  if (isFridayLastHour) {
    activeWindows.push({
      id: 'friday_last_hour', titleAr: 'ساعة الإجابة آخر يوم الجمعة',
      subtitleAr: 'تحرَّ الدعاء بيقين وحضور قلب قبل غروب الشمس',
      timeRangeLabel: `${formatTimeAr(todayPrayers.asr)} - ${formatTimeAr(todayPrayers.maghrib)}`, expiresAtMs: maghribMs,
      hadithText: '«إن في الجمعة لساعةً لا يوافقها عبد مسلم وهو قائم يصلي يسأل الله شيئاً إلا أعطاه إياه».',
      sourceCitation: 'صحيح البخاري (935) وصحيح مسلم (852)', grade: 'sahih', accentTone: 'gold',
      actionRoute: '/duas', actionTab: 'duas', actionParams: { tab: 'duas' }, actionLabelAr: 'دعاء الإجابة',
    });
  }
  if (isFridayWindow) {
    activeWindows.push({
      id: 'kahf_friday', titleAr: weekday === 4 ? 'ليلة الجمعة (مساء الخميس): سورة الكهف والصلاة على النبي ﷺ' : 'نور يوم الجمعة: سورة الكهف والصلاة على النبي ﷺ',
      subtitleAr: 'قراءة سورة الكهف والإكثار من الصلاة الإبراهيمية',
      timeRangeLabel: weekday === 4 ? 'ليلة الجمعة (بعد مغرب الخميس)' : 'يوم الجمعة إلى المغرب', expiresAtMs: weekday === 5 ? maghribMs : undefined,
      hadithText: '«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين».',
      sourceCitation: 'النسائي والحاكم وصححه الألباني وحسنه ابن حجر', grade: 'hasan_disputed',
      disputeNote: 'صححه الحاكم والألباني وحسّنه ابن حجر، وأشار بعض المحققين إلى ترجيح وقفه على أبي سعيد ومثله لا يُقال بالرأي.',
      accentTone: 'gold', actionRoute: '/quran', actionParams: { surah: '18' }, actionLabelAr: 'سورة الكهف',
    });
  }
  if (nowMs >= asrMs && nowMs < ishaMs + 90 * 60_000) {
    activeWindows.push({
      id: 'evening_adhkar', titleAr: 'أذكار المساء والسكينة',
      subtitleAr: 'حصّن مساءك بصيغة «وإليك المصير» وأعوذ بكلمات الله التامات',
      timeRangeLabel: `من العصر حتى ${formatTimeAr(new Date(ishaMs + 90 * 60_000))}`, expiresAtMs: ishaMs + 90 * 60_000,
      hadithText: '«من قال: بسم الله الذي لا يضر مع اسمه شيء... ثلاث مرات لم يضره شيء».',
      sourceCitation: 'أبو داود والترمذي وصححه ابن باز والألباني', grade: 'sahih', accentTone: 'sky',
      actionRoute: '/duas', actionTab: 'adhkar', actionParams: { tab: 'adhkar' }, actionLabelAr: 'أذكار المساء',
    });
  }
  if (isMondayOrThursday || isWhiteDay || isDhulHijjahTen || isAshuraWindow || isPrepMondayOrThursday || isPrepWhiteDay) {
    const isEveningPrepOnly = !(isMondayOrThursday || isWhiteDay || isDhulHijjahTen || isAshuraWindow);
    activeWindows.push({
      id: 'seasonal_fiqh_fast',
      titleAr: isEveningPrepOnly ? 'ليلة صيام مبارك: تبييت النية والسحور' : 'موسم طاعة وصيام: دليلك الفقهي المختصر',
      subtitleAr: isEveningPrepOnly ? 'يستحب السحور وتبييت النية؛ يصح جمع نية التطوع دون القضاء الواجب (ابن باز)' : 'أحكام الصيام والنية والمفطرات والطهارة من فتاوى اللجنة الدائمة وابن باز وابن عثيمين',
      timeRangeLabel: specialDayBadges.join(' • ') || 'يوم فاضل',
      hadithText: '«تُعرض الأعمال يوم الإثنين والخميس فأحب أن يُعرض عملي وأنا صائم».',
      sourceCitation: 'الترمذي (747 - صحيح) وفتاوى اللجنة الدائمة', grade: 'sahih', accentTone: 'sage',
      actionRoute: isEveningPrepOnly ? '/fasting' : '/verify', actionParams: isEveningPrepOnly ? undefined : { cat: 'fiqh_worship' }, actionLabelAr: isEveningPrepOnly ? 'مؤشرات الصيام' : 'دليلك الفقهي',
    });
  }
  if (isNightSleepTime) {
    activeWindows.push({
      id: 'sleep_wird', titleAr: 'روتين النوم النبوي: الملك وآية الكرسي والمعوذات',
      subtitleAr: 'الوضوء، آية الكرسي، آخر آيتين من البقرة، النفث بالمعوذات 3، سورة الملك، والتسبيح 33-33-34',
      timeRangeLabel: 'قبل النوم ليلاً • يمتد حتى الفجر',
      expiresAtMs: nightEndMs,
      hadithText: '«إذا أويت إلى فراشك فاقرأ آية الكرسي...» و«من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه» وسورة الملك المنجية من عذاب القبر.',
      sourceCitation: 'البخاري (2311 و5009) والترمذي (2892 - حسن صحيح)',
      grade: 'sahih',
      disputeNote: 'سورة الملك مرجوة النفع والنجاة مع التحذير من المعاصي؛ ولم يثبت أثر أن من مات عليها فهو شهيد.',
      accentTone: 'violet',
      actionRoute: '/quran', actionParams: { surah: '67' }, actionLabelAr: 'سورة الملك',
    });
  }
  const dailyAsma = ASMA_ALLAH_99[Math.abs(hijriDay + hijriMonthIndex * 30) % ASMA_ALLAH_99.length];
  activeWindows.push(
    {
      id: 'daily_wird', titleAr: 'وردك اليومي ورحلة القارئ المتقن',
      subtitleAr: 'تابع قراءتك وتجويدك ليزهر قلبك بالسكينة (أحب الدين إليه ما دام)',
      timeRangeLabel: 'ورد اليوم والليلة',
      hadithText: '«اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعاً لأصحابه».',
      sourceCitation: 'صحيح مسلم (804)', grade: 'sahih', accentTone: 'sage', actionRoute: '/quran', actionLabelAr: 'فتح المصحف',
    },
    {
      id: 'asma_contemplation', titleAr: `تدبر اسم الله اليوم: ${dailyAsma.nameDiacritized}`,
      subtitleAr: dailyAsma.simpleMeaning,
      timeRangeLabel: 'بطاقة التدبر اليومي',
      hadithText: `${dailyAsma.evidenceText}
دعاء مقترح: «${dailyAsma.lifeApplicationDuas.guidance}»`,
      sourceCitation: `${dailyAsma.evidenceRef} — بمرجعية السعدي وابن عثيمين والبدر`, grade: 'sahih', accentTone: 'gold',
      actionRoute: '/duas', actionTab: 'asma', actionParams: { tab: 'asma', q: dailyAsma.namePlain }, actionLabelAr: 'تدبر وادعُ',
    }
  );


  let finalProhibited = prohibitedPrayerWindow;
  if (overrides?.isTraveler) {
    activeWindows.push({
      id: 'travel_fiqh',
      titleAr: 'وضع المسافر: أذكار السفر والقصر',
      subtitleAr: 'تُترك السنن الرواتب عدا سنة الفجر والوتر، وتُقصر الرباعية مع إتمامها خلف الإمام المقيم',
      timeRangeLabel: 'رخصة السفر (٨٠ كم فأكثر)',
      hadithText: '«سبحان الذي سخر لنا هذا وما كنا له مقرنين... اللهم إنا نسألك في سفرنا هذا البر والتقوى».',
      sourceCitation: 'صحيح مسلم (1342) وفتاوى الشيخ ابن باز',
      grade: 'sahih',
      accentTone: 'sky',
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionParams: { tab: 'adhkar' },
      actionLabelAr: 'أذكار السفر',
    });
  }
  if (overrides?.isExcuseMode) {
    finalProhibited = null;
    const hideInExcuse = new Set(['adhan_response', 'between_adhan_iqamah', 'post_prayer_adhkar', 'duha_prayer']);
    for (let i = activeWindows.length - 1; i >= 0; i -= 1) {
      if (hideInExcuse.has(activeWindows[i].id)) activeWindows.splice(i, 1);
    }
    activeWindows.push({
      id: 'excuse_adhkar',
      titleAr: 'ورد الطمأنينة والذكر والدعاء',
      subtitleAr: 'المهام متكيفة مع وضع العذر: أذكار الصباح والمساء، التسبيح، الدعاء، وسماع القرآن',
      timeRangeLabel: 'الوضع الخاص الصامت',
      hadithText: '«ألا بذكر الله تطمئن القلوب» — يجوز للحائض الذكر والدعاء وسماع القرآن وقراءته دون مس المصحف.',
      sourceCitation: 'سورة الرعد (28) وفتاوى الشيخ ابن باز',
      grade: 'sahih',
      accentTone: 'gold',
      actionRoute: '/duas',
      actionTab: 'duas',
      actionParams: { tab: 'duas' },
      actionLabelAr: 'مناجاة وذكر',
    });
  }

  const WIN_ORDER: Record<string, number> = { travel_fiqh: 0, excuse_adhkar: 0, adhan_response: 1, between_adhan_iqamah: 2, post_prayer_adhkar: 3, last_third: 4, wakeup_sunnah: 5, morning_adhkar: 6, duha_prayer: 7, friday_last_hour: 8, evening_adhkar: 9, kahf_friday: 10, seasonal_fiqh_fast: 11, sleep_wird: 12, daily_wird: 13, asma_contemplation: 14, tajweed_journey: 15 };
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
