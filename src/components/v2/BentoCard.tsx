import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { Illustration3D, Illustration3DName } from '../Illustration3D';
import { PremiumCard } from './PremiumCard';

interface BentoCardProps {
  title: string;
  value?: string;
  subtitle?: string;
  illustration?: Illustration3DName;
  illustrationSize?: number;
  accentTint?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  title,
  value,
  subtitle,
  illustration,
  illustrationSize = 38,
  accentTint,
  onPress,
  style,
  children,
}) => {
  const { colors } = useAppTheme();

  return (
    <PremiumCard
      elevation="md"
      borderRadius={radius.lg}
      padding={spacing.md}
      onPress={onPress}
      style={style}
    >
      {illustration ? (
        <View
          style={[
            styles.iconBubble,
            { backgroundColor: accentTint ?? colors.surfaceSubtle },
          ]}
        >
          <Illustration3D name={illustration} size={illustrationSize} />
        </View>
      ) : null}

      <Text
        numberOfLines={1}
        style={[
          typography.titleSmall,
          styles.title,
          { color: colors.textPrimary },
        ]}
      >
        {title}
      </Text>

      {value ? (
        <Text
          numberOfLines={1}
          style={[typography.statNumber, styles.value, { color: colors.textPrimary }]}
        >
          {value}
        </Text>
      ) : null}

      {subtitle ? (
        <Text
          numberOfLines={2}
          style={[
            typography.caption,
            styles.subtitle,
            { color: colors.textSecondary },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}

      {children}
    </PremiumCard>
  );
};

const styles = StyleSheet.create({
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: radius.md - 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    marginBottom: 2,
  },
  value: {
    marginTop: 2,
  },
  subtitle: {
    marginTop: 3,
  },
});
