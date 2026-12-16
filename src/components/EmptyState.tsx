import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline, radius, spacing } from '../theme/tokens';
import { typography } from '../theme/typography';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  body,
  actionLabel,
  onActionPress,
}) => {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surfaceSubtle },
        ]}
      >
        {icon}
      </View>
      <Text
        style={[
          typography.titleMedium,
          styles.title,
          { color: colors.textPrimary },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          typography.bodySmall,
          styles.body,
          { color: colors.textSecondary },
        ]}
      >
        {body}
      </Text>
      {actionLabel && onActionPress ? (
        <View style={styles.cta}>
          <Button
            label={actionLabel}
            onPress={onActionPress}
            variant="secondary"
            size="sm"
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: hairline,
    borderRadius: radius.md,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  body: {
    textAlign: 'center',
    maxWidth: 280,
  },
  cta: {
    marginTop: spacing.lg,
  },
});
