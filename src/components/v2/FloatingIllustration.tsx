import React, { useEffect, useState } from 'react';
import { AppState, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  Illustration3D,
  Illustration3DName,
} from '../Illustration3D';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../../services/uiStore';

interface FloatingIllustrationProps {
  name: Illustration3DName;
  size?: number;
  amplitude?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export const FloatingIllustration: React.FC<FloatingIllustrationProps> = ({
  name,
  size = 76,
  amplitude = 5,
  duration = 2800,
  style,
}) => {
  const animationsEnabled = useUIStore(
    state => normalizeSeasonalPreferences(state.seasonal).animationsEnabled,
  );
  const reducedMotion = useReducedMotion();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  const translateY = useSharedValue(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      setAppActive(next === 'active');
    });
    return () => sub.remove();
  }, []);

  const shouldAnimate = appActive && !reducedMotion && animationsEnabled;

  useEffect(() => {
    if (!shouldAnimate) {
      cancelAnimation(translateY);
      translateY.value = 0;
      return;
    }
    translateY.value = withRepeat(
      withSequence(
        withTiming(-amplitude, {
          duration,
          easing: Easing.inOut(Easing.sin),
        }),
        withTiming(amplitude * 0.6, {
          duration,
          easing: Easing.inOut(Easing.sin),
        }),
      ),
      -1,
      true,
    );
    return () => cancelAnimation(translateY);
  }, [amplitude, duration, shouldAnimate, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]} pointerEvents="none">
      <Illustration3D name={name} size={size} />
    </Animated.View>
  );
};
