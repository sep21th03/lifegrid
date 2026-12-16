import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Plus,
  Share2,
  SlidersHorizontal,
  X,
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
import {
  BentoCard,
  HeroCard,
  PremiumCard,
} from '../components/v2';
import { Illustration3D } from '../components/Illustration3D';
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
  const [fullScreenGridOpen, setFullScreenGridOpen] = useState(false);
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

      {/* Premium 3D Layered Hero Card */}
      <View style={styles.heroWrap}>
        <HeroCard
          ageLabel={t('dashboard.currentAge')}
          ageValue={t('common.ageYearsMonths', {
            years: summary.currentAgeYears,
            months: summary.currentAgeMonthsRemainder,
          })}
          metricLabel={
            heroMetricMode === 'weeks'
              ? t('dashboard.weeksLived')
              : t('dashboard.daysLived')
          }
          metricValue={
            heroMetricMode === 'weeks' ? summary.weeksLived : summary.daysLived
          }
          progressRatio={summary.lifeProgressRatio}
          progressText={t('dashboard.horizonProgress', {
            percent: lifePercent,
            horizon: summary.targetAgeYears,
          })}
          toggleLabel={t('dashboard.switchMetric', {
            metric:
              heroMetricMode === 'weeks'
                ? t('dashboard.granularity.days')
                : t('dashboard.granularity.weeks'),
          })}
          onToggleMetric={toggleHeroMetricMode}
        />
      </View>

      {/* Life Grid Core Section — prominent near top */}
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
            onExpandFullScreen={() => setFullScreenGridOpen(true)}
            onSelectCell={setPreviewCell}
          />
          <LifeGridLegend />
        </View>
      </View>

      {/* Daily Reflection Check-In with 3D Mood Orbs */}
      <DailyCheckInCard />

      {/* Quick Actions Strip */}
      <View style={styles.quickActions}>
        <Button
          label={t('dashboard.addMilestone')}
          onPress={() => navigation.navigate('MilestoneEditor', {})}
          variant="primary"
          size="sm"
          leftIcon={
            <Plus size={15} color={colors.accentText} strokeWidth={2.2} />
          }
          style={styles.quickBtn}
        />
        <Button
          label={t('dashboard.weeklyJournal')}
          onPress={() => navigation.navigate('WeeklyJournal', {})}
          variant="secondary"
          size="sm"
          leftIcon={
            <BookOpen size={15} color={colors.textPrimary} strokeWidth={1.85} />
          }
          style={styles.quickBtn}
        />
        <PremiumCard
          elevation="sm"
          borderRadius={radius.md}
          padding={0}
          onPress={() => navigation.navigate('ShareStudio', {})}
          contentStyle={styles.shareIconBtn}
        >
          <Share2 size={18} color={colors.accent} strokeWidth={2} />
        </PremiumCard>
      </View>

      {/* On This Day (only visible when matching entries exist) */}
      <OnThisDayCard />

      {/* Bento Grid — Year Progress & Next Birthday */}
      <View style={styles.twoColRow}>
        <BentoCard
          title={t('dashboard.yearProgressTitle', { year: currentYear })}
          value={`${yearPercent}%`}
          illustration="calendar"
          illustrationSize={36}
          accentTint={colors.accentSoft}
          onPress={() => navigation.navigate('YearPlanner', {})}
          style={styles.flex1}
        >
          <View style={styles.bentoProgressWrap}>
            <ProgressBar ratio={summary.yearProgressRatio} height={8} />
          </View>
        </BentoCard>

        <BentoCard
          title={t('dashboard.nextBirthdayTitle')}
          value={t('common.daysCount', {
            count: summary.daysUntilNextBirthday,
          })}
          subtitle={t('dashboard.nextBirthdaySubtitle', {
            age: summary.nextBirthdayAge,
            days: summary.daysUntilNextBirthday,
          })}
          illustration="trophy"
          illustrationSize={36}
          accentTint={colors.warningSoft}
          onPress={() => navigation.navigate('LifeWrapped', { mode: 'birthday' })}
          style={styles.flex1}
        />
      </View>

      {/* 3D Bento Feature Hub (2x2 + Wrapped Wide Card) */}
      <View style={styles.bentoSection}>
        <View style={styles.twoColRow}>
          <BentoCard
            title={t('shortcuts.planner')}
            subtitle={t('yearPlanner.subtitle')}
            illustration="target"
            illustrationSize={38}
            accentTint={colors.accentSoft}
            onPress={() => navigation.navigate('YearPlanner', {})}
            style={styles.flex1}
          />
          <BentoCard
            title={t('shortcuts.pixels')}
            subtitle={t('pixels.title')}
            illustration="mood_great"
            illustrationSize={38}
            accentTint={colors.successSoft}
            onPress={() => navigation.navigate('YearInPixels')}
            style={styles.flex1}
          />
        </View>

        <View style={styles.twoColRow}>
          <BentoCard
            title={t('shortcuts.capsule')}
            subtitle={t('timeCapsule.subtitle')}
            illustration="capsule"
            illustrationSize={38}
            accentTint={colors.warningSoft}
            onPress={() => navigation.navigate('TimeCapsule')}
            style={styles.flex1}
          />
          <BentoCard
            title={t('shortcuts.bucket')}
            subtitle={t('bucketList.subtitle')}
            illustration="memories"
            illustrationSize={38}
            accentTint={colors.accentSoft}
            onPress={() => navigation.navigate('BucketList')}
            style={styles.flex1}
          />
        </View>

        <PremiumCard
          elevation="md"
          borderRadius={radius.lg}
          onPress={() => navigation.navigate('LifeWrapped', {})}
        >
          <View style={styles.wrappedRow}>
            <Illustration3D name="journal" size={44} />
            <View style={styles.flex1}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('shortcuts.wrapped')}
              </Text>
              <Text
                numberOfLines={1}
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('wrapped.slideIntroSub')}
              </Text>
            </View>
            <ArrowUpRight size={18} color={colors.accent} strokeWidth={2} />
          </View>
        </PremiumCard>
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

      {/* Full-Screen Life Grid Immersion Modal */}
      <Modal
        visible={fullScreenGridOpen}
        animationType="slide"
        onRequestClose={() => setFullScreenGridOpen(false)}
      >
        <SafeAreaView
          style={[
            styles.fullScreenRoot,
            { backgroundColor: colors.background },
          ]}
        >
          <View style={styles.fullScreenHeader}>
            <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
              {t('common.appName')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={() => setFullScreenGridOpen(false)}
              style={[
                styles.fullScreenCloseBtn,
                { backgroundColor: colors.surfaceSubtle },
              ]}
            >
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>
          <View style={styles.fullScreenBody}>
            <SegmentedControl
              options={granularityOptions}
              value={granularity}
              onChange={setGridGranularity}
            />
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
                maxViewportHeight={640}
                onSelectCell={cell => {
                  setFullScreenGridOpen(false);
                  setPreviewCell(cell);
                }}
              />
              <LifeGridLegend />
            </View>
          </View>
        </SafeAreaView>
      </Modal>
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
  heroWrap: {
    marginBottom: spacing.lg,
  },
  shareIconBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoSection: {
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  bentoProgressWrap: {
    marginTop: spacing.sm,
  },
  wrappedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fullScreenRoot: {
    flex: 1,
  },
  fullScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  fullScreenCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreenBody: {
    flex: 1,
    paddingHorizontal: spacing.lg,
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
