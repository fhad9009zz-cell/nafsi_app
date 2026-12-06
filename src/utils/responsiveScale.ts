import { Dimensions, PixelRatio } from "react-native";

const BASE_WIDTH = 390;

export function getResponsiveWidth(): number {
  const { width, height } = Dimensions.get("window");
  return Math.min(width || BASE_WIDTH, height || 844);
}

export function scaleSize(size: number, minFactor = 0.9, maxFactor = 1.15): number {
  const ratio = getResponsiveWidth() / BASE_WIDTH;
  const clampedRatio = Math.max(minFactor, Math.min(maxFactor, ratio));
  return Math.round(PixelRatio.roundToNearestPixel(size * clampedRatio));
}

export function scaleFont(size: number, minFactor = 0.92, maxFactor = 1.12): number {
  const ratio = getResponsiveWidth() / BASE_WIDTH;
  const clampedRatio = Math.max(minFactor, Math.min(maxFactor, ratio));
  return Math.round(PixelRatio.roundToNearestPixel(size * clampedRatio));
}
