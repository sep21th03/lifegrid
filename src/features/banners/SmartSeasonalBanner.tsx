import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BookOpen,
  Cake,
  Calendar,
  Compass,
  Flag,
  History,
  Hourglass,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react-native';
import { SeasonalBannerItem, SeasonalBannerType } from '../../types/domain';
import { useAppTheme } from '../../hooks/useAppTheme';
import { hairline, radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface BannerVisualConfig {
  accent: string;
  bgLight: string;
  bgDark: string;
  renderArt: (color: string) => React.ReactNode;
}

const BANNER_VISUALS: Record<SeasonalBannerType, BannerVisualConfig> = {
  'time-capsule-ready': {
    accent: '#8B5CF6',
    bgLight: '#F5F3FF',
    bgDark: '#2E1065',
    renderArt: color => <Hourglass size={24} color={color} strokeWidth={1.75} />,
  },
  birthday: {
    accent: '#F43F5E',
    bgLight: '#FFF1F2',
    bgDark: '#4C0519',
    renderArt: color => <Cake size={24} color={color} strokeWidth={1.75} />,
  },
  'pre-birthday': {
    accent: '#EC4899',
    bgLight: '#FDF2F8',
    bgDark: '#500724',
    renderArt: color => <Sparkles size={24} color={color} strokeWidth={1.75} />,
  },
  'on-this-day': {
    accent: '#06B6D4',
    bgLight: '#ECFEFF',
    bgDark: '#083344',
    renderArt: color => <History size={24} color={color} strokeWidth={1.75} />,
  },
  'goal-due': {
    accent: '#F97316',
    bgLight: '#FFF7ED',
    bgDark: '#431407',
    renderArt: color => <Target size={24} color={color} strokeWidth={1.75} />,
  },
  'year-start': {
    accent: '#2563EB',
    bgLight: '#EFF6FF',
    bgDark: '#172554',
    renderArt: color => <Compass size={24} color={color} strokeWidth={1.75} />,
  },
  'year-end': {
    accent: '#D97706',
    bgLight: '#FFFBEB',
    bgDark: '#451A03',
    renderArt: color => <Sparkles size={24} color={color} strokeWidth={1.75} />,
  },
  'mid-year': {
    accent: '#10B981',
    bgLight: '#ECFDF5',
    bgDark: '#064E3B',
    renderArt: color => <Flag size={24} color={color} strokeWidth={1.75} />,
  },
  'month-start': {
    accent: '#0EA5E9',
    bgLight: '#F0F9FF',
    bgDark: '#0C4A6E',
    renderArt: color => <Calendar size={24} color={color} strokeWidth={1.75} />,
  },
  'month-end': {
    accent: '#6366F1',
    bgLight: '#EEF2FF',
    bgDark: '#1E1B4B',
    renderArt: color => <Sparkles size={24} color={color} strokeWidth={1.75} />,
  },
  'week-start': {
    accent: '#14B8A6',
    bgLight: '#F0FDFA',
    bgDark: '#134E4A',
    renderArt: color => <Sun size={24} color={color} strokeWidth={1.75} />,
  },
  'week-end': {
    accent: '#3B82F6',
    bgLight: '#EFF6FF',
    bgDark: '#1E3A8A',
    renderArt: color => <BookOpen size={24} color={color} strokeWidth={1.75} />,
  },
};

interface SmartSeasonalBannerProps {
  primary: SeasonalBannerItem | null;
  secondary: SeasonalBannerItem | null;
  onAction: (banner: SeasonalBannerItem) => void;
  onDismiss: (bannerId: string) => void;
}

export const SmartSeasonalBanner: React.FC<SmartSeasonalBannerProps> = ({
  primary,
  secondary,
  onAction,
  onDismiss,
}) => {
  const { t } = useTranslation();
  const { colors, isDark, activeSeasonalTheme } = useAppTheme();

  if (!primary) {
    return null;
  }

  const visual = BANNER_VISUALS[primary.type];
  const activeAccent = activeSeasonalTheme ? colors.accent : visual.accent;
  const bg = activeSeasonalTheme
    ? colors.accentSoft
    : isDark
      ? visual.bgDark
      : visual.bgLight;

  return (
    <View style={styles.stack}>
      {/* Primary Rich Editorial Banner */}
      <View
        style={[
          styles.primaryCard,
          {
            backgroundColor: bg,
            borderColor: activeAccent,
          },
        ]}
      >
        {/* Subtle decorative geometric rings */}
        <View
          pointerEvents="none"
          style={[
            styles.decoCircleLg,
            { borderColor: activeAccent, opacity: isDark ? 0.18 : 0.14 },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.decoCircleSm,
            { backgroundColor: activeAccent, opacity: isDark ? 0.14 : 0.1 },
          ]}
        />

        <View style={styles.topRow}>
          <View
            style={[
              styles.artBadge,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {visual.renderArt(activeAccent)}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={() => onDismiss(primary.id)}
            hitSlop={10}
            style={styles.dismissBtn}
          >
            <X size={16} color={colors.textSecondary} strokeWidth={1.8} />
          </Pressable>
        </View>

        <Text
          style={[
            typography.titleMedium,
            styles.title,
            { color: colors.textPrimary },
          ]}
        >
          {t(primary.titleKey, primary.params ?? {})}
        </Text>
        <Text
          style={[
            typography.bodySmall,
            styles.subtitle,
            { color: colors.textSecondary },
          ]}
        >
          {t(primary.subtitleKey, primary.params ?? {})}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => onAction(primary)}
          style={[styles.ctaBtn, { backgroundColor: activeAccent }]}
        >
          <Text style={[typography.bodySmall, styles.ctaText]}>
            {t(primary.ctaKey)}
          </Text>
          <ArrowRight size={15} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      </View>

      {/* Optional Single Secondary Compact Banner */}
      {secondary ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onAction(secondary)}
          style={[
            styles.secondaryRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.secDot,
              { backgroundColor: BANNER_VISUALS[secondary.type].accent },
            ]}
          />
          <View style={styles.flex1}>
            <Text
              numberOfLines={1}
              style={[typography.titleSmall, { color: colors.textPrimary }]}
            >
              {t(secondary.titleKey, secondary.params ?? {})}
            </Text>
            <Text
              numberOfLines={1}
              style={[typography.caption, { color: colors.textSecondary }]}
            >
              {t(secondary.ctaKey)}
            </Text>
          </View>
          <Pressable
            hitSlop={10}
            onPress={e => {
              e.stopPropagation();
              onDismiss(secondary.id);
            }}
          >
            <X size={15} color={colors.textTertiary} strokeWidth={1.75} />
          </Pressable>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  primaryCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  decoCircleLg: {
    position: 'absolute',
    right: -28,
    top: -28,
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 16,
  },
  decoCircleSm: {
    position: 'absolute',
    right: 46,
    bottom: -18,
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  artBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtn: {
    padding: 4,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    marginBottom: spacing.md,
  },
  ctaBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  ctaText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  flex1: {
    flex: 1,
  },
});
