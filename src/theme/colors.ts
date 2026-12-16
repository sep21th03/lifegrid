export interface ColorPalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  currentCell: string;
  livedCell: string;
  futureCell: string;
  milestoneCell: string;
  memoryDot: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  overlay: string;
  tabBarBackground: string;
}

export const lightPalette: ColorPalette = {
  mode: 'light',
  background: '#F6F9FC',
  surface: '#FFFFFF',
  surfaceSubtle: '#EEF4FA',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#64748B',
  accent: '#2563EB',
  accentSoft: '#DBEAFE',
  accentText: '#FFFFFF',
  currentCell: '#F97316',
  livedCell: '#3B82F6',
  futureCell: '#E2E8F0',
  milestoneCell: '#F59E0B',
  memoryDot: '#06B6D4',
  danger: '#E11D48',
  dangerSoft: '#FFE4E6',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  overlay: 'rgba(15, 23, 42, 0.36)',
  tabBarBackground: '#FFFFFF',
};

export const darkPalette: ColorPalette = {
  mode: 'dark',
  background: '#0B1120',
  surface: '#111827',
  surfaceSubtle: '#1E293B',
  surfaceElevated: '#162033',
  border: '#1E293B',
  borderStrong: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textTertiary: '#94A3B8',
  accent: '#60A5FA',
  accentSoft: '#172554',
  accentText: '#0B1120',
  currentCell: '#FB923C',
  livedCell: '#38BDF8',
  futureCell: '#1E293B',
  milestoneCell: '#FBBF24',
  memoryDot: '#22D3EE',
  danger: '#FB7185',
  dangerSoft: '#4C0519',
  success: '#34D399',
  successSoft: '#064E3B',
  warning: '#FBBF24',
  warningSoft: '#451A03',
  overlay: 'rgba(2, 6, 23, 0.72)',
  tabBarBackground: '#0F172A',
};
