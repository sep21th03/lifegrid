import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { radius, spacing } from '../theme/tokens';
import { typography } from '../theme/typography';

interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'accent' | 'warning' | 'success';
  dotColor?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  tone = 'neutral',
  dotColor,
}) => {
  const { colors } = useAppTheme();

  const palette = {
    neutral: { bg: colors.surfaceSubtle, text: colors.textSecondary },
    accent: { bg: colors.accentSoft, text: colors.accent },
    warning: { bg: colors.warningSoft, text: colors.warning },
    success: { bg: colors.successSoft, text: colors.success },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text style={[typography.caption, { color: palette.text, fontWeight: '500' }]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radius.xs,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
});
