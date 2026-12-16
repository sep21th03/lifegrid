import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { SectionHeader } from '../components/SectionHeader';
import { Divider } from '../components/Divider';
import { PhotoAttachmentsField } from '../components/PhotoAttachmentsField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useLifeSummary } from '../hooks/useLifeSummary';
import { useUIStore } from '../services/uiStore';
import { MediaAttachment } from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  addDays,
  formatShortRange,
  getStartOfWeek,
  toISODate,
} from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'WeeklyJournal'>;

export const WeeklyJournalScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const summary = useLifeSummary();

  const journals = useUIStore(state => state.journals);
  const saveWeeklyJournal = useUIStore(state => state.saveWeeklyJournal);

  const defaultWeekStart = useMemo(() => {
    if (route.params?.weekStartDate) {
      return route.params.weekStartDate;
    }
    return toISODate(getStartOfWeek(new Date()));
  }, [route.params?.weekStartDate]);

  const weekEnd = useMemo(() => {
    const start = new Date(`${defaultWeekStart}T00:00:00`);
    return toISODate(addDays(start, 6));
  }, [defaultWeekStart]);

  const existingEntry = useMemo(
    () => journals.find(j => j.weekStartDate === defaultWeekStart),
    [defaultWeekStart, journals],
  );

  const [highlight, setHighlight] = useState(existingEntry?.highlight ?? '');
  const [lessonLearned, setLessonLearned] = useState(
    existingEntry?.lessonLearned ?? '',
  );
  const [freeNotes, setFreeNotes] = useState(existingEntry?.freeNotes ?? '');
  const [nextWeekIntention, setNextWeekIntention] = useState(
    existingEntry?.nextWeekIntention ?? '',
  );
  const [attachments, setAttachments] = useState<MediaAttachment[]>(
    existingEntry?.attachments ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await saveWeeklyJournal({
      id: existingEntry?.id,
      weekStartDate: defaultWeekStart,
      weekEndDate: weekEnd,
      weekNumberInLife: summary.weeksLived + 1,
      highlight: highlight.trim(),
      lessonLearned: lessonLearned.trim(),
      freeNotes: freeNotes.trim(),
      nextWeekIntention: nextWeekIntention.trim(),
      attachments,
    });
    setSaving(false);
    setSavedNotice(true);
  };

  const pastEntries = useMemo(
    () => journals.filter(j => j.weekStartDate !== defaultWeekStart).slice(0, 4),
    [defaultWeekStart, journals],
  );

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      footer={
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.background, borderTopColor: colors.border },
          ]}
        >
          <Button
            label={t('weeklyJournal.saveEntry')}
            onPress={handleSave}
            loading={saving}
            leftIcon={
              savedNotice ? (
                <Check size={16} color={colors.accentText} strokeWidth={2} />
              ) : undefined
            }
          />
        </View>
      }
    >
      {/* Top Bar */}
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
          {t('weeklyJournal.title')}
        </Text>
        <View style={styles.backBtn}>
          {savedNotice ? (
            <Badge label={t('weeklyJournal.savedBadge')} tone="success" />
          ) : null}
        </View>
      </View>

      {/* Current Week Banner */}
      <View
        style={[
          styles.weekBanner,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[typography.label, { color: colors.accent }]}>
          {t('weeklyJournal.subtitle', { week: summary.weeksLived + 1 })}
        </Text>
        <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
          {formatShortRange(defaultWeekStart, weekEnd, i18n.language)}
        </Text>
      </View>

      {/* Prompts */}
      <View style={styles.form}>
        <TextField
          label={t('weeklyJournal.highlightLabel')}
          value={highlight}
          onChangeText={val => {
            setHighlight(val);
            setSavedNotice(false);
          }}
          placeholder={t('weeklyJournal.highlightPlaceholder')}
          multiline
        />

        <TextField
          label={t('weeklyJournal.lessonLabel')}
          value={lessonLearned}
          onChangeText={val => {
            setLessonLearned(val);
            setSavedNotice(false);
          }}
          placeholder={t('weeklyJournal.lessonPlaceholder')}
          multiline
        />

        <TextField
          label={t('weeklyJournal.freeNotesLabel')}
          value={freeNotes}
          onChangeText={val => {
            setFreeNotes(val);
            setSavedNotice(false);
          }}
          placeholder={t('weeklyJournal.freeNotesPlaceholder')}
          multiline
        />

        <TextField
          label={t('weeklyJournal.intentionLabel')}
          value={nextWeekIntention}
          onChangeText={val => {
            setNextWeekIntention(val);
            setSavedNotice(false);
          }}
          placeholder={t('weeklyJournal.intentionPlaceholder')}
        />

        <PhotoAttachmentsField
          label={t('weeklyJournal.photoLabel')}
          attachments={attachments}
          onChange={next => {
            setAttachments(next);
            setSavedNotice(false);
          }}
        />

        <View
          style={[
            styles.gentleNote,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {t('weeklyJournal.gentleFooter')}
          </Text>
        </View>
      </View>

      {/* Previous Reflections */}
      {pastEntries.length > 0 ? (
        <View style={styles.pastSection}>
          <SectionHeader title={t('weeklyJournal.recentEntries')} />
          <View
            style={[
              styles.pastBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {pastEntries.map((entry, idx) => (
              <React.Fragment key={entry.id}>
                {idx > 0 ? <Divider /> : null}
                <View style={styles.pastItem}>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {formatShortRange(
                      entry.weekStartDate,
                      entry.weekEndDate,
                      i18n.language,
                    )}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[
                      typography.bodySmall,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {entry.highlight || entry.lessonLearned}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>
      ) : null}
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
    minWidth: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  weekBanner: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.xxs,
  },
  form: {
    marginTop: spacing.lg,
  },
  photoLabel: {
    marginBottom: spacing.xs,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoBox: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gentleNote: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  pastSection: {
    marginTop: spacing.xl,
  },
  pastBox: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  pastItem: {
    padding: spacing.md,
    gap: spacing.xxs,
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
