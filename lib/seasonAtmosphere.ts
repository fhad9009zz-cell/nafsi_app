import type { DayAtmospherePhase } from '@/types/phase2';

export type NafsiSeason = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonParticleKind = 'rain' | 'petals' | 'fireflies';

export interface SeasonAtmosphereInfo {
  season: NafsiSeason;
  seasonLabelAr: string;
  particleKind: SeasonParticleKind;
  tintHex: string;
  tintOpacity: number;
}

export function computeSeasonAtmosphere(latitude: number, date = new Date(), phase?: DayAtmospherePhase): SeasonAtmosphereInfo {
  const m = date.getMonth() + 1;
  const south = latitude < -10;
  let season: NafsiSeason = m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
  if (south) {
    season = season === 'winter' ? 'summer' : season === 'summer' ? 'winter' : season === 'spring' ? 'autumn' : 'spring';
  }
  const isNight = phase === 'night' || phase === 'last_third_night';
  if (season === 'winter') return { season, seasonLabelAr: 'شتاء هادئ', particleKind: 'rain', tintHex: isNight ? '#1E3A5F' : '#6FA3C7', tintOpacity: 0.14 };
  if (season === 'spring') return { season, seasonLabelAr: 'ربيع معتدل', particleKind: 'petals', tintHex: '#5CA886', tintOpacity: 0.1 };
  if (season === 'autumn') return { season, seasonLabelAr: 'خريف لطيف', particleKind: 'petals', tintHex: '#C7894E', tintOpacity: 0.12 };
  return { season, seasonLabelAr: 'صيف صافٍ', particleKind: 'fireflies', tintHex: '#E5B45D', tintOpacity: 0.08 };
}
