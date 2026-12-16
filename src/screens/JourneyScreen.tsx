import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Calendar as CalendarIcon,
  Compass,
  Hourglass,
  Plus,
  Search,
  Target,
  X,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { DatePickerField } from '../components/DatePickerField';
import { CategoryIcon, MilestoneIcon } from '../components/CategoryIcon';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';
import { LifeCategoryId } from '../types/domain';
import {
  categoryColors,
  hairline,
  milestoneSwatches,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { formatMonthYear, formatReadableDate, isValidISODate } from '../utils/dateUtils';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type JourneyMode = 'timeline' | 'calendar' | 'chapters';

const ALL_CATEGORIES: LifeCategoryId[] = [
  'childhood',
  'school',
  'university',
  'career',
  'family',
  'travel',
  'achievement',
  'custom',
];

export const JourneyScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors } = useAppTheme();

  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const chapters = useUIStore(state => state.chapters);
  const goals = useUIStore(state => state.goals);
  const createChapter = useUIStore(state => state.createChapter);

  const [mode, setMode] = useState<JourneyMode>('timeline');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    LifeCategoryId | 'all'
  >('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [calendarYear, setCalendarYear] = useState<number>(
    new Date().getFullYear(),
  );

  // Create Chapter sheet state
  const [chapterSheetOpen, setChapterSheetOpen] = useState(false);
  const [chapterName, setChapterName] = useState('');
  const [chapterDesc, setChapterDesc] = useState('');
  const [chapterStart, setChapterStart] = useState('2025-01-01');
  const [chapterEnd, setChapterEnd] = useState('');
  const [chapterCategory, setChapterCategory] =
    useState<LifeCategoryId>('custom');
  const [chapterColor, setChapterColor] = useState<string>(
    milestoneSwatches[0],
  );
  const [savingChapter, setSavingChapter] = useState(false);

  const combinedEntries = useMemo(() => {
    const msItems = milestones.map(m => ({
      id: m.id,
      kind: 'milestone' as const,
      title: m.title,
      subtitle: m.notes,
      date: m.date,
      category: m.category,
      color: m.color,
      icon: m.icon,
      status: m.status,
    }));
    const memItems = memories.map(m => ({
      id: m.id,
      kind: 'memory' as const,
      title: m.title,
      subtitle: m.body,
      date: m.date,
      category: m.category,
      color: categoryColors[m.category],
      icon: 'sparkles' as const,
      status: 'completed' as const,
    }));
    const goalItems = goals
      .filter(g => g.completed && g.completedAt)
      .map(g => ({
        id: g.id,
        kind: 'goal' as const,
        title: g.title,
        subtitle: g.notes,
        date: g.completedAt!,
        category: 'achievement' as LifeCategoryId,
        color: categoryColors.achievement,
        icon: 'award' as const,
        status: 'completed' as const,
      }));
    return [...msItems, ...memItems, ...goalItems].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
  }, [goals, memories, milestones]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const item of combinedEntries) {
      years.add(item.date.slice(0, 4));
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [combinedEntries]);

  const filteredTimeline = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedEntries.filter(item => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedYear !== 'all' && !item.date.startsWith(selectedYear)) {
        return false;
      }
      if (
        q.length > 0 &&
        !item.title.toLowerCase().includes(q) &&
        !item.subtitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [combinedEntries, query, selectedCategory, selectedYear]);

  const calendarMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const monthStr = String(idx + 1).padStart(2, '0');
      const prefix = `${calendarYear}-${monthStr}`;
      const entries = combinedEntries.filter(e => e.date.startsWith(prefix));
      return {
        monthIndex: idx,
        iso: `${prefix}-01`,
        entries,
      };
    });
  }, [calendarYear, combinedEntries]);

  const handleSaveChapter = async () => {
    if (!chapterName.trim() || !isValidISODate(chapterStart.trim())) {
      return;
    }
    setSavingChapter(true);
    await createChapter({
      name: chapterName.trim(),
      description: chapterDesc.trim(),
      category: chapterCategory,
      color: chapterColor,
      startDate: chapterStart.trim(),
      endDate: isValidISODate(chapterEnd.trim())
        ? chapterEnd.trim()
        : undefined,
    });
    setSavingChapter(false);
    setChapterName('');
    setChapterDesc('');
    setChapterEnd('');
    setChapterSheetOpen(false);
  };

  return (
    <ScreenContainer scroll>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.flex1}>
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {t('journey.title')}
          </Text>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {t('journey.subtitle')}
          </Text>
        </View>
        <Button
          label={
            mode === 'chapters'
              ? t('journey.newChapter')
              : t('journey.newMilestone')
          }
          size="sm"
          leftIcon={<Plus size={14} color={colors.accentText} strokeWidth={2} />}
          onPress={() => {
            if (mode === 'chapters') {
              setChapterSheetOpen(true);
            } else {
              navigation.navigate('MilestoneEditor', {});
            }
          }}
        />
      </View>

      {/* Integrated Journey Tools Strip */}
      <View style={styles.toolsRow}>
        <Pressable
          onPress={() => navigation.navigate('YearPlanner', {})}
          style={[
            styles.toolCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Target size={16} color={colors.accent} strokeWidth={1.9} />
          <Text
            numberOfLines={1}
            style={[typography.caption, { color: colors.textPrimary }]}
          >
            {t('shortcuts.planner')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('TimeCapsule')}
          style={[
            styles.toolCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Hourglass size={16} color="#8B5CF6" strokeWidth={1.9} />
          <Text
            numberOfLines={1}
            style={[typography.caption, { color: colors.textPrimary }]}
          >
            {t('shortcuts.capsule')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('BucketList')}
          style={[
            styles.toolCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Compass size={16} color="#0EA5E9" strokeWidth={1.9} />
          <Text
            numberOfLines={1}
            style={[typography.caption, { color: colors.textPrimary }]}
          >
            {t('shortcuts.bucket')}
          </Text>
        </Pressable>
      </View>

      <SegmentedControl
        options={[
          { value: 'timeline' as JourneyMode, label: t('journey.modeTimeline') },
          { value: 'calendar' as JourneyMode, label: t('journey.modeCalendar') },
          { value: 'chapters' as JourneyMode, label: t('journey.modeChapters') },
        ]}
        value={mode}
        onChange={setMode}
      />

      {/* TIMELINE MODE */}
      {mode === 'timeline' ? (
        <View style={styles.modeBody}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Search size={16} color={colors.textTertiary} strokeWidth={1.75} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('journey.searchPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={[
                typography.bodySmall,
                styles.searchInput,
                { color: colors.textPrimary },
              ]}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <X size={15} color={colors.textTertiary} strokeWidth={1.75} />
              </Pressable>
            ) : null}
          </View>

          {/* Category Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <Pressable
              onPress={() => setSelectedCategory('all')}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedCategory === 'all'
                      ? colors.accentSoft
                      : colors.surface,
                  borderColor:
                    selectedCategory === 'all' ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color:
                      selectedCategory === 'all'
                        ? colors.accent
                        : colors.textSecondary,
                  },
                ]}
              >
                {t('common.all')}
              </Text>
            </Pressable>
            {ALL_CATEGORIES.map(cat => {
              const active = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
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
                      },
                    ]}
                  >
                    {t(`categories.${cat}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Year Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <Pressable
              onPress={() => setSelectedYear('all')}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedYear === 'all'
                      ? colors.surfaceSubtle
                      : colors.surface,
                  borderColor:
                    selectedYear === 'all'
                      ? colors.borderStrong
                      : colors.border,
                },
              ]}
            >
              <Text
                style={[typography.caption, { color: colors.textPrimary }]}
              >
                {t('journey.allYears')}
              </Text>
            </Pressable>
            {availableYears.map(yr => {
              const active = selectedYear === yr;
              return (
                <Pressable
                  key={yr}
                  onPress={() => setSelectedYear(yr)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.surfaceSubtle
                        : colors.surface,
                      borderColor: active ? colors.borderStrong : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: active
                          ? colors.textPrimary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {yr}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredTimeline.length === 0 ? (
            <View style={styles.emptyGap}>
              <EmptyState
                icon={
                  <Search
                    size={20}
                    color={colors.textSecondary}
                    strokeWidth={1.6}
                  />
                }
                title={t('journey.emptySearchTitle')}
                body={t('journey.emptySearchBody')}
                actionLabel={t('common.reset')}
                onActionPress={() => {
                  setQuery('');
                  setSelectedCategory('all');
                  setSelectedYear('all');
                }}
              />
            </View>
          ) : (
            <View style={styles.timelineList}>
              {filteredTimeline.map(item => (
                <Pressable
                  key={`${item.kind}-${item.id}`}
                  onPress={() => {
                    if (item.kind === 'milestone') {
                      navigation.navigate('MilestoneEditor', {
                        milestoneId: item.id,
                      });
                    }
                  }}
                  style={styles.timelineItem}
                >
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: item.color },
                      ]}
                    />
                    <View
                      style={[
                        styles.timelineLine,
                        { backgroundColor: colors.border },
                      ]}
                    />
                  </View>
                  <View
                    style={[
                      styles.timelineCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.cardMetaRow}>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textTertiary },
                        ]}
                      >
                        {formatReadableDate(item.date, i18n.language)}
                      </Text>
                      <Badge
                        label={t(`categories.${item.category}`)}
                        dotColor={item.color}
                      />
                    </View>
                    <View style={styles.cardTitleRow}>
                      <MilestoneIcon
                        name={item.icon}
                        size={15}
                        color={item.color}
                      />
                      <Text
                        style={[
                          typography.titleSmall,
                          styles.flex1,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {item.title}
                      </Text>
                    </View>
                    {item.subtitle ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          typography.bodySmall,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.subtitle}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : null}

      {/* CALENDAR MODE */}
      {mode === 'calendar' ? (
        <View style={styles.modeBody}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {t('journey.calendarSubtitle')}
          </Text>
          <View style={styles.yearSwitcher}>
            <Button
              label={String(calendarYear - 1)}
              variant="secondary"
              size="sm"
              onPress={() => setCalendarYear(y => y - 1)}
            />
            <Text
              style={[typography.titleLarge, { color: colors.textPrimary }]}
            >
              {calendarYear}
            </Text>
            <Button
              label={String(calendarYear + 1)}
              variant="secondary"
              size="sm"
              onPress={() => setCalendarYear(y => y + 1)}
            />
          </View>

          <View style={styles.monthGrid}>
            {calendarMonths.map(m => (
              <View
                key={m.iso}
                style={[
                  styles.monthCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor:
                      m.entries.length > 0 ? colors.borderStrong : colors.border,
                  },
                ]}
              >
                <View style={styles.monthHeader}>
                  <CalendarIcon
                    size={13}
                    color={
                      m.entries.length > 0 ? colors.accent : colors.textTertiary
                    }
                    strokeWidth={1.75}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.titleSmall,
                      styles.flex1,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {formatMonthYear(m.iso, i18n.language)}
                  </Text>
                </View>
                {m.entries.length === 0 ? (
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {t('journey.noEntriesInMonth')}
                  </Text>
                ) : (
                  <View style={styles.monthEntryList}>
                    {m.entries.map(e => (
                      <View key={e.id} style={styles.monthEntryRow}>
                        <View
                          style={[
                            styles.smallDot,
                            { backgroundColor: e.color },
                          ]}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            typography.caption,
                            styles.flex1,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {e.title}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* LIFE CHAPTERS MODE */}
      {mode === 'chapters' ? (
        <View style={styles.modeBody}>
          {chapters.length === 0 ? (
            <EmptyState
              icon={
                <CalendarIcon
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={1.6}
                />
              }
              title={t('journey.emptyChaptersTitle')}
              body={t('journey.emptyChaptersBody')}
              actionLabel={t('journey.newChapter')}
              onActionPress={() => setChapterSheetOpen(true)}
            />
          ) : (
            <View style={styles.chapterList}>
              {chapters.map(ch => (
                <View
                  key={ch.id}
                  style={[
                    styles.chapterCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderLeftColor: ch.color,
                    },
                  ]}
                >
                  <View style={styles.chapterTopRow}>
                    <View style={styles.chapterTitleGroup}>
                      <CategoryIcon
                        category={ch.category}
                        size={16}
                        color={ch.color}
                      />
                      <Text
                        style={[
                          typography.titleMedium,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {ch.name}
                      </Text>
                    </View>
                    <Badge
                      label={t(`categories.${ch.category}`)}
                      dotColor={ch.color}
                    />
                  </View>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {ch.startDate.slice(0, 4)} –{' '}
                    {ch.endDate ? ch.endDate.slice(0, 4) : t('journey.ongoing')}
                  </Text>
                  {ch.description ? (
                    <Text
                      style={[
                        typography.bodySmall,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {ch.description}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}

      {/* Create Chapter Modal Sheet */}
      <ModalSheet
        visible={chapterSheetOpen}
        title={t('journey.createChapterTitle')}
        onClose={() => setChapterSheetOpen(false)}
      >
        <TextField
          label={t('milestoneEditor.titleLabel')}
          value={chapterName}
          onChangeText={setChapterName}
          placeholder={t('journey.chapterNamePlaceholder')}
        />
        <DatePickerField
          label={t('journey.chapterStartPlaceholder')}
          value={chapterStart}
          onChange={setChapterStart}
        />
        <DatePickerField
          label={t('journey.chapterEndPlaceholder')}
          value={chapterEnd}
          onChange={setChapterEnd}
          optional
        />
        <Text
          style={[
            typography.label,
            styles.sheetLabel,
            { color: colors.textSecondary },
          ]}
        >
          {t('milestoneEditor.categoryLabel')}
        </Text>
        <View style={styles.wrapRow}>
          {ALL_CATEGORIES.map(cat => {
            const active = chapterCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => {
                  setChapterCategory(cat);
                  setChapterColor(categoryColors[cat]);
                }}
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
                  {t(`categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <TextField
          label={t('milestoneEditor.notesLabel')}
          value={chapterDesc}
          onChangeText={setChapterDesc}
          placeholder={t('journey.chapterDescPlaceholder')}
          multiline
        />
        <Button
          label={t('common.save')}
          onPress={handleSaveChapter}
          loading={savingChapter}
          disabled={!chapterName.trim() || !isValidISODate(chapterStart.trim())}
        />
      </ModalSheet>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  toolsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  toolCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingVertical: 10,
    paddingHorizontal: spacing.xs,
  },
  modeBody: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTarget.min,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.xs,
  },
  chipRow: {
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  emptyGap: {
    marginTop: spacing.md,
  },
  timelineList: {
    gap: spacing.sm,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  timelineRail: {
    width: 14,
    alignItems: 'center',
    paddingTop: 14,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
  },
  timelineLine: {
    width: hairline,
    flex: 1,
    marginTop: 4,
  },
  timelineCard: {
    flex: 1,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  yearSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthGrid: {
    gap: spacing.sm,
  },
  monthCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  monthEntryList: {
    gap: 4,
  },
  monthEntryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  chapterList: {
    gap: spacing.sm,
  },
  chapterCard: {
    borderWidth: hairline,
    borderLeftWidth: 3,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  chapterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chapterTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  sheetLabel: {
    marginBottom: spacing.xs,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
});
