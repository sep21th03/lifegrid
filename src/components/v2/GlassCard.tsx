import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { getElevation, hairline, radius, spacing } from '../../theme/tokens';

interface GlassCardProps {
  children: React.ReactNode;
  borderRadius?: number;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  borderRadius = radius.lg,
  padding = spacing.md,
  style,
}) => {
  const { colors, isDark } = useAppTheme();

  return (
    <View
      style={[
        styles.outer,
        { borderRadius },
        getElevation('sm', isDark),
        style,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            borderRadius,
            padding,
            backgroundColor: colors.glassBg,
            borderColor: colors.glassBorder,
            borderWidth: hairline,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {},
  inner: {
    overflow: 'hidden',
  },
});
