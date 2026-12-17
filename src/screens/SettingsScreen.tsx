import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SectionHeader } from '../components/SectionHeader';
import { Divider } from '../components/Divider';
import { SegmentedControl } from '../components/SegmentedControl';
import { Badge } from '../components/Badge';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AppSwitch } from '../components/AppSwitch';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  normalizeNotificationSettings,
  normalizeSeasonalPreferences,
  useUIStore,
} from '../services/uiStore';
import { AppLanguage, ThemePreference } from '../types/domain';
import {
  getElevation,
  hairline,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { formatReadableDate, isValidISODate } from '../utils/dateUtils';

const SUPPORT_EMAIL = 'ngh10.tt@gmail.com';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const SettingsScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors, isDark, preference, setPreference, activeSeasonalTheme } =
    useAppTheme();
  const groupShadow = getElevation('sm', isDark);

  const profile = useUIStore(state => state.profile);
  const settings = useUIStore(state => state.settings);
  const rawSeasonal = useUIStore(state => state.seasonal);
  const seasonalPrefs = normalizeSeasonalPreferences(rawSeasonal);
  const safeNotifications = normalizeNotificationSettings(settings.notifications);
  const updateSeasonal = useUIStore(state => state.updateSeasonal);
  const updateProfile = useUIStore(state => state.updateProfile);
  const setLanguage = useUIStore(state => state.setLanguage);
  const updateNotifications = useUIStore(state => state.updateNotifications);
  const seedDemoData = useUIStore(state => state.seedDemoData);
  const resetAllData = useUIStore(state => state.resetAllData);

  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [editName, setEditName] = useState(profile.displayName);
  const [editBirth, setEditBirth] = useState(profile.birthDate);
  const [editHorizon, setEditHorizon] = useState(String(profile.targetAgeYears));
  const [birthError, setBirthError] = useState<string | null>(null);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  const handleLanguageChange = (lang: AppLanguage) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  const handleOpenProfileEditor = () => {
    setEditName(profile.displayName);
    setEditBirth(profile.birthDate);
    setEditHorizon(String(profile.targetAgeYears));
    setBirthError(null);
    setProfileSheetOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!isValidISODate(editBirth.trim())) {
      setBirthError(t('onboarding.birthDateInvalid'));
      return;
    }
    const parsedHorizon = Number(editHorizon);
    const validHorizon =
      !Number.isNaN(parsedHorizon) && parsedHorizon >= 40 && parsedHorizon <= 120
        ? Math.round(parsedHorizon)
        : profile.targetAgeYears;

    await updateProfile({
      displayName: editName.trim(),
      birthDate: editBirth.trim(),
      targetAgeYears: validHorizon,
    });
    setProfileSheetOpen(false);
  };

  const handleContactSupport = async () => {
    const subject = encodeURIComponent('[Life Grid] Support / Feedback');
    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
    try {
      await Linking.openURL(mailtoUrl);
    } catch {
      Alert.alert(
        t('settings.contactSupport'),
        t('legal.contactNote', { email: SUPPORT_EMAIL }),
      );
    }
  };

  const handleConfirmClear = async () => {
    setClearDialogOpen(false);
    await resetAllData();
  };

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
          {t('settings.title')}
        </Text>
        <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
          {t('settings.subtitle')}
        </Text>
      </View>

      {/* Profile Section */}
      <View style={styles.section}>
        <SectionHeader
          title={t('settings.sectionProfile')}
          actionLabel={t('common.edit')}
          onActionPress={handleOpenProfileEditor}
        />
        <View
          style={[
            styles.group,
            groupShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable style={styles.row} onPress={handleOpenProfileEditor}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.displayName')}
            </Text>
            <View style={styles.rowRight}>
              <Text
                style={[typography.bodySmall, { color: colors.textSecondary }]}
              >
                {profile.displayName || '—'}
              </Text>
              <ChevronRight
                size={16}
                color={colors.textTertiary}
                strokeWidth={1.75}
              />
            </View>
          </Pressable>
          <Divider />
          <Pressable style={styles.row} onPress={handleOpenProfileEditor}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.birthDate')}
            </Text>
            <View style={styles.rowRight}>
              <Text
                style={[typography.monoNumber, { color: colors.textSecondary }]}
              >
                {formatReadableDate(profile.birthDate)}
              </Text>
              <ChevronRight
                size={16}
                color={colors.textTertiary}
                strokeWidth={1.75}
              />
            </View>
          </Pressable>
          <Divider />
          <Pressable style={styles.row} onPress={handleOpenProfileEditor}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.horizon')}
            </Text>
            <View style={styles.rowRight}>
              <Text
                style={[typography.bodySmall, { color: colors.textSecondary }]}
              >
                {t('settings.horizonYears', { count: profile.targetAgeYears })}
              </Text>
              <ChevronRight
                size={16}
                color={colors.textTertiary}
                strokeWidth={1.75}
              />
            </View>
          </Pressable>
        </View>
      </View>

      {/* Appearance & Language */}
      <View style={styles.section}>
        <SectionHeader title={t('settings.sectionAppearance')} />
        <View
          style={[
            styles.groupPadded,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('settings.theme')}
          </Text>
          <SegmentedControl
            options={[
              {
                value: 'system' as ThemePreference,
                label: t('onboarding.themeSystem'),
              },
              {
                value: 'light' as ThemePreference,
                label: t('onboarding.themeLight'),
              },
              {
                value: 'dark' as ThemePreference,
                label: t('onboarding.themeDark'),
              },
            ]}
            value={preference}
            onChange={setPreference}
          />

          <Text
            style={[
              typography.caption,
              styles.subLabel,
              { color: colors.textSecondary },
            ]}
          >
            {t('settings.language')}
          </Text>
          <SegmentedControl
            options={[
              { value: 'en' as AppLanguage, label: t('settings.langEn') },
              { value: 'vi' as AppLanguage, label: t('settings.langVi') },
            ]}
            value={settings.language}
            onChange={handleLanguageChange}
          />

          <Divider verticalMargin={spacing.sm} />

          <Pressable
            style={styles.inlineNavRow}
            onPress={() => navigation.navigate('SeasonalThemeSettings')}
          >
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('seasonal.settingsTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {activeSeasonalTheme
                  ? t(activeSeasonalTheme.nameKey)
                  : t('seasonal.baseOption')}
              </Text>
            </View>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>

          <Divider verticalMargin={spacing.xs} />

          <View style={styles.inlineNavRow}>
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {i18n.language.startsWith('vi')
                  ? 'Khung cảnh 3D tương tác'
                  : 'Interactive 3D Scene'}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {i18n.language.startsWith('vi')
                  ? 'Hiển thị cây thông, người tuyết & hộp quà 3D trên Trang chủ'
                  : 'Interactive holiday 3D scene on Home'}
              </Text>
            </View>
            <AppSwitch
              value={seasonalPrefs.scene3dEnabled ?? true}
              onValueChange={scene3dEnabled =>
                updateSeasonal({ scene3dEnabled })
              }
            />
          </View>

          <Divider verticalMargin={spacing.xs} />

          <View style={styles.inlineNavRow}>
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {i18n.language.startsWith('vi')
                  ? 'Hiệu ứng tuyết rơi 3D'
                  : '3D Falling Snow'}
              </Text>
            </View>
            <AppSwitch
              value={seasonalPrefs.snowEnabled ?? true}
              onValueChange={snowEnabled => updateSeasonal({ snowEnabled })}
            />
          </View>

          <Divider verticalMargin={spacing.xs} />

          <View style={styles.inlineNavRow}>
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {i18n.language.startsWith('vi')
                  ? 'Nền 3D trong suốt khi cuộn'
                  : 'Transparent 3D scroll background'}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {i18n.language.startsWith('vi')
                  ? 'Chỉ áp dụng cho theme Mùa thu: giữ hồ nước 3D làm nền khi cuộn'
                  : 'Autumn theme only: keep the 3D lake fixed behind scrolling content'}
              </Text>
            </View>
            <AppSwitch
              value={seasonalPrefs.transparentScrollBg ?? false}
              onValueChange={transparentScrollBg =>
                updateSeasonal({ transparentScrollBg })
              }
            />
          </View>

          <Divider verticalMargin={spacing.xs} />

          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {i18n.language.startsWith('vi')
              ? 'Chất lượng đồ hoạ 3D'
              : '3D Render Quality'}
          </Text>
          <SegmentedControl
            value={
              seasonalPrefs.sceneQualityAuto === false
                ? (String(seasonalPrefs.sceneQuality ?? 0) as '0' | '1' | '2')
                : 'auto'
            }
            options={[
              {
                value: 'auto',
                label: i18n.language.startsWith('vi') ? 'Tự động' : 'Auto',
              },
              {
                value: '0',
                label: i18n.language.startsWith('vi') ? 'Thấp' : 'Low',
              },
              {
                value: '1',
                label: i18n.language.startsWith('vi') ? 'Vừa' : 'Medium',
              },
              {
                value: '2',
                label: i18n.language.startsWith('vi') ? 'Cao' : 'High',
              },
            ]}
            onChange={v =>
              updateSeasonal({
                sceneQualityAuto: v === 'auto',
                ...(v === 'auto' ? {} : { sceneQuality: Number(v) as 0 | 1 | 2 }),
              })
            }
          />

          <Divider verticalMargin={spacing.xs} />

          <View style={styles.inlineNavRow}>
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('seasonal.debugModeTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {t('seasonal.debugModeShort')}
              </Text>
            </View>
            <AppSwitch
              value={seasonalPrefs.debugMode}
              onValueChange={debugMode =>
                updateSeasonal({
                  debugMode,
                  manualThemeId: debugMode ? seasonalPrefs.manualThemeId : null,
                })
              }
              trackActiveColor={colors.warning}
              thumbActiveColor="#FFFFFF"
            />
          </View>

          {seasonalPrefs.debugMode ? (
            <>
              <Divider verticalMargin={spacing.xs} />
              <Pressable
                style={styles.inlineNavRow}
                onPress={() => {
                  seedDemoData();
                  Alert.alert(
                    t('settings.demoDataTitle'),
                    t('settings.demoDataLoaded'),
                  );
                }}
              >
                <View style={styles.rowTextStack}>
                  <Text style={[typography.body, { color: colors.accent }]}>
                    {t('settings.seedDemoData')}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textTertiary }]}
                  >
                    {t('settings.seedDemoDataSub')}
                  </Text>
                </View>
                <ChevronRight
                  size={16}
                  color={colors.accent}
                  strokeWidth={1.75}
                />
              </Pressable>
            </>
          ) : null}
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <SectionHeader title={t('settings.sectionNotifications')} />
        <View
          style={[
            styles.group,
            groupShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('NotificationSettings')}
          >
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('reminders.manageReminders')}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {safeNotifications.masterEnabled
                  ? `${t('reminders.dailyTitle')} · ${String(
                      safeNotifications.daily.hour,
                    ).padStart(2, '0')}:${String(
                      safeNotifications.daily.minute,
                    ).padStart(2, '0')}`
                  : t('reminders.masterToggle')}
              </Text>
            </View>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Divider />
          <View style={styles.row}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.birthdayReminder')}
            </Text>
            <AppSwitch
              value={settings.notifications.birthdayCountdownReminder}
              onValueChange={birthdayCountdownReminder =>
                updateNotifications({ birthdayCountdownReminder })
              }
            />
          </View>
          <Divider />
          <View style={styles.row}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.milestoneReminder')}
            </Text>
            <AppSwitch
              value={settings.notifications.milestoneReminder}
              onValueChange={milestoneReminder =>
                updateNotifications({ milestoneReminder })
              }
            />
          </View>
        </View>
      </View>

      {/* Data & Storage */}
      <View style={styles.section}>
        <SectionHeader title={t('settings.sectionData')} />
        <View
          style={[
            styles.group,
            groupShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('settings.backupRestore')}
            </Text>
            <Badge label={t('settings.pendingBadge')} tone="neutral" />
          </View>
          <Divider />
          <View style={styles.row}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('settings.exportData')}
            </Text>
            <Badge label={t('settings.pendingBadge')} tone="neutral" />
          </View>
          <Divider />
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('Onboarding')}
          >
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.replayOnboarding')}
            </Text>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Divider />
          <Pressable
            style={styles.row}
            onPress={() => setClearDialogOpen(true)}
          >
            <Text style={[typography.body, { color: colors.danger }]}>
              {t('settings.clearAllData')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <SectionHeader title={t('settings.sectionAbout')} />
        <View
          style={[
            styles.group,
            groupShadow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            style={styles.row}
            onPress={() =>
              navigation.navigate('LegalDocument', { docType: 'privacy' })
            }
          >
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.privacyPolicy')}
            </Text>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Divider />
          <Pressable
            style={styles.row}
            onPress={() =>
              navigation.navigate('LegalDocument', { docType: 'terms' })
            }
          >
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.termsOfUse')}
            </Text>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Divider />
          <Pressable style={styles.row} onPress={handleContactSupport}>
            <View style={styles.rowTextStack}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('settings.contactSupport')}
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {SUPPORT_EMAIL}
              </Text>
            </View>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Divider />
          <View style={styles.row}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {t('settings.version')}
            </Text>
            <Text style={[typography.monoNumber, { color: colors.textTertiary }]}>
              0.1.0-ui
            </Text>
          </View>
        </View>
      </View>

      {/* Edit Profile Sheet */}
      <ModalSheet
        visible={profileSheetOpen}
        title={t('settings.editProfileTitle')}
        onClose={() => setProfileSheetOpen(false)}
      >
        <TextField
          label={t('settings.displayName')}
          value={editName}
          onChangeText={setEditName}
          placeholder={t('onboarding.namePlaceholder')}
        />
        <DatePickerField
          label={t('onboarding.birthDateLabel')}
          value={editBirth}
          onChange={val => {
            setEditBirth(val);
            if (birthError) {
              setBirthError(null);
            }
          }}
          minYear={1925}
          maxYear={new Date().getFullYear()}
          errorText={birthError}
        />
        <TextField
          label={t('onboarding.horizonCustomLabel')}
          value={editHorizon}
          onChangeText={setEditHorizon}
          keyboardType="number-pad"
          helperText={t('onboarding.horizonDisclaimer')}
        />
        <Button label={t('common.save')} onPress={handleSaveProfile} />
      </ModalSheet>

      <ConfirmDialog
        visible={clearDialogOpen}
        title={t('settings.clearAllTitle')}
        message={t('settings.clearAllBody')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onConfirm={handleConfirmClear}
        onCancel={() => setClearDialogOpen(false)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: 2,
  },
  section: {
    marginBottom: spacing.xl,
  },
  group: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  groupPadded: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  subLabel: {
    marginTop: spacing.sm,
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
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  rowTextStack: {
    gap: 2,
    flex: 1,
  },
  inlineNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
});
