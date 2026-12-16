import { Platform, ViewStyle } from 'react-native';

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radius = {
  none: 0,
  xs: 10,
  sm: 14,
  md: 20,
  lg: 24,
  xl: 28,
  pill: 999,
} as const;

export const hairline = 1;

export const touchTarget = {
  min: 44,
  comfortable: 48,
} as const;

export type ElevationLevel = 'none' | 'sm' | 'md' | 'lg' | 'hero' | 'floating';

export function getElevation(
  level: ElevationLevel,
  isDark: boolean,
  tintColor?: string,
): ViewStyle {
  if (level === 'none') {
    return {};
  }

  const shadowColor = tintColor ?? (isDark ? '#000000' : '#0F172A');

  const presets: Record<
    Exclude<ElevationLevel, 'none'>,
    {
      y: number;
      blur: number;
      opacityLight: number;
      opacityDark: number;
      androidElev: number;
    }
  > = {
    sm: { y: 4, blur: 10, opacityLight: 0.06, opacityDark: 0.28, androidElev: 3 },
    md: { y: 8, blur: 18, opacityLight: 0.08, opacityDark: 0.36, androidElev: 6 },
    lg: { y: 12, blur: 24, opacityLight: 0.12, opacityDark: 0.44, androidElev: 10 },
    hero: { y: 16, blur: 28, opacityLight: 0.22, opacityDark: 0.52, androidElev: 14 },
    floating: { y: 14, blur: 26, opacityLight: 0.14, opacityDark: 0.48, androidElev: 12 },
  };

  const p = presets[level];

  return Platform.select<ViewStyle>({
    ios: {
      shadowColor,
      shadowOffset: { width: 0, height: p.y },
      shadowOpacity: isDark ? p.opacityDark : p.opacityLight,
      shadowRadius: p.blur,
    },
    android: {
      elevation: p.androidElev,
      shadowColor,
    },
    default: {},
  }) as ViewStyle;
}

export const motion = {
  fast: 150,
  normal: 260,
  slow: 420,
  spring: {
    damping: 18,
    stiffness: 240,
    mass: 0.85,
  },
  pressSpring: {
    damping: 20,
    stiffness: 380,
    mass: 0.6,
  },
} as const;

export const categoryColors = {
  childhood: '#F97316',
  school: '#0284C7',
  university: '#4F46E5',
  career: '#059669',
  family: '#E11D48',
  travel: '#0891B2',
  achievement: '#D97706',
  custom: '#7C3AED',
} as const;

export const milestoneSwatches = [
  '#2563EB',
  '#059669',
  '#EA580C',
  '#0284C7',
  '#7C3AED',
  '#E11D48',
  '#D97706',
  '#0891B2',
] as const;

export const goalCategoryColors = {
  health: '#059669',
  finance: '#0284C7',
  career: '#2563EB',
  learning: '#4F46E5',
  family: '#E11D48',
  experience: '#EA580C',
  growth: '#7C3AED',
} as const;

export const pixelMoodColors = {
  great: '#4D9B78',
  happy: '#A0C6A1',
  neutral: '#E6C87F',
  tired: '#A5B8D7',
  difficult: '#D4A2A0',
} as const;
