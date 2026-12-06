export type StageThemeKey =
  | 'unburden'
  | 'living-heart'
  | 'night-guardian'
  | 'sufficiency-shield'
  | 'distress-relief'
  | 'serenity-cloud';

export type ThemePresetId =
  | 'royal-gold'
  | 'turquoise'
  | 'emerald'
  | 'night-violet'
  | 'sky-pure'
  | 'warm-amber';

export interface ThemePresetMeta {
  id: ThemePresetId;
  nameAr: string;
  subtitleAr: string;
  darkPrimary: string;
  darkSecondary: string;
  darkBg: string;
  darkSurface: string;
  darkCard: string;
  darkBorder: string;
  lightPrimary: string;
  lightSecondary: string;
  lightBg: string;
  lightSurface: string;
  lightCard: string;
  lightBorder: string;
}

export const THEME_PRESETS: readonly ThemePresetMeta[] = [
  {
    id: 'royal-gold',
    nameAr: 'الذهبي الملكي',
    subtitleAr: 'وقار ليلي عميق بلمسات ذهبية وسماوية',
    darkPrimary: '#F5C451',
    darkSecondary: '#38BDF8',
    darkBg: '#050914',
    darkSurface: '#0B1325',
    darkCard: '#111C35',
    darkBorder: '#1E2D4F',
    lightPrimary: '#B45309',
    lightSecondary: '#0369A1',
    lightBg: '#F4F7FB',
    lightSurface: '#FFFFFF',
    lightCard: '#EAEFF8',
    lightBorder: '#CBD5E1',
  },
  {
    id: 'turquoise',
    nameAr: 'الفيروزي الهادئ',
    subtitleAr: 'صفاء مائي مريح للعين والأعصاب',
    darkPrimary: '#2DD4BF',
    darkSecondary: '#38BDF8',
    darkBg: '#041214',
    darkSurface: '#081E22',
    darkCard: '#0E2D33',
    darkBorder: '#16454E',
    lightPrimary: '#0F766E',
    lightSecondary: '#0284C7',
    lightBg: '#F0FDFA',
    lightSurface: '#FFFFFF',
    lightCard: '#CCFBF1',
    lightBorder: '#99F6E4',
  },
  {
    id: 'emerald',
    nameAr: 'الأخضر الكلاسيكي',
    subtitleAr: 'طمأنينة خضراء هادئة بلمسة ذهبية',
    darkPrimary: '#34D399',
    darkSecondary: '#FBBF24',
    darkBg: '#04130D',
    darkSurface: '#081F16',
    darkCard: '#0E2E21',
    darkBorder: '#174835',
    lightPrimary: '#15803D',
    lightSecondary: '#B45309',
    lightBg: '#F0FDF4',
    lightSurface: '#FFFFFF',
    lightCard: '#DCFCE7',
    lightBorder: '#BBF7D0',
  },
  {
    id: 'night-violet',
    nameAr: 'الأرجواني الليلي',
    subtitleAr: 'أجواء سكون وتدبر بعمق بنفسجي أنيق',
    darkPrimary: '#A78BFA',
    darkSecondary: '#F472B6',
    darkBg: '#0B0718',
    darkSurface: '#140E2B',
    darkCard: '#1E153F',
    darkBorder: '#312363',
    lightPrimary: '#6D28D9',
    lightSecondary: '#BE185D',
    lightBg: '#F5F3FF',
    lightSurface: '#FFFFFF',
    lightCard: '#EDE9FE',
    lightBorder: '#DDD6FE',
  },
  {
    id: 'sky-pure',
    nameAr: 'السماوي الصافي',
    subtitleAr: 'اتساع أزرق نقي ووضوح عالٍ',
    darkPrimary: '#38BDF8',
    darkSecondary: '#818CF8',
    darkBg: '#050E1E',
    darkSurface: '#0A1933',
    darkCard: '#10254A',
    darkBorder: '#1B3B73',
    lightPrimary: '#0369A1',
    lightSecondary: '#4338CA',
    lightBg: '#F0F9FF',
    lightSurface: '#FFFFFF',
    lightCard: '#E0F2FE',
    lightBorder: '#BAE6FD',
  },
  {
    id: 'warm-amber',
    nameAr: 'العنبر الدافئ',
    subtitleAr: 'دفء شفق مسائي مريح بلا إجهاد',
    darkPrimary: '#FB923C',
    darkSecondary: '#F5C451',
    darkBg: '#140B07',
    darkSurface: '#21130C',
    darkCard: '#301C12',
    darkBorder: '#4A2B1C',
    lightPrimary: '#C2410C',
    lightSecondary: '#B45309',
    lightBg: '#FFF7ED',
    lightSurface: '#FFFFFF',
    lightCard: '#FFEDD5',
    lightBorder: '#FED7AA',
  },
];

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

export interface SectionAccentColors {
  nafsi: string;
  quran: string;
  tasbih: string;
  duas: string;
  tahseen: string;
  sleep: string;
  favorites: string;
  settings: string;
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
  sectionAccents: SectionAccentColors;
  stages: Record<StageThemeKey, StageElementColors>;
}

const BASE_DARK_STAGES: Record<StageThemeKey, StageElementColors> = {
  unburden: {
    auraPrimary: '#F5C451',
    auraSecondary: '#38BDF8',
    ringStroke: '#FB923C',
    weightFill: '#1B2542',
    cardBg: '#0E162B',
    cardBorder: '#F5C451',
    counterBg: '#192442',
    counterText: '#FDE68A',
    buttonBg: '#F5C451',
    buttonText: '#050914',
    exampleBg: '#121B33',
    exampleAccent: '#38BDF8',
  },
  'living-heart': {
    auraPrimary: '#A78BFA',
    auraSecondary: '#38BDF8',
    ringStroke: '#C4B5FD',
    weightFill: '#1E1B3A',
    cardBg: '#11142B',
    cardBorder: '#A78BFA',
    counterBg: '#1D1E42',
    counterText: '#DDD6FE',
    buttonBg: '#A78BFA',
    buttonText: '#050914',
    exampleBg: '#141B38',
    exampleAccent: '#38BDF8',
  },
  'night-guardian': {
    auraPrimary: '#7DD3FC',
    auraSecondary: '#60A5FA',
    ringStroke: '#93C5FD',
    weightFill: '#172554',
    cardBg: '#09152B',
    cardBorder: '#60A5FA',
    counterBg: '#11264A',
    counterText: '#BAE6FD',
    buttonBg: '#7DD3FC',
    buttonText: '#050914',
    exampleBg: '#0D1D3B',
    exampleAccent: '#93C5FD',
  },
  'sufficiency-shield': {
    auraPrimary: '#2DD4BF',
    auraSecondary: '#F5C451',
    ringStroke: '#5EEAD4',
    weightFill: '#133A42',
    cardBg: '#091D29',
    cardBorder: '#2DD4BF',
    counterBg: '#10313D',
    counterText: '#99F6E4',
    buttonBg: '#2DD4BF',
    buttonText: '#050914',
    exampleBg: '#0E2430',
    exampleAccent: '#F5C451',
  },
  'distress-relief': {
    auraPrimary: '#FB923C',
    auraSecondary: '#38BDF8',
    ringStroke: '#FDBA74',
    weightFill: '#2A1F33',
    cardBg: '#151326',
    cardBorder: '#FB923C',
    counterBg: '#251D38',
    counterText: '#FED7AA',
    buttonBg: '#FB923C',
    buttonText: '#050914',
    exampleBg: '#181830',
    exampleAccent: '#38BDF8',
  },
  'serenity-cloud': {
    auraPrimary: '#818CF8',
    auraSecondary: '#F472B6',
    ringStroke: '#A5B4FC',
    weightFill: '#1E1B4B',
    cardBg: '#101430',
    cardBorder: '#818CF8',
    counterBg: '#1C214A',
    counterText: '#E0E7FF',
    buttonBg: '#818CF8',
    buttonText: '#050914',
    exampleBg: '#15193B',
    exampleAccent: '#F472B6',
  },
};

const BASE_LIGHT_STAGES: Record<StageThemeKey, StageElementColors> = {
  unburden: {
    auraPrimary: '#B45309',
    auraSecondary: '#0369A1',
    ringStroke: '#D97706',
    weightFill: '#E2E8F0',
    cardBg: '#FFFBEB',
    cardBorder: '#D97706',
    counterBg: '#FEF3C7',
    counterText: '#92400E',
    buttonBg: '#B45309',
    buttonText: '#FFFFFF',
    exampleBg: '#F0F9FF',
    exampleAccent: '#0369A1',
  },
  'living-heart': {
    auraPrimary: '#6D28D9',
    auraSecondary: '#0369A1',
    ringStroke: '#7C3AED',
    weightFill: '#EDE9FE',
    cardBg: '#F5F3FF',
    cardBorder: '#7C3AED',
    counterBg: '#EDE9FE',
    counterText: '#4C1D95',
    buttonBg: '#6D28D9',
    buttonText: '#FFFFFF',
    exampleBg: '#EFF6FF',
    exampleAccent: '#0369A1',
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
    auraSecondary: '#B45309',
    ringStroke: '#14B8A6',
    weightFill: '#CCFBF1',
    cardBg: '#F0FDFA',
    cardBorder: '#0D9488',
    counterBg: '#CCFBF1',
    counterText: '#115E59',
    buttonBg: '#0F766E',
    buttonText: '#FFFFFF',
    exampleBg: '#FFFBEB',
    exampleAccent: '#B45309',
  },
  'distress-relief': {
    auraPrimary: '#C2410C',
    auraSecondary: '#0369A1',
    ringStroke: '#EA580C',
    weightFill: '#FFEDD5',
    cardBg: '#FFF7ED',
    cardBorder: '#EA580C',
    counterBg: '#FFEDD5',
    counterText: '#9A3412',
    buttonBg: '#C2410C',
    buttonText: '#FFFFFF',
    exampleBg: '#F0F9FF',
    exampleAccent: '#0369A1',
  },
  'serenity-cloud': {
    auraPrimary: '#4338CA',
    auraSecondary: '#BE185D',
    ringStroke: '#6366F1',
    weightFill: '#E0E7FF',
    cardBg: '#EEF2FF',
    cardBorder: '#6366F1',
    counterBg: '#E0E7FF',
    counterText: '#312E81',
    buttonBg: '#4338CA',
    buttonText: '#FFFFFF',
    exampleBg: '#FDF2F8',
    exampleAccent: '#BE185D',
  },
};

export function getPresetMeta(id: ThemePresetId): ThemePresetMeta {
  return THEME_PRESETS.find((item) => item.id === id) || THEME_PRESETS[0];
}

export function buildColorPalette(presetId: ThemePresetId, isDark: boolean): ColorPalette {
  const meta = getPresetMeta(presetId);
  if (isDark) {
    return {
      background: meta.darkBg,
      surface: meta.darkSurface,
      surfaceCard: meta.darkCard,
      border: meta.darkBorder,
      primary: meta.darkPrimary,
      secondary: meta.darkSecondary,
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textMuted: '#64748B',
      accentGold: '#FBBF24',
      accentCalm: '#A78BFA',
      overlay: 'rgba(5, 9, 20, 0.86)',
      sectionAccents: {
        nafsi: meta.darkPrimary,
        quran: meta.darkSecondary,
        tasbih: '#A78BFA',
        duas: '#FB923C',
        tahseen: '#2DD4BF',
        sleep: '#818CF8',
        favorites: '#F472B6',
        settings: '#94A3B8',
      },
      stages: BASE_DARK_STAGES,
    };
  }

  return {
    background: meta.lightBg,
    surface: meta.lightSurface,
    surfaceCard: meta.lightCard,
    border: meta.lightBorder,
    primary: meta.lightPrimary,
    secondary: meta.lightSecondary,
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    accentGold: '#D97706',
    accentCalm: '#6D28D9',
    overlay: 'rgba(15, 23, 42, 0.72)',
    sectionAccents: {
      nafsi: meta.lightPrimary,
      quran: meta.lightSecondary,
      tasbih: '#6D28D9',
      duas: '#C2410C',
      tahseen: '#0F766E',
      sleep: '#3730A3',
      favorites: '#BE185D',
      settings: '#475569',
    },
    stages: BASE_LIGHT_STAGES,
  };
}

export const darkColors: ColorPalette = buildColorPalette('royal-gold', true);
export const lightColors: ColorPalette = buildColorPalette('royal-gold', false);
