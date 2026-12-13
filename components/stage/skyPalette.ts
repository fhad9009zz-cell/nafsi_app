import type { DayAtmospherePhase } from '@/types/phase2';

export interface SkiaAtmosphereProps {
  width: number; height: number; phase: DayAtmospherePhase;
  evolutionLevel: 0 | 1 | 2 | 3 | 4; auraBoost: number;
}

export function getSkyPalette(phase: DayAtmospherePhase, evolutionLevel: number): { top: string; mid: string; bottom: string; glow: string } {
  if (phase === 'last_third_night' || phase === 'night') {
    return {
      top: '#04080F',
      mid: evolutionLevel >= 2 ? '#0A1924' : '#08131D',
      bottom: evolutionLevel >= 3 ? '#112B2D' : '#0D1E25',
      glow: evolutionLevel >= 2 ? '#DEC074' : '#7EB4CE',
    };
  }
  if (phase === 'fajr_dawn') return { top: '#17233C', mid: '#4E4F73', bottom: '#DFB695', glow: '#F2C58A' };
  if (phase === 'morning_duha') return { top: '#437996', mid: '#97C3C6', bottom: '#F7F1E3', glow: '#E6BD6A' };
  if (phase === 'midday_asr') return { top: '#447999', mid: '#A3C5CF', bottom: '#F2EBE0', glow: '#DFB362' };
  return { top: '#2A1F3D', mid: '#8F535C', bottom: '#E5B289', glow: '#F0AE6C' };
}
