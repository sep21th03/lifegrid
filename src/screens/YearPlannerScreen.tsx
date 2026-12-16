import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Plus,
  Target,
  Trash2,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { ProgressBar } from '../components/ProgressBar';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import {
  GoalCategoryId,
  GoalPeriod,
  GoalTrackingType,
  PlannerGoal,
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

type Props = NativeStackScreenProps<RootStackParamList, 'YearPlanner'>;

const GOAL_CATEGORIES: GoalCategoryId[] = [
  'health',
  'finance',
  'career',
  'learning',
  'family',
  'experience',
  'growth',
];

function getPeriodKey(period: GoalPeriod): string {
  const now = new Date();
  const y = now.getFullYear();
  if (period === 'year') {
    return String(y);
  }
  const m = String(now.getMonth() + 1).padStart(2, '0');
  if (period === 'month') {
    return `${y}-${m}`;
  }
  const startOfYear = new Date(y, 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86_400_000 +
      startOfYear.getDay() +
      1) /
      7,
  );
  return `${y}-W${String(weekNum).padStart(2, '0')}`;
}

export const YearPlannerScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const goals = useUIStore(state => state.goals);
  const saveGoal = useUIStore(state => state.saveGoal);
  const logGoalProgress = useUIStore(state => state.logGoalProgress);
  const toggleGoalComplete = useUIStore(state => state.toggleGoalComplete);
  const deleteGoal = useUIStore(state => state.deleteGoal);

  const [period, setPeriod] = useState<GoalPeriod>(
    route.params?.initialPeriod ?? 'year',
  );
  const [filterCategory, setFilterCategory] = useState<GoalCategoryId | 'all'>(
    'all',
  );

  // Create / Edit Goal Sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<PlannerGoal | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategoryId>('health');
  const [trackingType, setTrackingType] =
    useState<GoalTrackingType>('numeric');
  const [targetValue, setTargetValue] = useState('12');
  const [unit, setUnit] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');

  const filteredGoals = useMemo(
    () =>
      goals.filter(g => {
        if (g.period !== period) {
          return false;
        }
        if (filterCategory !== 'all' && g.category !== filterCategory) {
          return false;
        }
        return true;
      }),
    [filterCategory, goals, period],
  );

  const openNewGoal = () => {
    setEditingGoal(null);
    setTitle('');
    setCategory(filterCategory === 'all' ? 'health' : filterCategory);
    setTrackingType('numeric');
    setTargetValue('10');
    setUnit('');
    setDeadline('');
    setNotes('');
    setSheetOpen(true);
  };

  const openEditGoal = (goal: PlannerGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setCategory(goal.category);
    setTrackingType(goal.trackingType);
    setTargetValue(String(goal.targetValue));
    setUnit(goal.unit ?? '');
    setDeadline(goal.deadline ?? '');
    setNotes(goal.notes);
    setSheetOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) {
      return;
    }
    const parsedTarget =
      trackingType === 'one-time'
        ? 1
        : Math.max(1, Number(targetValue) || 1);

    saveGoal({
      id: editingGoal?.id,
      title: title.trim(),
      period,
      periodKey: editingGoal?.periodKey ?? getPeriodKey(period),
      category,
      trackingType,
      targetValue: parsedTarget,
      currentValue: editingGoal?.currentValue ?? 0,
      unit: unit.trim() || undefined,
      deadline: deadline || undefined,
      notes: notes.trim(),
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
          {t('yearPlanner.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('yearPlanner.newGoal')}
          onPress={openNewGoal}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.accentText} strokeWidth={2.2} />
        </Pressable>
      </View>

      <SegmentedControl
        options={[
          { value: 'year' as GoalPeriod, label: t('yearPlanner.periods.year') },
          {
            value: 'month' as GoalPeriod,
            label: t('yearPlanner.periods.month'),
          },
          { value: 'week' as GoalPeriod, label: t('yearPlanner.periods.week') },
        ]}
        value={period}
        onChange={setPeriod}
      />

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        <Pressable
          onPress={() => setFilterCategory('all')}
          style={[
            styles.chip,
            {
              backgroundColor:
                filterCategory === 'all' ? colors.accentSoft : colors.surface,
              borderColor:
                filterCategory === 'all' ? colors.accent : colors.border,
            },
          ]}
        >
          <Text
            style={[
              typography.caption,
              {
                color:
                  filterCategory === 'all'
                    ? colors.accent
                    : colors.textSecondary,
              },
            ]}
          >
            {t('common.all')}
          </Text>
        </Pressable>
        {GOAL_CATEGORIES.map(cat => {
          const active = filterCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setFilterCategory(cat)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.catDot,
                  { backgroundColor: goalCategoryColors[cat] },
                ]}
              />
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
      </ScrollView>

      {/* Goals List */}
      <View style={styles.listBody}>
        {filteredGoals.length === 0 ? (
          <EmptyState
            icon={
              <Target size={22} color={colors.textSecondary} strokeWidth={1.6} />
            }
            title={t('yearPlanner.emptyTitle')}
            body={t('yearPlanner.emptyBody')}
            actionLabel={t('yearPlanner.newGoal')}
            onActionPress={openNewGoal}
          />
        ) : (
          filteredGoals.map(goal => {
            const catColor = goalCategoryColors[goal.category];
            const ratio = Math.min(
              1,
              goal.currentValue / Math.max(1, goal.targetValue),
            );
            return (
              <View
                key={goal.id}
                style={[
                  styles.goalCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.goalHeader}>
                  <Pressable
                    onPress={() => toggleGoalComplete(goal.id)}
                    hitSlop={8}
                  >
                    {goal.completed ? (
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

                  <Pressable
                    onPress={() => openEditGoal(goal)}
                    style={styles.flex1}
                  >
                    <Text
                      style={[
                        typography.titleSmall,
                        goal.completed && styles.strike,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {goal.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge
                        label={t(`yearPlanner.categories.${goal.category}`)}
                        dotColor={catColor}
                      />
                      <Badge
                        label={t(
                          `yearPlanner.trackingTypes.${goal.trackingType}`,
                        )}
                      />
                      {goal.deadline ? (
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textTertiary },
                          ]}
                        >
                          {formatReadableDate(goal.deadline)}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                </View>

                {goal.trackingType !== 'one-time' ? (
                  <View style={styles.progressSection}>
                    <View style={styles.progressMeta}>
                      <Text
                        style={[
                          typography.monoNumber,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {goal.currentValue} / {goal.targetValue}
                        {goal.unit ? ` ${goal.unit}` : ''}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => logGoalProgress(goal.id, 1)}
                        style={[
                          styles.checkInBtn,
                          { backgroundColor: colors.accentSoft },
                        ]}
                      >
                        <Text
                          style={[
                            typography.caption,
                            styles.bold,
                            { color: colors.accent },
                          ]}
                        >
                          {t('yearPlanner.checkIn')}
                        </Text>
                      </Pressable>
                    </View>
                    <ProgressBar ratio={ratio} color={catColor} height={5} />
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      {/* Create / Edit Goal Sheet */}
      <ModalSheet
        visible={sheetOpen}
        title={
          editingGoal ? t('yearPlanner.editTitle') : t('yearPlanner.createTitle')
        }
        onClose={() => setSheetOpen(false)}
      >
        <TextField
          label={t('yearPlanner.titleLabel')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('yearPlanner.titlePlaceholder')}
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
          {GOAL_CATEGORIES.map(cat => {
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

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('yearPlanner.trackingLabel')}
        </Text>
        <View style={styles.sectionGap}>
          <SegmentedControl
            options={[
              {
                value: 'one-time' as GoalTrackingType,
                label: t('yearPlanner.trackingTypes.one-time'),
              },
              {
                value: 'numeric' as GoalTrackingType,
                label: t('yearPlanner.trackingTypes.numeric'),
              },
              {
                value: 'habit' as GoalTrackingType,
                label: t('yearPlanner.trackingTypes.habit'),
              },
            ]}
            value={trackingType}
            onChange={setTrackingType}
          />
        </View>

        {trackingType !== 'one-time' ? (
          <View style={styles.twoCol}>
            <View style={styles.flex1}>
              <TextField
                label={t('yearPlanner.targetLabel')}
                value={targetValue}
                onChangeText={setTargetValue}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.flex1}>
              <TextField
                label={t('yearPlanner.unitLabel')}
                value={unit}
                onChangeText={setUnit}
                placeholder={t('yearPlanner.unitPlaceholder')}
              />
            </View>
          </View>
        ) : null}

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

        {editingGoal && editingGoal.history.length > 0 ? (
          <View style={styles.historyBox}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>
              {t('yearPlanner.historyTitle')}
            </Text>
            {editingGoal.history.slice(0, 5).map(h => (
              <Text
                key={h.id}
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {formatReadableDate(h.date)} — {h.value}
                {editingGoal.unit ? ` ${editingGoal.unit}` : ''}
              </Text>
            ))}
          </View>
        ) : null}

        <View style={styles.sheetActions}>
          {editingGoal ? (
            <Button
              label={t('common.delete')}
              variant="danger"
              size="sm"
              leftIcon={
                <Trash2 size={15} color={colors.danger} strokeWidth={1.75} />
              }
              onPress={() => {
                deleteGoal(editingGoal.id);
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
    marginBottom: spacing.xs,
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
  chipRow: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  listBody: {
    gap: spacing.sm,
  },
  goalCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  goalHeader: {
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
  progressSection: {
    gap: 6,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkInBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.xs,
  },
  bold: {
    fontWeight: '600',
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
  sectionGap: {
    marginBottom: spacing.md,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  historyBox: {
    marginBottom: spacing.md,
    gap: 4,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
