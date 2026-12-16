import { SeasonalThemeConfig, SeasonalThemeId } from '../../types/domain';

export interface LifeGridColorScheme {
  lived: string;
  current: string;
  milestone: string;
  future: string;
}

interface SeasonalGridRoles {
  livedLight: string;
  livedDark: string;
  milestone: string;
  current: string;
}

/**
 * Visual hierarchy by area weight:
 * - Lived (1,500+ cells): soft, calm tint of the theme so it never overwhelms the eye.
 * - Milestone (few cells): vivid 100% saturation thematic highlight that pops instantly.
 * - Current (1 cell): highest-contrast focal color so "Today" is spotted in 0.1s.
 */
const SEASONAL_ROLES: Record<SeasonalThemeId, SeasonalGridRoles> = {
  christmas: {
    livedLight: '#9BD0B3', // Soft pine sage
    livedDark: '#1E4632',
    milestone: '#DC2626', // Festive ornament red
    current: '#D97706', // Golden star
  },
  'lunar-new-year': {
    livedLight: '#F3B4B4', // Soft lucky rose
    livedDark: '#5C1B1B',
    milestone: '#B91C1C', // Deep imperial crimson
    current: '#D97706', // Bright apricot gold
  },
  halloween: {
    livedLight: '#C4B5FD', // Soft twilight lavender
    livedDark: '#3B1D5E',
    milestone: '#EA580C', // Vivid pumpkin orange
    current: '#7C3AED', // Deep electric violet
  },
  'new-year': {
    livedLight: '#A5B4FC', // Soft indigo mist
    livedDark: '#232B59',
    milestone: '#D97706', // Champagne gold
    current: '#1D4ED8', // Crisp midnight blue
  },
  valentine: {
    livedLight: '#FBCFE8', // Soft petal blush
    livedDark: '#5B1A3A',
    milestone: '#BE123C', // Deep rose crimson
    current: '#7C3AED', // Rich plum accent
  },
  birthday: {
    livedLight: '#F9B4CE', // Soft celebration pink
    livedDark: '#591A35',
    milestone: '#BE123C', // Confetti berry
    current: '#D97706', // Candle gold
  },
  anniversary: {
    livedLight: '#DDD6FE', // Soft lilac
    livedDark: '#371E5C',
    milestone: '#6D28D9', // Royal purple
    current: '#D97706', // Warm gold
  },
  'mid-autumn': {
    livedLight: '#FDE68A', // Soft moonlight cream
    livedDark: '#4D3810',
    milestone: '#C2410C', // Lantern orange-red
    current: '#1E40AF', // Night sky indigo
  },
  spring: {
    livedLight: '#A7F3D0', // Soft fresh mint
    livedDark: '#174A38',
    milestone: '#DB2777', // Cherry blossom pink
    current: '#059669', // Vibrant leaf green
  },
  summer: {
    livedLight: '#BAE6FD', // Soft ocean sky
    livedDark: '#163D57',
    milestone: '#EA580C', // Sunset coral
    current: '#0284C7', // Deep sea blue
  },
  autumn: {
    livedLight: '#FED7AA', // Soft warm peach
    livedDark: '#4E2A12',
    milestone: '#B45309', // Deep maple amber
    current: '#DC2626', // Autumn crimson
  },
  winter: {
    livedLight: '#CBD5E1', // Soft frost slate
    livedDark: '#253347',
    milestone: '#0284C7', // Glacier blue
    current: '#EA580C', // Warm hearth orange
  },
};

export function getLifeGridColors(
  activeSeasonalTheme: SeasonalThemeConfig | null,
  isDark: boolean,
  baseColors: { futureCell: string },
): LifeGridColorScheme {
  if (!activeSeasonalTheme) {
    return {
      lived: isDark ? '#253B63' : '#93C5FD', // Soft calm blue for large lived area
      milestone: '#1D4ED8', // Deep royal blue for milestones
      current: '#F97316', // Vibrant orange for today
      future: baseColors.futureCell,
    };
  }

  const roles = SEASONAL_ROLES[activeSeasonalTheme.id];
  return {
    lived: isDark ? roles.livedDark : roles.livedLight,
    milestone: roles.milestone,
    current: roles.current,
    future: baseColors.futureCell,
  };
}
