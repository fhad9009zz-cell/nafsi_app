import type { DayAtmospherePhase } from '@/types/phase2';

export interface SkiaAtmosphereProps {
  width: number; height: number; phase: DayAtmospherePhase;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number;
}

export function getSkyPalette(phase: DayAtmospherePhase, evolutionLevel: number): { top: string; mid: string; bottom: string; glow: string } {
  if (phase === 'last_third_night' || phase === 'night') {
    return {
      top: '#0D1524',
      mid: evolutionLevel >= 2 ? '#1A2D42' : '#142033',
      bottom: evolutionLevel >= 3 ? '#223C46' : '#1D2936',
      glow: evolutionLevel >= 2 ? '#D4AF37' : '#7CB4CE',
    };
  }
  if (phase === 'fajr_dawn') {
    return { top: '#43587A', mid: '#8EA6BF', bottom: '#F6E4CC', glow: '#F2C185' };
  }
  if (phase === 'morning_duha') {
    return {
      top: evolutionLevel === 0 ? '#A5C1CE' : '#85BACF',
      mid: evolutionLevel === 0 ? '#DCE7E4' : '#CBE5DD',
      bottom: '#FBF8F1',
      glow: '#E6BD6A',
    };
  }
  if (phase === 'midday_asr') {
    return {
      top: evolutionLevel === 0 ? '#B2C5CD' : '#94BFD0',
      mid: evolutionLevel === 0 ? '#E2E8E2' : '#D5E9DF',
      bottom: '#FAF6EC',
      glow: '#D9AE5F',
    };
  }
  return { top: '#5B5074', mid: '#BA857B', bottom: '#F7D8B8', glow: '#F1AF74' };
}
