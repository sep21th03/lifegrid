import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../hooks/useAppTheme';
import { motion, radius } from '../theme/tokens';

interface AppSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  trackActiveColor?: string;
  thumbActiveColor?: string;
  accessibilityLabel?: string;
}

const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 28;
const PADDING = 3;
const THUMB_SIZE = TRACK_HEIGHT - PADDING * 2; // 22px strictly inside 28px track
const TRAVEL = TRACK_WIDTH - THUMB_SIZE - PADDING * 2; // 20px

export const AppSwitch: React.FC<AppSwitchProps> = ({
  value,
  onValueChange,
  disabled = false,
  trackActiveColor,
  thumbActiveColor,
  accessibilityLabel,
}) => {
  const { colors, seasonalTokens } = useAppTheme();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: motion.fast });
  }, [progress, value]);

  // Uses the active theme's 2 signature colors: primary accent track + secondary highlight thumb
  const activeTrack = trackActiveColor ?? colors.accent;
  const inactiveTrack = colors.borderStrong;
  const activeThumb =
    thumbActiveColor ?? seasonalTokens?.bannerCtaBg ?? '#FFFFFF';
  const inactiveThumb = colors.surface;

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [inactiveTrack, activeTrack],
    ),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [inactiveThumb, activeThumb],
    ),
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={6}
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    padding: PADDING,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.pill,
  },
});
