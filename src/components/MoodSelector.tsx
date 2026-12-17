import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Cloud, CloudRain, Meh, Smile, Sparkles } from 'lucide-react-native';
import { PixelMoodId } from '../types/domain';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  getElevation,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { Illustration3D, Illustration3DName } from './Illustration3D';
import { SpringMoodArtwork } from './SpringMoodArtwork';
import { PressableScale } from './v2/PressableScale';

export const MOOD_ORDER: PixelMoodId[] = [
  'great',
  'happy',
  'neutral',
  'tired',
  'difficult',
];

export const MOOD_3D_MAP: Record<PixelMoodId, Illustration3DName> = {
  great: 'mood_great',
  happy: 'mood_happy',
  neutral: 'mood_neutral',
  tired: 'mood_tired',
  difficult: 'mood_difficult',
};

export const MoodArtwork: React.FC<{ mood: PixelMoodId; size?: number }> = ({
  mood,
  size = 44,
}) => {
  const { activeSeasonalTheme } = useAppTheme();

  return activeSeasonalTheme?.id === 'spring' ? (
    <SpringMoodArtwork mood={mood} size={size} />
  ) : (
    <Illustration3D name={MOOD_3D_MAP[mood]} size={size} />
  );
};

export const MoodIcon: React.FC<{
  mood: PixelMoodId;
  size?: number;
  color: string;
}> = ({ mood, size = 20, color }) => {
  const strokeWidth = 1.85;
  switch (mood) {
    case 'great':
      return <Sparkles size={size} color={color} strokeWidth={strokeWidth} />;
    case 'happy':
      return <Smile size={size} color={color} strokeWidth={strokeWidth} />;
    case 'neutral':
      return <Meh size={size} color={color} strokeWidth={strokeWidth} />;
    case 'tired':
      return <Cloud size={size} color={color} strokeWidth={strokeWidth} />;
    case 'difficult':
    default:
      return <CloudRain size={size} color={color} strokeWidth={strokeWidth} />;
  }
};

interface MoodSelectorProps {
  value: PixelMoodId | null;
  onChange: (mood: PixelMoodId) => void;
  compact?: boolean;
}

export const MoodSelector: React.FC<MoodSelectorProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const { t } = useTranslation();
  const { colors, isDark } = useAppTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {MOOD_ORDER.map(mood => {
        const active = value === mood;
        const moodColor = pixelMoodColors[mood];
        const label = t(`pixels.moods.${mood}`);

        return (
          <PressableScale
            key={mood}
            scaleTo={0.92}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(mood)}
            style={[
              styles.item,
              compact && styles.itemCompact,
              active ? getElevation('sm', isDark, moodColor) : null,
              {
                backgroundColor: active
                  ? `${moodColor}28`
                  : colors.surfaceSubtle,
                borderColor: active ? moodColor : 'transparent',
                borderWidth: active ? 2 : 1,
              },
            ]}
          >
            <MoodArtwork mood={mood} size={compact ? 38 : 44} />
            <Text
              numberOfLines={1}
              style={[
                compact ? styles.compactLabel : typography.caption,
                {
                  color: active ? colors.textPrimary : colors.textSecondary,
                  fontWeight: active ? '700' : '500',
                },
              ]}
            >
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  item: {
    flex: 1,
    minHeight: touchTarget.comfortable + 26,
    borderRadius: radius.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  itemCompact: {
    minHeight: 72,
    paddingVertical: 8,
  },
  compactLabel: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
  },
});
