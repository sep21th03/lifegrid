import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Hourglass,
  Lock,
  MailOpen,
  Plus,
  Trash2,
  Unlock,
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
  MediaAttachment,
  TimeCapsule,
  TimeCapsuleStatus,
} from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  addDays,
  diffDays,
  formatReadableDate,
  parseISODate,
  toISODate,
} from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'TimeCapsule'>;

function getCapsuleStatus(capsule: TimeCapsule, todayISO: string): TimeCapsuleStatus {
  if (capsule.openedAt) {
    return 'opened';
  }
  if (capsule.openDate <= todayISO) {
    return 'ready';
  }
  return 'locked';
}

export const TimeCapsuleScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const timeCapsules = useUIStore(state => state.timeCapsules);
  const createTimeCapsule = useUIStore(state => state.createTimeCapsule);
  const openTimeCapsule = useUIStore(state => state.openTimeCapsule);
  const deleteTimeCapsule = useUIStore(state => state.deleteTimeCapsule);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [openDate, setOpenDate] = useState(
    toISODate(addDays(new Date(), 180)),
  );
  const [readingCapsule, setReadingCapsule] = useState<TimeCapsule | null>(null);

  const today = new Date();
  const todayISO = toISODate(today);

  const handleSeal = () => {
    if (!title.trim() || !body.trim()) {
      return;
    }
    createTimeCapsule({
      title: title.trim(),
      body: body.trim(),
      openDate,
      attachments,
    });
    setTitle('');
    setBody('');
    setAttachments([]);
    setCreateOpen(false);
  };

  const handleOpenCapsule = (capsule: TimeCapsule) => {
    openTimeCapsule(capsule.id);
    setReadingCapsule({ ...capsule, openedAt: capsule.openedAt ?? todayISO });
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
          {t('timeCapsule.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('timeCapsule.newCapsule')}
          onPress={() => setCreateOpen(true)}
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
        {t('timeCapsule.subtitle')}
      </Text>

      {timeCapsules.length === 0 ? (
        <EmptyState
          icon={
            <Hourglass
              size={22}
              color={colors.textSecondary}
              strokeWidth={1.6}
            />
          }
          title={t('timeCapsule.emptyTitle')}
          body={t('timeCapsule.emptyBody')}
          actionLabel={t('timeCapsule.newCapsule')}
          onActionPress={() => setCreateOpen(true)}
        />
      ) : (
        <View style={styles.list}>
          {timeCapsules.map(cap => {
            const status = getCapsuleStatus(cap, todayISO);
            const daysLeft = Math.max(0, diffDays(today, parseISODate(cap.openDate)));

            return (
              <View
                key={cap.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor:
                      status === 'ready' ? colors.accent : colors.border,
                  },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.iconRow}>
                    {status === 'locked' ? (
                      <Lock
                        size={17}
                        color={colors.textSecondary}
                        strokeWidth={1.8}
                      />
                    ) : status === 'ready' ? (
                      <Unlock
                        size={17}
                        color={colors.accent}
                        strokeWidth={1.9}
                      />
                    ) : (
                      <MailOpen
                        size={17}
                        color={colors.success}
                        strokeWidth={1.8}
                      />
                    )}
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.titleSmall,
                        styles.flex1,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {cap.title}
                    </Text>
                  </View>

                  <Badge
                    label={
                      status === 'locked'
                        ? t('timeCapsule.statusLocked')
                        : status === 'ready'
                          ? t('timeCapsule.statusReady')
                          : t('timeCapsule.statusOpened')
                    }
                    tone={
                      status === 'ready'
                        ? 'accent'
                        : status === 'opened'
                          ? 'success'
                          : 'neutral'
                    }
                  />
                </View>

                <Text
                  style={[typography.caption, { color: colors.textTertiary }]}
                >
                  {t('timeCapsule.writtenOn', {
                    date: formatReadableDate(cap.createdAt),
                  })}
                </Text>

                {status === 'locked' ? (
                  <View
                    style={[
                      styles.lockedBox,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodySmall,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t('timeCapsule.countdownText', {
                        days: daysLeft,
                        date: formatReadableDate(cap.openDate),
                      })}
                    </Text>
                  </View>
                ) : null}

                {status === 'ready' ? (
                  <Button
                    label={t('timeCapsule.openNowCta')}
                    size="sm"
                    onPress={() => handleOpenCapsule(cap)}
                  />
                ) : null}

                {status === 'opened' ? (
                  <Pressable onPress={() => setReadingCapsule(cap)}>
                    <Text
                      numberOfLines={3}
                      style={[
                        typography.bodySmall,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {cap.body}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <View
        style={[
          styles.noteBox,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('timeCapsule.backupNotice')}
        </Text>
      </View>

      {/* Create Capsule Sheet */}
      <ModalSheet
        visible={createOpen}
        title={t('timeCapsule.createTitle')}
        onClose={() => setCreateOpen(false)}
      >
        <TextField
          label={t('timeCapsule.titleLabel')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('timeCapsule.titlePlaceholder')}
        />
        <DatePickerField
          label={t('timeCapsule.openDateLabel')}
          value={openDate}
          onChange={setOpenDate}
          minYear={new Date().getFullYear()}
          maxYear={new Date().getFullYear() + 50}
        />
        <TextField
          label={t('timeCapsule.bodyLabel')}
          value={body}
          onChangeText={setBody}
          placeholder={t('timeCapsule.bodyPlaceholder')}
          multiline
        />
        <PhotoAttachmentsField
          label={t('milestoneEditor.photoLabel')}
          attachments={attachments}
          onChange={setAttachments}
        />
        <Button
          label={t('timeCapsule.sealCta')}
          onPress={handleSeal}
          disabled={!title.trim() || !body.trim()}
        />
      </ModalSheet>

      {/* Read Opened Capsule Sheet */}
      <ModalSheet
        visible={readingCapsule !== null}
        title={readingCapsule?.title ?? ''}
        onClose={() => setReadingCapsule(null)}
      >
        {readingCapsule ? (
          <View style={styles.readBody}>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {t('timeCapsule.writtenOn', {
                date: formatReadableDate(readingCapsule.createdAt),
              })}
            </Text>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {readingCapsule.body}
            </Text>
            {readingCapsule.attachments.length > 0 ? (
              <AttachmentGallery
                attachments={readingCapsule.attachments}
                tileSize={92}
              />
            ) : null}
            <Button
              label={t('common.delete')}
              variant="danger"
              size="sm"
              leftIcon={
                <Trash2 size={15} color={colors.danger} strokeWidth={1.75} />
              }
              onPress={() => {
                deleteTimeCapsule(readingCapsule.id);
                setReadingCapsule(null);
              }}
            />
          </View>
        ) : null}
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
    gap: spacing.xs,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  lockedBox: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: 4,
  },
  noteBox: {
    marginTop: spacing.xl,
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  readBody: {
    gap: spacing.md,
  },
});
