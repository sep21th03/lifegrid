import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useUIStore } from '../../services/uiStore';
import { MoodIcon, MoodSelector } from '../../components/MoodSelector';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { hairline, pixelMoodColors, radius, spacing } from '../../theme/tokens';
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
        <Pressable
          onLongPress={() => setHideDialogOpen(true)}
          delayLongPress={400}
          style={[
            styles.completedCard,
            {
              backgroundColor: colors.surface,
              borderColor: moodColor,
            },
          ]}
        >
          <View
            style={[styles.completedIconBox, { backgroundColor: moodColor }]}
          >
            <MoodIcon mood={todayReflection.mood} size={18} color="#FFFFFF" />
          </View>
          <View style={styles.flex1}>
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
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
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Pencil size={13} color={colors.textPrimary} strokeWidth={1.9} />
            <Text style={[typography.caption, { color: colors.textPrimary }]}>
              {t('common.edit')}
            </Text>
          </Pressable>
        </Pressable>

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
      <Pressable
        onLongPress={() => setHideDialogOpen(true)}
        delayLongPress={400}
        style={[
          styles.promptCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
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
      </Pressable>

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
  promptCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.lg,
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
  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  completedIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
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
    paddingVertical: 7,
    borderRadius: radius.xs,
    borderWidth: hairline,
  },
});
