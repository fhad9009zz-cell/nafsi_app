import {
  CalculationMethod, Coordinates, Madhab, Prayer, PrayerTimes,
  SunnahTimes, type CalculationParameters,
} from 'adhan';
import moment from 'moment-hijri';
import { getCityPresetById } from '@/data/cities';
import type {
  AnswerWindowInfo, CalculationPresetKey, CharacterPosture,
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

export interface PropheticTimeOverrides {
  customCoords?: { latitude: number; longitude: number; labelAr?: string } | null;
  calculationMethod?: 'auto_city' | CalculationPresetKey;
  asrJuristic?: 'shafi' | 'hanafi';
  manualMinuteOffsets?: { fajr: number; dhuhr: number; asr: number; maghrib: number; isha: number };
}
export function computePropheticDaySnapshot(cityId: string, now: Date = new Date(), overrides?: PropheticTimeOverrides): PropheticDaySnapshot {
  const city = getCityPresetById(cityId);
  const c = overrides?.customCoords;
  const coordinates = c ? new Coordinates(c.latitude, c.longitude) : new Coordinates(city.latitude, city.longitude);
  const methodKey = overrides?.calculationMethod && overrides.calculationMethod !== 'auto_city' ? overrides.calculationMethod : city.method;
  const params = resolveCalculationParams(methodKey);
  params.madhab = overrides?.asrJuristic === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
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

  const hijriMoment = moment(now);
  const hijriDay = hijriMoment.iDate();
  const hijriMonthIndex = hijriMoment.iMonth();
  const hijriYear = hijriMoment.iYear();
  const hijriMonthName = HIJRI_MONTHS_AR[hijriMonthIndex] ?? HIJRI_MONTHS_AR[0];
  const hijriFormattedAr = `${hijriDay} ${hijriMonthName} ${hijriYear} هـ`;

  const weekday = now.getDay();
  const isFridayWindow = (weekday === 4 && nowMs >= maghribMs) || (weekday === 5 && nowMs < maghribMs);
  const isFridayLastHour = weekday === 5 && nowMs >= asrMs && nowMs < maghribMs;
  const isMondayOrThursday = weekday === 1 || weekday === 4;
  const isWhiteDay = hijriDay === 13 || hijriDay === 14 || hijriDay === 15;

  const specialDayBadges: string[] = [];
  if (isFridayWindow) specialDayBadges.push('ليلة ويوم الجمعة');
  if (isFridayLastHour) specialDayBadges.push('ساعة الإجابة');
  if (isMondayOrThursday) specialDayBadges.push(weekday === 1 ? 'الإثنين (سنة الصيام)' : 'الخميس (تُعرض الأعمال)');
  if (isWhiteDay) specialDayBadges.push('الأيام البيض');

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

  if (isInLastThird) {
    activeWindows.push({
      id: 'last_third',
      titleAr: 'الثلث الأخير من الليل: قيام ومناجاة',
      subtitleAr: 'ساعة نزول إلهي ودعاء • من تعارّ (بعد نوم) وقرأ آخر 10 آيات من آل عمران',
      timeRangeLabel: `${formatTimeAr(new Date(activeLastThirdStartMs))} - ${formatTimeAr(new Date(nightEndMs))}`,
      hadithText: '«ينزل ربنا تبارك وتعالى كل ليلة إلى السماء الدنيا حين يبقى ثلث الليل الآخر يقول: من يدعوني فأستجيب له؟ من يسألني فأعطيه؟ من يستغفرني فأغفر له؟»',
      sourceCitation: 'صحيح البخاري (1145) وصحيح مسلم (758)',
      grade: 'sahih',
      accentTone: 'violet',
      actionRoute: '/duas',
      actionTab: 'duas',
      actionLabelAr: 'دعاء ومناجاة',
    });
  }

  if (nowMs >= fajrMs && nowMs < dhuhrMs) {
    activeWindows.push({
      id: 'morning_adhkar',
      titleAr: 'أذكار الصباح والتحصين النبوي',
      subtitleAr: 'سيد الاستغفار، الاستنثار 3، السواك، وصيغة «وإليك النشور» صباحاً',
      timeRangeLabel: 'من الفجر حتى قبيل الزوال',
      hadithText: '«من قالها من النهار موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة» (سيد الاستغفار).',
      sourceCitation: 'صحيح البخاري (6306)',
      grade: 'sahih',
      accentTone: 'sage',
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionLabelAr: 'أذكار الصباح',
    });
  }

  if (nowMs >= duhaStartMs && nowMs <= duhaEndMs) {
    activeWindows.push({
      id: 'duha_prayer',
      titleAr: 'صلاة الضحى (صلاة الأوابين)',
      subtitleAr: 'ركعتان بعد ارتفاع الشمس 15 د (شكر 360 مفصلاً) — ولا تُشرك مع الراتبة',
      timeRangeLabel: `${formatTimeAr(new Date(duhaStartMs))} - ${formatTimeAr(new Date(duhaEndMs))}`,
      hadithText: '«يصبح على كل سُلامى من أحدكم صدقة... ويجزئ من ذلك ركعتان يركعهما من الضحى».',
      sourceCitation: 'صحيح مسلم (720)',
      grade: 'sahih',
      accentTone: 'gold',
      actionRoute: '/tasbih',
      actionLabelAr: 'تسبيح وشكر',
    });
  }

  if (isFridayLastHour) {
    activeWindows.push({
      id: 'friday_last_hour',
      titleAr: 'ساعة الإجابة آخر يوم الجمعة',
      subtitleAr: 'تحرَّ الدعاء بيقين وحضور قلب قبل غروب الشمس',
      timeRangeLabel: `${formatTimeAr(todayPrayers.asr)} - ${formatTimeAr(todayPrayers.maghrib)}`,
      hadithText: '«إن في الجمعة لساعةً لا يوافقها عبد مسلم وهو قائم يصلي يسأل الله شيئاً إلا أعطاه إياه».',
      sourceCitation: 'صحيح البخاري (935) وصحيح مسلم (852)',
      grade: 'sahih',
      accentTone: 'gold',
      actionRoute: '/duas',
      actionTab: 'duas',
      actionLabelAr: 'دعاء الإجابة',
    });
  }

  if (isFridayWindow) {
    activeWindows.push({
      id: 'kahf_friday',
      titleAr: 'نور جمعتك: سورة الكهف والصلاة على النبي ﷺ',
      subtitleAr: 'قراءة سورة الكهف والإكثار من الصلاة الإبراهيمية',
      timeRangeLabel: 'ليلة الجمعة ويومها إلى المغرب',
      hadithText: '«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين».',
      sourceCitation: 'رواه النسائي والبيهقي والحاكم وصححه وحسنه ابن حجر',
      grade: 'hasan_disputed',
      disputeNote: 'صححه الحاكم والألباني وحسّنه ابن حجر، وأشار بعض المحققين إلى ترجيح وقفه على أبي سعيد الخدري رضي الله عنه ومثله لا يُقال بالرأي.',
      accentTone: 'gold',
      actionRoute: '/quran',
      actionLabelAr: 'سورة الكهف',
    });
  }

  if (nowMs >= asrMs && nowMs < ishaMs + 90 * 60_000) {
    activeWindows.push({
      id: 'evening_adhkar',
      titleAr: 'أذكار المساء والسكينة',
      subtitleAr: 'حصّن مساءك بصيغة «وإليك المصير» وباسم الله الذي لا يضر',
      timeRangeLabel: 'من بعد العصر حتى العشاء',
      hadithText: '«من قال: بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم ثلاث مرات لم يضره شيء».',
      sourceCitation: 'أبو داود والترمذي وصححه ابن باز والألباني',
      grade: 'sahih',
      accentTone: 'sky',
      actionRoute: '/duas',
      actionTab: 'adhkar',
      actionLabelAr: 'أذكار المساء',
    });
  }

  if (isNightSleepTime) {
    activeWindows.push({
      id: 'sleep_wird',
      titleAr: 'ورد النوم الليلي: سورة الملك وآخر البقرة',
      subtitleAr: 'الملك (للنوم الليلي فقط)، نفض الفراش 3، المعوذات، 33-33-34، و«ونبيك الذي أرسلت»',
      timeRangeLabel: 'قبل النوم ليلاً',
      hadithText: '«إن سورةً من القرآن ثلاثون آية شفعت لرجل حتى غُفر له وهي: تبارك الذي بيده الملك» + «من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه».',
      sourceCitation: 'الترمذي (2891 - حسن/صحيح) ومتفق عليه لآخر البقرة',
      grade: 'sahih',
      accentTone: 'violet',
      actionRoute: '/quran',
      actionLabelAr: 'سورة الملك',
    });
  }

  activeWindows.push({
    id: 'daily_wird',
    titleAr: 'افتح وردك اليومي من القرآن الكريم',
    subtitleAr: 'قراءة بتدبر وخشوع لتزهر أرض قلبك بالنور (أحب الدين إليه ما دام)',
    timeRangeLabel: 'ورد اليوم والليلة',
    hadithText: '«اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعاً لأصحابه».',
    sourceCitation: 'صحيح مسلم (804)',
    grade: 'sahih',
    accentTone: 'sage',
    actionRoute: '/quran',
    actionLabelAr: 'فتح المصحف',
  });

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
    prohibitedPrayerWindow,
    answerWindow,
    activeWindows,
  };
}
