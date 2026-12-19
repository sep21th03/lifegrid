import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { History } from 'lucide-react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useUIStore } from '../../services/uiStore';
import { getOnThisDayMatches } from '../banners/bannerEngine';
import { SectionHeader } from '../../components/SectionHeader';
import { Badge } from '../../components/Badge';
import { hairline, radius, spacing } from '../../theme/tokens';
import { getSceneGlassSurfaceStyle } from '../../theme/sceneGlass';
import { typography } from '../../theme/typography';
import { formatReadableDate } from '../../utils/dateUtils';

export const OnThisDayCard: React.FC<{ overDarkScene?: boolean }> = ({
  overDarkScene = false,
}) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const cardSurfaceStyle = overDarkScene
    ? getSceneGlassSurfaceStyle(colors.accent)
    : { backgroundColor: colors.surface, borderColor: colors.border };
  const headerTextStyle = { color: colors.accent };
  const dateTextStyle = {
    color: overDarkScene ? 'rgba(245, 250, 247, 0.82)' : colors.textSecondary,
  };
  const titleTextStyle = {
    color: overDarkScene ? '#F5FAF7' : colors.textPrimary,
  };
  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);

  const matches = useMemo(
    () => getOnThisDayMatches(milestones, memories),
    [memories, milestones],
  );

  // Strictly render ONLY when matching entries exist from previous years
  if (matches.totalCount === 0) {
    return null;
  }

  const currentYear = new Date().getFullYear();
  const combined = [
    ...matches.milestones.map(m => ({
      id: m.id,
      title: m.title,
      body: m.notes,
      date: m.date,
      yearsAgo: currentYear - Number(m.date.slice(0, 4)),
    })),
    ...matches.memories.map(m => ({
      id: m.id,
      title: m.title,
      body: m.body,
      date: m.date,
      yearsAgo: currentYear - Number(m.date.slice(0, 4)),
    })),
  ];

  return (
    <View style={styles.section}>
      {overDarkScene ? (
        <Text style={[typography.label, styles.overDarkHeader, headerTextStyle]}>
          {t('onThisDay.title')}
        </Text>
      ) : (
        <SectionHeader title={t('onThisDay.title')} />
      )}
      <View style={styles.stack}>
        {combined.map(item => (
          <View
            key={item.id}
            style={[
              styles.card,
              cardSurfaceStyle,
            ]}
          >
            <View style={styles.topRow}>
              <View style={styles.iconRow}>
                <History size={15} color={colors.accent} strokeWidth={1.8} />
                <Text style={[typography.caption, dateTextStyle]}>
                  {formatReadableDate(item.date)}
                </Text>
              </View>
              <Badge
                label={t('onThisDay.yearsAgo', { count: item.yearsAgo })}
                tone="accent"
              />
            </View>
            <Text style={[typography.titleSmall, titleTextStyle]}>
              {item.title}
            </Text>
            {item.body ? (
              <Text
                numberOfLines={2}
                style={[typography.bodySmall, dateTextStyle]}
              >
                {item.body}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
  },
  overDarkHeader: {
    color: '#FFD584',
    marginBottom: spacing.sm,
    textShadowColor: 'rgba(10, 18, 15, 0.88)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  stack: {
    gap: spacing.sm,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
