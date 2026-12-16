import { useWindowDimensions } from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isCompact: boolean;
  isTablet: boolean;
  contentMaxWidth: number;
  horizontalPadding: number;
}

export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 360;
  const isTablet = width >= 720;

  return {
    width,
    height,
    isCompact,
    isTablet,
    contentMaxWidth: isTablet ? 760 : width,
    horizontalPadding: isTablet ? 32 : isCompact ? 14 : 20,
  };
}
