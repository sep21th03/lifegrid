export interface ColorPalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  cardHighlight: string;
  glassBg: string;
  glassBorder: string;
  shadowTint: string;
  heroStart: string;
  heroEnd: string;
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
  background: '#F0F4FA',
  surface: '#FFFFFF',
  surfaceSubtle: '#E8EFF8',
  surfaceElevated: '#FFFFFF',
  border: 'rgba(15, 23, 42, 0.06)',
  borderStrong: 'rgba(15, 23, 42, 0.12)',
  cardHighlight: 'rgba(255, 255, 255, 0.92)',
  glassBg: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.88)',
  shadowTint: '#0F172A',
  heroStart: '#0F172A',
  heroEnd: '#1D4ED8',
  textPrimary: '#0B1221',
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
  overlay: 'rgba(8, 15, 32, 0.48)',
  tabBarBackground: 'rgba(255, 255, 255, 0.96)',
};

export const darkPalette: ColorPalette = {
  mode: 'dark',
  background: '#060A14',
  surface: '#111827',
  surfaceSubtle: '#1A2438',
  surfaceElevated: '#172136',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  cardHighlight: 'rgba(255, 255, 255, 0.08)',
  glassBg: 'rgba(17, 24, 39, 0.76)',
  glassBorder: 'rgba(255, 255, 255, 0.13)',
  shadowTint: '#000000',
  heroStart: '#0B1226',
  heroEnd: '#1E40AF',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textTertiary: '#94A3B8',
  accent: '#60A5FA',
  accentSoft: 'rgba(59, 130, 246, 0.18)',
  accentText: '#060A14',
  currentCell: '#FB923C',
  livedCell: '#38BDF8',
  futureCell: '#1E293B',
  milestoneCell: '#FBBF24',
  memoryDot: '#22D3EE',
  danger: '#FB7185',
  dangerSoft: 'rgba(244, 63, 94, 0.18)',
  success: '#34D399',
  successSoft: 'rgba(16, 185, 129, 0.18)',
  warning: '#FBBF24',
  warningSoft: 'rgba(245, 158, 11, 0.18)',
  overlay: 'rgba(2, 6, 23, 0.78)',
  tabBarBackground: 'rgba(15, 23, 42, 0.96)',
};
