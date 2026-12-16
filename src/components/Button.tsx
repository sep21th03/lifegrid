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
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  getElevation,
  hairline,
  motion,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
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
  const { colors, isDark } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const containerColors = {
    primary: {
      bg: colors.accent,
      border: 'transparent',
      text: colors.accentText,
      shadow: getElevation('sm', isDark, colors.accent),
    },
    secondary: {
      bg: colors.surface,
      border: isDark ? colors.borderStrong : 'transparent',
      text: colors.textPrimary,
      shadow: getElevation('sm', isDark),
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.textSecondary,
      shadow: {},
    },
    danger: {
      bg: colors.dangerSoft,
      border: colors.danger,
      text: colors.danger,
      shadow: {},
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
          if (!reducedMotion) {
            scale.value = withSpring(0.96, motion.pressSpring);
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.value = withSpring(1, motion.pressSpring);
          }
        }}
        style={({ pressed }) => [
          styles.base,
          size === 'sm' ? styles.sm : styles.md,
          containerColors.shadow,
          {
            backgroundColor: containerColors.bg,
            borderColor: containerColors.border,
            borderWidth:
              containerColors.border === 'transparent' ? 0 : hairline,
            opacity: isDisabled ? 0.45 : pressed ? 0.9 : 1,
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
                { color: containerColors.text, fontWeight: '700' },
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
    borderRadius: radius.md,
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
