import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import { Button } from '../components/Button';
import { SegmentedControl } from '../components/SegmentedControl';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MilestoneIcon } from '../components/CategoryIcon';
import { PhotoAttachmentsField } from '../components/PhotoAttachmentsField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import {
  LifeCategoryId,
  MediaAttachment,
  MilestoneIconName,
  MilestoneStatus,
} from '../types/domain';
import {
  hairline,
  milestoneSwatches,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { isValidISODate, toISODate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'MilestoneEditor'>;

const CATEGORIES: LifeCategoryId[] = [
  'childhood',
  'school',
  'university',
  'career',
  'family',
  'travel',
  'achievement',
  'custom',
];

const ICONS: MilestoneIconName[] = [
  'flag',
  'award',
  'briefcase',
  'graduation-cap',
  'heart',
  'compass',
  'home',
  'sparkles',
  'book-open',
  'mountain',
];

export const MilestoneEditorScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { milestoneId, presetDate } = route.params ?? {};
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const milestones = useUIStore(state => state.milestones);
  const createMilestone = useUIStore(state => state.createMilestone);
  const updateMilestone = useUIStore(state => state.updateMilestone);
  const deleteMilestone = useUIStore(state => state.deleteMilestone);

  const existing = useMemo(
    () => milestones.find(m => m.id === milestoneId),
    [milestoneId, milestones],
  );

  const initialTitle = existing?.title ?? '';
  const initialDate = existing?.date ?? presetDate ?? toISODate(new Date());
  const initialEndDate = existing?.endDate ?? '';
  const initialCategory: LifeCategoryId = existing?.category ?? 'achievement';
  const initialColor = existing?.color ?? milestoneSwatches[0];
  const initialIcon: MilestoneIconName = existing?.icon ?? 'flag';
  const initialStatus: MilestoneStatus = existing?.status ?? 'completed';
  const initialNotes = existing?.notes ?? '';
  const initialAttachments = existing?.attachments ?? [];

  const [title, setTitle] = useState(initialTitle);
  const [date, setDate] = useState(initialDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [category, setCategory] = useState<LifeCategoryId>(initialCategory);
  const [color, setColor] = useState(initialColor);
  const [icon, setIcon] = useState<MilestoneIconName>(initialIcon);
  const [status, setStatus] = useState<MilestoneStatus>(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [attachments, setAttachments] =
    useState<MediaAttachment[]>(initialAttachments);

  const [titleError, setTitleError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [unsavedDialogOpen, setUnsavedDialogOpen] = useState(false);

  const isDirty =
    title !== initialTitle ||
    date !== initialDate ||
    endDate !== initialEndDate ||
    category !== initialCategory ||
    color !== initialColor ||
    icon !== initialIcon ||
    status !== initialStatus ||
    notes !== initialNotes ||
    attachments.length !== initialAttachments.length;

  const handleBack = () => {
    if (isDirty) {
      setUnsavedDialogOpen(true);
    } else {
      navigation.goBack();
    }
  };

  const handleSave = async () => {
    let valid = true;
    if (!title.trim()) {
      setTitleError(t('milestoneEditor.validationTitle'));
      valid = false;
    } else {
      setTitleError(null);
    }
    if (!isValidISODate(date.trim())) {
      setDateError(t('milestoneEditor.validationDate'));
      valid = false;
    } else {
      setDateError(null);
    }
    if (!valid) {
      return;
    }

    setSaving(true);
    const payload = {
      title: title.trim(),
      date: date.trim(),
      endDate: isValidISODate(endDate.trim()) ? endDate.trim() : undefined,
      category,
      color,
      icon,
      status,
      notes: notes.trim(),
      attachments,
    };

    if (existing) {
      await updateMilestone({ id: existing.id, ...payload });
    } else {
      await createMilestone(payload);
    }
    setSaving(false);
    navigation.goBack();
  };

  const handleDelete = async () => {
    if (!existing) {
      return;
    }
    setDeleteDialogOpen(false);
    await deleteMilestone(existing.id);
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
            loading={saving}
          />
        </View>
      }
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={handleBack}
          style={styles.iconAction}
        >
          <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
        <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
          {existing
            ? t('milestoneEditor.editTitle')
            : t('milestoneEditor.createTitle')}
        </Text>
        {existing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.delete')}
            onPress={() => setDeleteDialogOpen(true)}
            style={[styles.iconAction, styles.alignEnd]}
          >
            <Trash2 size={18} color={colors.danger} strokeWidth={1.75} />
          </Pressable>
        ) : (
          <View style={styles.iconAction} />
        )}
      </View>

      <View style={styles.formBody}>
        <TextField
          label={t('milestoneEditor.titleLabel')}
          value={title}
          onChangeText={val => {
            setTitle(val);
            if (titleError) {
              setTitleError(null);
            }
          }}
          placeholder={t('milestoneEditor.titlePlaceholder')}
          errorText={titleError}
        />

        <DatePickerField
          label={t('milestoneEditor.dateLabel')}
          value={date}
          onChange={val => {
            setDate(val);
            if (dateError) {
              setDateError(null);
            }
          }}
          errorText={dateError}
        />

        <DatePickerField
          label={t('milestoneEditor.endDateLabel')}
          value={endDate}
          onChange={setEndDate}
          optional
        />

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('milestoneEditor.statusLabel')}
        </Text>
        <View style={styles.sectionGap}>
          <SegmentedControl
            options={[
              {
                value: 'completed' as MilestoneStatus,
                label: t('milestoneEditor.statusCompleted'),
              },
              {
                value: 'upcoming' as MilestoneStatus,
                label: t('milestoneEditor.statusUpcoming'),
              },
            ]}
            value={status}
            onChange={setStatus}
          />
        </View>

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('milestoneEditor.categoryLabel')}
        </Text>
        <View style={styles.chipGrid}>
          {CATEGORIES.map(cat => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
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
                  {t(`categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('milestoneEditor.colorLabel')}
        </Text>
        <View style={styles.swatchRow}>
          {milestoneSwatches.map(hex => {
            const selected = color === hex;
            return (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                style={[
                  styles.swatchOuter,
                  {
                    borderColor: selected ? colors.textPrimary : 'transparent',
                  },
                ]}
              >
                <View style={[styles.swatchInner, { backgroundColor: hex }]} />
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('milestoneEditor.iconLabel')}
        </Text>
        <View style={styles.iconGrid}>
          {ICONS.map(ic => {
            const selected = icon === ic;
            return (
              <Pressable
                key={ic}
                onPress={() => setIcon(ic)}
                style={[
                  styles.iconCell,
                  {
                    backgroundColor: selected
                      ? colors.accentSoft
                      : colors.surface,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                ]}
              >
                <MilestoneIcon
                  name={ic}
                  size={18}
                  color={selected ? color : colors.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>

        <TextField
          label={t('milestoneEditor.notesLabel')}
          value={notes}
          onChangeText={setNotes}
          placeholder={t('milestoneEditor.notesPlaceholder')}
          multiline
        />

        <PhotoAttachmentsField
          label={t('milestoneEditor.photoLabel')}
          attachments={attachments}
          onChange={setAttachments}
          fallbackTone={color}
        />
      </View>

      <ConfirmDialog
        visible={deleteDialogOpen}
        title={t('milestoneEditor.deleteTitle')}
        message={t('milestoneEditor.deleteMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <ConfirmDialog
        visible={unsavedDialogOpen}
        title={t('milestoneEditor.unsavedTitle')}
        message={t('milestoneEditor.unsavedMessage')}
        confirmLabel={t('milestoneEditor.discard')}
        cancelLabel={t('milestoneEditor.keepEditing')}
        destructive
        onConfirm={() => {
          setUnsavedDialogOpen(false);
          navigation.goBack();
        }}
        onCancel={() => setUnsavedDialogOpen(false)}
      />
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
  iconAction: {
    width: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  formBody: {
    marginTop: spacing.sm,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  fieldLabel: {
    marginBottom: spacing.xs,
  },
  sectionGap: {
    marginBottom: spacing.md,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  swatchOuter: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  iconCell: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoArea: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoCard: {
    height: 76,
    borderRadius: radius.sm,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  removeText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
