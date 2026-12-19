import React from 'react';
import { Alert, NativeModules, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bug, Check, CircleSlash, Sparkles } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SectionHeader } from '../components/SectionHeader';
import { Divider } from '../components/Divider';
import { Badge } from '../components/Badge';
import { DatePickerField } from '../components/DatePickerField';
import { AppSwitch } from '../components/AppSwitch';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../services/uiStore';
import { SEASONAL_THEMES } from '../theme/seasonalThemes';
import { SeasonalRegionId, SeasonalThemeId } from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'SeasonalThemeSettings'
>;

const REGIONS: SeasonalRegionId[] = ['VN', 'NORTH', 'SOUTH', 'GLOBAL'];
type WinterWallpaperQuality = 'power_saving' | 'balanced' | 'high';

interface SeasonalWallpaperNativeModule {
  getQualityPreset(): Promise<WinterWallpaperQuality>;
  setQualityPreset(presetId: WinterWallpaperQuality): Promise<boolean>;
  openWallpaperPreview(): Promise<boolean>;
}

const WINTER_WALLPAPER_QUALITIES: { id: WinterWallpaperQuality; labelKey: string }[] = [
  { id: 'power_saving', labelKey: 'seasonal.wallpaperPowerSaving' },
  { id: 'balanced', labelKey: 'seasonal.wallpaperBalanced' },
  { id: 'high', labelKey: 'seasonal.wallpaperHigh' },
];

export const SeasonalThemeSettingsScreen: React.FC<Props> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const {
    colors,
    isDark,
    activeSeasonalTheme,
    eligibleSeasonalThemes,
  } = useAppTheme();

  const rawSeasonal = useUIStore(state => state.seasonal);
  const updateSeasonal = useUIStore(state => state.updateSeasonal);
  const prefs = normalizeSeasonalPreferences(rawSeasonal);
  const wallpaperModule = NativeModules.SeasonalWallpaperModule as
    | SeasonalWallpaperNativeModule
    | undefined;
  const [wallpaperQuality, setWallpaperQuality] = React.useState<WinterWallpaperQuality>('balanced');
  const [wallpaperBusy, setWallpaperBusy] = React.useState(false);
  const canConfigureWallpaper =
    Platform.OS === 'android' && !!wallpaperModule;

  React.useEffect(() => {
    let active = true;
    if (!canConfigureWallpaper || !wallpaperModule) return () => { active = false; };
    wallpaperModule
      .getQualityPreset()
      .then(preset => {
        if (active && WINTER_WALLPAPER_QUALITIES.some(option => option.id === preset)) {
          setWallpaperQuality(preset);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canConfigureWallpaper, wallpaperModule]);

  const handleWallpaperQualityChange = async (preset: WinterWallpaperQuality) => {
    if (!wallpaperModule) return;
    const previousPreset = wallpaperQuality;
    setWallpaperQuality(preset);
    setWallpaperBusy(true);
    try {
      const saved = await wallpaperModule.setQualityPreset(preset);
      if (!saved) throw new Error('Wallpaper quality preset was not saved');
    } catch {
      setWallpaperQuality(previousPreset);
      Alert.alert(t('seasonal.wallpaperErrorTitle'), t('seasonal.wallpaperSaveError'));
    } finally {
      setWallpaperBusy(false);
    }
  };

  const handleOpenWallpaperPreview = async () => {
    if (!wallpaperModule) return;
    setWallpaperBusy(true);
    try {
      const saved = await wallpaperModule.setQualityPreset(wallpaperQuality);
      if (!saved) throw new Error('Wallpaper quality preset was not saved');
      const opened = await wallpaperModule.openWallpaperPreview();
      if (!opened) throw new Error('Wallpaper preview did not open');
    } catch {
      Alert.alert(t('seasonal.wallpaperErrorTitle'), t('seasonal.wallpaperPreviewError'));
    } finally {
      setWallpaperBusy(false);
    }
  };

  // In Debug Mode: expose all 12 seasonal themes for testing.
  // In normal mode: only surface events that are currently active or upcoming soon!
  const displayedThemes = prefs.debugMode
    ? SEASONAL_THEMES
    : eligibleSeasonalThemes;

  const handleSelectTheme = (id: SeasonalThemeId | 'default' | null) => {
    updateSeasonal({
      enabled: true,
      manualThemeId: id,
      autoApply: id === null ? true : id === 'default' ? false : prefs.autoApply,
      seasonalBannerEnabled: id === 'default' ? prefs.seasonalBannerEnabled : true,
    });
  };

  return (
    <ScreenContainer scroll edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
        <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
          {t('seasonal.settingsTitle')}
        </Text>
        <View style={styles.backBtn} />
      </View>

      {/* Main Switches */}
      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('seasonal.enableToggle')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('seasonal.enableDesc')}
            </Text>
          </View>
          <AppSwitch
            value={prefs.enabled}
            onValueChange={enabled => updateSeasonal({ enabled })}
          />
        </View>
        <Divider />
        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('seasonal.autoToggle')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('seasonal.autoDesc')}
            </Text>
          </View>
          <AppSwitch
            disabled={!prefs.enabled}
            value={prefs.autoApply}
            onValueChange={autoApply =>
              updateSeasonal({
                autoApply,
                manualThemeId: autoApply ? null : prefs.manualThemeId,
              })
            }
          />
        </View>
        <Divider />
        <View style={styles.row}>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {t('seasonal.animationToggle')}
          </Text>
          <AppSwitch
            disabled={!prefs.enabled}
            value={prefs.animationsEnabled}
            onValueChange={animationsEnabled =>
              updateSeasonal({ animationsEnabled })
            }
          />
        </View>
        <Divider />
        <View style={styles.row}>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {t('seasonal.bannerToggle')}
          </Text>
          <AppSwitch
            disabled={!prefs.enabled}
            value={prefs.seasonalBannerEnabled}
            onValueChange={seasonalBannerEnabled =>
              updateSeasonal({ seasonalBannerEnabled })
            }
          />
        </View>
      </View>

      {/* Region & Personal Anniversary */}
      <View style={styles.section}>
        <SectionHeader title={t('seasonal.regionTitle')} />
        <View style={styles.chipWrap}>
          {REGIONS.map(reg => {
            const active = prefs.region === reg;
            return (
              <Pressable
                key={reg}
                onPress={() => updateSeasonal({ region: reg })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.accentSoft
                      : colors.surface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.accent : colors.textSecondary,
                      fontWeight: active ? '600' : '400',
                    },
                  ]}
                >
                  {t(`seasonal.regions.${reg}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.anniversaryGap}>
          <DatePickerField
            label={t('seasonal.anniversaryLabel')}
            value={prefs.anniversaryDate ?? ''}
            onChange={val =>
              updateSeasonal({ anniversaryDate: val || undefined })
            }
            optional
          />
        </View>
      </View>

      {canConfigureWallpaper ? (
        <View style={styles.section}>
          <SectionHeader title={t('seasonal.wallpaperTitle')} />
          <Text style={[typography.caption, styles.sectionHint, { color: colors.textSecondary }]}>
            {t('seasonal.wallpaperDescription')}
          </Text>
          <Text style={[typography.caption, styles.wallpaperPresetLabel, { color: colors.textSecondary }]}>
            {t('seasonal.wallpaperQualityTitle')}
          </Text>
          <View style={styles.wallpaperQualityRow}>
            {WINTER_WALLPAPER_QUALITIES.map(option => {
              const selected = wallpaperQuality === option.id;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: wallpaperBusy }}
                  disabled={wallpaperBusy}
                  onPress={() => {
                    handleWallpaperQualityChange(option.id);
                  }}
                  style={[
                    styles.wallpaperQualityOption,
                    {
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      styles.wallpaperQualityText,
                      selected && styles.wallpaperQualityTextSelected,
                      { color: selected ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {t(option.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={wallpaperBusy}
            onPress={() => {
              handleOpenWallpaperPreview();
            }}
            style={[styles.wallpaperPreviewButton, { backgroundColor: colors.accent }]}
          >
            <Text style={[typography.body, styles.wallpaperPreviewButtonText, { color: colors.accentText }]}>
              {t('seasonal.wallpaperPreviewCta')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Theme Picker (Upcoming Suggestions in Normal Mode, All 12 in Debug Mode) */}
      <View style={styles.section}>
        <SectionHeader
          title={
            prefs.debugMode
              ? t('seasonal.debugPickerTitle')
              : t('seasonal.suggestedTitle')
          }
        />

        {!prefs.debugMode ? (
          <Text
            style={[
              typography.caption,
              styles.sectionHint,
              { color: colors.textSecondary },
            ]}
          >
            {t('seasonal.suggestedDesc')}
          </Text>
        ) : null}

        <View style={styles.themeGrid}>
          {/* Default Clean Theme (Zero Seasonal Effects) */}
          <Pressable
            onPress={() => handleSelectTheme('default')}
            style={[
              styles.themeTile,
              {
                backgroundColor:
                  prefs.manualThemeId === 'default' || !prefs.enabled
                    ? colors.accentSoft
                    : colors.surface,
                borderColor:
                  prefs.manualThemeId === 'default' || !prefs.enabled
                    ? colors.accent
                    : colors.border,
              },
            ]}
          >
            <View style={styles.tileTop}>
              <CircleSlash
                size={15}
                color={colors.textSecondary}
                strokeWidth={1.9}
              />
              {prefs.manualThemeId === 'default' || !prefs.enabled ? (
                <Check size={15} color={colors.accent} strokeWidth={2.2} />
              ) : null}
            </View>
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
              {t('seasonal.baseOption')}
            </Text>
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: colors.textSecondary }]}
            >
              {t('seasonal.baseDesc')}
            </Text>
          </Pressable>

          {/* Auto Option */}
          <Pressable
            onPress={() => handleSelectTheme(null)}
            style={[
              styles.themeTile,
              {
                backgroundColor:
                  prefs.enabled && prefs.manualThemeId === null
                    ? colors.accentSoft
                    : colors.surface,
                borderColor:
                  prefs.enabled && prefs.manualThemeId === null
                    ? colors.accent
                    : colors.border,
              },
            ]}
          >
            <View style={styles.tileTop}>
              <Sparkles size={15} color={colors.accent} strokeWidth={1.9} />
              {prefs.enabled && prefs.manualThemeId === null ? (
                <Check size={15} color={colors.accent} strokeWidth={2.2} />
              ) : null}
            </View>
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
              {t('seasonal.autoOption')}
            </Text>
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: colors.textSecondary }]}
            >
              {activeSeasonalTheme
                ? t(activeSeasonalTheme.nameKey)
                : t('seasonal.baseOption')}
            </Text>
          </Pressable>

          {displayedThemes.map(theme => {
            const tokens = isDark ? theme.darkTokens : theme.lightTokens;
            const selected = prefs.manualThemeId === theme.id;
            return (
              <Pressable
                key={theme.id}
                onPress={() => handleSelectTheme(theme.id)}
                style={[
                  styles.themeTile,
                  {
                    backgroundColor: selected
                      ? tokens.bannerBg
                      : colors.surface,
                    borderColor: selected ? tokens.bannerBg : colors.border,
                  },
                ]}
              >
                <View style={styles.tileTop}>
                  <View style={styles.swatchPair}>
                    <View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: tokens.accent,
                          borderColor: selected
                            ? 'rgba(255,255,255,0.75)'
                            : 'transparent',
                          borderWidth: selected ? 1.2 : 0,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: tokens.decorPrimary },
                      ]}
                    />
                  </View>
                  {selected ? (
                    <Check
                      size={16}
                      color={tokens.bannerText}
                      strokeWidth={2.4}
                    />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    typography.titleSmall,
                    {
                      color: selected ? tokens.bannerText : colors.textPrimary,
                    },
                  ]}
                >
                  {t(theme.nameKey)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    typography.caption,
                    {
                      color: selected
                        ? tokens.bannerSubtext
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {t(theme.greetingKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Debug Mode Toggle Card */}
      <View style={styles.section}>
        <View
          style={[
            styles.debugCard,
            {
              backgroundColor: prefs.debugMode
                ? colors.warningSoft
                : colors.surface,
              borderColor: prefs.debugMode ? colors.warning : colors.border,
            },
          ]}
        >
          <View style={styles.rowSimple}>
            <View style={styles.debugLeft}>
              <Bug
                size={18}
                color={prefs.debugMode ? colors.warning : colors.textSecondary}
                strokeWidth={1.85}
              />
              <View style={styles.flex1}>
                <View style={styles.debugTitleRow}>
                  <Text
                    style={[
                      typography.titleSmall,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {t('seasonal.debugModeTitle')}
                  </Text>
                  {prefs.debugMode ? (
                    <Badge label="DEBUG" tone="warning" />
                  ) : null}
                </View>
                <Text
                  style={[typography.caption, { color: colors.textSecondary }]}
                >
                  {t('seasonal.debugModeDesc')}
                </Text>
              </View>
            </View>
            <AppSwitch
              value={prefs.debugMode}
              onValueChange={debugMode =>
                updateSeasonal({
                  debugMode,
                  manualThemeId: debugMode ? prefs.manualThemeId : null,
                })
              }
              trackActiveColor={colors.warning}
              thumbActiveColor="#FFFFFF"
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  backBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  group: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  row: {
    minHeight: touchTarget.comfortable,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHint: {
    marginBottom: spacing.sm,
  },
  wallpaperPresetLabel: {
    marginBottom: spacing.xs,
  },
  wallpaperQualityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  wallpaperQualityOption: {
    flexGrow: 1,
    minWidth: '30%',
    minHeight: touchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: hairline,
    borderRadius: radius.pill,
  },
  wallpaperPreviewButton: {
    minHeight: touchTarget.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  wallpaperQualityText: {
    fontWeight: '400',
  },
  wallpaperQualityTextSelected: {
    fontWeight: '600',
  },
  wallpaperPreviewButtonText: {
    fontWeight: '600',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  anniversaryGap: {
    marginTop: spacing.md,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  themeTile: {
    width: '48%',
    flexGrow: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  swatchPair: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
  },
  debugCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowSimple: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  debugLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    flex: 1,
  },
  debugTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
