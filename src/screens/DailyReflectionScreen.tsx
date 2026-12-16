import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { MoodSelector } from '../components/MoodSelector';
import { DatePickerField } from '../components/DatePickerField';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { PhotoAttachmentsField } from '../components/PhotoAttachmentsField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import {
  GoalCategoryId,
  MediaAttachment,
  PixelMoodId,
} from '../types/domain';
import {
  goalCategoryColors,
  hairline,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { toISODate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'DailyReflection'>;

const TAG_CATEGORIES: GoalCategoryId[] = [
  'health',
  'career',
  'family',
  'finance',
  'learning',
  'experience',
  'growth',
];

export const DailyReflectionScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const reflections = useUIStore(state => state.reflections);
  const saveReflection = useUIStore(state => state.saveReflection);
  const deleteReflection = useUIStore(state => state.deleteReflection);

  const [dateISO, setDateISO] = useState(
    route.params?.dateISO ?? toISODate(new Date()),
  );
  const existing = reflections[`daily:${dateISO}`];

  const [mood, setMood] = useState<PixelMoodId | null>(
    route.params?.presetMood ?? existing?.mood ?? null,
  );
  const [tags, setTags] = useState<GoalCategoryId[]>(existing?.tags ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const [attachments, setAttachments] = useState<MediaAttachment[]>(
    existing?.attachments ?? [],
  );

  // Sync fields when user switches to a different past date
  useEffect(() => {
    const found = reflections[`daily:${dateISO}`];
    if (found) {
      setMood(found.mood);
      setTags(found.tags);
      setNote(found.note);
      setAttachments(found.attachments);
    } else if (dateISO !== route.params?.dateISO) {
      setMood(null);
      setTags([]);
      setNote('');
      setAttachments([]);
    }
  }, [dateISO, reflections, route.params?.dateISO]);

  const toggleTag = (cat: GoalCategoryId) => {
    setTags(prev =>
      prev.includes(cat) ? prev.filter(item => item !== cat) : [...prev, cat],
    );
  };

  const handleSave = () => {
    if (!mood) {
      return;
    }
    saveReflection({
      type: 'daily',
      periodKey: dateISO,
      periodStart: dateISO,
      periodEnd: dateISO,
      mood,
      tags,
      note: note.trim(),
      answers: {},
      attachments,
    });
    navigation.goBack();
  };

  const handleDelete = () => {
    deleteReflection('daily', dateISO);
    navigation.goBack();
  };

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
            label={t('common.save')}
            onPress={handleSave}
            disabled={!mood}
          />
        </View>
      }
    >
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
        >
          <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
        <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
          {t('reflection.dailyTitle')}
        </Text>
        {existing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.delete')}
            onPress={handleDelete}
            style={[styles.iconBtn, styles.alignEnd]}
          >
            <Trash2 size={18} color={colors.danger} strokeWidth={1.75} />
          </Pressable>
        ) : (
          <View style={styles.iconBtn} />
        )}
      </View>

      <DatePickerField
        value={dateISO}
        onChange={setDateISO}
        maxYear={new Date().getFullYear()}
      />

      <Text
        style={[
          typography.titleLarge,
          styles.question,
          { color: colors.textPrimary },
        ]}
      >
        {t('reflection.dailyQuestion')}
      </Text>

      <MoodSelector value={mood} onChange={setMood} />

      <Text
        style={[
          typography.label,
          styles.sectionLabel,
          { color: colors.textSecondary },
        ]}
      >
        {t('reflection.tagsLabel')}
      </Text>
      <View style={styles.tagWrap}>
        {TAG_CATEGORIES.map(cat => {
          const active = tags.includes(cat);
          const color = goalCategoryColors[cat];
          return (
            <Pressable
              key={cat}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              onPress={() => toggleTag(cat)}
              style={[
                styles.tagChip,
                {
                  backgroundColor: active ? `${color}22` : colors.surface,
                  borderColor: active ? color : colors.border,
                },
              ]}
            >
              <View style={[styles.tagDot, { backgroundColor: color }]} />
              <Text
                style={[
                  typography.caption,
                  {
                    color: active ? colors.textPrimary : colors.textSecondary,
                    fontWeight: active ? '600' : '400',
                  },
                ]}
              >
                {t(`yearPlanner.categories.${cat}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label={t('reflection.noteLabel')}
        value={note}
        onChangeText={setNote}
        placeholder={t('reflection.notePlaceholder')}
        multiline
      />

      <PhotoAttachmentsField
        label={t('reflection.photoLabel')}
        attachments={attachments}
        onChange={setAttachments}
        fallbackTone={mood ? pixelMoodColors[mood] : colors.accent}
      />

      <View
        style={[
          styles.wellbeingBox,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('reflection.wellbeingFooter')}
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
  iconBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  question: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  fieldLabel: {
    marginBottom: spacing.xs,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  tagDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoThumb: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wellbeingBox: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
