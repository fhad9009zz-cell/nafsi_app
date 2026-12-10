import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { OFFLINE_CITIES } from '@/data/cities';
import { rescheduleAdhanNotifications } from '@/lib/adhanNotifications';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useTravelStore } from '@/store/useTravelStore';
import type { CalculationPresetKey, CityPreset } from '@/types/phase2';

async function withShortTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

function distSq(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = lat1 - lat2;
  const dLon = (lon1 - lon2) * Math.cos((lat1 * Math.PI) / 180);
  return dLat * dLat + dLon * dLon;
}

export function findNearestOfflineCity(lat: number, lon: number): CityPreset {
  let best = OFFLINE_CITIES[0];
  let bestD = Infinity;
  for (const c of OFFLINE_CITIES) {
    const d = distSq(lat, lon, c.latitude, c.longitude);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

function inferMethodFromCountry(iso: string | null | undefined, fallback: CalculationPresetKey): CalculationPresetKey {
  const code = (iso ?? '').toUpperCase();
  if (['SA', 'BH', 'OM', 'YE'].includes(code)) return 'UmmAlQura';
  if (code === 'AE') return 'Dubai';
  if (['EG', 'SD', 'LY', 'TN', 'DZ', 'MA', 'SY', 'LB', 'IQ'].includes(code)) return 'Egyptian';
  if (code === 'KW') return 'Kuwait';
  if (code === 'QA') return 'Qatar';
  if (code === 'TR') return 'Turkey';
  if (['MY', 'SG', 'ID', 'BN'].includes(code)) return 'Singapore';
  if (['US', 'CA', 'MX'].includes(code)) return 'NorthAmerica';
  if (['PK', 'IN', 'BD', 'AF'].includes(code)) return 'Karachi';
  if (code === 'IR') return 'Tehran';
  if (code === 'GB') return 'MoonsightingCommittee';
  if (['FR', 'DE', 'NL', 'BE', 'SE', 'NO', 'DK', 'FI', 'ES', 'IT', 'AT', 'CH', 'AU', 'NZ'].includes(code)) return 'MuslimWorldLeague';
  return fallback;
}

export async function detectAndApplyAutoLocationAsync(opts?: { requestIfDenied?: boolean }): Promise<{ ok: boolean; cityId: string; labelAr: string }> {
  const fallbackCityId = useNafsiStore.getState().selectedCityId;
  if (Platform.OS === 'web') return { ok: false, cityId: fallbackCityId, labelAr: 'وضع المتصفح' };
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      if (!opts?.requestIfDenied) return { ok: false, cityId: fallbackCityId, labelAr: '' };
      perm = await Location.requestForegroundPermissionsAsync();
    }
    if (perm.status !== 'granted') return { ok: false, cityId: fallbackCityId, labelAr: '' };

    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 21_600_000 })) ??
      (await withShortTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 4000));
    if (!pos) return { ok: false, cityId: fallbackCityId, labelAr: '' };
    const nearest = findNearestOfflineCity(pos.coords.latitude, pos.coords.longitude);
    let labelAr = nearest.nameAr;
    let method: CalculationPresetKey = nearest.method;

    try {
      const geo = await withShortTimeout(Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }), 3000) ?? [];
      const first = geo[0];
      if (first) {
        labelAr = first.city || first.subregion || first.region || nearest.nameAr;
        method = inferMethodFromCountry(first.isoCountryCode, nearest.method);
      }
    } catch { /* offline reverse geocode fallback */ }

    useNafsiStore.getState().setSelectedCityId(nearest.id);
    useAppPrefsStore.getState().updatePrefs({
      locationMode: 'auto_once',
      calculationMethod: method,
      customCoords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude, labelAr },
    });
    useTravelStore.getState().syncCoordinates(pos.coords.latitude, pos.coords.longitude, labelAr);
    const prefs = useAppPrefsStore.getState();
    if (prefs.adhanEnabled) {
      void rescheduleAdhanNotifications({
        cityId: nearest.id, muezzin: prefs.muezzin,
        adhanEnabled: prefs.adhanEnabled, preReminderEnabled: prefs.preReminderEnabled,
      });
    }
    return { ok: true, cityId: nearest.id, labelAr };
  } catch {
    return { ok: false, cityId: fallbackCityId, labelAr: '' };
  }
}

export async function syncAutoLocationIfPermittedAsync(): Promise<void> {
  if (useAppPrefsStore.getState().locationMode !== 'auto_once') return;
  await detectAndApplyAutoLocationAsync({ requestIfDenied: false });
}
