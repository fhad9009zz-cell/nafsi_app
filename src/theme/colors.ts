export type StageThemeKey =
  | 'unburden'
  | 'living-heart'
  | 'night-guardian'
  | 'sufficiency-shield'
  | 'distress-relief'
  | 'serenity-cloud';

export interface StageElementColors {
  auraPrimary: string;
  auraSecondary: string;
  ringStroke: string;
  weightFill: string;
  cardBg: string;
  cardBorder: string;
  counterBg: string;
  counterText: string;
  buttonBg: string;
  buttonText: string;
  exampleBg: string;
  exampleAccent: string;
}

export interface ColorPalette {
  background: string;
  surface: string;
  surfaceCard: string;
  border: string;
  primary: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentGold: string;
  accentCalm: string;
  overlay: string;
  stages: Record<StageThemeKey, StageElementColors>;
}

export const darkColors: ColorPalette = {
  background: '#06140E',
  surface: '#0D241B',
  surfaceCard: '#123326',
  border: '#1A3B2E',
  primary: '#D4AF37',
  secondary: '#52B788',
  textPrimary: '#F0FDF4',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accentGold: '#FFD700',
  accentCalm: '#38A3A5',
  overlay: 'rgba(6, 20, 14, 0.85)',
  stages: {
    unburden: {
      auraPrimary: '#E9C46A',
      auraSecondary: '#52B788',
      ringStroke: '#F4A261',
      weightFill: '#243B32',
      cardBg: '#102A20',
      cardBorder: '#D4AF37',
      counterBg: '#1D3D2F',
      counterText: '#FDE68A',
      buttonBg: '#E9C46A',
      buttonText: '#06140E',
      exampleBg: '#0E2922',
      exampleAccent: '#52B788',
    },
    'living-heart': {
      auraPrimary: '#52B788',
      auraSecondary: '#38A3A5',
      ringStroke: '#74C69D',
      weightFill: '#1B4332',
      cardBg: '#0C281F',
      cardBorder: '#52B788',
      counterBg: '#163B2D',
      counterText: '#A7F3D0',
      buttonBg: '#52B788',
      buttonText: '#06140E',
      exampleBg: '#112E28',
      exampleAccent: '#38A3A5',
    },
    'night-guardian': {
      auraPrimary: '#7DD3FC',
      auraSecondary: '#60A5FA',
      ringStroke: '#93C5FD',
      weightFill: '#172554',
      cardBg: '#0B1D33',
      cardBorder: '#60A5FA',
      counterBg: '#132C4A',
      counterText: '#BAE6FD',
      buttonBg: '#7DD3FC',
      buttonText: '#071322',
      exampleBg: '#0E223B',
      exampleAccent: '#93C5FD',
    },
    'sufficiency-shield': {
      auraPrimary: '#4FD1C5',
      auraSecondary: '#D4AF37',
      ringStroke: '#81E6D9',
      weightFill: '#134E4A',
      cardBg: '#0A292A',
      cardBorder: '#4FD1C5',
      counterBg: '#133C3D',
      counterText: '#99F6E4',
      buttonBg: '#4FD1C5',
      buttonText: '#051A1B',
      exampleBg: '#0F2E2B',
      exampleAccent: '#E9C46A',
    },
    'distress-relief': {
      auraPrimary: '#67E8F9',
      auraSecondary: '#38BDF8',
      ringStroke: '#A5F3FC',
      weightFill: '#164E63',
      cardBg: '#092230',
      cardBorder: '#38BDF8',
      counterBg: '#103347',
      counterText: '#CFFAFE',
      buttonBg: '#67E8F9',
      buttonText: '#061822',
      exampleBg: '#0D2938',
      exampleAccent: '#7DD3FC',
    },
    'serenity-cloud': {
      auraPrimary: '#C4B5FD',
      auraSecondary: '#5EEAD4',
      ringStroke: '#DDD6FE',
      weightFill: '#2E1065',
      cardBg: '#161B33',
      cardBorder: '#A78BFA',
      counterBg: '#23284A',
      counterText: '#EDE9FE',
      buttonBg: '#C4B5FD',
      buttonText: '#110D24',
      exampleBg: '#132634',
      exampleAccent: '#5EEAD4',
    },
  },
};

export const lightColors: ColorPalette = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceCard: '#F1F5F9',
  border: '#E2E8F0',
  primary: '#B8860B',
  secondary: '#2D6A4F',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  accentGold: '#D4AF37',
  accentCalm: '#2A9D8F',
  overlay: 'rgba(248, 250, 252, 0.85)',
  stages: {
    unburden: {
      auraPrimary: '#B8860B',
      auraSecondary: '#2D6A4F',
      ringStroke: '#D97706',
      weightFill: '#E2E8F0',
      cardBg: '#FFFDF5',
      cardBorder: '#D4AF37',
      counterBg: '#FEF3C7',
      counterText: '#92400E',
      buttonBg: '#9A6B00',
      buttonText: '#FFFFFF',
      exampleBg: '#F0FDF4',
      exampleAccent: '#2D6A4F',
    },
    'living-heart': {
      auraPrimary: '#2D6A4F',
      auraSecondary: '#2A9D8F',
      ringStroke: '#10B981',
      weightFill: '#DCFCE7',
      cardBg: '#F2FBF6',
      cardBorder: '#2D6A4F',
      counterBg: '#D1FAE5',
      counterText: '#065F46',
      buttonBg: '#1F6E4A',
      buttonText: '#FFFFFF',
      exampleBg: '#ECFEFF',
      exampleAccent: '#0F766E',
    },
    'night-guardian': {
      auraPrimary: '#1D4ED8',
      auraSecondary: '#0284C7',
      ringStroke: '#3B82F6',
      weightFill: '#DBEAFE',
      cardBg: '#F0F7FF',
      cardBorder: '#3B82F6',
      counterBg: '#DBEAFE',
      counterText: '#1E3A8A',
      buttonBg: '#1E40AF',
      buttonText: '#FFFFFF',
      exampleBg: '#EFF6FF',
      exampleAccent: '#0369A1',
    },
    'sufficiency-shield': {
      auraPrimary: '#0F766E',
      auraSecondary: '#B8860B',
      ringStroke: '#14B8A6',
      weightFill: '#CCFBF1',
      cardBg: '#F0FDFA',
      cardBorder: '#0D9488',
      counterBg: '#CCFBF1',
      counterText: '#115E59',
      buttonBg: '#0F766E',
      buttonText: '#FFFFFF',
      exampleBg: '#FEFCE8',
      exampleAccent: '#A16207',
    },
    'distress-relief': {
      auraPrimary: '#0369A1',
      auraSecondary: '#0891B2',
      ringStroke: '#06B6D4',
      weightFill: '#CFFAFE',
      cardBg: '#ECFEFF',
      cardBorder: '#0891B2',
      counterBg: '#CFFAFE',
      counterText: '#155E75',
      buttonBg: '#0369A1',
      buttonText: '#FFFFFF',
      exampleBg: '#F0F9FF',
      exampleAccent: '#0284C7',
    },
    'serenity-cloud': {
      auraPrimary: '#5B4B8A',
      auraSecondary: '#0D9488',
      ringStroke: '#8B5CF6',
      weightFill: '#EDE9FE',
      cardBg: '#F5F3FF',
      cardBorder: '#7C3AED',
      counterBg: '#EDE9FE',
      counterText: '#4C1D95',
      buttonBg: '#5B4B8A',
      buttonText: '#FFFFFF',
      exampleBg: '#F0FDFA',
      exampleAccent: '#0F766E',
    },
  },
};
