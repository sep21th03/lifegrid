import React, { useState } from 'react';
import {
  NativeModules,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bell, Clock, Minus, Plus, Shield } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { Divider } from '../components/Divider';
import { Button } from '../components/Button';
import { AppSwitch } from '../components/AppSwitch';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  normalizeNotificationSettings,
  normalizeSeasonalPreferences,
  useUIStore,
} from '../services/uiStore';
import { MonthlyReminderRule } from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

type Props = NativeStackScreenProps<RootStackParamList, 'NotificationSettings'>;

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

interface TimeStepperProps {
  hour: number;
  minute: number;
  disabled: boolean;
  onChange: (nextHour: number, nextMinute: number) => void;
}

const TimeStepper: React.FC<TimeStepperProps> = ({
  hour,
  minute,
  disabled,
  onChange,
}) => {
  const { colors } = useAppTheme();

  const stepMinutes = (delta: number) => {
    const total = (hour * 60 + minute + delta + 1440) % 1440;
    onChange(Math.floor(total / 60), total % 60);
  };

  return (
    <View style={[styles.stepperRow, { opacity: disabled ? 0.4 : 1 }]}>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        onPress={() => stepMinutes(-15)}
        style={[
          styles.stepBtn,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Minus size={14} color={colors.textPrimary} strokeWidth={2} />
      </Pressable>
      <View style={styles.timeReadout}>
        <Clock size={14} color={colors.accent} strokeWidth={1.8} />
        <Text style={[typography.monoNumber, { color: colors.textPrimary }]}>
          {formatTime(hour, minute)}
        </Text>
      </View>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        onPress={() => stepMinutes(15)}
        style={[
          styles.stepBtn,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Plus size={14} color={colors.textPrimary} strokeWidth={2} />
      </Pressable>
    </View>
  );
};

export const NotificationSettingsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const rawNotifications = useUIStore(state => state.settings.notifications);
  const rawSeasonal = useUIStore(state => state.seasonal);
  const debugMode = normalizeSeasonalPreferences(rawSeasonal).debugMode;
  const notifications = normalizeNotificationSettings(rawNotifications);
  const updateNotifications = useUIStore(state => state.updateNotifications);

  const rawWeekdays = t('reflection.weekdaysShort', {
    returnObjects: true,
  });
  const weekdays = Array.isArray(rawWeekdays)
    ? (rawWeekdays as string[])
    : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  const masterOn = notifications.masterEnabled;
  const [testSent, setTestSent] = useState(false);

  const handleSendTestNotification = async () => {
    try {
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          return;
        }
      }
      const mod = NativeModules.LocalNotificationModule as
        | { showNotification?: (title: string, body: string) => Promise<boolean> }
        | undefined;
      if (mod?.showNotification) {
        await mod.showNotification(
          t('common.appName'),
          t('reminders.testBody'),
        );
        setTestSent(true);
      }
    } catch {
      // Ignore if native module is unavailable on non-Android platforms
    }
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
          {t('reminders.title')}
        </Text>
        <View style={styles.backBtn} />
      </View>

      {/* Master Switch Card */}
      <View
        style={[
          styles.masterCard,
          {
            backgroundColor: masterOn ? colors.accentSoft : colors.surface,
            borderColor: masterOn ? colors.accent : colors.border,
          },
        ]}
      >
        <View style={styles.masterRow}>
          <View style={styles.masterLeft}>
            <Bell
              size={20}
              color={masterOn ? colors.accent : colors.textSecondary}
              strokeWidth={1.85}
            />
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
              {t('reminders.masterToggle')}
            </Text>
          </View>
          <AppSwitch
            value={masterOn}
            onValueChange={masterEnabled =>
              updateNotifications({ masterEnabled })
            }
          />
        </View>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('reminders.masterHint')}
        </Text>
      </View>

      {/* 4 Schedule Cards */}
      <View style={[styles.cardList, { opacity: masterOn ? 1 : 0.55 }]}>
        {/* DAILY */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.flex1}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('reminders.dailyTitle')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('reminders.dailyDesc')}
              </Text>
            </View>
            <AppSwitch
              disabled={!masterOn}
              value={notifications.daily.enabled}
              onValueChange={enabled =>
                updateNotifications({
                  daily: { ...notifications.daily, enabled },
                })
              }
            />
          </View>
          <Divider />
          <View style={styles.settingLine}>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('reminders.timeLabel')}
            </Text>
            <TimeStepper
              hour={notifications.daily.hour}
              minute={notifications.daily.minute}
              disabled={!masterOn || !notifications.daily.enabled}
              onChange={(hour, minute) =>
                updateNotifications({
                  daily: { ...notifications.daily, hour, minute },
                })
              }
            />
          </View>
        </View>

        {/* WEEKLY */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.flex1}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('reminders.weeklyTitle')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('reminders.weeklyDesc')}
              </Text>
            </View>
            <AppSwitch
              disabled={!masterOn}
              value={notifications.weekly.enabled}
              onValueChange={enabled =>
                updateNotifications({
                  weekly: { ...notifications.weekly, enabled },
                })
              }
            />
          </View>
          <Divider />
          <View style={styles.settingLine}>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('reminders.timeLabel')}
            </Text>
            <TimeStepper
              hour={notifications.weekly.hour}
              minute={notifications.weekly.minute}
              disabled={!masterOn || !notifications.weekly.enabled}
              onChange={(hour, minute) =>
                updateNotifications({
                  weekly: { ...notifications.weekly, hour, minute },
                })
              }
            />
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('reminders.dayOfWeekLabel')}
          </Text>
          <View style={styles.weekdayRow}>
            {weekdays.map((dayLabel, idx) => {
              const active = notifications.weekly.dayOfWeek === idx;
              return (
                <Pressable
                  key={dayLabel}
                  disabled={!masterOn || !notifications.weekly.enabled}
                  onPress={() =>
                    updateNotifications({
                      weekly: { ...notifications.weekly, dayOfWeek: idx },
                    })
                  }
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active
                        ? colors.accent
                        : colors.surfaceSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: active
                          ? colors.accentText
                          : colors.textSecondary,
                        fontWeight: active ? '600' : '400',
                      },
                    ]}
                  >
                    {dayLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* MONTHLY */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.flex1}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('reminders.monthlyTitle')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('reminders.monthlyDesc')}
              </Text>
            </View>
            <AppSwitch
              disabled={!masterOn}
              value={notifications.monthly.enabled}
              onValueChange={enabled =>
                updateNotifications({
                  monthly: { ...notifications.monthly, enabled },
                })
              }
            />
          </View>
          <Divider />
          <View style={styles.settingLine}>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('reminders.timeLabel')}
            </Text>
            <TimeStepper
              hour={notifications.monthly.hour}
              minute={notifications.monthly.minute}
              disabled={!masterOn || !notifications.monthly.enabled}
              onChange={(hour, minute) =>
                updateNotifications({
                  monthly: { ...notifications.monthly, hour, minute },
                })
              }
            />
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('reminders.monthlyRuleLabel')}
          </Text>
          <SegmentedControl
            options={[
              {
                value: 'last-day' as MonthlyReminderRule,
                label: t('reminders.ruleLastDay'),
              },
              {
                value: 'fixed-day' as MonthlyReminderRule,
                label: t('reminders.ruleFixedDay'),
              },
            ]}
            value={notifications.monthly.rule}
            onChange={rule =>
              updateNotifications({
                monthly: { ...notifications.monthly, rule },
              })
            }
          />
        </View>

        {/* YEARLY */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.flex1}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('reminders.yearlyTitle')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('reminders.yearlyDesc')}
              </Text>
            </View>
            <AppSwitch
              disabled={!masterOn}
              value={notifications.yearly.enabled}
              onValueChange={enabled =>
                updateNotifications({
                  yearly: { ...notifications.yearly, enabled },
                })
              }
            />
          </View>
          <Divider />
          <View style={styles.settingLine}>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('reminders.yearlyDateLabel')}
            </Text>
            <TimeStepper
              hour={notifications.yearly.hour}
              minute={notifications.yearly.minute}
              disabled={!masterOn || !notifications.yearly.enabled}
              onChange={(hour, minute) =>
                updateNotifications({
                  yearly: { ...notifications.yearly, hour, minute },
                })
              }
            />
          </View>
        </View>
      </View>

      {/* Test Notification Button (visible ONLY in Debug Mode) */}
      {debugMode ? (
        <View style={styles.testSection}>
          <Button
            label={
              testSent ? t('reminders.testSent') : t('reminders.sendTestCta')
            }
            variant="secondary"
            leftIcon={<Bell size={16} color={colors.accent} strokeWidth={1.9} />}
            onPress={handleSendTestNotification}
          />
        </View>
      ) : null}

      {/* Privacy & Lock Screen Notice */}
      <View
        style={[
          styles.privacyBox,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Shield size={16} color={colors.accent} strokeWidth={1.8} />
        <Text
          style={[
            typography.caption,
            styles.flex1,
            { color: colors.textSecondary },
          ]}
        >
          {t('reminders.privacyNote')}
        </Text>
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
  },
  backBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  masterCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  masterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  masterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  cardList: {
    gap: spacing.md,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  settingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeReadout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 66,
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayChip: {
    flex: 1,
    height: 34,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyBox: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  testSection: {
    marginTop: spacing.xl,
  },
});
