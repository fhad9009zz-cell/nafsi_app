import type { MushafThemeMode } from '@/types/quran';

export type AppThemePresetId =
  | 'ivory_sage'
  | 'emerald_day'
  | 'sky_serene'
  | 'pink_blossom'
  | 'slate_night'
  | 'emerald_night'
  | 'fajr_charm'
  | 'amoled_gold';

export type AppThemeId = 'auto_system' | AppThemePresetId;

export interface NafsiThemePalette {
  id: AppThemePresetId;
  labelAr: string;
  descAr: string;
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
  onSage: string;
  gold: string;
  goldSoftBg: string;
  onGold: string;
  coral: string;
  coralSoftBg: string;
  sky: string;
  violet: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
  recommendedMushafTheme: MushafThemeMode;
}

export const NAFSI_LIGHT_PALETTE: NafsiThemePalette = {
  id: 'ivory_sage',
  labelAr: 'عاجي وزيتوني',
  descAr: 'ورق دافئ وأخضر هادئ مريح للقراءة النهارية',
  isDark: false,
  background: '#FBF8F1',
  surface: '#FFFFFF',
  surfaceElevated: '#F4EFE3',
  border: '#E4DBC6',
  textPrimary: '#1C242B',
  textSecondary: '#475569',
  textMuted: '#526071',
  sage: '#4B7E62',
  sageSoftBg: 'rgba(75, 126, 98, 0.12)',
  onSage: '#FFFFFF',
  gold: '#85611D',
  goldSoftBg: 'rgba(133, 97, 29, 0.12)',
  onGold: '#FFFFFF',
  coral: '#C26D5B',
  coralSoftBg: 'rgba(194, 109, 91, 0.12)',
  sky: '#447892',
  violet: '#735F94',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E6DFCC',
  tabActive: '#4B7E62',
  tabInactive: '#5E6B7A',
  recommendedMushafTheme: 'ivory_day',
};

export const NAFSI_EMERALD_DAY_PALETTE: NafsiThemePalette = {
  id: 'emerald_day',
  labelAr: 'روضة نهارية',
  descAr: 'خضرة زمردية لطيفة بصفاء نهار مريح',
  isDark: false,
  background: '#F1F7F3',
  surface: '#FFFFFF',
  surfaceElevated: '#E3EFE7',
  border: '#C4DBCD',
  textPrimary: '#132B21',
  textSecondary: '#3B594C',
  textMuted: '#496759',
  sage: '#2C7355',
  sageSoftBg: 'rgba(44, 115, 85, 0.12)',
  onSage: '#FFFFFF',
  gold: '#82601D',
  goldSoftBg: 'rgba(130, 96, 29, 0.12)',
  onGold: '#FFFFFF',
  coral: '#B85E4E',
  coralSoftBg: 'rgba(184, 94, 78, 0.12)',
  sky: '#2E748D',
  violet: '#6C5A91',
  tabBarBg: '#F9FCFA',
  tabBarBorder: '#CFE3D7',
  tabActive: '#2C7355',
  tabInactive: '#4F6C60',
  recommendedMushafTheme: 'mint_calm',
};

export const NAFSI_SKY_SERENE_PALETTE: NafsiThemePalette = {
  id: 'sky_serene',
  labelAr: 'صباح سماوي',
  descAr: 'صفاء سماوي هادئ وتباين قرائي عالٍ',
  isDark: false,
  background: '#F3F7FC',
  surface: '#FFFFFF',
  surfaceElevated: '#E5EEF8',
  border: '#CAD9EA',
  textPrimary: '#15253B',
  textSecondary: '#425A75',
  textMuted: '#4D647D',
  sage: '#2F6F8F',
  sageSoftBg: 'rgba(47, 111, 143, 0.12)',
  onSage: '#FFFFFF',
  gold: '#845F1E',
  goldSoftBg: 'rgba(132, 95, 30, 0.12)',
  onGold: '#FFFFFF',
  coral: '#BF6054',
  coralSoftBg: 'rgba(191, 96, 84, 0.12)',
  sky: '#1E5CA8',
  violet: '#61569C',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#D2E0EE',
  tabActive: '#2F6F8F',
  tabInactive: '#536A82',
  recommendedMushafTheme: 'sky_soft',
};

export const NAFSI_PINK_BLOSSOM_PALETTE: NafsiThemePalette = {
  id: 'pink_blossom',
  labelAr: 'وردي ناعم',
  descAr: 'لمسة وردية هادئة ومريحة للعين مع تباين قرائي لطيف',
  isDark: false,
  background: '#FDF6F8',
  surface: '#FFFFFF',
  surfaceElevated: '#F8EAEF',
  border: '#EBD1DA',
  textPrimary: '#2B1921',
  textSecondary: '#5E404C',
  textMuted: '#6D4F5C',
  sage: '#A84A69',
  sageSoftBg: 'rgba(168, 74, 105, 0.12)',
  onSage: '#FFFFFF',
  gold: '#855F20',
  goldSoftBg: 'rgba(133, 95, 32, 0.12)',
  onGold: '#FFFFFF',
  coral: '#C46368',
  coralSoftBg: 'rgba(196, 99, 104, 0.12)',
  sky: '#4D7C96',
  violet: '#875F8E',
  tabBarBg: '#FFFBFD',
  tabBarBorder: '#EED7DF',
  tabActive: '#A84A69',
  tabInactive: '#70525F',
  recommendedMushafTheme: 'pink_blossom',
};

export const NAFSI_DARK_PALETTE: NafsiThemePalette = {
  id: 'slate_night',
  labelAr: 'ليلي هادئ',
  descAr: 'داكن متوازن بلون الفحم والعاج والذهب المعتدل',
  isDark: true,
  background: '#0B0F14',
  surface: '#14181D',
  surfaceElevated: '#1C2229',
  border: '#262D36',
  textPrimary: '#EDE8DD',
  textSecondary: '#B5BDC6',
  textMuted: '#8B95A1',
  sage: '#6EA888',
  sageSoftBg: 'rgba(110, 168, 136, 0.14)',
  onSage: '#091811',
  gold: '#C8A45D',
  goldSoftBg: 'rgba(200, 164, 93, 0.14)',
  onGold: '#1A1305',
  coral: '#D48170',
  coralSoftBg: 'rgba(212, 129, 112, 0.14)',
  sky: '#6BA3BE',
  violet: '#9E8CC2',
  tabBarBg: '#12161B',
  tabBarBorder: '#232931',
  tabActive: '#6EA888',
  tabInactive: '#7E8894',
  recommendedMushafTheme: 'slate_night',
};

export const NAFSI_EMERALD_NIGHT_PALETTE: NafsiThemePalette = {
  id: 'emerald_night',
  labelAr: 'زمردي ليلي',
  descAr: 'عمق زمردي ساكن وذهب وقور مريح ليلاً',
  isDark: true,
  background: '#071410',
  surface: '#0E201A',
  surfaceElevated: '#152C24',
  border: '#214136',
  textPrimary: '#F2EBD9',
  textSecondary: '#ABC4B9',
  textMuted: '#82A496',
  sage: '#4DC28A',
  sageSoftBg: 'rgba(77, 194, 138, 0.15)',
  onSage: '#052014',
  gold: '#D6AC4E',
  goldSoftBg: 'rgba(214, 172, 78, 0.15)',
  onGold: '#1A1304',
  coral: '#DE7F6E',
  coralSoftBg: 'rgba(222, 127, 110, 0.14)',
  sky: '#5EB4C4',
  violet: '#A494CC',
  tabBarBg: '#0B1A15',
  tabBarBorder: '#1C382E',
  tabActive: '#4DC28A',
  tabInactive: '#7E9F91',
  recommendedMushafTheme: 'emerald_night',
};

export const NAFSI_FAJR_CHARM_PALETTE: NafsiThemePalette = {
  id: 'fajr_charm',
  labelAr: 'سحر الفجر',
  descAr: 'نيلي فجري وفضي مريح للقيام والفجر',
  isDark: true,
  background: '#0D1627',
  surface: '#142036',
  surfaceElevated: '#1C2C47',
  border: '#2A3F61',
  textPrimary: '#F1F5F9',
  textSecondary: '#B9C7D9',
  textMuted: '#8EA1BA',
  sage: '#6FA9C9',
  sageSoftBg: 'rgba(111, 169, 201, 0.15)',
  onSage: '#091624',
  gold: '#D0B472',
  goldSoftBg: 'rgba(208, 180, 114, 0.15)',
  onGold: '#191408',
  coral: '#D88373',
  coralSoftBg: 'rgba(216, 131, 115, 0.14)',
  sky: '#7CB8DC',
  violet: '#A294CF',
  tabBarBg: '#101B2E',
  tabBarBorder: '#243654',
  tabActive: '#6FA9C9',
  tabInactive: '#889BB3',
  recommendedMushafTheme: 'slate_night',
};

export const NAFSI_AMOLED_GOLD_PALETTE: NafsiThemePalette = {
  id: 'amoled_gold',
  labelAr: 'AMOLED ذهبي',
  descAr: 'سواد عميق موفّر للبطارية وتباين فائق لشاشات OLED',
  isDark: true,
  background: '#030508',
  surface: '#0B0E14',
  surfaceElevated: '#131822',
  border: '#222B3A',
  textPrimary: '#F8FAFC',
  textSecondary: '#B6C2D1',
  textMuted: '#8B9AAF',
  sage: '#5BC892',
  sageSoftBg: 'rgba(91, 200, 146, 0.15)',
  onSage: '#041B10',
  gold: '#E5B84B',
  goldSoftBg: 'rgba(229, 184, 75, 0.15)',
  onGold: '#181203',
  coral: '#E07D6D',
  coralSoftBg: 'rgba(224, 125, 109, 0.15)',
  sky: '#56B4E2',
  violet: '#AA99D6',
  tabBarBg: '#06080C',
  tabBarBorder: '#1A2230',
  tabActive: '#E5B84B',
  tabInactive: '#8493A7',
  recommendedMushafTheme: 'amoled_gold',
};

export const NAFSI_THEME_PRESETS: Record<AppThemePresetId, NafsiThemePalette> = {
  ivory_sage: NAFSI_LIGHT_PALETTE,
  emerald_day: NAFSI_EMERALD_DAY_PALETTE,
  sky_serene: NAFSI_SKY_SERENE_PALETTE,
  pink_blossom: NAFSI_PINK_BLOSSOM_PALETTE,
  slate_night: NAFSI_DARK_PALETTE,
  emerald_night: NAFSI_EMERALD_NIGHT_PALETTE,
  fajr_charm: NAFSI_FAJR_CHARM_PALETTE,
  amoled_gold: NAFSI_AMOLED_GOLD_PALETTE,
};

export const APP_THEME_LIST: NafsiThemePalette[] = [
  NAFSI_LIGHT_PALETTE,
  NAFSI_EMERALD_DAY_PALETTE,
  NAFSI_SKY_SERENE_PALETTE,
  NAFSI_PINK_BLOSSOM_PALETTE,
  NAFSI_DARK_PALETTE,
  NAFSI_EMERALD_NIGHT_PALETTE,
  NAFSI_FAJR_CHARM_PALETTE,
  NAFSI_AMOLED_GOLD_PALETTE,
];