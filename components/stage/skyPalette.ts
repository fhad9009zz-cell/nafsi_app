import type { DayAtmospherePhase } from '@/types/phase2';

export interface SkiaAtmosphereProps {
  width: number;
  height: number;
  phase: DayAtmospherePhase;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
}

export function getSkyPalette(
  phase: DayAtmospherePhase,
  evolutionLevel: number
): { top: string; mid: string; bottom: string; glow: string } {
  if (phase === 'last_third_night' || phase === 'night') {
    return {
      top: '#070B14',
      mid: evolutionLevel >= 2 ? '#132033' : '#0E1522',
      bottom: evolutionLevel >= 3 ? '#1B313B' : '#161D28',
      glow: evolutionLevel >= 2 ? '#C8A45D' : '#6BA3BE',
    };
  }
  if (phase === 'fajr_dawn') {
    return {
      top: '#182438',
      mid: '#3F4E68',
      bottom: '#D7A479',
      glow: '#F2C185',
    };
  }
  if (phase === 'morning_duha') {
    return {
      top: evolutionLevel === 0 ? '#4A5560' : '#3E728A',
      mid: evolutionLevel === 0 ? '#798187' : '#78ACC0',
      bottom: evolutionLevel === 0 ? '#B7B2A3' : '#F2E5C6',
      glow: '#F7D488',
    };
  }
  if (phase === 'midday_asr') {
    return {
      top: evolutionLevel === 0 ? '#576067' : '#4E8098',
      mid: evolutionLevel === 0 ? '#8E918F' : '#8EB7C4',
      bottom: evolutionLevel === 0 ? '#C9BFA8' : '#F4E8CA',
      glow: '#E6BD74',
    };
  }
  return {
    top: '#24223B',
    mid: '#6E4C5E',
    bottom: '#D98E5F',
    glow: '#F1AF74',
  };
}
