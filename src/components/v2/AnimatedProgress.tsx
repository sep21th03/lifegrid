import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useAppTheme } from '../../hooks/useAppTheme';
import { motion, radius } from '../../theme/tokens';

interface AnimatedProgressProps {
  ratio: number; // 0..1
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export const AnimatedProgress: React.FC<AnimatedProgressProps> = ({
  ratio,
  color,
  trackColor,
  height = 10,
  style,
}) => {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, ratio));
  const progress = useSharedValue(reducedMotion ? clamped : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = clamped;
    } else {
      progress.value = withSpring(clamped, motion.spring);
    }
  }, [clamped, progress, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 1000) / 10}%`,
  }));

  const barRadius = height / 2;

  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: barRadius,
          backgroundColor: trackColor ?? colors.surfaceSubtle,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            height,
            borderRadius: barRadius,
            backgroundColor: color ?? colors.accent,
          },
          fillStyle,
        ]}
      >
        <View
          style={[
            styles.sheen,
            {
              height: Math.max(2, height * 0.36),
              borderRadius: radius.pill,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  sheen: {
    marginTop: 1,
    marginHorizontal: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
});
