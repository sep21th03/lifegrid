import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { radius, spacing } from '../theme/tokens';
import { typography } from '../theme/typography';
import { Button } from './Button';
import { Illustration3DName } from './Illustration3D';
import { FloatingIllustration } from './v2/FloatingIllustration';
import { PremiumCard } from './v2/PremiumCard';

interface EmptyStateProps {
  icon: React.ReactNode;
  illustration?: Illustration3DName;
  title: string;
  body: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  illustration,
  title,
  body,
  actionLabel,
  onActionPress,
}) => {
  const { colors } = useAppTheme();

  return (
    <PremiumCard
      elevation="md"
      borderRadius={radius.xl}
      padding={spacing.xl}
      contentStyle={styles.container}
    >
      {illustration ? (
        <View style={styles.artWrap}>
          <FloatingIllustration name={illustration} size={74} amplitude={3.5} />
        </View>
      ) : (
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.accentSoft },
          ]}
        >
          {icon}
        </View>
      )}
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
            variant="primary"
            size="sm"
          />
        </View>
      ) : null}
    </PremiumCard>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  artWrap: {
    marginBottom: spacing.sm,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: radius.lg,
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
