import React, { createContext, useMemo } from 'react';
import { NativeModules, Platform, useColorScheme } from 'react-native';
import {
  ColorPalette,
  autumnDayPalette,
  autumnNightPalette,
  christmasMidnightPalette,
  christmasMorningPalette,
  darkPalette,
  halloweenDayPalette,
  halloweenNightPalette,
  lightPalette,
  springDayPalette,
  springNightPalette,
  tetDayPalette,
  tetNightPalette,
  valentineDayPalette,
  valentineNightPalette,
  winterDayPalette,
  winterNightPalette,
} from './colors';
import {
  SeasonalThemeConfig,
  SeasonalThemeModeTokens,
  ThemePreference,
} from '../types/domain';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../services/uiStore';
import { resolveSeasonalTheme } from './seasonalResolver';

export interface AppThemeValue {
  colors: ColorPalette;
  isDark: boolean;
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  activeSeasonalTheme: SeasonalThemeConfig | null;
  seasonalTokens: SeasonalThemeModeTokens | null;
  eligibleSeasonalThemes: SeasonalThemeConfig[];
}

export const ThemeContext = createContext<AppThemeValue>({
  colors: lightPalette,
  isDark: false,
  preference: 'system',
  setPreference: () => undefined,
  activeSeasonalTheme: null,
  seasonalTokens: null,
  eligibleSeasonalThemes: [],
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const preference = useUIStore(state => state.settings.themePreference);
  const setThemePreference = useUIStore(state => state.setThemePreference);
  const rawSeasonal = useUIStore(state => state.seasonal);
  const birthDate = useUIStore(state => state.profile.birthDate);

  React.useEffect(() => {
    if (Platform.OS !== 'android') return;
    const wallpaperModule = NativeModules.SeasonalWallpaperModule as
      | { setAppearanceMode?: (mode: ThemePreference) => Promise<boolean> }
      | undefined;
    const update = wallpaperModule?.setAppearanceMode?.(preference);
    void update?.catch(() => undefined);
  }, [preference]);

  const seasonalPrefs = useMemo(
    () => normalizeSeasonalPreferences(rawSeasonal),
    [rawSeasonal],
  );

  const value = useMemo<AppThemeValue>(() => {
    const resolvedDark =
      preference === 'dark' ||
      (preference === 'system' && systemScheme === 'dark');

    const { activeTheme, eligibleThemes } = resolveSeasonalTheme({
      preferences: seasonalPrefs,
      birthDateISO: birthDate,
    });

    const isChristmas = activeTheme?.id === 'christmas';
    const isTet = activeTheme?.id === 'lunar-new-year';
    const isValentine = activeTheme?.id === 'valentine';
    const isHalloween = activeTheme?.id === 'halloween';
    const isSpring = activeTheme?.id === 'spring';
    const isAutumn = activeTheme?.id === 'autumn';
    const isWinter = activeTheme?.id === 'winter';
    const basePalette = isWinter
      ? resolvedDark
        ? winterNightPalette
        : winterDayPalette
      : isSpring
      ? resolvedDark
        ? springNightPalette
        : springDayPalette
      : isAutumn
      ? resolvedDark
        ? autumnNightPalette
        : autumnDayPalette
      : isHalloween
        ? resolvedDark
          ? halloweenNightPalette
          : halloweenDayPalette
        : isValentine
          ? resolvedDark
            ? valentineNightPalette
            : valentineDayPalette
          : isTet
            ? resolvedDark
              ? tetNightPalette
              : tetDayPalette
            : isChristmas
              ? resolvedDark
                ? christmasMidnightPalette
                : christmasMorningPalette
              : resolvedDark
                ? darkPalette
                : lightPalette;

    const seasonalTokens = activeTheme
      ? resolvedDark
        ? activeTheme.darkTokens
        : activeTheme.lightTokens
      : null;

    // Merge seasonal accent tokens cleanly onto base theme WITHOUT remounting app
    // and WITHOUT altering Year in Pixels mood colors.
    const mergedColors: ColorPalette =
      seasonalTokens &&
      !isChristmas &&
      !isTet &&
      !isValentine &&
      !isHalloween &&
      !isSpring &&
      !isAutumn &&
      !isWinter
        ? {
            ...basePalette,
            accent: seasonalTokens.accent,
            accentSoft: seasonalTokens.accentSoft,
          }
        : basePalette;

    return {
      colors: mergedColors,
      isDark: resolvedDark,
      preference,
      setPreference: setThemePreference,
      activeSeasonalTheme: activeTheme,
      seasonalTokens,
      eligibleSeasonalThemes: eligibleThemes,
    };
  }, [birthDate, preference, seasonalPrefs, setThemePreference, systemScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
