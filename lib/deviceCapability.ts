import { Dimensions, PixelRatio, Platform } from 'react-native';
import type { GraphicsQuality } from '@/types/settings';

export const MAX_ARABIC_FONT_SCALE = 1.25;

export function getDeviceManufacturerRaw(): string {
  if (Platform.OS === 'web') return 'web';
  if (Platform.OS === 'ios') return 'apple';
  const c = Platform.constants as Record<string, unknown> | undefined;
  const mfg = typeof c?.Manufacturer === 'string' ? c.Manufacturer : '';
  const brand = typeof c?.Brand === 'string' ? c.Brand : '';
  return (mfg || brand || 'android').trim();
}

export function isBudgetOrLegacyAndroidDevice(): boolean {
  if (Platform.OS !== 'android') return false;
  const api = typeof Platform.Version === 'number' ? Platform.Version : parseInt(String(Platform.Version), 10) || 33;
  const { width, height } = Dimensions.get('window');
  const pxRatio = PixelRatio.get();
  const minSide = Math.min(width, height);
  if (api < 30) return true;
  if (minSide < 350 && pxRatio <= 2) return true;
  return false;
}

export function shouldPreferLightSkia(graphicsQuality: GraphicsQuality, reduceMotion: boolean): boolean {
  if (graphicsQuality === 'battery_saver' || reduceMotion) return true;
  if (graphicsQuality === 'balanced' && isBudgetOrLegacyAndroidDevice()) return true;
  return false;
}

export function getRecommendedDefaultGraphicsQuality(): GraphicsQuality {
  return isBudgetOrLegacyAndroidDevice() ? 'battery_saver' : 'balanced';
}
