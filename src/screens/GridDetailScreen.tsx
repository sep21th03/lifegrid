import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SectionHeader } from '../components/SectionHeader';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { MilestoneIcon } from '../components/CategoryIcon';
import {
  AttachmentGallery,
  PhotoAttachmentsField,
} from '../components/PhotoAttachmentsField';
import { MediaAttachment } from '../types/domain';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  formatReadableDate,
  formatShortRange,
  isDateInRange,
} from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'GridDetail'>;

export const GridDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { cell } = route.params;
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();

  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const createMemory = useUIStore(state => state.createMemory);

  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [memTitle, setMemTitle] = useState('');
  const [memBody, setMemBody] = useState('');
  const [memAttachments, setMemAttachments] = useState<MediaAttachment[]>([]);
  const [savingMem, setSavingMem] = useState(false);

  const cellMilestones = useMemo(
    () =>
      milestones.filter(m => isDateInRange(m.date, cell.startDate, cell.endDate)),
    [cell.endDate, cell.startDate, milestones],
  );

  const cellMemories = useMemo(
    () =>
      memories.filter(m => isDateInRange(m.date, cell.startDate, cell.endDate)),
    [cell.endDate, cell.startDate, memories],
  );

  const allAttachments = useMemo(
    () => [
      ...cellMilestones.flatMap(m => m.attachments),
      ...cellMemories.flatMap(m => m.attachments),
    ],
    [cellMemories, cellMilestones],
  );

  const isEmpty = cellMilestones.length === 0 && cellMemories.length === 0;

  const handleSaveMemory = async () => {
    if (!memTitle.trim()) {
      return;
    }
    setSavingMem(true);
    await createMemory({
      title: memTitle.trim(),
      body: memBody.trim(),
      date: cell.startDate,
      category: 'custom',
      attachments: memAttachments,
    });
    setMemTitle('');
    setMemBody('');
    setMemAttachments([]);
    setSavingMem(false);
    setMemoryModalOpen(false);
  };

  return (
    <ScreenContainer scroll edges={['top', 'bottom', 'left', 'right']}>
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
          {t('gridDetail.title')}
        </Text>
        <View style={styles.backBtn} />
      </View>

      {/* Period Summary Card */}
      <View
        style={[
          styles.summaryBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.summaryTop}>
          <Badge
            label={t('gridDetail.periodNumber', {
              unit: t(`dashboard.granularity.${cell.granularity}`),
              index: cell.index + 1,
            })}
            tone={cell.state === 'current' ? 'warning' : 'accent'}
          />
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('gridDetail.ageAtPeriod', {
              years: cell.ageYears,
              months: cell.ageMonths,
            })}
          </Text>
        </View>
        <View style={styles.dateRow}>
          <Calendar size={16} color={colors.textSecondary} strokeWidth={1.75} />
          <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
            {formatShortRange(cell.startDate, cell.endDate, i18n.language)}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionRow}>
        <Button
          label={t('gridDetail.addMilestone')}
          onPress={() =>
            navigation.navigate('MilestoneEditor', {
              presetDate: cell.startDate,
            })
          }
          size="sm"
          leftIcon={<Flag size={14} color={colors.accentText} strokeWidth={2} />}
          style={styles.flex1}
        />
        <Button
          label={t('gridDetail.addMemory')}
          onPress={() => setMemoryModalOpen(true)}
          variant="secondary"
          size="sm"
          leftIcon={<Plus size={14} color={colors.textPrimary} strokeWidth={2} />}
          style={styles.flex1}
        />
      </View>

      {isEmpty ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={
              <Sparkles size={22} color={colors.textSecondary} strokeWidth={1.6} />
            }
            title={t('gridDetail.emptyTitle')}
            body={t('gridDetail.emptyBody')}
            actionLabel={t('gridDetail.addMemory')}
            onActionPress={() => setMemoryModalOpen(true)}
          />
        </View>
      ) : (
        <>
          {cellMilestones.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title={t('gridDetail.milestonesSection')} />
              <View style={styles.stack}>
                {cellMilestones.map(ms => (
                  <Pressable
                    key={ms.id}
                    onPress={() =>
                      navigation.navigate('MilestoneEditor', {
                        milestoneId: ms.id,
                      })
                    }
                    style={[
                      styles.entryCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.entryHeader}>
                      <MilestoneIcon name={ms.icon} size={16} color={ms.color} />
                      <Text
                        style={[
                          typography.titleSmall,
                          styles.flex1,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {ms.title}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textTertiary },
                        ]}
                      >
                        {formatReadableDate(ms.date, i18n.language)}
                      </Text>
                    </View>
                    {ms.notes ? (
                      <Text
                        style={[
                          typography.bodySmall,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {ms.notes}
                      </Text>
                    ) : null}
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {cellMemories.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title={t('gridDetail.memoriesSection')} />
              <View style={styles.stack}>
                {cellMemories.map(mem => (
                  <View
                    key={mem.id}
                    style={[
                      styles.entryCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.entryHeader}>
                      <Text
                        style={[
                          typography.titleSmall,
                          styles.flex1,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {mem.title}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textTertiary },
                        ]}
                      >
                        {formatReadableDate(mem.date, i18n.language)}
                      </Text>
                    </View>
                    {mem.body ? (
                      <Text
                        style={[
                          typography.bodySmall,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {mem.body}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {allAttachments.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title={t('gridDetail.attachmentsSection')} />
              <AttachmentGallery attachments={allAttachments} tileSize={96} />
            </View>
          ) : null}
        </>
      )}

      {/* Quick Add Memory Sheet */}
      <ModalSheet
        visible={memoryModalOpen}
        title={t('gridDetail.quickMemoryTitle')}
        onClose={() => setMemoryModalOpen(false)}
      >
        <TextField
          label={t('milestoneEditor.titleLabel')}
          value={memTitle}
          onChangeText={setMemTitle}
          placeholder={t('gridDetail.quickMemoryTitlePlaceholder')}
        />
        <TextField
          label={t('gridDetail.notesSection')}
          value={memBody}
          onChangeText={setMemBody}
          placeholder={t('gridDetail.quickMemoryBodyPlaceholder')}
          multiline
        />
        <PhotoAttachmentsField
          label={t('milestoneEditor.photoLabel')}
          attachments={memAttachments}
          onChange={setMemAttachments}
        />
        <Button
          label={t('common.save')}
          onPress={handleSaveMemory}
          loading={savingMem}
          disabled={!memTitle.trim()}
        />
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
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  summaryBox: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  flex1: {
    flex: 1,
  },
  emptyWrap: {
    marginTop: spacing.xl,
  },
  section: {
    marginTop: spacing.xl,
  },
  stack: {
    gap: spacing.sm,
  },
  entryCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  attachmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  attachmentTile: {
    width: 148,
    height: 112,
    borderRadius: radius.sm,
    borderWidth: hairline,
    padding: spacing.sm,
    justifyContent: 'space-between',
  },
  attachmentCaption: {
    color: '#FFFFFF',
  },
});
