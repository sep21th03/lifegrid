import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Grid2x2, Sparkles } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SectionHeader } from '../components/SectionHeader';
import { ProgressBar } from '../components/ProgressBar';
import { Divider } from '../components/Divider';
import { useAppTheme } from '../hooks/useAppTheme';
import { useLifeSummary } from '../hooks/useLifeSummary';
import { useUIStore } from '../services/uiStore';
import { LifeCategoryId } from '../types/domain';
import { categoryColors, hairline, radius, spacing } from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  addDays,
  formatReadableDate,
  getStartOfWeek,
  toISODate,
} from '../utils/dateUtils';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const InsightsScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors } = useAppTheme();
  const summary = useLifeSummary();

  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const journals = useUIStore(state => state.journals);
  const dayPixels = useUIStore(state => state.dayPixels);
  const pixelCount = Object.keys(dayPixels).length;

  const completedCount = useMemo(
    () => milestones.filter(m => m.status === 'completed').length,
    [milestones],
  );
  const upcomingCount = milestones.length - completedCount;

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<LifeCategoryId, number>();
    for (const ms of milestones) {
      counts.set(ms.category, (counts.get(ms.category) ?? 0) + 1);
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        count,
        ratio: count / maxCount,
        color: categoryColors[category],
      }))
      .sort((a, b) => b.count - a.count);
  }, [milestones]);

  // Last 8 weeks journal frequency
  const last8Weeks = useMemo(() => {
    const currentWeekStart = getStartOfWeek(new Date());
    const recordedSet = new Set(journals.map(j => j.weekStartDate));
    return Array.from({ length: 8 }, (_, idx) => {
      const offset = 7 - idx;
      const start = addDays(currentWeekStart, -offset * 7);
      const iso = toISODate(start);
      return {
        iso,
        label: t('insights.weekShort', {
          offset: offset === 0 ? '0' : `-${offset}`,
        }),
        hasEntry: recordedSet.has(iso),
      };
    });
  }, [journals, t]);

  const timeMetrics = [
    {
      label: t('insights.daysLived'),
      value: summary.daysLived.toLocaleString(),
    },
    {
      label: t('insights.weeksLived'),
      value: summary.weeksLived.toLocaleString(),
    },
    {
      label: t('insights.monthsLived'),
      value: summary.monthsLived.toLocaleString(),
    },
    {
      label: t('insights.birthdays'),
      value: String(summary.birthdaysCelebrated),
    },
  ];

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
          {t('insights.title')}
        </Text>
        <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
          {t('insights.subtitle')}
        </Text>
      </View>

      {/* Integrated Life Wrapped & Year in Pixels Entry Cards */}
      <View style={styles.featureRow}>
        <Pressable
          onPress={() => navigation.navigate('LifeWrapped', { mode: 'yearly' })}
          style={[
            styles.featureCard,
            { backgroundColor: colors.accentSoft, borderColor: colors.accent },
          ]}
        >
          <View style={styles.featureTop}>
            <Sparkles size={18} color={colors.accent} strokeWidth={1.9} />
            <ArrowUpRight size={16} color={colors.accent} strokeWidth={2} />
          </View>
          <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
            {t('wrapped.title')}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('wrapped.modes.yearly')} · {t('wrapped.modes.monthly')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('YearInPixels')}
          style={[
            styles.featureCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.featureTop}>
            <Grid2x2 size={18} color={colors.success} strokeWidth={1.9} />
            <ArrowUpRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={2}
            />
          </View>
          <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
            {t('pixels.title')}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('common.daysCount', { count: pixelCount })}
          </Text>
        </Pressable>
      </View>

      {/* 2x2 Time Metrics Grid */}
      <View style={styles.metricGrid}>
        {timeMetrics.map(item => (
          <View
            key={item.label}
            style={[
              styles.metricTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.label, { color: colors.textTertiary }]}>
              {item.label}
            </Text>
            <Text
              style={[
                typography.displayNumber,
                styles.metricValue,
                { color: colors.textPrimary },
              ]}
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Current Cycles */}
      <View style={styles.section}>
        <SectionHeader title={t('insights.timeProgressTitle')} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cycleBlock}>
            <View style={styles.cycleRow}>
              <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                {t('insights.yearProgress')}
              </Text>
              <Text
                style={[typography.monoNumber, { color: colors.textSecondary }]}
              >
                {Math.round(summary.yearProgressRatio * 100)}%
              </Text>
            </View>
            <ProgressBar ratio={summary.yearProgressRatio} />
          </View>

          <Divider verticalMargin={spacing.md} />

          <View style={styles.cycleBlock}>
            <View style={styles.cycleRow}>
              <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                {t('insights.monthProgress')}
              </Text>
              <Text
                style={[typography.monoNumber, { color: colors.textSecondary }]}
              >
                {Math.round(summary.monthProgressRatio * 100)}%
              </Text>
            </View>
            <ProgressBar
              ratio={summary.monthProgressRatio}
              color={colors.currentCell}
            />
          </View>

          <Divider verticalMargin={spacing.md} />

          <View style={styles.cycleRow}>
            <View style={styles.flex1}>
              <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                {t('insights.nextBirthday')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('insights.nextBirthdayDetail', {
                  age: summary.nextBirthdayAge,
                  date: formatReadableDate(
                    summary.nextBirthdayDate,
                    i18n.language,
                  ),
                })}
              </Text>
            </View>
            <Text style={[typography.titleMedium, { color: colors.accent }]}>
              {t('common.daysCount', { count: summary.daysUntilNextBirthday })}
            </Text>
          </View>
        </View>
      </View>

      {/* Archive Counts */}
      <View style={styles.section}>
        <SectionHeader title={t('insights.archiveTitle')} />
        <View style={styles.archiveRow}>
          <View
            style={[
              styles.archiveTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text
              style={[typography.titleLarge, { color: colors.textPrimary }]}
            >
              {memories.length}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('insights.memoriesSaved')}
            </Text>
          </View>
          <View
            style={[
              styles.archiveTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text
              style={[typography.titleLarge, { color: colors.textPrimary }]}
            >
              {completedCount}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('insights.milestonesCompleted')}
            </Text>
          </View>
          <View
            style={[
              styles.archiveTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text
              style={[typography.titleLarge, { color: colors.textPrimary }]}
            >
              {upcomingCount}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('insights.milestonesUpcoming')}
            </Text>
          </View>
        </View>
      </View>

      {/* Category Distribution Bar Chart */}
      <View style={styles.section}>
        <SectionHeader title={t('insights.categoryDistribution')} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {categoryBreakdown.length === 0 ? (
            <Text style={[typography.bodySmall, { color: colors.textTertiary }]}>
              {t('common.empty')}
            </Text>
          ) : (
            <View style={styles.barStack}>
              {categoryBreakdown.map(row => (
                <View key={row.category} style={styles.barRow}>
                  <View style={styles.cycleRow}>
                    <Text
                      style={[
                        typography.bodySmall,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t(`categories.${row.category}`)}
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
                  <ProgressBar ratio={row.ratio} color={row.color} height={6} />
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Journal Rhythm */}
      <View style={styles.section}>
        <SectionHeader title={t('insights.journalRhythm')} />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              typography.caption,
              styles.rhythmSub,
              { color: colors.textSecondary },
            ]}
          >
            {t('insights.journalRhythmSub')}
          </Text>
          <View style={styles.rhythmRow}>
            {last8Weeks.map(wk => (
              <View key={wk.iso} style={styles.rhythmCol}>
                <View
                  style={[
                    styles.rhythmBar,
                    {
                      height: wk.hasEntry ? 36 : 12,
                      backgroundColor: wk.hasEntry
                        ? colors.accent
                        : colors.futureCell,
                    },
                  ]}
                />
                <Text
                  style={[typography.caption, { color: colors.textTertiary }]}
                >
                  {wk.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: 2,
  },
  featureRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  featureCard: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  featureTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metricTile: {
    width: '48%',
    flexGrow: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  metricValue: {
    fontSize: 28,
    lineHeight: 34,
  },
  section: {
    marginTop: spacing.xl,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  cycleBlock: {
    gap: spacing.xs,
  },
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  archiveRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  archiveTile: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  barStack: {
    gap: spacing.md,
  },
  barRow: {
    gap: 6,
  },
  rhythmSub: {
    marginBottom: spacing.md,
  },
  rhythmRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 60,
  },
  rhythmCol: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  rhythmBar: {
    width: 18,
    borderRadius: radius.xs,
  },
});
