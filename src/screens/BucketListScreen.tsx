import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Circle,
  Compass,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import {
  AttachmentGallery,
  PhotoAttachmentsField,
} from '../components/PhotoAttachmentsField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import {
  BucketListItem,
  GoalCategoryId,
  MediaAttachment,
} from '../types/domain';
import {
  goalCategoryColors,
  hairline,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { formatReadableDate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'BucketList'>;

const CATEGORIES: GoalCategoryId[] = [
  'experience',
  'health',
  'career',
  'learning',
  'family',
  'finance',
  'growth',
];

export const BucketListScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const bucketList = useUIStore(state => state.bucketList);
  const saveBucketItem = useUIStore(state => state.saveBucketItem);
  const toggleBucketItem = useUIStore(state => state.toggleBucketItem);
  const convertBucketToMilestone = useUIStore(
    state => state.convertBucketToMilestone,
  );
  const deleteBucketItem = useUIStore(state => state.deleteBucketItem);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BucketListItem | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategoryId>('experience');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setCategory('experience');
    setDeadline('');
    setNotes('');
    setAttachments([]);
    setSheetOpen(true);
  };

  const openEdit = (item: BucketListItem) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setDeadline(item.deadline ?? '');
    setNotes(item.notes);
    setAttachments(item.attachments);
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) {
      return;
    }
    saveBucketItem({
      id: editing?.id,
      title: title.trim(),
      category,
      deadline: deadline || undefined,
      notes: notes.trim(),
      attachments,
    });
    setSheetOpen(false);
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
          {t('bucketList.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('bucketList.newItem')}
          onPress={openNew}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.accentText} strokeWidth={2.2} />
        </Pressable>
      </View>

      <Text
        style={[
          typography.bodySmall,
          styles.subtitle,
          { color: colors.textSecondary },
        ]}
      >
        {t('bucketList.subtitle')}
      </Text>

      {bucketList.length === 0 ? (
        <EmptyState
          icon={
            <Compass size={22} color={colors.textSecondary} strokeWidth={1.6} />
          }
          title={t('bucketList.emptyTitle')}
          body={t('bucketList.emptyBody')}
          actionLabel={t('bucketList.newItem')}
          onActionPress={openNew}
        />
      ) : (
        <View style={styles.list}>
          {bucketList.map(item => {
            const catColor = goalCategoryColors[item.category];
            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <Pressable
                    onPress={() => toggleBucketItem(item.id)}
                    hitSlop={8}
                  >
                    {item.completed ? (
                      <CheckCircle2
                        size={22}
                        color={colors.success}
                        strokeWidth={2}
                      />
                    ) : (
                      <Circle
                        size={22}
                        color={colors.textTertiary}
                        strokeWidth={1.75}
                      />
                    )}
                  </Pressable>
                  <Pressable onPress={() => openEdit(item)} style={styles.flex1}>
                    <Text
                      style={[
                        typography.titleSmall,
                        item.completed && styles.strike,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge
                        label={t(`yearPlanner.categories.${item.category}`)}
                        dotColor={catColor}
                      />
                      {item.deadline ? (
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textTertiary },
                          ]}
                        >
                          {formatReadableDate(item.deadline)}
                        </Text>
                      ) : null}
                      {item.convertedMilestoneId ? (
                        <Badge
                          label={t('bucketList.convertedBadge')}
                          tone="success"
                        />
                      ) : null}
                    </View>
                  </Pressable>
                </View>

                {item.notes ? (
                  <Text
                    numberOfLines={2}
                    style={[
                      typography.bodySmall,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {item.notes}
                  </Text>
                ) : null}

                {item.attachments.length > 0 ? (
                  <AttachmentGallery
                    attachments={item.attachments}
                    tileSize={60}
                  />
                ) : null}

                {item.completed && !item.convertedMilestoneId ? (
                  <Button
                    label={t('bucketList.convertToMilestone')}
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <Award size={15} color={colors.accent} strokeWidth={1.9} />
                    }
                    onPress={() => convertBucketToMilestone(item.id)}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <ModalSheet
        visible={sheetOpen}
        title={
          editing ? t('bucketList.editTitle') : t('bucketList.createTitle')
        }
        onClose={() => setSheetOpen(false)}
      >
        <TextField
          label={t('bucketList.titleLabel')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('bucketList.titlePlaceholder')}
        />

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('yearPlanner.categoryLabel')}
        </Text>
        <View style={styles.wrapRow}>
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
                    { color: active ? colors.accent : colors.textSecondary },
                  ]}
                >
                  {t(`yearPlanner.categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DatePickerField
          label={t('yearPlanner.deadlineLabel')}
          value={deadline}
          onChange={setDeadline}
          optional
        />

        <TextField
          label={t('yearPlanner.notesLabel')}
          value={notes}
          onChangeText={setNotes}
          placeholder={t('yearPlanner.notesPlaceholder')}
          multiline
        />

        <PhotoAttachmentsField
          label={t('milestoneEditor.photoLabel')}
          attachments={attachments}
          onChange={setAttachments}
        />

        <View style={styles.sheetActions}>
          {editing ? (
            <Button
              label={t('common.delete')}
              variant="danger"
              size="sm"
              leftIcon={
                <Trash2 size={15} color={colors.danger} strokeWidth={1.75} />
              }
              onPress={() => {
                deleteBucketItem(editing.id);
                setSheetOpen(false);
              }}
            />
          ) : null}
          <Button
            label={t('common.save')}
            onPress={handleSave}
            disabled={!title.trim()}
            style={styles.flex1}
          />
        </View>
      </ModalSheet>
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
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    marginBottom: spacing.lg,
  },
  list: {
    gap: spacing.sm,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  strike: {
    textDecorationLine: 'line-through',
    opacity: 0.65,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  fieldLabel: {
    marginBottom: spacing.xs,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
