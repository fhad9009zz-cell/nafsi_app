import { PROPHETIC_12_STATIONS, WEEKLY_GUIDANCE_BY_DAY, type PropheticStationSpec, type StationId } from '@/components/nafsi/propheticDayData';
import type { DailyPrayerKey } from '@/store/usePrayerStreakStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

export type StationRuntimeStatus = 'active' | 'pending' | 'completed' | 'missed_qada' | 'expired_timed';

export interface EvaluatedStation {
  spec: PropheticStationSpec; status: StationRuntimeStatus; windowLabelAr: string;
  isWithinWindow: boolean; endsAtMs: number | null; startsAtMs: number | null;
}

export interface NextUpcomingInfo { titleAr: string; startsInAr: string; startsAtMs: number; }

export interface PropheticDayEvaluation {
  stations: EvaluatedStation[]; activeStation: EvaluatedStation | null; pendingStations: EvaluatedStation[];
  completedStations: EvaluatedStation[]; missedQadaStations: EvaluatedStation[]; expiredTimedCount: number;
  allDoneToday: boolean; progressPct: number; isRamadan: boolean; ramadanBannerAr: string | null;
  weeklyGuidanceAr: string; activeEndsInAr: string | null; nextUpcoming: NextUpcomingInfo | null;
  betweenAdhanIqamahAr: string | null;
}

export function stationIdToPrayerKey(id: StationId): DailyPrayerKey | null {
  if (id === 'fajr' || id === 'dhuhr' || id === 'asr' || id === 'maghrib' || id === 'isha') return id;
  return null;
}

export function formatDurationCompactAr(ms: number): string {
  const mins = Math.max(1, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60); const m = mins % 60;
  if (h > 0 && m > 0) return `${h} س و ${m} د`;
  if (h > 0) return `${h} ساعة`;
  return `${m} دقيقة`;
}

export function evaluatePropheticStations(params: {
  snapshot: PropheticDaySnapshot; completedStationIds: readonly StationId[];
  prayersLogged: Partial<Record<DailyPrayerKey, boolean>>; wirdDoneToday: boolean;
  rawatibCountToday: number; isExcuseMode: boolean; now?: Date; trackingStartDateKey?: string | null; trackingStartAtMs?: number | null;
}): PropheticDayEvaluation {
  const { snapshot, completedStationIds, prayersLogged, wirdDoneToday, isExcuseMode, now = new Date(), trackingStartDateKey = null, trackingStartAtMs = null } = params;
  const isInstallDay = Boolean(trackingStartDateKey && trackingStartAtMs && snapshot.gregorianDateKey === trackingStartDateKey);
  const nowMs = now.getTime(); const pt = snapshot.prayerTimes;
  const fajrMs = pt.fajr.getTime(); const sunriseMs = pt.sunrise.getTime();
  const dhuhrMs = pt.dhuhr.getTime(); const asrMs = pt.asr.getTime();
  const maghribMs = pt.maghrib.getTime(); const ishaMs = pt.isha.getTime();
  const midNightMs = pt.middleOfNight.getTime(); const lastThirdMs = pt.lastThirdOfNight.getTime();
  const isBeforeFajr = nowMs < fajrMs; const isRamadan = snapshot.hijriMonthIndex === 8;

  const isDoneFn = (id: StationId): boolean => {
    if (completedStationIds.includes(id)) return true;
    const pk = stationIdToPrayerKey(id);
    if (pk && prayersLogged[pk]) return true;
    return id === 'quran_wird' && wirdDoneToday;
  };
  const EXCUSE_EXEMPT = new Set<StationId>(['fajr', 'duha', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr_tahajjud']);
  const win = (id: StationId): { active: boolean; past: boolean; start: number | null; end: number | null; label: string } => {
    switch (id) {
      case 'wakeup': return { active: !isBeforeFajr && nowMs < sunriseMs + 90 * 60_000, past: nowMs >= sunriseMs + 90 * 60_000, start: fajrMs, end: sunriseMs + 90 * 60_000, label: 'من الانتباه حتى الضحى' };
      case 'fajr': return { active: !isBeforeFajr && nowMs < sunriseMs, past: nowMs >= sunriseMs, start: fajrMs, end: sunriseMs, label: 'يخرج وقتها بالشروق' };
      case 'morning_adhkar': return { active: !isBeforeFajr && nowMs < dhuhrMs, past: nowMs >= dhuhrMs, start: fajrMs, end: dhuhrMs, label: 'من الفجر حتى الظهر' };
      case 'quran_wird': return { active: true, past: false, start: fajrMs, end: null, label: 'متجدد يومياً' };
      case 'duha': return { active: nowMs >= sunriseMs + 15 * 60_000 && nowMs < dhuhrMs - 20 * 60_000, past: nowMs >= dhuhrMs - 20 * 60_000, start: sunriseMs + 15 * 60_000, end: dhuhrMs - 20 * 60_000, label: 'من ارتفاع الشمس لقبيل الزوال' };
      case 'dhuhr': return { active: nowMs >= dhuhrMs && nowMs < asrMs, past: nowMs >= asrMs, start: dhuhrMs, end: asrMs, label: 'يخرج وقتها بالعصر' };
      case 'asr': return { active: nowMs >= asrMs && nowMs < maghribMs, past: nowMs >= maghribMs, start: asrMs, end: maghribMs, label: 'يخرج وقتها بالغروب' };
      case 'evening_adhkar': return { active: nowMs >= asrMs && nowMs < ishaMs + 90 * 60_000, past: nowMs >= ishaMs + 90 * 60_000, start: asrMs, end: ishaMs + 90 * 60_000, label: 'من العصر لأول الليل' };
      case 'maghrib': return { active: nowMs >= maghribMs && nowMs < ishaMs, past: nowMs >= ishaMs, start: maghribMs, end: ishaMs, label: 'يخرج وقتها بالعشاء' };
      case 'isha': return { active: nowMs >= ishaMs || isBeforeFajr, past: false, start: ishaMs, end: isBeforeFajr ? fajrMs : midNightMs, label: 'المختار إلى منتصف الليل' };
      case 'witr_tahajjud': return { active: snapshot.isNightSleepTime, past: false, start: isBeforeFajr ? lastThirdMs : ishaMs, end: isBeforeFajr ? fajrMs : fajrMs + 86_400_000, label: 'الثلث الأخير من الليل' };
      case 'sleep': return { active: nowMs >= ishaMs, past: false, start: ishaMs, end: null, label: 'عند أخذ المضجع ليلاً' };
    }
  };

  const stations: EvaluatedStation[] = [];
  for (const spec of PROPHETIC_12_STATIONS) {
    if (isExcuseMode && EXCUSE_EXEMPT.has(spec.id)) continue;
    const w = win(spec.id); const done = isDoneFn(spec.id);
    let status: StationRuntimeStatus = 'pending';
    if (done) status = 'completed'; else if (w.active) status = 'active'; else if (w.past) status = (spec.canMakeUpQada && !(isInstallDay && w.end !== null && w.end <= (trackingStartAtMs ?? 0))) ? 'missed_qada' : 'expired_timed';
    stations.push({ spec, status, windowLabelAr: w.label, isWithinWindow: w.active, startsAtMs: w.start, endsAtMs: w.end });
  }

  const activeCandidates = stations.filter((s) => s.status === 'active');
  const activeStation = (isBeforeFajr ? activeCandidates.find((s) => s.spec.id === 'witr_tahajjud') : null) ?? activeCandidates.find((s) => s.spec.id !== 'quran_wird') ?? activeCandidates[0] ?? null;
  const pendingStations = stations.filter((s) => s.status === 'pending' || (s.status === 'active' && s.spec.id !== activeStation?.spec.id));
  const completedStations = stations.filter((s) => s.status === 'completed');
  const missedQadaStations = stations.filter((s) => s.status === 'missed_qada');
  const expiredTimedCount = stations.filter((s) => s.status === 'expired_timed').length;
  const countable = stations.filter((s) => s.status !== 'expired_timed');
  const progressPct = countable.length > 0 ? Math.round((completedStations.length / countable.length) * 100) : 100;
  const allDoneToday = activeStation === null && missedQadaStations.length === 0;
  const activeEndsInAr = activeStation?.endsAtMs && activeStation.endsAtMs > nowMs ? `باقي ${formatDurationCompactAr(activeStation.endsAtMs - nowMs)} قبل خروج وقتها` : null;

  const upcomingFuture = pendingStations.filter((s) => s.startsAtMs && s.startsAtMs > nowMs).sort((a, b) => (a.startsAtMs ?? 0) - (b.startsAtMs ?? 0))[0];
  const nextUpcoming: NextUpcomingInfo | null = upcomingFuture && upcomingFuture.startsAtMs
    ? { titleAr: upcomingFuture.spec.titleAr, startsAtMs: upcomingFuture.startsAtMs, startsInAr: `يبدأ بعد ${formatDurationCompactAr(upcomingFuture.startsAtMs - nowMs)}` }
    : (snapshot.nextPrayerTime.getTime() > nowMs ? { titleAr: `صلاة ${snapshot.nextPrayerNameAr}`, startsAtMs: snapshot.nextPrayerTime.getTime(), startsInAr: snapshot.nextPrayerCountdownAr } : null);

  let betweenAdhanIqamahAr: string | null = null;
  for (const p of [{ n: 'الفجر', t: fajrMs }, { n: 'الظهر', t: dhuhrMs }, { n: 'العصر', t: asrMs }, { n: 'المغرب', t: maghribMs }, { n: 'العشاء', t: ishaMs }]) {
    const end = p.t + 20 * 60_000;
    if (nowMs >= p.t && nowMs < end) { betweenAdhanIqamahAr = `بين أذان ${p.n} والإقامة — الدعاء لا يُرد (باقي ${formatDurationCompactAr(end - nowMs)})`; break; }
  }
  const ramadanBannerAr = isRamadan ? (snapshot.hijriDay >= 21 ? 'العشر الأواخر من رمضان • الاعتكاف وليلة القدر وقيام الإمام حتى ينصرف' : 'رمضان المبارك • الإمساك 10د قبل الفجر، تعجيل الفطر، التراويح مع الإمام') : null;
  return { stations, activeStation, pendingStations, completedStations, missedQadaStations, expiredTimedCount, allDoneToday, progressPct, isRamadan, ramadanBannerAr, weeklyGuidanceAr: WEEKLY_GUIDANCE_BY_DAY[now.getDay()] ?? WEEKLY_GUIDANCE_BY_DAY[0], activeEndsInAr, nextUpcoming, betweenAdhanIqamahAr };
}
