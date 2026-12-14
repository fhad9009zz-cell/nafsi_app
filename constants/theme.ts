import { useColorScheme } from 'react-native';
import {
  APP_THEME_LIST, NAFSI_AMOLED_GOLD_PALETTE, NAFSI_DARK_PALETTE, NAFSI_EMERALD_DAY_PALETTE,
  NAFSI_EMERALD_NIGHT_PALETTE, NAFSI_LIGHT_PALETTE, NAFSI_SKY_SERENE_PALETTE,
  NAFSI_THEME_PRESETS, type AppThemeId, type AppThemePresetId, type NafsiThemePalette,
} from '@/constants/themePalettes';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

export {
  APP_THEME_LIST, NAFSI_AMOLED_GOLD_PALETTE, NAFSI_DARK_PALETTE, NAFSI_EMERALD_DAY_PALETTE,
  NAFSI_EMERALD_NIGHT_PALETTE, NAFSI_LIGHT_PALETTE, NAFSI_SKY_SERENE_PALETTE,
  NAFSI_THEME_PRESETS, type AppThemeId, type AppThemePresetId, type NafsiThemePalette,
};

export function resolveNafsiPalette(appThemeId: AppThemeId, systemScheme: 'light' | 'dark' | null | undefined): NafsiThemePalette {
  if (appThemeId === 'auto_system') return systemScheme === 'dark' ? NAFSI_DARK_PALETTE : NAFSI_LIGHT_PALETTE;
  return NAFSI_THEME_PRESETS[appThemeId] ?? NAFSI_LIGHT_PALETTE;
}

export function useNafsiCardShapeClass(): string {
  const shape = useAppPrefsStore((s) => s.cardShapePreset);
  return shape === 'islamic_framed' ? 'rounded-xl border-2' : 'rounded-3xl border';
}

export function useNafsiTheme(): NafsiThemePalette {
  const systemScheme = useColorScheme();
  const appThemeId = useAppPrefsStore((s) => s.appThemeId);
  return resolveNafsiPalette(appThemeId, systemScheme);
}
