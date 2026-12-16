import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Globe,
  Grid3x3,
  Moon,
  Shield,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import { ProgressBar } from '../components/ProgressBar';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import { AppLanguage, ThemePreference } from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import { isValidISODate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const TOTAL_STEPS = 5;
const HORIZON_PRESETS = [80, 90, 100] as const;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const { colors, preference, setPreference } = useAppTheme();
  const profile = useUIStore(state => state.profile);
  const currentLang = useUIStore(state => state.settings.language);
  const setLanguage = useUIStore(state => state.setLanguage);
  const updateProfile = useUIStore(state => state.updateProfile);

  const [step, setStep] = useState(1);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [birthDateError, setBirthDateError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [horizon, setHorizon] = useState<number>(profile.targetAgeYears);
  const [customHorizonText, setCustomHorizonText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSelectLanguage = (lang: AppLanguage) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  const handleNext = () => {
    if (step === 3) {
      if (!isValidISODate(birthDate.trim())) {
        setBirthDateError(t('onboarding.birthDateInvalid'));
        return;
      }
      setBirthDateError(null);
    }
    if (step < TOTAL_STEPS) {
      setStep(prev => prev + 1);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    const parsedCustom = Number(customHorizonText);
    const finalHorizon =
      customHorizonText.trim().length > 0 &&
      !Number.isNaN(parsedCustom) &&
      parsedCustom >= 40 &&
      parsedCustom <= 120
        ? Math.round(parsedCustom)
        : horizon;

    await updateProfile({
      birthDate: isValidISODate(birthDate.trim())
        ? birthDate.trim()
        : profile.birthDate,
      displayName: displayName.trim(),
      targetAgeYears: finalHorizon,
      onboardingCompleted: true,
    });
    setSaving(false);
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  };

  const languageChoices: Array<{
    value: AppLanguage;
    title: string;
    subtitle: string;
  }> = [
    {
      value: 'vi',
      title: 'Tiếng Việt',
      subtitle: 'Vietnamese',
    },
    {
      value: 'en',
      title: 'English',
      subtitle: 'Tiếng Anh',
    },
  ];

  const themeChoices: Array<{
    value: ThemePreference;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      value: 'system',
      label: t('onboarding.themeSystem'),
      icon: (
        <Smartphone size={18} color={colors.textPrimary} strokeWidth={1.75} />
      ),
    },
    {
      value: 'light',
      label: t('onboarding.themeLight'),
      icon: <Sun size={18} color={colors.textPrimary} strokeWidth={1.75} />,
    },
    {
      value: 'dark',
      label: t('onboarding.themeDark'),
      icon: <Moon size={18} color={colors.textPrimary} strokeWidth={1.75} />,
    },
  ];

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.container}
      footer={
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <View style={styles.footerRow}>
            {step > 1 ? (
              <Button
                label={t('common.back')}
                variant="ghost"
                onPress={() => setStep(prev => prev - 1)}
              />
            ) : (
              <View />
            )}
            {step < TOTAL_STEPS ? (
              <Button
                label={t('common.continue')}
                onPress={handleNext}
                style={styles.primaryCta}
              />
            ) : (
              <Button
                label={t('onboarding.finishCta')}
                onPress={handleFinish}
                loading={saving}
                style={styles.primaryCta}
              />
            )}
          </View>
        </View>
      }
    >
      <View style={styles.topBar}>
        <Text style={[typography.label, { color: colors.textTertiary }]}>
          {t('onboarding.stepLabel', { current: step, total: TOTAL_STEPS })}
        </Text>
        {step > 2 && step < TOTAL_STEPS ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setStep(prev => prev + 1)}
            hitSlop={10}
          >
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('common.skip')}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ProgressBar ratio={step / TOTAL_STEPS} height={3} />

      {/* STEP 1: LANGUAGE SELECTION */}
      {step === 1 ? (
        <View style={styles.stepBody}>
          <View
            style={[
              styles.editorialMark,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Globe size={28} color={colors.accent} strokeWidth={1.75} />
          </View>

          <Text
            style={[
              typography.displayHero,
              styles.headline,
              { color: colors.textPrimary },
            ]}
          >
            {t('onboarding.languageTitle')}
          </Text>
          <Text
            style={[
              typography.body,
              styles.lead,
              { color: colors.textSecondary },
            ]}
          >
            {t('onboarding.languageBody')}
          </Text>

          <View style={styles.themeList}>
            {languageChoices.map(choice => {
              const active = currentLang === choice.value;
              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => handleSelectLanguage(choice.value)}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View>
                    <Text
                      style={[
                        typography.titleSmall,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {choice.title}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {choice.subtitle}
                    </Text>
                  </View>
                  {active ? (
                    <Check size={18} color={colors.accent} strokeWidth={2.2} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* STEP 2: WELCOME & MEANING */}
      {step === 2 ? (
        <View style={styles.stepBody}>
          <View
            style={[
              styles.editorialMark,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Grid3x3 size={28} color={colors.accent} strokeWidth={1.75} />
          </View>

          <Text
            style={[
              typography.displayHero,
              styles.headline,
              { color: colors.textPrimary },
            ]}
          >
            {t('onboarding.welcomeTitle')}
          </Text>
          <Text
            style={[
              typography.body,
              styles.lead,
              { color: colors.textSecondary },
            ]}
          >
            {t('onboarding.welcomeBody')}
          </Text>

          <View style={styles.pointList}>
            <View
              style={[
                styles.pointRow,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <Check size={16} color={colors.accent} strokeWidth={2} />
              <Text
                style={[
                  typography.bodySmall,
                  styles.pointText,
                  { color: colors.textPrimary },
                ]}
              >
                {t('onboarding.welcomePoint1')}
              </Text>
            </View>
            <View
              style={[
                styles.pointRow,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <Shield size={16} color={colors.accent} strokeWidth={1.75} />
              <Text
                style={[
                  typography.bodySmall,
                  styles.pointText,
                  { color: colors.textPrimary },
                ]}
              >
                {t('onboarding.welcomePoint2')}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* STEP 3: BIRTH DATE (PICKER) & NAME */}
      {step === 3 ? (
        <View style={styles.stepBody}>
          <Text
            style={[
              typography.titleLarge,
              styles.headline,
              { color: colors.textPrimary },
            ]}
          >
            {t('onboarding.birthTitle')}
          </Text>
          <Text
            style={[
              typography.body,
              styles.lead,
              { color: colors.textSecondary },
            ]}
          >
            {t('onboarding.birthBody')}
          </Text>

          <DatePickerField
            label={t('onboarding.birthDateLabel')}
            value={birthDate}
            onChange={val => {
              setBirthDate(val);
              if (birthDateError) {
                setBirthDateError(null);
              }
            }}
            minYear={1925}
            maxYear={new Date().getFullYear()}
            errorText={birthDateError}
          />

          <TextField
            label={`${t('onboarding.nameLabel')} (${t('common.optional')})`}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={t('onboarding.namePlaceholder')}
          />
        </View>
      ) : null}

      {/* STEP 4: VISUALIZATION HORIZON */}
      {step === 4 ? (
        <View style={styles.stepBody}>
          <Text
            style={[
              typography.titleLarge,
              styles.headline,
              { color: colors.textPrimary },
            ]}
          >
            {t('onboarding.horizonTitle')}
          </Text>
          <Text
            style={[
              typography.body,
              styles.lead,
              { color: colors.textSecondary },
            ]}
          >
            {t('onboarding.horizonBody')}
          </Text>

          <View style={styles.presetRow}>
            {HORIZON_PRESETS.map(years => {
              const selected =
                horizon === years && customHorizonText.trim().length === 0;
              return (
                <Pressable
                  key={years}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setHorizon(years);
                    setCustomHorizonText('');
                  }}
                  style={[
                    styles.presetTile,
                    {
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.displayNumber,
                      {
                        color: selected ? colors.accent : colors.textPrimary,
                      },
                    ]}
                  >
                    {years}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t('common.yearsCount', { count: years })}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label={t('onboarding.horizonCustomLabel')}
            value={customHorizonText}
            onChangeText={setCustomHorizonText}
            placeholder="40 – 120"
            keyboardType="number-pad"
          />

          <View
            style={[
              styles.noteBox,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('onboarding.horizonDisclaimer')}
            </Text>
          </View>
        </View>
      ) : null}

      {/* STEP 5: THEME */}
      {step === 5 ? (
        <View style={styles.stepBody}>
          <Text
            style={[
              typography.titleLarge,
              styles.headline,
              { color: colors.textPrimary },
            ]}
          >
            {t('onboarding.themeTitle')}
          </Text>
          <Text
            style={[
              typography.body,
              styles.lead,
              { color: colors.textSecondary },
            ]}
          >
            {t('onboarding.themeBody')}
          </Text>

          <View style={styles.themeList}>
            {themeChoices.map(choice => {
              const active = preference === choice.value;
              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => setPreference(choice.value)}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View style={styles.themeLeft}>
                    {choice.icon}
                    <Text
                      style={[
                        typography.titleSmall,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {choice.label}
                    </Text>
                  </View>
                  {active ? (
                    <Check size={18} color={colors.accent} strokeWidth={2} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  stepBody: {
    marginTop: spacing.xxl,
  },
  editorialMark: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  headline: {
    marginBottom: spacing.md,
  },
  lead: {
    marginBottom: spacing.xl,
  },
  pointList: {
    gap: spacing.sm,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: hairline,
  },
  pointText: {
    flex: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  presetTile: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  noteBox: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  themeList: {
    gap: spacing.sm,
  },
  themeRow: {
    minHeight: touchTarget.comfortable + 10,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  primaryCta: {
    flex: 1,
    maxWidth: 260,
  },
});
