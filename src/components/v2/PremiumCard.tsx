import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import {
  ElevationLevel,
  getElevation,
  hairline,
  radius,
  spacing,
} from '../../theme/tokens';
import { PressableScale } from './PressableScale';

export interface PremiumCardProps {
  children: React.ReactNode;
  elevation?: ElevationLevel;
  borderRadius?: number;
  backgroundColor?: string;
  shadowTint?: string;
  padding?: number;
  bordered?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Separated outer shadow container + inner clipped content container
 * so overflow: 'hidden' NEVER clips shadows on Android or iOS.
 */
export const PremiumCard: React.FC<PremiumCardProps> = ({
  children,
  elevation = 'md',
  borderRadius = radius.lg,
  backgroundColor,
  shadowTint,
  padding = spacing.md,
  bordered = false,
  onPress,
  onLongPress,
  style,
  contentStyle,
}) => {
  const { colors, isDark } = useAppTheme();
  const bg = backgroundColor ?? colors.surface;
  const shadowStyle = getElevation(elevation, isDark, shadowTint);

  const cardInner = (
    <View
      style={[
        styles.shadowShell,
        {
          borderRadius,
          backgroundColor: bg,
        },
        shadowStyle,
        !(onPress || onLongPress) ? style : null,
      ]}
    >
      <View
        style={[
          styles.contentShell,
          {
            borderRadius,
            backgroundColor: bg,
            padding,
            borderWidth: isDark || bordered ? hairline : 0,
            borderColor: isDark ? colors.cardHighlight : colors.border,
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );

  if (onPress || onLongPress) {
    return (
      <PressableScale
        onPress={onPress}
        onLongPress={onLongPress}
        style={style}
      >
        {cardInner}
      </PressableScale>
    );
  }

  return cardInner;
};

const styles = StyleSheet.create({
  shadowShell: {
    // Never set overflow: 'hidden' here so soft shadows remain intact
  },
  contentShell: {
    overflow: 'hidden',
  },
});
