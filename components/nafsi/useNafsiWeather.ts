import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export interface NafsiWeatherSnapshot {
  isRaining: boolean;
  temperatureC: number | null;
  weatherCode: number | null;
  labelAr: string;
  isLive: boolean;
}

const CACHE_KEY = 'nafsi_weather_cache_v1';
const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);

function describeWmoAr(code: number): { labelAr: string; isRaining: boolean } {
  if (RAIN_CODES.has(code)) return { labelAr: 'ينزل المطر الآن • اللهم صيباً نافعاً', isRaining: true };
  if (code === 45 || code === 48) return { labelAr: 'أجواء ضبابية هادئة', isRaining: false };
  if (code >= 1 && code <= 3) return { labelAr: 'سماء غائمة جزئياً', isRaining: false };
  return { labelAr: 'أجواء صافية ومعتدلة', isRaining: false };
}

export function useNafsiWeather(latitude: number, longitude: number): NafsiWeatherSnapshot {
  const [weather, setWeather] = useState<NafsiWeatherSnapshot>({
    isRaining: false, temperatureC: null, weatherCode: null, labelAr: 'طقس محلي هادئ', isLive: false,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { ts: number; lat: number; lon: number; snap: NafsiWeatherSnapshot };
          if (Date.now() - parsed.ts < 1_800_000 && Math.abs(parsed.lat - latitude) < 0.3 && Math.abs(parsed.lon - longitude) < 0.3) {
            if (active) setWeather(parsed.snap);
            return;
          }
        }
      } catch {}
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(3)}&current=weather_code,temperature_2m&timezone=auto`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = (await res.json()) as { current?: { weather_code?: number; temperature_2m?: number } };
        const code = typeof json.current?.weather_code === 'number' ? json.current.weather_code : 0;
        const temp = typeof json.current?.temperature_2m === 'number' ? Math.round(json.current.temperature_2m) : null;
        const desc = describeWmoAr(code);
        const snap: NafsiWeatherSnapshot = { isRaining: desc.isRaining, temperatureC: temp, weatherCode: code, labelAr: desc.labelAr, isLive: true };
        if (active) setWeather(snap);
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), lat: latitude, lon: longitude, snap })).catch(() => {});
      } catch {
        // بقاء الوضع الأوفلاين الهادئ دون أخطاء
      } finally { clearTimeout(timer); }
    };
    void load();
    return () => { active = false; };
  }, [latitude, longitude]);

  return weather;
}
