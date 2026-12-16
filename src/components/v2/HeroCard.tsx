import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAppTheme } from '../../hooks/useAppTheme';
import { getElevation, radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { AnimatedCounter } from './AnimatedCounter';
import { AnimatedProgress } from './AnimatedProgress';
import { FloatingIllustration } from './FloatingIllustration';

interface HeroCardProps {
  ageLabel: string;
  ageValue: string;
  metricLabel: string;
  metricValue: number;
  progressRatio: number;
  progressText: string;
  toggleLabel: string;
  onToggleMetric: () => void;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  ageLabel,
  ageValue,
  metricLabel,
  metricValue,
  progressRatio,
  progressText,
  toggleLabel,
  onToggleMetric,
}) => {
  const { colors, isDark, activeSeasonalTheme } = useAppTheme();

  // Rich layered gradient synced to active seasonal theme or royal deep navy-blue
  const startHex = activeSeasonalTheme
    ? activeSeasonalTheme.darkTokens.bannerBg
    : colors.heroStart;
  const endHex = activeSeasonalTheme
    ? activeSeasonalTheme.lightTokens.accent
    : colors.heroEnd;

  const shadowStyle = getElevation('hero', isDark, endHex);

  return (
    <View style={[styles.shadowWrap, shadowStyle]}>
      <View style={styles.clipWrap}>
        {/* Layered SVG Gradient Background */}
        <View style={styles.bgLayer} pointerEvents="none">
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={startHex} />
                <Stop offset="100%" stopColor={endHex} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroGrad)" />
          </Svg>
        </View>

        {/* Ambient specular glow orb */}
        <View style={styles.glowOrb} pointerEvents="none" />

        {/* Top content row: metrics left, floating 3D hourglass right */}
        <View style={styles.topRow}>
          <View style={styles.metricsCol}>
            <View style={styles.agePill}>
              <Text style={[typography.caption, styles.agePillText]}>
                {ageLabel}: {ageValue}
              </Text>
            </View>

            <Text style={[typography.label, styles.metricLabel]}>
              {metricLabel}
            </Text>
            <AnimatedCounter
              value={metricValue}
              style={[typography.displayNumber, styles.metricNumber]}
            />
          </View>

          <View style={styles.artWrap}>
            <FloatingIllustration
              name="hourglass"
              size={84}
              amplitude={4.5}
              duration={3000}
            />
          </View>
        </View>

        {/* Depth Progress Section */}
        <View style={styles.progressSection}>
          <View style={styles.progressMeta}>
            <Text style={[typography.caption, styles.progressText]}>
              {progressText}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onToggleMetric}
              hitSlop={10}
              style={({ pressed }) => [
                styles.toggleChip,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={[typography.caption, styles.toggleText]}>
                {toggleLabel}
              </Text>
            </Pressable>
          </View>

          <AnimatedProgress
            ratio={progressRatio}
            height={10}
            color="#FDE68A"
            trackColor="rgba(255, 255, 255, 0.2)"
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: radius.xl,
    backgroundColor: '#0F172A',
  },
  clipWrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    position: 'relative',
  },
  bgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowOrb: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -40,
    right: -30,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metricsCol: {
    flex: 1,
    gap: 4,
  },
  agePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: 6,
  },
  agePillText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  metricLabel: {
    color: 'rgba(255, 255, 255, 0.76)',
  },
  metricNumber: {
    color: '#FFFFFF',
  },
  artWrap: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressSection: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  progressText: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontWeight: '600',
  },
  toggleChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  toggleText: {
    color: '#FEF3C7',
    fontWeight: '700',
  },
});
