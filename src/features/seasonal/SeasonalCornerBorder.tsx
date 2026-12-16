import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { SeasonalThemeId } from '../../types/domain';
import { useAppTheme } from '../../hooks/useAppTheme';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../../services/uiStore';

function renderHeaderAccentArtwork(
  themeId: SeasonalThemeId,
  accent: string,
  secondary: string,
) {
  switch (themeId) {
    case 'lunar-new-year':
      // Elegant apricot twig suspended in header whitespace (136x52)
      return (
        <Svg width={136} height={52} viewBox="0 0 136 52">
          <Path
            d="M128 2 C102 10, 74 22, 40 24 C26 25, 16 20, 8 24"
            fill="none"
            stroke="#B45309"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <Path
            d="M86 17 C94 28, 102 36, 112 44"
            fill="none"
            stroke="#D97706"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <G transform="translate(104, 12)">
            <Circle cx="0" cy="-4.5" r="3.6" fill="#FBBF24" />
            <Circle cx="4.2" cy="-1.2" r="3.6" fill="#FBBF24" />
            <Circle cx="2.6" cy="3.6" r="3.6" fill="#FBBF24" />
            <Circle cx="-2.6" cy="3.6" r="3.6" fill="#FBBF24" />
            <Circle cx="-4.2" cy="-1.2" r="3.6" fill="#FBBF24" />
            <Circle cx="0" cy="0" r="1.8" fill="#B91C1C" />
          </G>
          <G transform="translate(64, 23)">
            <Circle cx="0" cy="-4" r="3.2" fill="#FDE047" />
            <Circle cx="3.7" cy="-1.1" r="3.2" fill="#FDE047" />
            <Circle cx="2.3" cy="3.2" r="3.2" fill="#FDE047" />
            <Circle cx="-2.3" cy="3.2" r="3.2" fill="#FDE047" />
            <Circle cx="-3.7" cy="-1.1" r="3.2" fill="#FDE047" />
            <Circle cx="0" cy="0" r="1.6" fill="#B91C1C" />
          </G>
          <G transform="translate(106, 40)">
            <Circle cx="0" cy="-3.5" r="2.8" fill="#FBBF24" />
            <Circle cx="3.2" cy="-1" r="2.8" fill="#FBBF24" />
            <Circle cx="2" cy="2.8" r="2.8" fill="#FBBF24" />
            <Circle cx="-2" cy="2.8" r="2.8" fill="#FBBF24" />
            <Circle cx="-3.2" cy="-1" r="2.8" fill="#FBBF24" />
            <Circle cx="0" cy="0" r="1.4" fill="#DC2626" />
          </G>
          <Circle cx="34" cy="24" r="2.8" fill="#DC2626" />
          <Circle cx="12" cy="23" r="2.2" fill="#FBBF24" />
        </Svg>
      );

    case 'christmas':
      // Pine garland + warm lights + 2 mini ornaments tucked neatly in header gap
      return (
        <Svg width={136} height={52} viewBox="0 0 136 52">
          <Path
            d="M12 6 Q68 20 128 6"
            fill="none"
            stroke="#15803D"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <G stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round">
            <Line x1="34" y1="12" x2="28" y2="21" />
            <Line x1="60" y1="14" x2="54" y2="23" />
            <Line x1="88" y1="13" x2="82" y2="22" />
            <Line x1="112" y1="10" x2="106" y2="19" />
          </G>
          <Circle cx="46" cy="14" r="2.2" fill="#FDE047" />
          <Circle cx="100" cy="12" r="2.2" fill="#FDE047" />
          <Line x1="74" y1="15" x2="74" y2="28" stroke="#D97706" strokeWidth="1.2" />
          <Circle cx="74" cy="34" r="6.5" fill="#DC2626" />
          <Line x1="108" y1="10" x2="108" y2="24" stroke="#D97706" strokeWidth="1.2" />
          <Circle cx="108" cy="30" r="5.5" fill="#D97706" />
        </Svg>
      );

    case 'halloween':
      // Crisp corner spiderweb + flying bat in header gap
      return (
        <Svg width={136} height={52} viewBox="0 0 136 52">
          <G stroke="#6D28D9" strokeWidth="1.2" opacity={0.55}>
            <Line x1="130" y1="0" x2="64" y2="6" />
            <Line x1="130" y1="0" x2="80" y2="28" />
            <Line x1="130" y1="0" x2="104" y2="44" />
            <Path d="M104 3 Q108 20 128 24" fill="none" />
            <Path d="M82 5 Q92 30 124 40" fill="none" />
          </G>
          <Path
            d="M24 26 C29 20, 35 22, 38 26 C40 23, 42 23, 44 26 C47 22, 53 20, 58 26 C53 28, 49 30, 46 33 C43 30, 39 30, 36 33 C33 30, 29 28, 24 26 Z"
            fill="#3B1D60"
            opacity={0.8}
          />
          <Circle cx="68" cy="34" r="4.5" fill="#EA580C" opacity={0.85} />
        </Svg>
      );

    case 'mid-autumn':
      // Golden string lights + 2 mini lanterns in header gap
      return (
        <Svg width={136} height={52} viewBox="0 0 136 52">
          <Path
            d="M10 4 Q70 20 128 6"
            fill="none"
            stroke="#D97706"
            strokeWidth="1.4"
          />
          <Circle cx="34" cy="11" r="2.2" fill="#FBBF24" />
          <Circle cx="68" cy="14" r="2.2" fill="#FBBF24" />
          <Line x1="94" y1="12" x2="94" y2="22" stroke="#D97706" strokeWidth="1.2" />
          <Rect x="90" y="21" width="8" height="2" rx="1" fill="#F59E0B" />
          <Ellipse cx="94" cy="31" rx="7.5" ry="8.5" fill="#DC2626" />
          <Line x1="94" y1="39.5" x2="94" y2="46" stroke="#F59E0B" strokeWidth="1.6" />
          <Line x1="50" y1="13" x2="50" y2="23" stroke="#D97706" strokeWidth="1.1" />
          <Ellipse cx="50" cy="30" rx="6" ry="7" fill="#D97706" />
        </Svg>
      );

    default:
      // Clean minimal ribbon + buds tailored to theme accent
      return (
        <Svg width={136} height={52} viewBox="0 0 136 52">
          <Path
            d="M126 8 C96 14, 64 26, 20 18"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            opacity={0.45}
            strokeLinecap="round"
          />
          <Circle cx="104" cy="14" r="4" fill={accent} opacity={0.55} />
          <Circle cx="72" cy="20" r="3.5" fill={secondary} opacity={0.7} />
          <Circle cx="38" cy="20" r="3" fill={accent} opacity={0.45} />
        </Svg>
      );
  }
}

export const SeasonalCornerBorder: React.FC = () => {
  const { activeSeasonalTheme, seasonalTokens } = useAppTheme();
  const isFocused = useIsFocused();
  const rawSeasonal = useUIStore(state => state.seasonal);
  const prefs = normalizeSeasonalPreferences(rawSeasonal);

  const [reduceMotion, setReduceMotion] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  const sway = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  const shouldAnimate =
    Boolean(activeSeasonalTheme) &&
    prefs.enabled &&
    prefs.animationsEnabled &&
    !reduceMotion &&
    isFocused &&
    appActive;

  useEffect(() => {
    if (!shouldAnimate) {
      cancelAnimation(sway);
      sway.value = 0;
      return;
    }
    sway.value = withRepeat(
      withSequence(
        withTiming(1.8, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1.8, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    return () => cancelAnimation(sway);
  }, [shouldAnimate, sway]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  if (!prefs.enabled || !activeSeasonalTheme || !seasonalTokens) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.headerDecorSlot}>
      <Animated.View style={animStyle}>
        {renderHeaderAccentArtwork(
          activeSeasonalTheme.id,
          seasonalTokens.accent,
          seasonalTokens.decorPrimary,
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerDecorSlot: {
    position: 'absolute',
    right: 54, // Clears the 44px Display Options button + 10px margin completely!
    top: 4,
    zIndex: 0,
  },
});
