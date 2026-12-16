import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  DayPixelEntry,
  LifeChapter,
  LifeProgressSummary,
  Milestone,
  PixelMoodId,
  ShareStudioConfig,
  UserProfile,
} from '../../types/domain';
import {
  hairline,
  pixelMoodColors,
  radius,
  spacing,
} from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { formatReadableDate, toISODate } from '../../utils/dateUtils';

interface ShareCardPreviewProps {
  config: ShareStudioConfig;
  profile: UserProfile;
  summary: LifeProgressSummary;
  chapters: LifeChapter[];
  milestones: Milestone[];
  dayPixels?: Record<string, DayPixelEntry>;
  pixelsYear?: number;
  previewWidth: number;
}

const ASPECT_NUMBERS = {
  '9:16': 9 / 16,
  '1:1': 1,
  '4:5': 4 / 5,
} as const;

const PIXEL_MOODS: PixelMoodId[] = [
  'great',
  'happy',
  'neutral',
  'tired',
  'difficult',
];

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function getDayOfYear(date: Date): { day: number; total: number } {
  const year = date.getFullYear();
  const start = new Date(year, 0, 1);
  const nextYear = new Date(year + 1, 0, 1);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000) + 1;
  const total = Math.round((nextYear.getTime() - start.getTime()) / 86400000);
  return { day, total };
}

export const ShareCardPreview: React.FC<ShareCardPreviewProps> = ({
  config,
  profile,
  summary,
  chapters,
  milestones,
  dayPixels = {},
  pixelsYear = new Date().getFullYear(),
  previewWidth,
}) => {
  const { t } = useTranslation();

  const isSquare = config.aspectRatio === '1:1';
  const isStory = config.aspectRatio === '9:16';

  const cardWidth = Math.min(previewWidth, isStory ? 260 : 304);
  const cardHeight = Math.round(cardWidth / ASPECT_NUMBERS[config.aspectRatio]);
  const cardPad = isSquare ? 14 : 18;
  const innerWidth = cardWidth - cardPad * 2;

  const palette = {
    light: {
      bg: '#FFFFFF',
      surface: '#F8FAFC',
      text: '#0F172A',
      muted: '#64748B',
      border: '#E2E8F0',
      future: '#E2E8F0',
      onAccent: '#FFFFFF',
      onSolid: '#FFFFFF',
    },
    paper: {
      bg: '#EFF6FF',
      surface: '#FFFFFF',
      text: '#0F172A',
      muted: '#475569',
      border: '#BFDBFE',
      future: '#DBEAFE',
      onAccent: '#FFFFFF',
      onSolid: '#FFFFFF',
    },
    sunset: {
      bg: '#FFF7ED',
      surface: '#FFFFFF',
      text: '#1C1917',
      muted: '#78716C',
      border: '#FED7AA',
      future: '#FFEDD5',
      onAccent: '#FFFFFF',
      onSolid: '#FFFFFF',
    },
    mint: {
      bg: '#ECFDF5',
      surface: '#FFFFFF',
      text: '#064E3B',
      muted: '#475569',
      border: '#A7F3D0',
      future: '#D1FAE5',
      onAccent: '#FFFFFF',
      onSolid: '#FFFFFF',
    },
    dark: {
      bg: '#0B1120',
      surface: '#111827',
      text: '#F8FAFC',
      muted: '#94A3B8',
      border: '#1E293B',
      future: '#1E293B',
      onAccent: '#FFFFFF',
      onSolid: '#0F172A',
    },
  }[config.cardTheme];

  const headline =
    config.customTitle.trim().length > 0
      ? config.customTitle.trim()
      : t(`shareStudio.templates.${config.template}`);

  const isCentered = config.textAlign === 'center';
  const alignStyle = isCentered ? styles.alignCenter : styles.alignLeft;
  const textAlignStyle = isCentered ? styles.textCenter : styles.textLeft;
  const today = new Date();
  const todayFormatted = formatReadableDate(toISODate(today));
  const currentMonthIdx = today.getMonth();
  const yearDayInfo = getDayOfYear(today);

  const rawMonths = t('shareStudio.monthsShort', { returnObjects: true });
  const monthLabels = Array.isArray(rawMonths)
    ? (rawMonths as string[])
    : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  // Life Grid (1 cell = 1 year, matching user's exact targetAgeYears)
  const targetYears = Math.min(120, Math.max(40, profile.targetAgeYears || 90));
  const lifeCols = isStory ? 10 : 15;
  const lifeGap = isSquare ? 3 : 3.5;
  const lifeCellSize = Math.min(
    isSquare ? 11 : 13,
    Math.floor((innerWidth - lifeGap * (lifeCols - 1)) / lifeCols),
  );
  const lifeGridWidth = lifeCols * lifeCellSize + (lifeCols - 1) * lifeGap;
  const lifeCellRadius =
    config.cellShape === 'circle'
      ? lifeCellSize / 2
      : config.cellShape === 'rounded'
        ? 2.5
        : 0;
  const livedYearsCount = Math.min(targetYears, summary.currentAgeYears);

  // Year in Pixels (12 months x 31 days)
  const pixelsLoggedCount = Object.keys(dayPixels).filter(k =>
    k.startsWith(`${pixelsYear}-`),
  ).length;
  const pxAxisW = 18;
  const pxGap = 1.4;
  const pxCellSize = Math.max(
    4.5,
    Math.min(
      isSquare ? 6.5 : 7,
      Math.floor(((innerWidth - pxAxisW - pxGap * 30) / 31) * 10) / 10,
    ),
  );
  const pxCellRadius =
    config.cellShape === 'circle'
      ? pxCellSize / 2
      : config.cellShape === 'rounded'
        ? 1.5
        : 0;

  const maxListItems = isSquare ? 3 : 4;

  return (
    <View
      style={[
        styles.card,
        {
          width: cardWidth,
          height: cardHeight,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          padding: cardPad,
        },
      ]}
    >
      {/* Top Meta Row */}
      <View style={styles.topRow}>
        <Text
          numberOfLines={1}
          style={[styles.brandText, { color: config.accentColor }]}
        >
          {config.showBranding ? t('common.appName').toUpperCase() : ' '}
        </Text>
        {config.showDate ? (
          <Text style={[styles.dateText, { color: palette.muted }]}>
            {todayFormatted}
          </Text>
        ) : null}
      </View>

      {/* Center Content */}
      <View style={[styles.center, alignStyle]}>
        <View style={[styles.headerBlock, alignStyle]}>
          <Text
            numberOfLines={1}
            style={[
              isSquare ? styles.headlineCompact : styles.headlineNormal,
              textAlignStyle,
              { color: palette.text },
            ]}
          >
            {headline}
          </Text>

          {config.customQuote.trim().length > 0 ? (
            <Text
              numberOfLines={isSquare ? 1 : 2}
              style={[
                styles.quoteText,
                textAlignStyle,
                { color: palette.muted },
              ]}
            >
              {config.customQuote.trim()}
            </Text>
          ) : null}
        </View>

        {/* TEMPLATE 1: LIFE IN YEARS GRID (1 cell = 1 year) */}
        {config.template === 'life-in-weeks' ? (
          <View style={[styles.matrixWrap, alignStyle]}>
            <View
              style={[
                styles.dotGrid,
                { width: lifeGridWidth, gap: lifeGap },
              ]}
            >
              {Array.from({ length: targetYears }, (_, i) => {
                const isCurrent = i === livedYearsCount;
                const isLived = i < livedYearsCount;
                return (
                  <View
                    key={i}
                    style={{
                      width: lifeCellSize,
                      height: lifeCellSize,
                      borderRadius: lifeCellRadius,
                      backgroundColor: isCurrent
                        ? config.accentColor
                        : isLived
                          ? palette.text
                          : palette.future,
                    }}
                  />
                );
              })}
            </View>

            {/* Clear legend explaining what each square means */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: palette.text }]}
                />
                <Text style={[styles.legendText, { color: palette.muted }]}>
                  {t('dashboard.legend.lived')}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: config.accentColor },
                  ]}
                />
                <Text style={[styles.legendText, { color: palette.muted }]}>
                  {t('dashboard.legend.current')}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: palette.future },
                  ]}
                />
                <Text style={[styles.legendText, { color: palette.muted }]}>
                  {t('dashboard.legend.future')}
                </Text>
              </View>
            </View>

            <View style={[styles.statRow, isCentered && styles.statRowCenter]}>
              {config.showPercentage ? (
                <Text
                  style={[
                    isSquare ? styles.statBigCompact : styles.statBigNormal,
                    { color: config.accentColor },
                  ]}
                >
                  {Math.round(summary.lifeProgressRatio * 100)}%
                </Text>
              ) : null}
              <Text
                numberOfLines={1}
                style={[styles.statSub, { color: palette.muted }]}
              >
                {t('shareStudio.lifeGridLegendUnit', { target: targetYears })}
              </Text>
            </View>
          </View>
        ) : null}

        {/* TEMPLATE 2: YEAR PROGRESS (12 Labeled Months) */}
        {config.template === 'year-progress' ? (
          <View style={[styles.yearWrap, alignStyle]}>
            <View
              style={[
                styles.monthGrid,
                { width: innerWidth },
              ]}
            >
              {monthLabels.map((mLabel, mIdx) => {
                const isPast = mIdx < currentMonthIdx;
                const isCurrent = mIdx === currentMonthIdx;
                return (
                  <View
                    key={mIdx}
                    style={[
                      styles.monthTile,
                      {
                        width: isStory ? '30.5%' : '22.5%',
                        height: isSquare ? 24 : 28,
                        borderRadius:
                          config.cellShape === 'circle'
                            ? 14
                            : config.cellShape === 'rounded'
                              ? 6
                              : 2,
                        backgroundColor: isCurrent
                          ? config.accentColor
                          : isPast
                            ? palette.text
                            : palette.future,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.monthTileText,
                        {
                          color: isCurrent
                            ? palette.onAccent
                            : isPast
                              ? palette.onSolid
                              : palette.muted,
                          fontWeight: isCurrent ? '700' : '600',
                        },
                      ]}
                    >
                      {mLabel}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={[styles.statRow, isCentered && styles.statRowCenter]}>
              {config.showPercentage ? (
                <Text
                  style={[
                    isSquare ? styles.statBigCompact : styles.statBigNormal,
                    { color: config.accentColor },
                  ]}
                >
                  {Math.round(summary.yearProgressRatio * 100)}%
                </Text>
              ) : null}
              <Text
                numberOfLines={1}
                style={[styles.statSub, { color: palette.muted }]}
              >
                {t('shareStudio.yearDayProgress', {
                  day: yearDayInfo.day,
                  total: yearDayInfo.total,
                  year: today.getFullYear(),
                })}
              </Text>
            </View>
          </View>
        ) : null}

        {/* TEMPLATE 3: YEAR IN PIXELS (Real 12x31 Mood Matrix) */}
        {config.template === 'year-in-pixels' ? (
          <View style={[styles.pixelsWrap, alignStyle]}>
            <View style={styles.pixelsMatrix}>
              {Array.from({ length: 12 }, (_, mIdx) => {
                const maxDay = getDaysInMonth(pixelsYear, mIdx);
                return (
                  <View
                    key={mIdx}
                    style={[styles.pxRow, { gap: pxGap, marginBottom: pxGap }]}
                  >
                    <Text
                      style={[
                        styles.pxMonthLabel,
                        { width: pxAxisW, color: palette.muted },
                      ]}
                    >
                      {monthLabels[mIdx]}
                    </Text>
                    {Array.from({ length: 31 }, (__, dIdx) => {
                      const dayNum = dIdx + 1;
                      if (dayNum > maxDay) {
                        return (
                          <View
                            key={dIdx}
                            style={{ width: pxCellSize, height: pxCellSize }}
                          />
                        );
                      }
                      const iso = `${pixelsYear}-${String(mIdx + 1).padStart(
                        2,
                        '0',
                      )}-${String(dayNum).padStart(2, '0')}`;
                      const entry = dayPixels[iso];
                      return (
                        <View
                          key={dIdx}
                          style={{
                            width: pxCellSize,
                            height: pxCellSize,
                            borderRadius: pxCellRadius,
                            backgroundColor: entry
                              ? pixelMoodColors[entry.mood]
                              : palette.future,
                          }}
                        />
                      );
                    })}
                  </View>
                );
              })}
            </View>

            <View style={styles.legendRow}>
              {PIXEL_MOODS.map(m => (
                <View key={m} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: pixelMoodColors[m] },
                    ]}
                  />
                  <Text style={[styles.legendText, { color: palette.muted }]}>
                    {t(`pixels.moods.${m}`)}
                  </Text>
                </View>
              ))}
            </View>

            <Text
              numberOfLines={1}
              style={[styles.statSub, { color: palette.muted }]}
            >
              {t('shareStudio.pixelsLoggedSummary', {
                count: pixelsLoggedCount,
                year: pixelsYear,
              })}
            </Text>
          </View>
        ) : null}

        {/* TEMPLATE 4: LIFE CHAPTERS */}
        {config.template === 'life-chapters' ? (
          <View style={styles.listStack}>
            {chapters.length === 0 ? (
              <Text
                style={[
                  typography.caption,
                  textAlignStyle,
                  { color: palette.muted },
                ]}
              >
                {t('shareStudio.emptyChaptersHint')}
              </Text>
            ) : (
              chapters.slice(0, maxListItems).map(ch => (
                <View
                  key={ch.id}
                  style={[
                    styles.chapterLine,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                      borderLeftColor: ch.color,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      styles.boldText,
                      { color: palette.text },
                    ]}
                  >
                    {ch.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: palette.muted }]}
                  >
                    {ch.startDate.slice(0, 4)} –{' '}
                    {ch.endDate?.slice(0, 4) ?? t('journey.ongoing')}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}

        {/* TEMPLATE 5: BIRTHDAY SUMMARY */}
        {config.template === 'birthday-summary' ? (
          <View style={[styles.birthdayBox, alignStyle]}>
            <Text
              style={[
                isSquare ? styles.bigAgeCompact : styles.bigAge,
                { color: config.accentColor },
              ]}
            >
              {summary.currentAgeYears}
            </Text>
            <Text style={[typography.bodySmall, { color: palette.text }]}>
              {t('common.daysCount', { count: summary.daysLived })}
            </Text>
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: palette.muted }]}
            >
              {t('dashboard.nextBirthdaySubtitle', {
                age: summary.nextBirthdayAge,
                days: summary.daysUntilNextBirthday,
              })}
            </Text>
          </View>
        ) : null}

        {/* TEMPLATE 6: PERSONAL MILESTONES */}
        {config.template === 'personal-milestones' ? (
          <View style={styles.listStack}>
            {milestones.length === 0 ? (
              <Text
                style={[
                  typography.caption,
                  textAlignStyle,
                  { color: palette.muted },
                ]}
              >
                {t('shareStudio.emptyMilestonesHint')}
              </Text>
            ) : (
              milestones.slice(0, maxListItems).map(ms => (
                <View
                  key={ms.id}
                  style={[
                    styles.milestoneRow,
                    { borderBottomColor: palette.border },
                  ]}
                >
                  <Text
                    style={[typography.caption, { color: config.accentColor }]}
                  >
                    {formatReadableDate(ms.date)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.caption,
                      styles.flex1,
                      { color: palette.text },
                    ]}
                  >
                    {ms.title}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}
      </View>

      {/* Bottom Footer */}
      <View style={[styles.bottomRow, { borderTopColor: palette.border }]}>
        <Text
          numberOfLines={1}
          style={[styles.footerText, textAlignStyle, { color: palette.muted }]}
        >
          {config.showPersonalInfo
            ? profile.displayName
              ? `${profile.displayName} · ${t('common.ageYearsMonths', {
                  years: summary.currentAgeYears,
                  months: summary.monthsLived % 12,
                })}`
              : t('common.ageYearsMonths', {
                  years: summary.currentAgeYears,
                  months: summary.monthsLived % 12,
                })
            : t('common.appSubtitle')}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    justifyContent: 'space-between',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  dateText: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  headerBlock: {
    gap: 2,
    width: '100%',
  },
  headlineCompact: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  headlineNormal: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
  },
  quoteText: {
    fontSize: 11,
    lineHeight: 14,
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  alignCenter: {
    alignItems: 'center',
  },
  textLeft: {
    textAlign: 'left',
  },
  textCenter: {
    textAlign: 'center',
  },
  matrixWrap: {
    gap: 7,
    width: '100%',
  },
  dotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 9,
    lineHeight: 11,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  statRowCenter: {
    justifyContent: 'center',
  },
  statBigCompact: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statBigNormal: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontSize: 10,
    lineHeight: 13,
  },
  yearWrap: {
    gap: 10,
    width: '100%',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 6,
  },
  monthTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTileText: {
    fontSize: 10,
  },
  pixelsWrap: {
    gap: 7,
    width: '100%',
  },
  pixelsMatrix: {
    alignSelf: 'flex-start',
  },
  pxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pxMonthLabel: {
    fontSize: 7.5,
    fontWeight: '600',
  },
  listStack: {
    width: '100%',
    gap: 5,
  },
  chapterLine: {
    borderWidth: hairline,
    borderLeftWidth: 3,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  boldText: {
    fontWeight: '600',
  },
  birthdayBox: {
    gap: 4,
  },
  bigAgeCompact: {
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  bigAge: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
    borderBottomWidth: hairline,
  },
  flex1: {
    flex: 1,
  },
  bottomRow: {
    borderTopWidth: hairline,
    paddingTop: 6,
  },
  footerText: {
    fontSize: 10,
    lineHeight: 13,
  },
});
