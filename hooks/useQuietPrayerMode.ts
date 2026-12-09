import type { PropheticDaySnapshot } from '@/types/phase2';

export function isInQuietPrayerWindow(snap: PropheticDaySnapshot, quietEnabled: boolean, nowMs = Date.now()): boolean {
  if (!quietEnabled) return false;
  const fards = [snap.prayerTimes.fajr, snap.prayerTimes.dhuhr, snap.prayerTimes.asr, snap.prayerTimes.maghrib, snap.prayerTimes.isha];
  return fards.some((d) => nowMs >= d.getTime() && nowMs < d.getTime() + 20 * 60_000);
}
