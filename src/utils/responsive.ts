import { useWindowDimensions } from 'react-native';

const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();

  const scale = (size: number): number => (width / BASE_WIDTH) * size;
  const verticalScale = (size: number): number => (height / BASE_HEIGHT) * size;
  const moderateScale = (size: number, factor = 0.5): number =>
    size + (scale(size) - size) * factor;

  return {
    width,
    height,
    scale,
    verticalScale,
    moderateScale,
    isSmallDevice: width < 375,
    isLargeDevice: width >= 430,
  };
};
