import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { Illustration3D, Illustration3DName } from '../Illustration3D';
import { AnimatedCounter } from './AnimatedCounter';
import { AnimatedProgress } from './AnimatedProgress';
import { PremiumCard } from './PremiumCard';

/* ─── StatisticCard ─── */
interface StatisticCardProps {
  label: string;
  value: number;
  formatter?: (val: number) => string;
  subtitle?: string;
  progressRatio?: number;
  accentColor?: string;
  illustration?: Illustration3DName;
  style?: StyleProp<ViewStyle>;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({
  label,
  value,
  formatter,
  subtitle,
  progressRatio,
  accentColor,
  illustration,
  style,
}) => {
  const { colors } = useAppTheme();
  const tint = accentColor ?? colors.accent;

  return (
    <PremiumCard elevation="md" borderRadius={radius.lg} style={style}>
      <View style={styles.statTop}>
        <Text
          numberOfLines={1}
          style={[typography.label, styles.flex1, { color: colors.textTertiary }]}
        >
          {label}
        </Text>
        {illustration ? <Illustration3D name={illustration} size={32} /> : null}
      </View>
      <AnimatedCounter
        value={value}
        formatter={formatter}
        style={[typography.statNumber, { color: colors.textPrimary }]}
      />
      {subtitle ? (
        <Text
          numberOfLines={1}
          style={[typography.caption, styles.mt4, { color: colors.textSecondary }]}
        >
          {subtitle}
        </Text>
      ) : null}
      {typeof progressRatio === 'number' ? (
        <AnimatedProgress
          ratio={progressRatio}
          color={tint}
          height={7}
          style={styles.mt8}
        />
      ) : null}
    </PremiumCard>
  );
};

/* ─── AchievementCard ─── */
interface AchievementCardProps {
  title: string;
  dateLabel: string;
  categoryLabel: string;
  accentColor: string;
  notes?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  title,
  dateLabel,
  categoryLabel,
  accentColor,
  notes,
  onPress,
  style,
}) => {
  const { colors } = useAppTheme();

  return (
    <PremiumCard
      elevation="sm"
      borderRadius={radius.md}
      padding={spacing.sm}
      onPress={onPress}
      style={style}
    >
      <View style={styles.achRow}>
        <View
          style={[
            styles.achBadge,
            { backgroundColor: `${accentColor}1E` },
          ]}
        >
          <Illustration3D name="trophy" size={30} />
        </View>
        <View style={styles.achBody}>
          <View style={styles.achMeta}>
            <Text style={[typography.caption, { color: accentColor, fontWeight: '700' }]}>
              {categoryLabel}
            </Text>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {dateLabel}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[typography.titleSmall, { color: colors.textPrimary }]}
          >
            {title}
          </Text>
          {notes ? (
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: colors.textSecondary }]}
            >
              {notes}
            </Text>
          ) : null}
        </View>
      </View>
    </PremiumCard>
  );
};

/* ─── SeasonalCard & ReflectionCard wrappers ─── */
export const SeasonalCard = PremiumCard;
export const ReflectionCard = PremiumCard;

const styles = StyleSheet.create({
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  flex1: {
    flex: 1,
  },
  mt4: {
    marginTop: 4,
  },
  mt8: {
    marginTop: 8,
  },
  achRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  achBadge: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achBody: {
    flex: 1,
    gap: 2,
  },
  achMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
