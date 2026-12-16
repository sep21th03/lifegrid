import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useUIStore } from '../../services/uiStore';
import { MOOD_3D_MAP, MoodSelector } from '../../components/MoodSelector';
import { Illustration3D } from '../../components/Illustration3D';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PremiumCard } from '../../components/v2/PremiumCard';
import { pixelMoodColors, radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { toISODate } from '../../utils/dateUtils';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const DailyCheckInCard: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors } = useAppTheme();

  const todayISO = toISODate(new Date());
  const todayReflection = useUIStore(
    state => state.reflections[`daily:${todayISO}`],
  );
  const hiddenDate = useUIStore(state => state.dailyCheckInHiddenDate);
  const hideDailyCheckInForDate = useUIStore(
    state => state.hideDailyCheckInForDate,
  );

  const [hideDialogOpen, setHideDialogOpen] = useState(false);

  // Hidden ONLY for today — automatically reappears tomorrow!
  if (hiddenDate === todayISO) {
    return null;
  }

  if (todayReflection) {
    const moodColor = pixelMoodColors[todayReflection.mood];
    const moodLabel = t(`pixels.moods.${todayReflection.mood}`);

    return (
      <>
        <PremiumCard
          elevation="md"
          borderRadius={radius.lg}
          shadowTint={moodColor}
          onLongPress={() => setHideDialogOpen(true)}
          style={styles.cardMargin}
        >
          <View style={styles.completedRow}>
            <View
              style={[
                styles.orbBackdrop,
                { backgroundColor: `${moodColor}24` },
              ]}
            >
              <Illustration3D
                name={MOOD_3D_MAP[todayReflection.mood]}
                size={42}
              />
            </View>
            <View style={styles.flex1}>
              <Text
                style={[typography.titleSmall, { color: colors.textPrimary }]}
              >
                {t('reflection.dailyCompletedSub', { mood: moodLabel })}
              </Text>
              {todayReflection.note ? (
                <Text
                  numberOfLines={1}
                  style={[typography.caption, { color: colors.textSecondary }]}
                >
                  {todayReflection.note}
                </Text>
              ) : (
                <Text style={[styles.hintTag, { color: colors.textTertiary }]}>
                  {t('seasonal.longPressHint')}
                </Text>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.edit')}
              onPress={() =>
                navigation.navigate('DailyReflection', { dateISO: todayISO })
              }
              style={[
                styles.editBtn,
                { backgroundColor: colors.surfaceSubtle },
              ]}
            >
              <Pencil size={13} color={colors.textPrimary} strokeWidth={2} />
              <Text
                style={[
                  typography.caption,
                  { color: colors.textPrimary, fontWeight: '600' },
                ]}
              >
                {t('common.edit')}
              </Text>
            </Pressable>
          </View>
        </PremiumCard>

        <ConfirmDialog
          visible={hideDialogOpen}
          title={t('seasonal.hideMoodTitle')}
          message={t('seasonal.hideMoodMessage')}
          confirmLabel={t('seasonal.hideCta')}
          cancelLabel={t('common.cancel')}
          onConfirm={() => {
            setHideDialogOpen(false);
            hideDailyCheckInForDate(todayISO);
          }}
          onCancel={() => setHideDialogOpen(false)}
        />
      </>
    );
  }

  return (
    <>
      <PremiumCard
        elevation="md"
        borderRadius={radius.lg}
        onLongPress={() => setHideDialogOpen(true)}
        style={styles.cardMargin}
      >
        <View style={styles.promptBody}>
          <View style={styles.headerRow}>
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
              {t('reflection.dailyQuestion')}
            </Text>
            <Text style={[styles.hintTag, { color: colors.textTertiary }]}>
              {t('seasonal.longPressHint')}
            </Text>
          </View>
          <MoodSelector
            value={null}
            compact
            onChange={mood =>
              navigation.navigate('DailyReflection', {
                dateISO: todayISO,
                presetMood: mood,
              })
            }
          />
        </View>
      </PremiumCard>

      <ConfirmDialog
        visible={hideDialogOpen}
        title={t('seasonal.hideMoodTitle')}
        message={t('seasonal.hideMoodMessage')}
        confirmLabel={t('seasonal.hideCta')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          setHideDialogOpen(false);
          hideDailyCheckInForDate(todayISO);
        }}
        onCancel={() => setHideDialogOpen(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  cardMargin: {
    marginBottom: spacing.lg,
  },
  promptBody: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  hintTag: {
    fontSize: 10,
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orbBackdrop: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
});
