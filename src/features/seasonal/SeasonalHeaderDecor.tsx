import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Palette, Share2 } from 'lucide-react-native';
import { SeasonalThemeConfig } from '../../types/domain';
import { useAppTheme } from '../../hooks/useAppTheme';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../../services/uiStore';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SeasonalArtwork } from './SeasonalArtwork';
import { radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface SeasonalHeaderDecorProps {
  onOpenSettings: () => void;
  onShareSeasonal: (theme: SeasonalThemeConfig) => void;
}

// Only 4 slow, subtle ambient specks strictly confined inside the right 35% of the banner
const BANNER_AMBIENT_DOTS = [
  { id: 0, right: 22, size: 5, delay: 0, duration: 4200 },
  { id: 1, right: 56, size: 4, delay: 1100, duration: 4800 },
  { id: 2, right: 86, size: 5, delay: 2200, duration: 4500 },
  { id: 3, right: 38, size: 3.5, delay: 3100, duration: 5000 },
];

const BannerMiniParticle: React.FC<{
  right: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  active: boolean;
}> = ({ right, size, delay, duration, color, active }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration, easing: Easing.linear }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progress);
  }, [active, delay, duration, progress]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: progress.value * 116 - 8 },
      { translateX: Math.sin(progress.value * Math.PI * 2) * 6 },
    ],
    opacity:
      progress.value < 0.2
        ? progress.value * 2.5
        : progress.value > 0.8
          ? (1 - progress.value) * 2.5
          : 0.45,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.miniDot,
        {
          right,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
};

export const SeasonalHeaderDecor: React.FC<SeasonalHeaderDecorProps> = ({
  onOpenSettings,
  onShareSeasonal,
}) => {
  const { t } = useTranslation();
  const { activeSeasonalTheme, seasonalTokens } = useAppTheme();
  const isFocused = useIsFocused();
  const rawSeasonal = useUIStore(state => state.seasonal);
  const updateSeasonal = useUIStore(state => state.updateSeasonal);
  const seasonalPrefs = normalizeSeasonalPreferences(rawSeasonal);

  const [hideDialogOpen, setHideDialogOpen] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  // Subtle branch sway inside banner only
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
    seasonalPrefs.animationsEnabled &&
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
        withTiming(2.4, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2.4, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    return () => cancelAnimation(sway);
  }, [shouldAnimate, sway]);

  const artAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value}deg` }],
  }));

  if (
    !seasonalPrefs.enabled ||
    !seasonalPrefs.seasonalBannerEnabled ||
    !activeSeasonalTheme ||
    !seasonalTokens
  ) {
    return null;
  }

  return (
    <>
      <Animated.View
        key={activeSeasonalTheme.id}
        entering={reduceMotion ? undefined : FadeIn.duration(420)}
      >
        <Pressable
          onLongPress={() => setHideDialogOpen(true)}
          delayLongPress={400}
          style={[
            styles.card,
            {
              backgroundColor: seasonalTokens.bannerBg,
            },
          ]}
        >
          {/* Right 35% Artwork & confined ambient particles (overflow: hidden) */}
          <View pointerEvents="none" style={styles.rightArtLayer}>
            {BANNER_AMBIENT_DOTS.map(dot => (
              <BannerMiniParticle
                key={`${activeSeasonalTheme.id}-dot-${dot.id}`}
                right={dot.right}
                size={dot.size}
                delay={dot.delay}
                duration={dot.duration}
                color={seasonalTokens.decorPrimary}
                active={shouldAnimate}
              />
            ))}
            <Animated.View style={artAnimStyle}>
              <SeasonalArtwork
                themeId={activeSeasonalTheme.id}
                width={132}
                height={132}
              />
            </Animated.View>
          </View>

          {/* Left 68% Content — guaranteed readable & never overlapped */}
          <View style={styles.leftContent}>
            <Text
              style={[
                typography.label,
                { color: seasonalTokens.bannerSubtext },
              ]}
            >
              {t(activeSeasonalTheme.nameKey)}
            </Text>

            <Text
              style={[
                typography.titleLarge,
                styles.headline,
                { color: seasonalTokens.bannerText },
              ]}
              numberOfLines={2}
            >
              {t(activeSeasonalTheme.greetingKey)}
            </Text>

            <Text
              style={[
                typography.caption,
                styles.subtext,
                { color: seasonalTokens.bannerSubtext },
              ]}
              numberOfLines={2}
            >
              {t(activeSeasonalTheme.bannerSubtitleKey)}
            </Text>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onShareSeasonal(activeSeasonalTheme)}
                style={[
                  styles.ctaPill,
                  { backgroundColor: seasonalTokens.bannerCtaBg },
                ]}
              >
                <Share2
                  size={13}
                  color={seasonalTokens.bannerCtaText}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    typography.caption,
                    styles.ctaText,
                    { color: seasonalTokens.bannerCtaText },
                  ]}
                >
                  {t('seasonal.shareCardCta')}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('seasonal.customizeCta')}
                onPress={onOpenSettings}
                style={styles.iconPill}
              >
                <Palette size={14} color="#FFFFFF" strokeWidth={1.85} />
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Animated.View>

      <ConfirmDialog
        visible={hideDialogOpen}
        title={t('seasonal.hideCardTitle')}
        message={t('seasonal.hideCardMessage')}
        confirmLabel={t('seasonal.hideCta')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          setHideDialogOpen(false);
          updateSeasonal({ seasonalBannerEnabled: false });
        }}
        onCancel={() => setHideDialogOpen(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
    minHeight: 148,
    justifyContent: 'center',
  },
  rightArtLayer: {
    position: 'absolute',
    right: -6,
    top: 0,
    bottom: 0,
    width: 132,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  miniDot: {
    position: 'absolute',
    top: 0,
  },
  leftContent: {
    width: '68%',
    gap: 4,
    zIndex: 2,
  },
  headline: {
    marginTop: 2,
  },
  subtext: {
    opacity: 0.9,
    marginBottom: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 4,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  ctaText: {
    fontWeight: '700',
  },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
