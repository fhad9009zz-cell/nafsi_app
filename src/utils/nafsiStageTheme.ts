import { VisualPeriodKey } from './nafsiTimeEngine';

export interface StageAtmosphere {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonGlow: string;
  distantRidge: string;
  midRidge: string;
  terraceBase: string;
  terraceEdge: string;
  celestialColor: string;
  auraPrimary: string;
  auraSecondary: string;
  ringAccent: string;
  hudGlassBg: string;
  hudGlassBorder: string;
  skinTone: string;
  garmentMain: string;
  garmentShade: string;
  headwearColor: string;
  shumaghAccent: string;
  iqalColor: string;
  shoeColor: string;
  starOpacityBase: number;
  cloudOpacityBase: number;
}

export const STAR_FIELD = [
  { x: 28, y: 28, s: 2.6 },
  { x: 68, y: 58, s: 2.0 },
  { x: 112, y: 24, s: 3.0 },
  { x: 158, y: 42, s: 2.2 },
  { x: 206, y: 26, s: 2.8 },
  { x: 252, y: 48, s: 2.1 },
  { x: 290, y: 32, s: 2.7 },
  { x: 46, y: 98, s: 2.2 },
  { x: 274, y: 96, s: 2.2 },
];

export function getStageAtmosphere(period: VisualPeriodKey, isDark: boolean): StageAtmosphere {
  if (period === 'dawn') {
    return isDark
      ? {
          skyTop: '#071022',
          skyMid: '#182848',
          skyBottom: '#3A2E4B',
          horizonGlow: '#F59E0B',
          distantRidge: '#1A2442',
          midRidge: '#111930',
          terraceBase: '#0A1021',
          terraceEdge: '#2B3657',
          celestialColor: '#FDE68A',
          auraPrimary: '#F5C451',
          auraSecondary: '#38BDF8',
          ringAccent: '#FDE68A',
          hudGlassBg: 'rgba(10, 18, 38, 0.54)',
          hudGlassBorder: 'rgba(253, 230, 138, 0.24)',
          skinTone: '#EAD2BC',
          garmentMain: '#F8FAFC',
          garmentShade: '#CBD5E1',
          headwearColor: '#1E293B',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0.45,
          cloudOpacityBase: 0.2,
        }
      : {
          skyTop: '#DBEAFE',
          skyMid: '#F3E8FF',
          skyBottom: '#FEF3C7',
          horizonGlow: '#FBBF24',
          distantRidge: '#94A3B8',
          midRidge: '#64748B',
          terraceBase: '#CBD5E1',
          terraceEdge: '#94A3B8',
          celestialColor: '#D97706',
          auraPrimary: '#B45309',
          auraSecondary: '#0369A1',
          ringAccent: '#B45309',
          hudGlassBg: 'rgba(255, 255, 255, 0.66)',
          hudGlassBorder: 'rgba(180, 83, 9, 0.22)',
          skinTone: '#E8CBB1',
          garmentMain: '#FFFFFF',
          garmentShade: '#CBD5E1',
          headwearColor: '#334155',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0.1,
          cloudOpacityBase: 0.34,
        };
  }

  if (period === 'day') {
    return isDark
      ? {
          skyTop: '#07142B',
          skyMid: '#10284E',
          skyBottom: '#193C6E',
          horizonGlow: '#38BDF8',
          distantRidge: '#10254A',
          midRidge: '#0A1A36',
          terraceBase: '#071126',
          terraceEdge: '#1E3A5F',
          celestialColor: '#FCD34D',
          auraPrimary: '#38BDF8',
          auraSecondary: '#F5C451',
          ringAccent: '#7DD3FC',
          hudGlassBg: 'rgba(7, 20, 43, 0.52)',
          hudGlassBorder: 'rgba(125, 211, 252, 0.25)',
          skinTone: '#EAD2BC',
          garmentMain: '#F8FAFC',
          garmentShade: '#CBD5E1',
          headwearColor: '#1E3A5F',
          shumaghAccent: '#DC2626',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0.16,
          cloudOpacityBase: 0.24,
        }
      : {
          skyTop: '#BAE6FD',
          skyMid: '#E0F2FE',
          skyBottom: '#F8FAFC',
          horizonGlow: '#FDE68A',
          distantRidge: '#94A3B8',
          midRidge: '#64748B',
          terraceBase: '#E2E8F0',
          terraceEdge: '#94A3B8',
          celestialColor: '#EAB308',
          auraPrimary: '#0369A1',
          auraSecondary: '#0F766E',
          ringAccent: '#0284C7',
          hudGlassBg: 'rgba(255, 255, 255, 0.7)',
          hudGlassBorder: 'rgba(3, 105, 161, 0.22)',
          skinTone: '#E8CBB1',
          garmentMain: '#FFFFFF',
          garmentShade: '#CBD5E1',
          headwearColor: '#1E3A5F',
          shumaghAccent: '#DC2626',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0,
          cloudOpacityBase: 0.42,
        };
  }

  if (period === 'afternoon') {
    return isDark
      ? {
          skyTop: '#0B1226',
          skyMid: '#1E2448',
          skyBottom: '#3E2B47',
          horizonGlow: '#FB923C',
          distantRidge: '#1A1E3D',
          midRidge: '#11152E',
          terraceBase: '#090D1F',
          terraceEdge: '#31365E',
          celestialColor: '#FBBF24',
          auraPrimary: '#FB923C',
          auraSecondary: '#A78BFA',
          ringAccent: '#FDBA74',
          hudGlassBg: 'rgba(11, 18, 38, 0.54)',
          hudGlassBorder: 'rgba(251, 146, 60, 0.26)',
          skinTone: '#EAD2BC',
          garmentMain: '#F8FAFC',
          garmentShade: '#CBD5E1',
          headwearColor: '#312E81',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0.3,
          cloudOpacityBase: 0.22,
        }
      : {
          skyTop: '#E0E7FF',
          skyMid: '#FFEDD5',
          skyBottom: '#FDE68A',
          horizonGlow: '#FB923C',
          distantRidge: '#94A3B8',
          midRidge: '#64748B',
          terraceBase: '#E2E8F0',
          terraceEdge: '#CBD5E1',
          celestialColor: '#EA580C',
          auraPrimary: '#C2410C',
          auraSecondary: '#4338CA',
          ringAccent: '#C2410C',
          hudGlassBg: 'rgba(255, 255, 255, 0.68)',
          hudGlassBorder: 'rgba(194, 65, 12, 0.22)',
          skinTone: '#E8CBB1',
          garmentMain: '#FFFFFF',
          garmentShade: '#CBD5E1',
          headwearColor: '#312E81',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E293B',
          starOpacityBase: 0.08,
          cloudOpacityBase: 0.34,
        };
  }

  if (period === 'sunset') {
    return isDark
      ? {
          skyTop: '#080B1E',
          skyMid: '#21183D',
          skyBottom: '#43204C',
          horizonGlow: '#A78BFA',
          distantRidge: '#181436',
          midRidge: '#100E28',
          terraceBase: '#080A1C',
          terraceEdge: '#2E2554',
          celestialColor: '#FDE68A',
          auraPrimary: '#A78BFA',
          auraSecondary: '#2DD4BF',
          ringAccent: '#DDD6FE',
          hudGlassBg: 'rgba(12, 14, 34, 0.56)',
          hudGlassBorder: 'rgba(196, 181, 253, 0.25)',
          skinTone: '#EAD2BC',
          garmentMain: '#F8FAFC',
          garmentShade: '#CBD5E1',
          headwearColor: '#3B0764',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E1B4B',
          starOpacityBase: 0.68,
          cloudOpacityBase: 0.18,
        }
      : {
          skyTop: '#E0E7FF',
          skyMid: '#FCE7F3',
          skyBottom: '#EDE9FE',
          horizonGlow: '#C084FC',
          distantRidge: '#818CF8',
          midRidge: '#4F46E5',
          terraceBase: '#DDD6FE',
          terraceEdge: '#A78BFA',
          celestialColor: '#7C3AED',
          auraPrimary: '#6D28D9',
          auraSecondary: '#0F766E',
          ringAccent: '#6D28D9',
          hudGlassBg: 'rgba(255, 255, 255, 0.68)',
          hudGlassBorder: 'rgba(109, 40, 217, 0.22)',
          skinTone: '#E8CBB1',
          garmentMain: '#FFFFFF',
          garmentShade: '#CBD5E1',
          headwearColor: '#4C1D95',
          shumaghAccent: '#B91C1C',
          iqalColor: '#0F172A',
          shoeColor: '#1E1B4B',
          starOpacityBase: 0.24,
          cloudOpacityBase: 0.28,
        };
  }

  return isDark
    ? {
        skyTop: '#030714',
        skyMid: '#0A142D',
        skyBottom: '#13244A',
        horizonGlow: '#38BDF8',
        distantRidge: '#0C1836',
        midRidge: '#071026',
        terraceBase: '#040917',
        terraceEdge: '#1E3159',
        celestialColor: '#FDE68A',
        auraPrimary: '#F5C451',
        auraSecondary: '#38BDF8',
        ringAccent: '#7DD3FC',
        hudGlassBg: 'rgba(6, 13, 30, 0.56)',
        hudGlassBorder: 'rgba(125, 211, 252, 0.22)',
        skinTone: '#E6CCB5',
        garmentMain: '#F1F5F9',
        garmentShade: '#CBD5E1',
        headwearColor: '#1E293B',
        shumaghAccent: '#B91C1C',
        iqalColor: '#090D16',
        shoeColor: '#0F172A',
        starOpacityBase: 0.9,
        cloudOpacityBase: 0.12,
      }
    : {
        skyTop: '#0F172A',
        skyMid: '#1E293B',
        skyBottom: '#334155',
        horizonGlow: '#7DD3FC',
        distantRidge: '#1E293B',
        midRidge: '#0F172A',
        terraceBase: '#0B1220',
        terraceEdge: '#334155',
        celestialColor: '#FDE68A',
        auraPrimary: '#F5C451',
        auraSecondary: '#7DD3FC',
        ringAccent: '#BAE6FD',
        hudGlassBg: 'rgba(15, 23, 42, 0.56)',
        hudGlassBorder: 'rgba(186, 230, 253, 0.24)',
        skinTone: '#E6CCB5',
        garmentMain: '#F8FAFC',
        garmentShade: '#CBD5E1',
        headwearColor: '#1E293B',
        shumaghAccent: '#B91C1C',
        iqalColor: '#090D16',
        shoeColor: '#0F172A',
        starOpacityBase: 0.82,
        cloudOpacityBase: 0.14,
      };
}

export function computeQuadraticPoint(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

export function buildCrescentPath(cx: number, cy: number, radius: number): string {
  const topY = cy - radius;
  const bottomY = cy + radius;
  const innerRadius = radius * 1.28;
  return `M ${cx.toFixed(2)} ${topY.toFixed(2)} A ${radius} ${radius} 0 0 0 ${cx.toFixed(2)} ${bottomY.toFixed(2)} A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 0 1 ${cx.toFixed(2)} ${topY.toFixed(2)} Z`;
}
