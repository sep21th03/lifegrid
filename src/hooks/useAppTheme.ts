import { useContext } from 'react';
import { AppThemeValue, ThemeContext } from '../theme/ThemeContext';

export function useAppTheme(): AppThemeValue {
  return useContext(ThemeContext);
}
