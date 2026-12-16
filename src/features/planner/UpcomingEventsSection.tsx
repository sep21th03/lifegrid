import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  CalendarPlus,
  CheckSquare,
  Plus,
  Sparkles,
  Square,
  Sun,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useUIStore } from '../../services/uiStore';
import { PlannedEvent, PlannedTaskItem } from '../../types/domain';
import { SectionHeader } from '../../components/SectionHeader';
import { Divider } from '../../components/Divider';
import { ModalSheet } from '../../components/ModalSheet';
import { TextField } from '../../components/TextField';
import { DatePickerField } from '../../components/DatePickerField';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { hairline, radius, spacing, touchTarget } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { getUpcomingHolidays } from '../../utils/holidayUtils';
import { formatReadableDate, isValidISODate, toISODate } from '../../utils/dateUtils';

export const UpcomingEventsSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();

  const plannedEvents = useUIStore(state => state.plannedEvents);
  const savePlannedEvent = useUIStore(state => state.savePlannedEvent);
  const togglePlannedTask = useUIStore(state => state.togglePlannedTask);
  const deletePlannedEvent = useUIStore(state => state.deletePlannedEvent);

  const holidays = useMemo(() => getUpcomingHolidays(), []);

  // Planner Modal state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState(toISODate(new Date()));
  const [planTag, setPlanTag] =
    useState<PlannedEvent['holidayTag']>('custom');
  const [planNotes, setPlanNotes] = useState('');
  const [checklist, setChecklist] = useState<PlannedTaskItem[]>([]);
  const [newTaskText, setNewTaskText] = useState('');

  const openNewPlan = (preset?: {
    title: string;
    date: string;
    tag: PlannedEvent['holidayTag'];
  }) => {
    setEditingId(undefined);
    setPlanTitle(preset?.title ?? '');
    setPlanDate(preset?.date ?? toISODate(new Date()));
    setPlanTag(preset?.tag ?? 'custom');
    setPlanNotes('');
    setChecklist([]);
    setNewTaskText('');
    setSheetOpen(true);
  };

  const openEditPlan = (event: PlannedEvent) => {
    setEditingId(event.id);
    setPlanTitle(event.title);
    setPlanDate(event.date);
    setPlanTag(event.holidayTag ?? 'custom');
    setPlanNotes(event.notes);
    setChecklist([...event.checklist]);
    setNewTaskText('');
    setSheetOpen(true);
  };

  const handleAddChecklistItem = () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) {
      return;
    }
    setChecklist(prev => [
      ...prev,
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: trimmed,
        done: false,
      },
    ]);
    setNewTaskText('');
  };

  const handleSavePlan = () => {
    if (!planTitle.trim() || !isValidISODate(planDate)) {
      return;
    }
    savePlannedEvent({
      id: editingId,
      title: planTitle.trim(),
      date: planDate,
      holidayTag: planTag,
      notes: planNotes.trim(),
      checklist,
    });
    setSheetOpen(false);
  };

  const lunarZodiac =
    i18n.language === 'vi'
      ? holidays.lunarNewYear.zodiacVi
      : holidays.lunarNewYear.zodiacEn;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('planner.sectionTitle')}
        actionLabel={t('planner.newPlan')}
        onActionPress={() => openNewPlan()}
      />

      {/* Solar New Year & Lunar New Year Countdown Cards */}
      <View style={styles.holidayRow}>
        <View
          style={[
            styles.holidayCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.holidayTop}>
            <Sun size={16} color={colors.accent} strokeWidth={1.9} />
            <Text
              numberOfLines={1}
              style={[
                typography.label,
                styles.flex1,
                { color: colors.textTertiary },
              ]}
            >
              {t('planner.solarNewYear')}
            </Text>
          </View>
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {t('common.daysCount', {
              count: holidays.solarNewYear.daysRemaining,
            })}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {formatReadableDate(holidays.solarNewYear.dateISO)}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              openNewPlan({
                title: t('planner.solarPlanPreset', {
                  year: holidays.solarNewYear.year,
                }),
                date: holidays.solarNewYear.dateISO,
                tag: 'solar-new-year',
              })
            }
            style={[
              styles.planChip,
              { backgroundColor: colors.accentSoft, borderColor: colors.border },
            ]}
          >
            <CalendarPlus size={13} color={colors.accent} strokeWidth={2} />
            <Text
              style={[
                typography.caption,
                styles.planChipText,
                { color: colors.accent },
              ]}
            >
              {t('planner.scheduleCta')}
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.holidayCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.holidayTop}>
            <Sparkles size={16} color={colors.currentCell} strokeWidth={1.9} />
            <Text
              numberOfLines={1}
              style={[
                typography.label,
                styles.flex1,
                { color: colors.textTertiary },
              ]}
            >
              {t('planner.lunarNewYear')}
            </Text>
          </View>
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {t('common.daysCount', {
              count: holidays.lunarNewYear.daysRemaining,
            })}
          </Text>
          <Text
            numberOfLines={1}
            style={[typography.caption, { color: colors.textSecondary }]}
          >
            {formatReadableDate(holidays.lunarNewYear.dateISO)}
            {lunarZodiac ? ` · ${lunarZodiac}` : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              openNewPlan({
                title: t('planner.lunarPlanPreset', {
                  year: holidays.lunarNewYear.year,
                }),
                date: holidays.lunarNewYear.dateISO,
                tag: 'lunar-new-year',
              })
            }
            style={[
              styles.planChip,
              { backgroundColor: colors.warningSoft, borderColor: colors.border },
            ]}
          >
            <CalendarPlus
              size={13}
              color={colors.currentCell}
              strokeWidth={2}
            />
            <Text
              style={[
                typography.caption,
                styles.planChipText,
                { color: colors.currentCell },
              ]}
            >
              {t('planner.scheduleCta')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Scheduled Plans List */}
      {plannedEvents.length > 0 ? (
        <View
          style={[
            styles.planListBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {plannedEvents.map((ev, idx) => {
            const doneCount = ev.checklist.filter(c => c.done).length;
            return (
              <React.Fragment key={ev.id}>
                {idx > 0 ? <Divider /> : null}
                <View style={styles.planItem}>
                  <Pressable
                    onPress={() => openEditPlan(ev)}
                    style={styles.planItemHeader}
                  >
                    <View style={styles.flex1}>
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.titleSmall,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {ev.title}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {formatReadableDate(ev.date)}
                      </Text>
                    </View>
                    {ev.checklist.length > 0 ? (
                      <Badge
                        label={`${doneCount}/${ev.checklist.length}`}
                        tone={
                          doneCount === ev.checklist.length
                            ? 'success'
                            : 'accent'
                        }
                      />
                    ) : null}
                  </Pressable>

                  {ev.notes ? (
                    <Text
                      numberOfLines={2}
                      style={[
                        typography.bodySmall,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {ev.notes}
                    </Text>
                  ) : null}

                  {ev.checklist.length > 0 ? (
                    <View style={styles.inlineChecklist}>
                      {ev.checklist.map(task => (
                        <Pressable
                          key={task.id}
                          onPress={() => togglePlannedTask(ev.id, task.id)}
                          style={styles.checkRow}
                        >
                          {task.done ? (
                            <CheckSquare
                              size={16}
                              color={colors.success}
                              strokeWidth={1.9}
                            />
                          ) : (
                            <Square
                              size={16}
                              color={colors.textTertiary}
                              strokeWidth={1.75}
                            />
                          )}
                          <Text
                            style={[
                              typography.bodySmall,
                              styles.flex1,
                              task.done && styles.doneText,
                              {
                                color: task.done
                                  ? colors.textTertiary
                                  : colors.textPrimary,
                              },
                            ]}
                          >
                            {task.text}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              </React.Fragment>
            );
          })}
        </View>
      ) : null}

      {/* Create / Edit Plan ModalSheet */}
      <ModalSheet
        visible={sheetOpen}
        title={
          editingId ? t('planner.editPlanTitle') : t('planner.createPlanTitle')
        }
        onClose={() => setSheetOpen(false)}
      >
        <TextField
          label={t('planner.planTitleLabel')}
          value={planTitle}
          onChangeText={setPlanTitle}
          placeholder={t('planner.planTitlePlaceholder')}
        />

        <DatePickerField
          label={t('planner.planDateLabel')}
          value={planDate}
          onChange={setPlanDate}
        />

        <TextField
          label={t('planner.planNotesLabel')}
          value={planNotes}
          onChangeText={setPlanNotes}
          placeholder={t('planner.planNotesPlaceholder')}
          multiline
        />

        <Text
          style={[
            typography.label,
            styles.checklistLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('planner.checklistLabel')}
        </Text>

        <View style={styles.addTaskRow}>
          <TextInput
            value={newTaskText}
            onChangeText={setNewTaskText}
            placeholder={t('planner.checklistPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            onSubmitEditing={handleAddChecklistItem}
            style={[
              typography.bodySmall,
              styles.addTaskInput,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleAddChecklistItem}
            style={[
              styles.addTaskBtn,
              { backgroundColor: colors.accent },
            ]}
          >
            <Plus size={18} color={colors.accentText} strokeWidth={2.2} />
          </Pressable>
        </View>

        {checklist.length > 0 ? (
          <View style={styles.sheetChecklist}>
            {checklist.map(item => (
              <View
                key={item.id}
                style={[
                  styles.sheetTaskRow,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() =>
                    setChecklist(prev =>
                      prev.map(tItem =>
                        tItem.id === item.id
                          ? { ...tItem, done: !tItem.done }
                          : tItem,
                      ),
                    )
                  }
                  style={styles.flex1Row}
                >
                  {item.done ? (
                    <CheckSquare
                      size={16}
                      color={colors.success}
                      strokeWidth={1.9}
                    />
                  ) : (
                    <Square
                      size={16}
                      color={colors.textTertiary}
                      strokeWidth={1.75}
                    />
                  )}
                  <Text
                    style={[
                      typography.bodySmall,
                      styles.flex1,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {item.text}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setChecklist(prev => prev.filter(i => i.id !== item.id))
                  }
                  hitSlop={8}
                >
                  <X size={15} color={colors.textTertiary} strokeWidth={1.75} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.sheetActions}>
          {editingId ? (
            <Button
              label={t('common.delete')}
              variant="danger"
              size="sm"
              leftIcon={
                <Trash2 size={15} color={colors.danger} strokeWidth={1.75} />
              }
              onPress={() => {
                deletePlannedEvent(editingId);
                setSheetOpen(false);
              }}
            />
          ) : null}
          <Button
            label={t('common.save')}
            onPress={handleSavePlan}
            disabled={!planTitle.trim()}
            style={styles.flex1}
          />
        </View>
      </ModalSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
  },
  holidayRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  holidayCard: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
  holidayTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flex1: {
    flex: 1,
  },
  flex1Row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  planChip: {
    marginTop: spacing.xxs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: hairline,
  },
  planChipText: {
    fontWeight: '600',
  },
  planListBox: {
    marginTop: spacing.sm,
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  planItem: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  planItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  inlineChecklist: {
    marginTop: spacing.xxs,
    gap: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  doneText: {
    textDecorationLine: 'line-through',
  },
  checklistLabel: {
    marginBottom: spacing.xs,
  },
  addTaskRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  addTaskInput: {
    flex: 1,
    minHeight: touchTarget.min,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
  },
  addTaskBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetChecklist: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  sheetTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: hairline,
    gap: spacing.xs,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
