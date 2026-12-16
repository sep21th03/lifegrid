import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Compass,
  Grid2x2,
  Hourglass,
  Plus,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { ProgressBar } from '../components/ProgressBar';
import { SectionHeader } from '../components/SectionHeader';
import { Divider } from '../components/Divider';
import { ModalSheet } from '../components/ModalSheet';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { AppSwitch } from '../components/AppSwitch';
import { MilestoneIcon } from '../components/CategoryIcon';
import { LifeGridCanvas } from '../features/lifeGrid/LifeGridCanvas';
import { LifeGridLegend } from '../features/lifeGrid/LifeGridLegend';
import { UpcomingEventsSection } from '../features/planner/UpcomingEventsSection';
import { evaluateSeasonalBanners } from '../features/banners/bannerEngine';
import { SmartSeasonalBanner } from '../features/banners/SmartSeasonalBanner';
import { OnThisDayCard } from '../features/onThisDay/OnThisDayCard';
import { DailyCheckInCard } from '../features/reflection/DailyCheckInCard';
import { SeasonalHeaderDecor } from '../features/seasonal/SeasonalHeaderDecor';
import { SeasonalCornerBorder } from '../features/seasonal/SeasonalCornerBorder';
import { useAppTheme } from '../hooks/useAppTheme';
import { useResponsive } from '../hooks/useResponsive';
import { useLifeSummary } from '../hooks/useLifeSummary';
import { useUIStore } from '../services/uiStore';
import {
  GridCellSelection,
  GridGranularity,
  SeasonalBannerItem,
} from '../types/domain';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import {
  formatReadableDate,
  formatShortRange,
  isDateInRange,
  toISODate,
} from '../utils/dateUtils';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const LifeDashboardScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors } = useAppTheme();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const summary = useLifeSummary();

  const profile = useUIStore(state => state.profile);
  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const chapters = useUIStore(state => state.chapters);
  const goals = useUIStore(state => state.goals);
  const timeCapsules = useUIStore(state => state.timeCapsules);
  const reflections = useUIStore(state => state.reflections);
  const dismissedBanners = useUIStore(state => state.dismissedBanners);
  const completedBanners = useUIStore(state => state.completedBanners);
  const dismissBanner = useUIStore(state => state.dismissBanner);
  const completeBanner = useUIStore(state => state.completeBanner);
  const granularity = useUIStore(state => state.gridGranularity);
  const viewScope = useUIStore(state => state.gridViewScope);
  const selectedChapterId = useUIStore(state => state.selectedChapterId);
  const showAgeAxis = useUIStore(state => state.showAgeAxis);
  const showChapterTint = useUIStore(state => state.showChapterTint);
  const heroMetricMode = useUIStore(state => state.heroMetricMode);

  const setGridGranularity = useUIStore(state => state.setGridGranularity);
  const setGridViewScope = useUIStore(state => state.setGridViewScope);
  const setShowAgeAxis = useUIStore(state => state.setShowAgeAxis);
  const setShowChapterTint = useUIStore(state => state.setShowChapterTint);
  const toggleHeroMetricMode = useUIStore(state => state.toggleHeroMetricMode);

  const [displaySheetOpen, setDisplaySheetOpen] = useState(false);
  const [previewCell, setPreviewCell] = useState<GridCellSelection | null>(null);

  const todayISO = toISODate(new Date());
  const currentYear = new Date().getFullYear();

  const evaluatedBanners = useMemo(
    () =>
      evaluateSeasonalBanners({
        summary,
        milestones,
        memories,
        goals,
        timeCapsules,
        reflections,
        dismissedBanners,
        completedBanners,
      }),
    [
      completedBanners,
      dismissedBanners,
      goals,
      memories,
      milestones,
      reflections,
      summary,
      timeCapsules,
    ],
  );

  const handleBannerAction = (banner: SeasonalBannerItem) => {
    completeBanner(banner.id);
    switch (banner.type) {
      case 'year-start':
        navigation.navigate('YearPlanner', { initialPeriod: 'year' });
        break;
      case 'month-start':
        navigation.navigate('YearPlanner', { initialPeriod: 'month' });
        break;
      case 'week-start':
        navigation.navigate('YearPlanner', { initialPeriod: 'week' });
        break;
      case 'mid-year':
      case 'goal-due':
        navigation.navigate('YearPlanner', {});
        break;
      case 'year-end':
        navigation.navigate('PeriodReflection', { type: 'yearly' });
        break;
      case 'month-end':
        navigation.navigate('PeriodReflection', { type: 'monthly' });
        break;
      case 'birthday':
      case 'pre-birthday':
        navigation.navigate('LifeWrapped', { mode: 'birthday' });
        break;
      case 'week-end':
        navigation.navigate('PeriodReflection', { type: 'weekly' });
        break;
      case 'time-capsule-ready':
        navigation.navigate('TimeCapsule');
        break;
      case 'on-this-day':
      default:
        navigation.navigate('MainTabs', { screen: 'JourneyTab' });
        break;
    }
  };

  const focusChapter = useMemo(() => {
    if (viewScope !== 'chapter') {
      return null;
    }
    return (
      chapters.find(c => c.id === selectedChapterId) ?? chapters[0] ?? null
    );
  }, [chapters, selectedChapterId, viewScope]);

  const upcomingMilestones = useMemo(
    () =>
      milestones
        .filter(m => m.status === 'upcoming')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 2),
    [milestones],
  );

  const recentMemories = useMemo(() => memories.slice(0, 2), [memories]);

  const previewCounts = useMemo(() => {
    if (!previewCell) {
      return { milestones: 0, memories: 0 };
    }
    const msCount = milestones.filter(m =>
      isDateInRange(m.date, previewCell.startDate, previewCell.endDate),
    ).length;
    const memCount = memories.filter(m =>
      isDateInRange(m.date, previewCell.startDate, previewCell.endDate),
    ).length;
    return { milestones: msCount, memories: memCount };
  }, [memories, milestones, previewCell]);

  const granularityOptions = [
    { value: 'days' as GridGranularity, label: t('dashboard.granularity.days') },
    {
      value: 'weeks' as GridGranularity,
      label: t('dashboard.granularity.weeks'),
    },
    {
      value: 'months' as GridGranularity,
      label: t('dashboard.granularity.months'),
    },
    {
      value: 'years' as GridGranularity,
      label: t('dashboard.granularity.years'),
    },
  ];

  const gridContainerWidth = contentMaxWidth - horizontalPadding * 2;
  const lifePercent = Math.round(summary.lifeProgressRatio * 100);
  const yearPercent = Math.round(summary.yearProgressRatio * 100);

  return (
    <ScreenContainer scroll>
      {/* Editorial Header */}
      <View style={styles.header}>
        <SeasonalCornerBorder />
        <View style={styles.headerText}>
          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            {formatReadableDate(todayISO, i18n.language)}
          </Text>
          <Text
            style={[typography.titleLarge, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {profile.displayName
              ? t('dashboard.greetingNamed', { name: profile.displayName })
              : t('dashboard.greetingDefault')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.displayOptions')}
          onPress={() => setDisplaySheetOpen(true)}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SlidersHorizontal
            size={18}
            color={colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>
      </View>

      {/* Seasonal Theme Header Banner (config-driven, independent schedule) */}
      <SeasonalHeaderDecor
        onOpenSettings={() => navigation.navigate('SeasonalThemeSettings')}
        onShareSeasonal={theme =>
          navigation.navigate('ShareStudio', {
            initialTemplate: theme.shareTemplate,
            presetTitle: t(theme.greetingKey),
            presetQuote: t(theme.bannerSubtitleKey),
          })
        }
      />

      {/* Smart Seasonal Banner (max 1 primary + 1 secondary) */}
      <SmartSeasonalBanner
        primary={evaluatedBanners.primary}
        secondary={evaluatedBanners.secondary}
        onAction={handleBannerAction}
        onDismiss={dismissBanner}
      />

      {/* Daily Reflection Check-In ("How was your day?") */}
      <DailyCheckInCard />

      {/* Hero Section */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.heroMetricsRow}>
          <View style={styles.heroMetricBlock}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>
              {t('dashboard.currentAge')}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                typography.titleLarge,
                styles.ageDisplayText,
                { color: colors.textPrimary },
              ]}
            >
              {t('common.ageYearsMonths', {
                years: summary.currentAgeYears,
                months: summary.currentAgeMonthsRemainder,
              })}
            </Text>
          </View>

          <View
            style={[styles.heroDivider, { backgroundColor: colors.border }]}
          />

          <Pressable
            accessibilityRole="button"
            onPress={toggleHeroMetricMode}
            style={styles.heroMetricBlock}
          >
            <Text style={[typography.label, { color: colors.textTertiary }]}>
              {heroMetricMode === 'weeks'
                ? t('dashboard.weeksLived')
                : t('dashboard.daysLived')}
            </Text>
            <Text
              style={[typography.displayNumber, { color: colors.textPrimary }]}
            >
              {(heroMetricMode === 'weeks'
                ? summary.weeksLived
                : summary.daysLived
              ).toLocaleString()}
            </Text>
          </Pressable>
        </View>

        <View style={styles.heroProgressWrap}>
          <View style={styles.heroProgressMeta}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('dashboard.horizonProgress', {
                percent: lifePercent,
                horizon: summary.targetAgeYears,
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={toggleHeroMetricMode}
              hitSlop={8}
            >
              <Text style={[typography.caption, { color: colors.accent }]}>
                {t('dashboard.switchMetric', {
                  metric:
                    heroMetricMode === 'weeks'
                      ? t('dashboard.granularity.days')
                      : t('dashboard.granularity.weeks'),
                })}
              </Text>
            </Pressable>
          </View>
          <ProgressBar ratio={summary.lifeProgressRatio} />
        </View>
      </View>

      {/* Life Grid Controls & Skia Canvas */}
      <View style={styles.section}>
        <SegmentedControl
          options={granularityOptions}
          value={granularity}
          onChange={setGridGranularity}
        />

        {viewScope === 'chapter' && focusChapter ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chapterPillRow}
          >
            {chapters.map(ch => {
              const active = ch.id === focusChapter.id;
              return (
                <Pressable
                  key={ch.id}
                  onPress={() => setGridViewScope('chapter', ch.id)}
                  style={[
                    styles.chapterPill,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[styles.chapterDot, { backgroundColor: ch.color }]}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: active ? colors.accent : colors.textSecondary,
                        fontWeight: active ? '600' : '400',
                      },
                    ]}
                  >
                    {ch.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.gridTopGap}>
          <LifeGridCanvas
            birthDateISO={profile.birthDate}
            targetAgeYears={profile.targetAgeYears}
            granularity={granularity}
            milestones={milestones}
            chapters={chapters}
            focusChapter={focusChapter}
            showAgeAxis={showAgeAxis}
            showChapterTint={showChapterTint}
            containerWidth={gridContainerWidth}
            onSelectCell={setPreviewCell}
          />
          <LifeGridLegend />
        </View>
      </View>

      {/* Quick Actions Strip */}
      <View style={styles.quickActions}>
        <Button
          label={t('dashboard.addMilestone')}
          onPress={() => navigation.navigate('MilestoneEditor', {})}
          variant="primary"
          size="sm"
          leftIcon={
            <Plus size={15} color={colors.accentText} strokeWidth={2} />
          }
          style={styles.quickBtn}
        />
        <Button
          label={t('dashboard.weeklyJournal')}
          onPress={() => navigation.navigate('WeeklyJournal', {})}
          variant="secondary"
          size="sm"
          leftIcon={
            <BookOpen size={15} color={colors.textPrimary} strokeWidth={1.75} />
          }
          style={styles.quickBtn}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.exportMap')}
          onPress={() => navigation.navigate('ShareStudio', {})}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <Share2 size={17} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
      </View>

      {/* Feature Shortcuts Strip (integrated access, no extra bottom tabs) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.shortcutRow}
      >
        <Pressable
          onPress={() => navigation.navigate('YearPlanner', {})}
          style={[
            styles.shortcutPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Target size={15} color={colors.accent} strokeWidth={1.9} />
          <Text style={[typography.caption, { color: colors.textPrimary }]}>
            {t('shortcuts.planner')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('LifeWrapped', {})}
          style={[
            styles.shortcutPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Sparkles size={15} color={colors.currentCell} strokeWidth={1.9} />
          <Text style={[typography.caption, { color: colors.textPrimary }]}>
            {t('shortcuts.wrapped')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('YearInPixels')}
          style={[
            styles.shortcutPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Grid2x2 size={15} color={colors.success} strokeWidth={1.9} />
          <Text style={[typography.caption, { color: colors.textPrimary }]}>
            {t('shortcuts.pixels')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('TimeCapsule')}
          style={[
            styles.shortcutPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Hourglass size={15} color="#8B5CF6" strokeWidth={1.9} />
          <Text style={[typography.caption, { color: colors.textPrimary }]}>
            {t('shortcuts.capsule')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('BucketList')}
          style={[
            styles.shortcutPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Compass size={15} color="#0EA5E9" strokeWidth={1.9} />
          <Text style={[typography.caption, { color: colors.textPrimary }]}>
            {t('shortcuts.bucket')}
          </Text>
        </Pressable>
      </ScrollView>

      {/* On This Day (only visible when matching entries exist) */}
      <OnThisDayCard />

      {/* Year Progress & Next Birthday Compact Strip */}
      <View style={styles.twoColRow}>
        <View
          style={[
            styles.compactTile,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            {t('dashboard.yearProgressTitle', { year: currentYear })}
          </Text>
          <Text
            style={[
              typography.titleLarge,
              styles.tileNumber,
              { color: colors.textPrimary },
            ]}
          >
            {yearPercent}%
          </Text>
          <ProgressBar ratio={summary.yearProgressRatio} height={7} />
        </View>

        <View
          style={[
            styles.compactTile,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            {t('dashboard.nextBirthdayTitle')}
          </Text>
          <Text
            style={[
              typography.titleLarge,
              styles.tileNumber,
              { color: colors.textPrimary },
            ]}
          >
            {t('common.daysCount', { count: summary.daysUntilNextBirthday })}
          </Text>
          <Text
            numberOfLines={1}
            style={[typography.caption, { color: colors.textSecondary }]}
          >
            {t('dashboard.nextBirthdaySubtitle', {
              age: summary.nextBirthdayAge,
              days: summary.daysUntilNextBirthday,
            })}
          </Text>
        </View>
      </View>

      {/* Solar New Year, Lunar New Year & Event Planner */}
      <UpcomingEventsSection />

      {/* Upcoming Milestones */}
      <View style={styles.section}>
        <SectionHeader
          title={t('dashboard.upcomingMilestones')}
          actionLabel={t('common.add')}
          onActionPress={() => navigation.navigate('MilestoneEditor', {})}
        />
        <View
          style={[
            styles.listBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {upcomingMilestones.length === 0 ? (
            <Text
              style={[
                typography.bodySmall,
                styles.emptyRowText,
                { color: colors.textTertiary },
              ]}
            >
              {t('dashboard.noUpcoming')}
            </Text>
          ) : (
            upcomingMilestones.map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 ? <Divider /> : null}
                <Pressable
                  onPress={() =>
                    navigation.navigate('MilestoneEditor', {
                      milestoneId: item.id,
                    })
                  }
                  style={styles.listRow}
                >
                  <View
                    style={[
                      styles.rowIconBox,
                      { backgroundColor: colors.surfaceSubtle },
                    ]}
                  >
                    <MilestoneIcon
                      name={item.icon}
                      size={16}
                      color={item.color}
                    />
                  </View>
                  <View style={styles.rowBody}>
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.titleSmall,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {formatReadableDate(item.date, i18n.language)}
                    </Text>
                  </View>
                  <ArrowUpRight
                    size={16}
                    color={colors.textTertiary}
                    strokeWidth={1.75}
                  />
                </Pressable>
              </React.Fragment>
            ))
          )}
        </View>
      </View>

      {/* Recent Memories */}
      <View style={styles.section}>
        <SectionHeader title={t('dashboard.recentMemories')} />
        <View
          style={[
            styles.listBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {recentMemories.length === 0 ? (
            <Text
              style={[
                typography.bodySmall,
                styles.emptyRowText,
                { color: colors.textTertiary },
              ]}
            >
              {t('dashboard.noMemories')}
            </Text>
          ) : (
            recentMemories.map((mem, idx) => (
              <React.Fragment key={mem.id}>
                {idx > 0 ? <Divider /> : null}
                <View style={styles.memoryRow}>
                  <View style={styles.memoryHeader}>
                    <Text
                      numberOfLines={1}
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
                  <Text
                    numberOfLines={2}
                    style={[
                      typography.bodySmall,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {mem.body}
                  </Text>
                </View>
              </React.Fragment>
            ))
          )}
        </View>
      </View>

      {/* Display Options Bottom Sheet */}
      <ModalSheet
        visible={displaySheetOpen}
        title={t('dashboard.displayOptions')}
        onClose={() => setDisplaySheetOpen(false)}
      >
        <Text
          style={[
            typography.label,
            styles.sheetLabel,
            { color: colors.textTertiary },
          ]}
        >
          {t('dashboard.sheetScopeTitle')}
        </Text>
        <SegmentedControl
          options={[
            { value: 'full', label: t('dashboard.scopeFull') },
            { value: 'chapter', label: t('dashboard.scopeChapter') },
          ]}
          value={viewScope}
          onChange={next =>
            setGridViewScope(
              next,
              next === 'chapter' ? chapters[0]?.id ?? null : null,
            )
          }
        />

        <View style={styles.sheetToggleRow}>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {t('dashboard.sheetShowAgeAxis')}
          </Text>
          <AppSwitch value={showAgeAxis} onValueChange={setShowAgeAxis} />
        </View>

        <Divider />

        <View style={styles.sheetToggleRow}>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {t('dashboard.sheetShowChapterTint')}
          </Text>
          <AppSwitch
            value={showChapterTint}
            onValueChange={setShowChapterTint}
          />
        </View>
      </ModalSheet>

      {/* Cell Preview Bottom Sheet */}
      <ModalSheet
        visible={previewCell !== null}
        title={
          previewCell
            ? t('gridDetail.periodNumber', {
                unit: t(`dashboard.granularity.${previewCell.granularity}`),
                index: previewCell.index + 1,
              })
            : ''
        }
        onClose={() => setPreviewCell(null)}
      >
        {previewCell ? (
          <View style={styles.cellPreviewBody}>
            <Badge
              label={
                previewCell.state === 'current'
                  ? t('dashboard.cellCurrent')
                  : previewCell.state === 'lived'
                    ? t('dashboard.cellLived')
                    : t('dashboard.cellFuture')
              }
              tone={
                previewCell.state === 'current'
                  ? 'warning'
                  : previewCell.state === 'lived'
                    ? 'accent'
                    : 'neutral'
              }
            />

            <View style={styles.cellMetaRow}>
              <Calendar
                size={15}
                color={colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {formatShortRange(
                  previewCell.startDate,
                  previewCell.endDate,
                  i18n.language,
                )}
              </Text>
            </View>

            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {t('gridDetail.ageAtPeriod', {
                years: previewCell.ageYears,
                months: previewCell.ageMonths,
              })}
            </Text>

            <View
              style={[
                styles.cellCountRow,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                {t('dashboard.milestonesInCell', {
                  count: previewCounts.milestones,
                })}
              </Text>
              <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                {t('dashboard.memoriesInCell', {
                  count: previewCounts.memories,
                })}
              </Text>
            </View>

            <Button
              label={t('dashboard.cellPreviewOpen')}
              onPress={() => {
                const target = previewCell;
                setPreviewCell(null);
                navigation.navigate('GridDetail', { cell: target });
              }}
            />
          </View>
        ) : null}
      </ModalSheet>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  headerText: {
    flex: 1,
    marginRight: spacing.sm,
  },
  iconBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderWidth: hairline,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroMetricBlock: {
    flex: 1,
    gap: 2,
  },
  ageDisplayText: {
    fontSize: 22,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  heroDivider: {
    width: hairline,
    height: 44,
    marginHorizontal: spacing.lg,
  },
  heroProgressWrap: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  heroProgressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  section: {
    marginTop: spacing.xl,
  },
  chapterPillRow: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  chapterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  chapterDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  gridTopGap: {
    marginTop: spacing.sm,
  },
  quickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  quickBtn: {
    flex: 1,
  },
  shortcutRow: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  shortcutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  compactTile: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  tileNumber: {
    marginTop: 2,
  },
  listBox: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  emptyRowText: {
    padding: spacing.lg,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  rowIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  memoryRow: {
    padding: spacing.md,
    gap: spacing.xxs,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  sheetLabel: {
    marginBottom: spacing.xs,
  },
  sheetToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  cellPreviewBody: {
    gap: spacing.md,
  },
  cellMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cellCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: hairline,
  },
});
