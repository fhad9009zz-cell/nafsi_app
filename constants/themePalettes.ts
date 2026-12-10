import type { MushafThemeMode } from '@/types/quran';

export type AppThemePresetId = 'ivory_sage' | 'emerald_day' | 'sky_serene' | 'slate_night' | 'emerald_night' | 'amoled_gold' | 'haram_marble' | 'madinah_palms' | 'fajr_charm' | 'sakinah_nights';
export type AppThemeId = 'auto_system' | AppThemePresetId;

export interface NafsiThemePalette {
  id: AppThemePresetId; labelAr: string; descAr: string; isDark: boolean;
  background: string; surface: string; surfaceElevated: string; border: string;
  textPrimary: string; textSecondary: string; textMuted: string;
  sage: string; sageSoftBg: string; onSage: string;
  gold: string; goldSoftBg: string; onGold: string;
  coral: string; coralSoftBg: string; sky: string; violet: string;
  tabBarBg: string; tabBarBorder: string; tabActive: string; tabInactive: string;
  recommendedMushafTheme: MushafThemeMode;
}

export const NAFSI_LIGHT_PALETTE: NafsiThemePalette = {
  id: 'ivory_sage', labelAr: 'عاجي وزيتوني', descAr: 'ورق دافئ وأخضر هادئ مريح للقراءة النهارية', isDark: false,
  background: '#FBF8F1', surface: '#FFFFFF', surfaceElevated: '#F4EFE3', border: '#E4DBC6',
  textPrimary: '#1C242B', textSecondary: '#475569', textMuted: '#64748B',
  sage: '#4B7E62', sageSoftBg: 'rgba(75, 126, 98, 0.12)', onSage: '#FFFFFF',
  gold: '#A98137', goldSoftBg: 'rgba(169, 129, 55, 0.13)', onGold: '#FFFFFF',
  coral: '#C26D5B', coralSoftBg: 'rgba(194, 109, 91, 0.12)', sky: '#447892', violet: '#735F94',
  tabBarBg: '#FFFFFF', tabBarBorder: '#E6DFCC', tabActive: '#4B7E62', tabInactive: '#73808E',
  recommendedMushafTheme: 'ivory_day',
};

export const NAFSI_EMERALD_DAY_PALETTE: NafsiThemePalette = {
  id: 'emerald_day', labelAr: 'روضة نهارية', descAr: 'خضرة زمردية لطيفة بصفاء نهار مريح', isDark: false,
  background: '#F1F7F3', surface: '#FFFFFF', surfaceElevated: '#E3EFE7', border: '#C4DBCD',
  textPrimary: '#132B21', textSecondary: '#3B594C', textMuted: '#5A786A',
  sage: '#2C7355', sageSoftBg: 'rgba(44, 115, 85, 0.12)', onSage: '#FFFFFF',
  gold: '#9B7832', goldSoftBg: 'rgba(155, 120, 50, 0.13)', onGold: '#FFFFFF',
  coral: '#B85E4E', coralSoftBg: 'rgba(184, 94, 78, 0.12)', sky: '#2E748D', violet: '#6C5A91',
  tabBarBg: '#F9FCFA', tabBarBorder: '#CFE3D7', tabActive: '#2C7355', tabInactive: '#627E72',
  recommendedMushafTheme: 'mint_calm',
};

export const NAFSI_SKY_SERENE_PALETTE: NafsiThemePalette = {
  id: 'sky_serene', labelAr: 'صباح سماوي', descAr: 'صفاء سماوي هادئ وتباين قرائي عالٍ', isDark: false,
  background: '#F3F7FC', surface: '#FFFFFF', surfaceElevated: '#E5EEF8', border: '#CAD9EA',
  textPrimary: '#15253B', textSecondary: '#425A75', textMuted: '#647C96',
  sage: '#2F6F8F', sageSoftBg: 'rgba(47, 111, 143, 0.12)', onSage: '#FFFFFF',
  gold: '#A47B34', goldSoftBg: 'rgba(164, 123, 52, 0.13)', onGold: '#FFFFFF',
  coral: '#BF6054', coralSoftBg: 'rgba(191, 96, 84, 0.12)', sky: '#1E5CA8', violet: '#61569C',
  tabBarBg: '#FFFFFF', tabBarBorder: '#D2E0EE', tabActive: '#2F6F8F', tabInactive: '#6B8098',
  recommendedMushafTheme: 'sky_soft',
};

export const NAFSI_DARK_PALETTE: NafsiThemePalette = {
  id: 'slate_night', labelAr: 'ليلي هادئ', descAr: 'داكن متوازن بلون الفحم والعاج والذهب المعتدل', isDark: true,
  background: '#0B0F14', surface: '#14181D', surfaceElevated: '#1C2229', border: '#262D36',
  textPrimary: '#EDE8DD', textSecondary: '#B5BDC6', textMuted: '#8B95A1',
  sage: '#6EA888', sageSoftBg: 'rgba(110, 168, 136, 0.14)', onSage: '#091811',
  gold: '#C8A45D', goldSoftBg: 'rgba(200, 164, 93, 0.14)', onGold: '#1A1305',
  coral: '#D48170', coralSoftBg: 'rgba(212, 129, 112, 0.14)', sky: '#6BA3BE', violet: '#9E8CC2',
  tabBarBg: '#12161B', tabBarBorder: '#232931', tabActive: '#6EA888', tabInactive: '#7E8894',
  recommendedMushafTheme: 'slate_night',
};

export const NAFSI_EMERALD_NIGHT_PALETTE: NafsiThemePalette = {
  id: 'emerald_night', labelAr: 'زمردي ليلي', descAr: 'عمق زمردي ساكن وذهب وقور مريح ليلاً', isDark: true,
  background: '#071410', surface: '#0E201A', surfaceElevated: '#152C24', border: '#214136',
  textPrimary: '#F2EBD9', textSecondary: '#ABC4B9', textMuted: '#7E9F91',
  sage: '#4DC28A', sageSoftBg: 'rgba(77, 194, 138, 0.15)', onSage: '#052014',
  gold: '#D6AC4E', goldSoftBg: 'rgba(214, 172, 78, 0.15)', onGold: '#1A1304',
  coral: '#DE7F6E', coralSoftBg: 'rgba(222, 127, 110, 0.14)', sky: '#5EB4C4', violet: '#A494CC',
  tabBarBg: '#0B1A15', tabBarBorder: '#1C382E', tabActive: '#4DC28A', tabInactive: '#729486',
  recommendedMushafTheme: 'emerald_night',
};

export const NAFSI_AMOLED_GOLD_PALETTE: NafsiThemePalette = {
  id: 'amoled_gold', labelAr: 'AMOLED ذهبي', descAr: 'سواد عميق موفّر للبطارية وتباين فائق لشاشات OLED', isDark: true,
  background: '#030508', surface: '#0B0E14', surfaceElevated: '#131822', border: '#222B3A',
  textPrimary: '#F8FAFC', textSecondary: '#B6C2D1', textMuted: '#8493A7',
  sage: '#5BC892', sageSoftBg: 'rgba(91, 200, 146, 0.15)', onSage: '#041B10',
  gold: '#E5B84B', goldSoftBg: 'rgba(229, 184, 75, 0.15)', onGold: '#181203',
  coral: '#E07D6D', coralSoftBg: 'rgba(224, 125, 109, 0.15)', sky: '#56B4E2', violet: '#AA99D6',
  tabBarBg: '#06080C', tabBarBorder: '#1A2230', tabActive: '#E5B84B', tabInactive: '#7D8A9C',
  recommendedMushafTheme: 'amoled_gold',
};

export const NAFSI_HARAM_MARBLE_PALETTE: NafsiThemePalette = {
  id: 'haram_marble', labelAr: 'رخام الحرم', descAr: 'أبيض لؤلؤي دافئ وذهب عتيق بروحانية الحرم', isDark: false,
  background: '#FCFBF8', surface: '#FFFFFF', surfaceElevated: '#F4F0E6', border: '#E4DAC2',
  textPrimary: '#1D2228', textSecondary: '#4B5563', textMuted: '#6B7280',
  sage: '#446E59', sageSoftBg: 'rgba(68, 110, 89, 0.12)', onSage: '#FFFFFF',
  gold: '#A87D2F', goldSoftBg: 'rgba(168, 125, 47, 0.14)', onGold: '#FFFFFF',
  coral: '#BF6756', coralSoftBg: 'rgba(191, 103, 86, 0.12)', sky: '#43758D', violet: '#6E5B90',
  tabBarBg: '#FFFFFF', tabBarBorder: '#E8E0CC', tabActive: '#A87D2F', tabInactive: '#75808C',
  recommendedMushafTheme: 'madinah_cream',
};

export const NAFSI_MADINAH_PALMS_PALETTE: NafsiThemePalette = {
  id: 'madinah_palms', labelAr: 'نخيل المدينة', descAr: 'أخضر واحي هادئ ولمسات خشبية دافئة', isDark: false,
  background: '#EFF5EF', surface: '#FFFFFF', surfaceElevated: '#E2ECE3', border: '#C6D9C8',
  textPrimary: '#17291E', textSecondary: '#3E5947', textMuted: '#5D7866',
  sage: '#366E4E', sageSoftBg: 'rgba(54, 110, 78, 0.13)', onSage: '#FFFFFF',
  gold: '#8A633C', goldSoftBg: 'rgba(138, 99, 60, 0.14)', onGold: '#FFFFFF',
  coral: '#B86150', coralSoftBg: 'rgba(184, 97, 80, 0.12)', sky: '#347188', violet: '#69598D',
  tabBarBg: '#F9FCF9', tabBarBorder: '#CCE0CE', tabActive: '#366E4E', tabInactive: '#647E6D',
  recommendedMushafTheme: 'mint_calm',
};

export const NAFSI_FAJR_CHARM_PALETTE: NafsiThemePalette = {
  id: 'fajr_charm', labelAr: 'سحر الفجر', descAr: 'نيلي فجري وفضي مريح للقيام والفجر', isDark: true,
  background: '#0D1627', surface: '#142036', surfaceElevated: '#1C2C47', border: '#2A3F61',
  textPrimary: '#F1F5F9', textSecondary: '#B9C7D9', textMuted: '#889BB3',
  sage: '#6FA9C9', sageSoftBg: 'rgba(111, 169, 201, 0.15)', onSage: '#091624',
  gold: '#D0B472', goldSoftBg: 'rgba(208, 180, 114, 0.15)', onGold: '#191408',
  coral: '#D88373', coralSoftBg: 'rgba(216, 131, 115, 0.14)', sky: '#7CB8DC', violet: '#A294CF',
  tabBarBg: '#101B2E', tabBarBorder: '#243654', tabActive: '#6FA9C9', tabInactive: '#7E90A8',
  recommendedMushafTheme: 'slate_night',
};

export const NAFSI_SAKINAH_NIGHTS_PALETTE: NafsiThemePalette = {
  id: 'sakinah_nights', labelAr: 'ليالي السكينة', descAr: 'سواد هادئ وتفاصيل هندسية ذهبية وقورة', isDark: true,
  background: '#06070B', surface: '#10131C', surfaceElevated: '#171B27', border: '#2A3042',
  textPrimary: '#F5EFE2', textSecondary: '#B8B5AC', textMuted: '#88857D',
  sage: '#58B685', sageSoftBg: 'rgba(88, 182, 133, 0.15)', onSage: '#061A10',
  gold: '#CFA54E', goldSoftBg: 'rgba(207, 165, 78, 0.15)', onGold: '#1A1304',
  coral: '#D97C6C', coralSoftBg: 'rgba(217, 124, 108, 0.14)', sky: '#63A8CC', violet: '#A28EC9',
  tabBarBg: '#0B0D14', tabBarBorder: '#222738', tabActive: '#CFA54E', tabInactive: '#7F7E79',
  recommendedMushafTheme: 'amoled_gold',
};

export const NAFSI_THEME_PRESETS: Record<AppThemePresetId, NafsiThemePalette> = {
  ivory_sage: NAFSI_LIGHT_PALETTE, emerald_day: NAFSI_EMERALD_DAY_PALETTE, sky_serene: NAFSI_SKY_SERENE_PALETTE,
  slate_night: NAFSI_DARK_PALETTE, emerald_night: NAFSI_EMERALD_NIGHT_PALETTE, amoled_gold: NAFSI_AMOLED_GOLD_PALETTE,
  haram_marble: NAFSI_HARAM_MARBLE_PALETTE, madinah_palms: NAFSI_MADINAH_PALMS_PALETTE,
  fajr_charm: NAFSI_FAJR_CHARM_PALETTE, sakinah_nights: NAFSI_SAKINAH_NIGHTS_PALETTE,
};

export const APP_THEME_LIST: NafsiThemePalette[] = [
  NAFSI_HARAM_MARBLE_PALETTE, NAFSI_MADINAH_PALMS_PALETTE, NAFSI_FAJR_CHARM_PALETTE, NAFSI_SAKINAH_NIGHTS_PALETTE,
  NAFSI_DARK_PALETTE, NAFSI_EMERALD_NIGHT_PALETTE, NAFSI_AMOLED_GOLD_PALETTE,
  NAFSI_LIGHT_PALETTE, NAFSI_EMERALD_DAY_PALETTE, NAFSI_SKY_SERENE_PALETTE,
];
