export const TRAVEL_QASR_THRESHOLD_KM = 80;

export type TravelStayIntent =
  | 'unknown'
  | 'four_days_or_less'
  | 'undetermined_need'
  | 'more_than_four_days';

export interface TravelEvaluation {
  distanceKm: number;
  isTravelDistanceReached: boolean;
  canShortenAndJoin: boolean;
  needsStayIntentChoice: boolean;
  titleAr: string;
  summaryAr: string;
  sunnahRuleAr: string;
  sourceAr: string;
}

export function calcDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const rKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(rKm * c);
}

export function evaluateTravelStatus(
  distanceKm: number,
  stayIntent: TravelStayIntent
): TravelEvaluation {
  const reached = distanceKm >= TRAVEL_QASR_THRESHOLD_KM;
  if (!reached) {
    return {
      distanceKm,
      isTravelDistanceReached: false,
      canShortenAndJoin: false,
      needsStayIntentChoice: false,
      titleAr: 'وضع الإقامة المعتاد',
      summaryAr: `المسافة عن موطنك (${distanceKm} كم) أقل من مسافة القصر (~80 كم).`,
      sunnahRuleAr: 'تُصلّى الصلوات تامة مع السنن الرواتب كاملة.',
      sourceAr: 'فتاوى الشيخ ابن باز (12/263)',
    };
  }

  if (stayIntent === 'more_than_four_days') {
    return {
      distanceKm,
      isTravelDistanceReached: true,
      canShortenAndJoin: false,
      needsStayIntentChoice: false,
      titleAr: 'مسافر ناوٍ إقامة أكثر من 4 أيام',
      summaryAr: `قطعت مسافة سفر (${distanceKm} كم)، لكن بنية إقامة تزيد عن 4 أيام تلزمك الصلاة تامة.`,
      sunnahRuleAr: 'تُتمّ الصلاة أربعاً في محل إقامتك.',
      sourceAr: 'فتاوى الشيخ ابن باز (12/263 و 30/183)',
    };
  }

  const canShorten = stayIntent === 'four_days_or_less' || stayIntent === 'undetermined_need';
  return {
    distanceKm,
    isTravelDistanceReached: true,
    canShortenAndJoin: canShorten,
    needsStayIntentChoice: stayIntent === 'unknown',
    titleAr: canShorten ? 'وضع المسافر الفقهي مفعّل (رخصة القصر)' : 'تجاوزت مسافة 80 كم — حدّد نية الإقامة',
    summaryAr: canShorten
      ? 'يُشرع لك قصر الرباعية ركعتين، وترك الجمع عند الاستقرار أفضل؛ وإن صليت خلف إمام مقيم وجب عليك الإتمام أربعاً.'
      : `ابتعدت عن مدينتك نحو ${distanceKm} كم؛ إن كانت إقامتك 4 أيام فأقل أو لحاجة لا تدري متى تنقضي فتُشرع لك رخص السفر.`,
    sunnahRuleAr: 'تُترك السنن الرواتب في السفر عدا سنة الفجر والوتر، وتُلزم أذكار السفر.',
    sourceAr: 'الموقع الرسمي للشيخ ابن باز — صلاة المسافر',
  };
}
