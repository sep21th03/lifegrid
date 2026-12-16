import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Share2, Sparkles } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { MoodSelector, MOOD_ORDER } from '../components/MoodSelector';
import { ProgressBar } from '../components/ProgressBar';
import { SectionHeader } from '../components/SectionHeader';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import { PixelMoodId, ReflectionType } from '../types/domain';
import {
  hairline,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  addDays,
  formatShortRange,
  getStartOfWeek,
  isDateInRange,
  toISODate,
} from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'PeriodReflection'>;

function computePeriodMeta(type: Exclude<ReflectionType, 'daily'>) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0..11

  if (type === 'weekly') {
    const start = getStartOfWeek(now);
    const end = addDays(start, 6);
    const startOfYear = new Date(y, 0, 1);
    const weekNum = Math.ceil(
      ((now.getTime() - startOfYear.getTime()) / 86_400_000 +
        startOfYear.getDay() +
        1) /
        7,
    );
    const days = Array.from({ length: 7 }, (_, i) => toISODate(addDays(start, i)));
    return {
      periodKey: `${y}-W${String(weekNum).padStart(2, '0')}`,
      periodStart: toISODate(start),
      periodEnd: toISODate(end),
      days,
    };
  }

  if (type === 'monthly') {
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const mStr = String(m + 1).padStart(2, '0');
    const days = Array.from(
      { length: daysInMonth },
      (_, i) => `${y}-${mStr}-${String(i + 1).padStart(2, '0')}`,
    );
    return {
      periodKey: `${y}-${mStr}`,
      periodStart: `${y}-${mStr}-01`,
      periodEnd: `${y}-${mStr}-${String(daysInMonth).padStart(2, '0')}`,
      days,
    };
  }

  // yearly
  return {
    periodKey: String(y),
    periodStart: `${y}-01-01`,
    periodEnd: `${y}-12-31`,
    days: [] as string[],
  };
}

export const PeriodReflectionScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { type } = route.params;
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();

  const dayPixels = useUIStore(state => state.dayPixels);
  const reflections = useUIStore(state => state.reflections);
  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const goals = useUIStore(state => state.goals);
  const saveReflection = useUIStore(state => state.saveReflection);

  const meta = useMemo(() => computePeriodMeta(type), [type]);
  const periodKey = route.params.periodKey ?? meta.periodKey;
  const existing = reflections[`${type}:${periodKey}`];

  const [overallMood, setOverallMood] = useState<PixelMoodId | null>(
    existing?.mood ?? null,
  );
  const [highlight, setHighlight] = useState(existing?.answers.highlight ?? '');
  const [learned, setLearned] = useState(existing?.answers.learned ?? '');
  const [improve, setImprove] = useState(existing?.answers.improve ?? '');
  const [nextPlan, setNextPlan] = useState(existing?.answers.nextPlan ?? '');
  const [savedFlag, setSavedFlag] = useState(false);

  const periodData = useMemo(() => {
    const periodMemories = memories.filter(m =>
      isDateInRange(m.date, meta.periodStart, meta.periodEnd),
    );
    const periodMilestones = milestones.filter(m =>
      isDateInRange(m.date, meta.periodStart, meta.periodEnd),
    );
    const targetPeriod =
      type === 'weekly' ? 'week' : type === 'monthly' ? 'month' : 'year';
    const periodGoals = goals.filter(g => g.period === targetPeriod);
    const completedGoals = periodGoals.filter(g => g.completed);

    const pixelEntries = Object.values(dayPixels).filter(p =>
      isDateInRange(p.date, meta.periodStart, meta.periodEnd),
    );
    const moodCounts = new Map<PixelMoodId, number>();
    for (const p of pixelEntries) {
      moodCounts.set(p.mood, (moodCounts.get(p.mood) ?? 0) + 1);
    }
    const maxMood = Math.max(1, ...Array.from(moodCounts.values()));

    return {
      memories: periodMemories,
      milestones: periodMilestones,
      goalsTotal: periodGoals.length,
      goalsDone: completedGoals.length,
      loggedDaysCount: pixelEntries.length,
      moodBreakdown: MOOD_ORDER.map(m => ({
        mood: m,
        count: moodCounts.get(m) ?? 0,
        ratio: (moodCounts.get(m) ?? 0) / maxMood,
      })),
    };
  }, [dayPixels, goals, memories, meta.periodEnd, meta.periodStart, milestones, type]);

  const handleSave = () => {
    if (!overallMood) {
      return;
    }
    saveReflection({
      type,
      periodKey,
      periodStart: meta.periodStart,
      periodEnd: meta.periodEnd,
      mood: overallMood,
      tags: [],
      note: '',
      answers: {
        highlight: highlight.trim() || undefined,
        learned: learned.trim() || undefined,
        improve: improve.trim() || undefined,
        nextPlan: nextPlan.trim() || undefined,
      },
      attachments: [],
    });
    setSavedFlag(true);
  };

  const screenTitle =
    type === 'weekly'
      ? t('reflection.weeklyTitle')
      : type === 'monthly'
        ? t('reflection.monthlyTitle')
        : t('reflection.yearlyTitle');

  const weekdaysShort = t('reflection.weekdaysShort', {
    returnObjects: true,
  }) as string[];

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
            disabled={!overallMood}
            leftIcon={
              savedFlag ? (
                <Check size={16} color={colors.accentText} strokeWidth={2} />
              ) : undefined
            }
          />
        </View>
      }
    >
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
          {screenTitle}
        </Text>
        <View style={styles.backBtn}>
          {savedFlag ? (
            <Badge label={t('reflection.savedBadge')} tone="success" />
          ) : null}
        </View>
      </View>

      {/* Period Header */}
      <View
        style={[
          styles.bannerBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[typography.label, { color: colors.accent }]}>
          {periodKey}
        </Text>
        <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
          {formatShortRange(meta.periodStart, meta.periodEnd, i18n.language)}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('reflection.daysEvaluated', {
            count: periodData.loggedDaysCount,
            total: type === 'weekly' ? 7 : type === 'monthly' ? meta.days.length : 365,
          })}
        </Text>
      </View>

      {/* WEEKLY 7-DAY MOOD STRIP (No inferred moods for unlogged days) */}
      {type === 'weekly' ? (
        <View style={styles.section}>
          <SectionHeader title={t('reflection.weekMoodMap')} />
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.weekGrid}>
              {meta.days.map((iso, idx) => {
                const entry = dayPixels[iso];
                const labelIdx = (idx + 1) % 7; // Mon..Sun
                return (
                  <Pressable
                    key={iso}
                    onPress={() =>
                      navigation.navigate('DailyReflection', { dateISO: iso })
                    }
                    style={styles.weekDayCol}
                  >
                    <View
                      style={[
                        styles.weekSwatch,
                        {
                          backgroundColor: entry
                            ? pixelMoodColors[entry.mood]
                            : colors.futureCell,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {weekdaysShort[labelIdx]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {/* MONTHLY MOOD MATRIX */}
      {type === 'monthly' ? (
        <View style={styles.section}>
          <SectionHeader title={t('reflection.monthMoodMap')} />
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.monthWrap}>
              {meta.days.map((iso, idx) => {
                const entry = dayPixels[iso];
                return (
                  <Pressable
                    key={iso}
                    onPress={() =>
                      navigation.navigate('DailyReflection', { dateISO: iso })
                    }
                    style={[
                      styles.monthCell,
                      {
                        backgroundColor: entry
                          ? pixelMoodColors[entry.mood]
                          : colors.futureCell,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.monthDayNum,
                        { color: entry ? '#FFFFFF' : colors.textTertiary },
                      ]}
                    >
                      {idx + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {/* MONTHLY / YEARLY MOOD DISTRIBUTION */}
      {type === 'monthly' || type === 'yearly' ? (
        <View style={styles.section}>
          <SectionHeader
            title={t('pixels.statsTitle', { year: new Date().getFullYear() })}
          />
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.barList}>
              {periodData.moodBreakdown.map(row => (
                <View key={row.mood} style={styles.barRow}>
                  <View style={styles.barMeta}>
                    <Text
                      style={[
                        typography.bodySmall,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t(`pixels.moods.${row.mood}`)}
                    </Text>
                    <Text
                      style={[
                        typography.monoNumber,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {row.count}
                    </Text>
                  </View>
                  <ProgressBar
                    ratio={row.ratio}
                    color={pixelMoodColors[row.mood]}
                    height={5}
                  />
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {/* Real Stats Strip */}
      <View style={styles.statsRow}>
        <View
          style={[
            styles.statBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {periodData.memories.length}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('wrapped.memoriesLabel')}
          </Text>
        </View>
        <View
          style={[
            styles.statBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {periodData.milestones.length}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('wrapped.milestonesLabel')}
          </Text>
        </View>
        <View
          style={[
            styles.statBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {periodData.goalsDone}/{periodData.goalsTotal}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('wrapped.goalsCompletedLabel')}
          </Text>
        </View>
      </View>

      {/* Yearly shortcuts to Life Wrapped & Share */}
      {type === 'yearly' ? (
        <View style={styles.yearlyActions}>
          <Button
            label={t('reflection.openWrapped')}
            size="sm"
            variant="secondary"
            leftIcon={<Sparkles size={15} color={colors.accent} strokeWidth={1.9} />}
            onPress={() =>
              navigation.navigate('LifeWrapped', { mode: 'yearly' })
            }
            style={styles.flex1}
          />
          <Button
            label={t('reflection.shareSummary')}
            size="sm"
            variant="secondary"
            leftIcon={<Share2 size={15} color={colors.accent} strokeWidth={1.9} />}
            onPress={() =>
              navigation.navigate('ShareStudio', {
                initialTemplate: 'year-progress',
                presetTitle: `${t('reflection.yearlyTitle')} ${periodKey}`,
              })
            }
            style={styles.flex1}
          />
        </View>
      ) : null}

      {/* Overall Mood (Independent of daily moods!) */}
      <View style={styles.section}>
        <SectionHeader title={t('reflection.overallMoodLabel')} />
        <MoodSelector
          value={overallMood}
          onChange={m => {
            setOverallMood(m);
            setSavedFlag(false);
          }}
        />
        <Text
          style={[
            typography.caption,
            styles.independentNote,
            { color: colors.textTertiary },
          ]}
        >
          {t('reflection.overallMoodNote')}
        </Text>
      </View>

      {/* Guided Answers */}
      <View style={styles.section}>
        {type === 'weekly' || type === 'yearly' ? (
          <TextField
            label={t('reflection.highlightLabel')}
            value={highlight}
            onChangeText={v => {
              setHighlight(v);
              setSavedFlag(false);
            }}
            placeholder={t('reflection.highlightPlaceholder')}
            multiline
          />
        ) : null}

        {type === 'weekly' || type === 'yearly' ? (
          <TextField
            label={t('reflection.learnedLabel')}
            value={learned}
            onChangeText={v => {
              setLearned(v);
              setSavedFlag(false);
            }}
            placeholder={t('reflection.learnedPlaceholder')}
            multiline
          />
        ) : null}

        {type === 'monthly' ? (
          <TextField
            label={t('reflection.improveLabel')}
            value={improve}
            onChangeText={v => {
              setImprove(v);
              setSavedFlag(false);
            }}
            placeholder={t('reflection.improvePlaceholder')}
            multiline
          />
        ) : null}

        <TextField
          label={t('reflection.nextPlanLabel')}
          value={nextPlan}
          onChangeText={v => {
            setNextPlan(v);
            setSavedFlag(false);
          }}
          placeholder={t('reflection.nextPlanPlaceholder')}
          multiline
        />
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
  backBtn: {
    minWidth: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  bannerBox: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  section: {
    marginTop: spacing.lg,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  weekGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  weekDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  weekSwatch: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 38,
    borderRadius: radius.sm,
  },
  monthWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  monthCell: {
    width: 34,
    height: 34,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthDayNum: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  barList: {
    gap: spacing.sm,
  },
  barRow: {
    gap: 4,
  },
  barMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  statBox: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  yearlyActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  flex1: {
    flex: 1,
  },
  independentNote: {
    marginTop: spacing.xs,
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
