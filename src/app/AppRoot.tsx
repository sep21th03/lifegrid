import React, { useContext, useMemo } from 'react';
import { NativeModules, Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../locales/i18n';
import { ThemeContext, ThemeProvider } from '../theme/ThemeContext';
import { RootNavigator } from '../navigation/RootNavigator';
import { useUIStore } from '../services/uiStore';
import { computeLifeSummary } from '../utils/dateUtils';

const WidgetDataSync: React.FC = () => {
  const hasHydrated = useUIStore(state => state.hasHydrated);
  const profile = useUIStore(state => state.profile);
  const language = useUIStore(state => state.settings.language);
  const theme = useContext(ThemeContext);
  const summary = useMemo(
    () => computeLifeSummary(profile.birthDate, profile.targetAgeYears),
    [profile.birthDate, profile.targetAgeYears],
  );

  React.useEffect(() => {
    if (!hasHydrated || Platform.OS !== 'android') return;
    const widgetModule = NativeModules.SeasonalWallpaperModule as
      | {
          updateLifeGridWidgetData?: (
            ageYears: number,
            ageMonths: number,
            daysLived: number,
            yearProgressPercent: number,
            lifeProgressPercent: number,
            targetAgeYears: number,
            birthDate: string,
            themeLabel: string,
            language: string,
            isDark: boolean,
            hasProfile: boolean,
          ) => Promise<boolean>;
        }
      | undefined;
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    const isChristmas = theme.activeSeasonalTheme?.id === 'christmas' ||
      (theme.activeSeasonalTheme?.id === 'winter' && currentMonth === 11);
    const themeLabel = isChristmas
      ? language === 'vi' ? `Giáng sinh ${currentYear}` : `Christmas ${currentYear}`
      : language === 'vi' ? `Mùa đông ${currentYear}` : `Winter ${currentYear}`;
    const update = widgetModule?.updateLifeGridWidgetData?.(
      summary.currentAgeYears,
      summary.currentAgeMonthsRemainder,
      summary.daysLived,
      Math.round(summary.yearProgressRatio * 100),
      Math.round(summary.lifeProgressRatio * 100),
      summary.targetAgeYears,
      profile.birthDate,
      themeLabel,
      language,
      theme.isDark,
      profile.onboardingCompleted,
    );
    void update?.catch(() => undefined);
  }, [hasHydrated, language, profile.birthDate, profile.onboardingCompleted, summary, theme.activeSeasonalTheme?.id, theme.isDark]);

  return null;
};

export const AppRoot: React.FC = () => {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <WidgetDataSync />
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
