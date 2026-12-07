import { useColorScheme } from 'react-native';

export interface NafsiThemePalette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  sage: string;
  sageSoftBg: string;
  gold: string;
  goldSoftBg: string;
  coral: string;
  coralSoftBg: string;
  sky: string;
  violet: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

export const NAFSI_LIGHT_PALETTE: NafsiThemePalette = {
  isDark: false,
  background: '#FBF8F1',
  surface: '#FFFFFF',
  surfaceElevated: '#F4EFE3',
  border: '#E5DEC9',
  textPrimary: '#1C242B',
  textSecondary: '#475569',
  textMuted: '#64748B',
  sage: '#5E8C72',
  sageSoftBg: 'rgba(94, 140, 114, 0.12)',
  gold: '#B8924A',
  goldSoftBg: 'rgba(184, 146, 74, 0.12)',
  coral: '#C26D5B',
  coralSoftBg: 'rgba(194, 109, 91, 0.12)',
  sky: '#4E8098',
  violet: '#7E6B9E',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E8E2D0',
  tabActive: '#5E8C72',
  tabInactive: '#7A8694',
};

export const NAFSI_DARK_PALETTE: NafsiThemePalette = {
  isDark: true,
  background: '#0B0F14',
  surface: '#14171A',
  surfaceElevated: '#1C2127',
  border: '#252B33',
  textPrimary: '#EDE8DD',
  textSecondary: '#B5BDC6',
  textMuted: '#8B95A1',
  sage: '#6EA888',
  sageSoftBg: 'rgba(110, 168, 136, 0.14)',
  gold: '#C8A45D',
  goldSoftBg: 'rgba(200, 164, 93, 0.14)',
  coral: '#D48170',
  coralSoftBg: 'rgba(212, 129, 112, 0.14)',
  sky: '#6BA3BE',
  violet: '#9E8CC2',
  tabBarBg: '#12161B',
  tabBarBorder: '#232931',
  tabActive: '#6EA888',
  tabInactive: '#7E8894',
};

export function useNafsiTheme(): NafsiThemePalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? NAFSI_DARK_PALETTE : NAFSI_LIGHT_PALETTE;
}
