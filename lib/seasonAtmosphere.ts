import { getUmmAlQuraHijriParts } from '@/lib/propheticTimeEngine';
import type { DayAtmospherePhase } from '@/types/phase2';

export type NafsiSeason = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonParticleKind = 'rain' | 'petals' | 'fireflies';

export interface HijriOccasionTheme {
  id: 'ramadan' | 'ramadan_last10' | 'eid_fitr' | 'dhul_hijjah_10' | 'eid_adha' | 'ashura';
  labelAr: string;
  accentHex: string;
  tintHex: string;
  tintOpacity: number;
}

export interface SeasonAtmosphereInfo {
  season: NafsiSeason;
  seasonLabelAr: string;
  particleKind: SeasonParticleKind;
  tintHex: string;
  tintOpacity: number;
  occasion: HijriOccasionTheme | null;
}

export function getHijriOccasionTheme(date = new Date(), hijriDayOffset = 0): HijriOccasionTheme | null {
  try {
    const h = getUmmAlQuraHijriParts(date, hijriDayOffset);
    const iMonth = h.monthIndex; // 0=محرم .. 8=رمضان, 9=شوال, 11=ذو الحجة
    const iDay = h.day;
    if (iMonth === 8) {
      if (iDay >= 21) {
        return { id: 'ramadan_last10', labelAr: 'العشر الأواخر من رمضان', accentHex: '#D4AF37', tintHex: '#C59B38', tintOpacity: 0.16 };
      }
      return { id: 'ramadan', labelAr: 'رمضان المبارك', accentHex: '#D4AF37', tintHex: '#B8924A', tintOpacity: 0.13 };
    }
    if (iMonth === 9 && iDay <= 3) {
      return { id: 'eid_fitr', labelAr: 'عيد الفطر المبارك', accentHex: '#3A8B68', tintHex: '#5CA886', tintOpacity: 0.14 };
    }
    if (iMonth === 11 && iDay >= 1 && iDay <= 9) {
      return { id: 'dhul_hijjah_10', labelAr: iDay === 9 ? 'يوم عرفة المبارك' : 'عشر ذي الحجة', accentHex: '#C59B38', tintHex: '#C59B38', tintOpacity: 0.14 };
    }
    if (iMonth === 11 && iDay >= 10 && iDay <= 13) {
      return { id: 'eid_adha', labelAr: 'عيد الأضحى وأيام التشريق', accentHex: '#3A8B68', tintHex: '#5CA886', tintOpacity: 0.14 };
    }
    if (iMonth === 0 && (iDay === 9 || iDay === 10)) {
      return { id: 'ashura', labelAr: iDay === 10 ? 'يوم عاشوراء' : 'تاسوعاء', accentHex: '#4E82A6', tintHex: '#6FA3C7', tintOpacity: 0.12 };
    }
    return null;
  } catch {
    return null;
  }
}

export function computeSeasonAtmosphere(latitude: number, date = new Date(), phase?: DayAtmospherePhase, hijriDayOffset = 0): SeasonAtmosphereInfo {
  const occasion = getHijriOccasionTheme(date, hijriDayOffset);
  const m = date.getMonth() + 1;
  const south = latitude < -10;
  let season: NafsiSeason = m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
  if (south) {
    season = season === 'winter' ? 'summer' : season === 'summer' ? 'winter' : season === 'spring' ? 'autumn' : 'spring';
  }
  const isNight = phase === 'night' || phase === 'last_third_night';

  let base: Omit<SeasonAtmosphereInfo, 'occasion'>;
  if (season === 'winter') base = { season, seasonLabelAr: 'شتاء هادئ', particleKind: 'rain', tintHex: isNight ? '#1E3A5F' : '#6FA3C7', tintOpacity: 0.14 };
  else if (season === 'spring') base = { season, seasonLabelAr: 'ربيع معتدل', particleKind: 'petals', tintHex: '#5CA886', tintOpacity: 0.1 };
  else if (season === 'autumn') base = { season, seasonLabelAr: 'خريف لطيف', particleKind: 'petals', tintHex: '#C7894E', tintOpacity: 0.12 };
  else base = { season, seasonLabelAr: 'صيف صافٍ', particleKind: 'fireflies', tintHex: '#E5B45D', tintOpacity: 0.08 };

  if (occasion) {
    return {
      ...base,
      particleKind: occasion.id === 'ramadan' || occasion.id === 'ramadan_last10' ? 'fireflies' : base.particleKind,
      tintHex: occasion.tintHex,
      tintOpacity: occasion.tintOpacity,
      occasion,
    };
  }
  return { ...base, occasion: null };
}
