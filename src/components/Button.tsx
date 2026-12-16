import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline, motion, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  style,
  accessibilityLabel,
}) => {
  const { colors } = useAppTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const containerColors = {
    primary: {
      bg: colors.accent,
      border: colors.accent,
      text: colors.accentText,
    },
    secondary: {
      bg: colors.surface,
      border: colors.borderStrong,
      text: colors.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.textSecondary,
    },
    danger: {
      bg: colors.dangerSoft,
      border: colors.danger,
      text: colors.danger,
    },
  }[variant];

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(0.98, { duration: motion.fast });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: motion.fast });
        }}
        style={({ pressed }) => [
          styles.base,
          size === 'sm' ? styles.sm : styles.md,
          {
            backgroundColor: containerColors.bg,
            borderColor: containerColors.border,
            opacity: isDisabled ? 0.45 : pressed ? 0.88 : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={containerColors.text} />
        ) : (
          <View style={styles.inner}>
            {leftIcon ? <View style={styles.iconWrap}>{leftIcon}</View> : null}
            <Text
              numberOfLines={1}
              style={[
                size === 'sm' ? typography.bodySmall : typography.titleSmall,
                { color: containerColors.text },
              ]}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: {
    minHeight: touchTarget.comfortable,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  sm: {
    minHeight: touchTarget.min,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: spacing.xs,
  },
});
