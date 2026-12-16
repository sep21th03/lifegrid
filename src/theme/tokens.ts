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
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const hairline = 1;

export const touchTarget = {
  min: 44,
  comfortable: 48,
} as const;

export const motion = {
  fast: 160,
  normal: 240,
  slow: 360,
  spring: {
    damping: 22,
    stiffness: 220,
    mass: 0.9,
  },
} as const;

export const categoryColors = {
  childhood: '#FB923C', // Bright Tangerine
  school: '#0EA5E9', // Sky Blue
  university: '#6366F1', // Electric Indigo
  career: '#10B981', // Fresh Emerald
  family: '#F43F5E', // Vibrant Rose
  travel: '#06B6D4', // Bright Cyan
  achievement: '#F59E0B', // Sunny Amber
  custom: '#8B5CF6', // Modern Violet
} as const;

export const milestoneSwatches = [
  '#2563EB', // Cobalt Blue
  '#10B981', // Fresh Emerald
  '#F97316', // Vibrant Coral
  '#0EA5E9', // Sky Blue
  '#8B5CF6', // Modern Violet
  '#F43F5E', // Rose Pink
  '#F59E0B', // Sunny Amber
  '#06B6D4', // Bright Teal
] as const;

export const goalCategoryColors = {
  health: '#10B981',
  finance: '#0EA5E9',
  career: '#2563EB',
  learning: '#6366F1',
  family: '#F43F5E',
  experience: '#F97316',
  growth: '#8B5CF6',
} as const;

export const pixelMoodColors = {
  great: '#4D9B78',
  happy: '#A0C6A1',
  neutral: '#E6C87F',
  tired: '#A5B8D7',
  difficult: '#D4A2A0',
} as const;
