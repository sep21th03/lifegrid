import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeft,
  ChevronRight,
  Share2,
  Sparkles,
  X,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { useUIStore } from '../services/uiStore';
import { useLifeSummary } from '../hooks/useLifeSummary';
import { PixelMoodId, WrappedMode } from '../types/domain';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import {
  hairline,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { addDays, toISODate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'LifeWrapped'>;

const STORY_THEMES = [
  { bg: '#1D4ED8', surface: 'rgba(255,255,255,0.14)', accent: '#93C5FD' },
  { bg: '#0F766E', surface: 'rgba(255,255,255,0.14)', accent: '#5EEAD4' },
  { bg: '#7C3AED', surface: 'rgba(255,255,255,0.14)', accent: '#DDD6FE' },
  { bg: '#C2410C', surface: 'rgba(255,255,255,0.14)', accent: '#FDBA74' },
  { bg: '#0F172A', surface: 'rgba(255,255,255,0.12)', accent: '#38BDF8' },
];

const MODES: WrappedMode[] = ['weekly', 'monthly', 'yearly', 'birthday'];

export const LifeWrappedScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const summary = useLifeSummary();

  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const journals = useUIStore(state => state.journals);
  const goals = useUIStore(state => state.goals);
  const dayPixels = useUIStore(state => state.dayPixels);
  const createMemory = useUIStore(state => state.createMemory);

  const [mode, setMode] = useState<WrappedMode>(route.params?.mode ?? 'yearly');
  const [slideIndex, setSlideIndex] = useState(0);

  // Manual Guided Reflection state (when real data is sparse)
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('');
  const [guidedSaved, setGuidedSaved] = useState(false);

  const stats = useMemo(() => {
    const now = new Date();
    let cutoffDate: Date;
    if (mode === 'weekly') {
      cutoffDate = addDays(now, -7);
    } else if (mode === 'monthly') {
      cutoffDate = addDays(now, -30);
    } else {
      cutoffDate = new Date(now.getFullYear(), 0, 1);
    }
    const cutoffISO = toISODate(cutoffDate);

    const periodMemories = memories.filter(m => m.date >= cutoffISO);
    const periodMilestones = milestones.filter(m => m.date >= cutoffISO);
    const periodJournals = journals.filter(j => j.weekStartDate >= cutoffISO);
    const completedGoals = goals.filter(g => g.completed);
    const pixelList = Object.values(dayPixels).filter(p => p.date >= cutoffISO);

    const moodCounts = new Map<PixelMoodId, number>();
    for (const p of pixelList) {
      moodCounts.set(p.mood, (moodCounts.get(p.mood) ?? 0) + 1);
    }
    const moodBreakdown = Array.from(moodCounts.entries()).sort(
      (a, b) => b[1] - a[1],
    );

    const totalRealSignals =
      periodMemories.length +
      periodMilestones.length +
      periodJournals.length +
      completedGoals.length +
      pixelList.length;

    return {
      memoriesCount: periodMemories.length,
      milestonesCount: periodMilestones.length,
      journalsCount: periodJournals.length,
      completedGoalsCount: completedGoals.length,
      totalGoalsCount: goals.length,
      pixelsCount: pixelList.length,
      moodBreakdown,
      isSparse: totalRealSignals === 0,
    };
  }, [dayPixels, goals, journals, memories, milestones, mode]);

  const totalSlides = stats.isSparse ? 3 : 5;
  const safeSlide = Math.min(slideIndex, totalSlides - 1);
  const theme = STORY_THEMES[safeSlide % STORY_THEMES.length]!;

  const handleNext = () => {
    if (safeSlide < totalSlides - 1) {
      setSlideIndex(safeSlide + 1);
    }
  };

  const handlePrev = () => {
    if (safeSlide > 0) {
      setSlideIndex(safeSlide - 1);
    }
  };

  const handleSaveGuidedReflection = async () => {
    const combinedBody = [q1.trim(), q2.trim(), q3.trim()]
      .filter(Boolean)
      .join('\n\n');
    if (!combinedBody) {
      return;
    }
    await createMemory({
      title: t('wrapped.slideIntroTitle', {
        label: t(`wrapped.modes.${mode}`),
      }),
      body: combinedBody,
      date: toISODate(new Date()),
      category: 'custom',
      attachments: [],
    });
    setGuidedSaved(true);
  };

  const handleShareStory = () => {
    navigation.navigate('ShareStudio', {
      initialTemplate:
        mode === 'birthday'
          ? 'birthday-summary'
          : mode === 'yearly'
            ? 'year-progress'
            : 'life-in-weeks',
      presetRatio: '9:16',
      presetTitle: t('wrapped.slideIntroTitle', {
        label: t(`wrapped.modes.${mode}`),
      }),
      presetQuote: `${stats.memoriesCount} ${t('wrapped.memoriesLabel')} · ${stats.milestonesCount} ${t('wrapped.milestonesLabel')}`,
    });
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.root, { backgroundColor: theme.bg }]}
    >
      <StatusBar barStyle="light-content" />

      {/* Story Progress Indicators */}
      <View style={styles.progressRow}>
        {Array.from({ length: totalSlides }, (_, idx) => (
          <View key={idx} style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: idx <= safeSlide ? '100%' : '0%',
                },
              ]}
            />
          </View>
        ))}
      </View>

      {/* Top Controls */}
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeRow}
        >
          {MODES.map(m => {
            const active = m === mode;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  setMode(m);
                  setSlideIndex(0);
                }}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: active
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.16)',
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? theme.bg : '#FFFFFF',
                      fontWeight: '600',
                    },
                  ]}
                >
                  {t(`wrapped.modes.${m}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => navigation.goBack()}
          style={styles.closeBtn}
        >
          <X size={22} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      </View>

      {/* Slide Content */}
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flex1}
          contentContainerStyle={styles.slideBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <Animated.View
          key={`${mode}-${safeSlide}`}
          entering={FadeIn.duration(260)}
          style={styles.slideCard}
        >
          {/* SLIDE 0: Intro */}
          {safeSlide === 0 ? (
            <View style={styles.centerBlock}>
              <View
                style={[styles.iconCircle, { backgroundColor: theme.surface }]}
              >
                <Sparkles size={30} color="#FFFFFF" strokeWidth={1.75} />
              </View>
              <Text style={[typography.displayHero, styles.whiteCenter]}>
                {t('wrapped.slideIntroTitle', {
                  label: t(`wrapped.modes.${mode}`),
                })}
              </Text>
              <Text style={[typography.body, styles.whiteMutedCenter]}>
                {t('wrapped.slideIntroSub')}
              </Text>
              {mode === 'birthday' ? (
                <View
                  style={[styles.pillStat, { backgroundColor: theme.surface }]}
                >
                  <Text style={[typography.titleLarge, styles.whiteText]}>
                    {t('common.ageYears', { count: summary.currentAgeYears })}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* SPARSE DATA PATH: Guided Manual Reflection */}
          {stats.isSparse && safeSlide === 1 ? (
            <View style={styles.guidedWrap}>
              <Text style={[typography.titleLarge, styles.whiteText]}>
                {t('wrapped.guidedTitle')}
              </Text>
              <Text style={[typography.bodySmall, styles.whiteMuted]}>
                {t('wrapped.guidedSubtitle')}
              </Text>
              <View style={styles.guidedForm}>
                <TextField
                  value={q1}
                  onChangeText={setQ1}
                  placeholder={t('wrapped.guidedQ1')}
                />
                <TextField
                  value={q2}
                  onChangeText={setQ2}
                  placeholder={t('wrapped.guidedQ2')}
                />
                <TextField
                  value={q3}
                  onChangeText={setQ3}
                  placeholder={t('wrapped.guidedQ3')}
                />
                <Button
                  label={
                    guidedSaved
                      ? t('wrapped.guidedSaved')
                      : t('wrapped.saveGuidedCta')
                  }
                  onPress={handleSaveGuidedReflection}
                  disabled={guidedSaved || (!q1.trim() && !q2.trim() && !q3.trim())}
                />
              </View>
            </View>
          ) : null}

          {/* RICH DATA PATH: Slide 1 - Real Numbers */}
          {!stats.isSparse && safeSlide === 1 ? (
            <View style={styles.dataBlock}>
              <Text style={[typography.titleLarge, styles.whiteText]}>
                {t('wrapped.slideNumbersTitle')}
              </Text>
              <View style={styles.statGrid}>
                <View
                  style={[styles.statTile, { backgroundColor: theme.surface }]}
                >
                  <Text style={[typography.displayNumber, styles.whiteText]}>
                    {stats.memoriesCount}
                  </Text>
                  <Text style={[typography.caption, styles.whiteMuted]}>
                    {t('wrapped.memoriesLabel')}
                  </Text>
                </View>
                <View
                  style={[styles.statTile, { backgroundColor: theme.surface }]}
                >
                  <Text style={[typography.displayNumber, styles.whiteText]}>
                    {stats.milestonesCount}
                  </Text>
                  <Text style={[typography.caption, styles.whiteMuted]}>
                    {t('wrapped.milestonesLabel')}
                  </Text>
                </View>
                <View
                  style={[styles.statTile, { backgroundColor: theme.surface }]}
                >
                  <Text style={[typography.displayNumber, styles.whiteText]}>
                    {stats.journalsCount}
                  </Text>
                  <Text style={[typography.caption, styles.whiteMuted]}>
                    {t('wrapped.journalsLabel')}
                  </Text>
                </View>
                <View
                  style={[styles.statTile, { backgroundColor: theme.surface }]}
                >
                  <Text style={[typography.displayNumber, styles.whiteText]}>
                    {stats.pixelsCount}
                  </Text>
                  <Text style={[typography.caption, styles.whiteMuted]}>
                    {t('wrapped.pixelsLoggedLabel')}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* RICH DATA PATH: Slide 2 - Goals */}
          {!stats.isSparse && safeSlide === 2 ? (
            <View style={styles.dataBlock}>
              <Text style={[typography.titleLarge, styles.whiteText]}>
                {t('wrapped.slideGoalsTitle')}
              </Text>
              <View
                style={[styles.bigStatCard, { backgroundColor: theme.surface }]}
              >
                <Text style={[typography.displayHero, styles.whiteText]}>
                  {stats.completedGoalsCount} / {stats.totalGoalsCount}
                </Text>
                <Text style={[typography.bodySmall, styles.whiteMuted]}>
                  {t('wrapped.goalsCompletedLabel')}
                </Text>
              </View>
            </View>
          ) : null}

          {/* RICH DATA PATH: Slide 3 - Moods */}
          {!stats.isSparse && safeSlide === 3 ? (
            <View style={styles.dataBlock}>
              <Text style={[typography.titleLarge, styles.whiteText]}>
                {t('wrapped.slideMoodTitle')}
              </Text>
              <View style={styles.moodStack}>
                {stats.moodBreakdown.length === 0 ? (
                  <Text style={[typography.bodySmall, styles.whiteMuted]}>
                    {t('common.empty')}
                  </Text>
                ) : (
                  stats.moodBreakdown.map(([mood, count]) => (
                    <View
                      key={mood}
                      style={[
                        styles.moodRow,
                        { backgroundColor: theme.surface },
                      ]}
                    >
                      <View
                        style={[
                          styles.moodDot,
                          { backgroundColor: pixelMoodColors[mood] },
                        ]}
                      />
                      <Text
                        style={[
                          typography.body,
                          styles.flex1,
                          styles.whiteText,
                        ]}
                      >
                        {t(`pixels.moods.${mood}`)}
                      </Text>
                      <Text style={[typography.monoNumber, styles.whiteText]}>
                        {t('common.daysCount', { count })}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </View>
          ) : null}

          {/* LAST SLIDE: Share 9:16 */}
          {safeSlide === totalSlides - 1 ? (
            <View style={styles.centerBlock}>
              <Text style={[typography.displayHero, styles.whiteCenter]}>
                {t('wrapped.slideOutroTitle')}
              </Text>
              <Text style={[typography.body, styles.whiteMutedCenter]}>
                {t('wrapped.slideOutroSub')}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={handleShareStory}
                style={styles.shareCta}
              >
                <Share2 size={18} color="#0F172A" strokeWidth={2} />
                <Text style={[typography.titleSmall, styles.shareCtaText]}>
                  {t('wrapped.shareStoryCta')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Slide Navigation */}
      <View style={styles.navBar}>
        <Pressable
          accessibilityRole="button"
          disabled={safeSlide === 0}
          onPress={handlePrev}
          style={[styles.navBtn, { opacity: safeSlide === 0 ? 0.35 : 1 }]}
        >
          <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2} />
          <Text style={[typography.bodySmall, styles.whiteText]}>
            {t('common.back')}
          </Text>
        </Pressable>

        <Text style={[typography.caption, styles.whiteMuted]}>
          {safeSlide + 1} / {totalSlides}
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={safeSlide === totalSlides - 1}
          onPress={handleNext}
          style={[
            styles.navBtn,
            { opacity: safeSlide === totalSlides - 1 ? 0.35 : 1 },
          ]}
        >
          <Text style={[typography.bodySmall, styles.whiteText]}>
            {t('common.continue')}
          </Text>
          <ChevronRight size={20} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  modeRow: {
    gap: spacing.xs,
  },
  modePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  closeBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  slideBody: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  slideCard: {
    width: '100%',
  },
  centerBlock: {
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillStat: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  whiteText: {
    color: '#FFFFFF',
  },
  whiteCenter: {
    color: '#FFFFFF',
    textAlign: 'center',
  },
  whiteMuted: {
    color: 'rgba(255,255,255,0.82)',
  },
  whiteMutedCenter: {
    color: 'rgba(255,255,255,0.84)',
    textAlign: 'center',
  },
  dataBlock: {
    gap: spacing.lg,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 4,
  },
  bigStatCard: {
    borderRadius: radius.md,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  moodStack: {
    gap: spacing.sm,
  },
  moodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  moodDot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
  },
  guidedWrap: {
    gap: spacing.sm,
  },
  guidedForm: {
    marginTop: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  shareCta: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  shareCtaText: {
    color: '#0F172A',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: hairline,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.xs,
  },
});
