import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Cloud, CloudRain, Meh, Smile, Sparkles } from 'lucide-react-native';
import { PixelMoodId } from '../types/domain';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  hairline,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';

export const MOOD_ORDER: PixelMoodId[] = [
  'great',
  'happy',
  'neutral',
  'tired',
  'difficult',
];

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
  const { colors } = useAppTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {MOOD_ORDER.map(mood => {
        const active = value === mood;
        const moodColor = pixelMoodColors[mood];
        const label = t(`pixels.moods.${mood}`);

        return (
          <Pressable
            key={mood}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(mood)}
            style={[
              styles.item,
              compact && styles.itemCompact,
              {
                backgroundColor: active ? moodColor : colors.surface,
                borderColor: active ? moodColor : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.iconDot,
                {
                  backgroundColor: active
                    ? 'rgba(255,255,255,0.22)'
                    : `${moodColor}26`,
                },
              ]}
            >
              <MoodIcon
                mood={mood}
                size={compact ? 18 : 20}
                color={active ? '#FFFFFF' : moodColor}
              />
            </View>
            <Text
              numberOfLines={1}
              style={[
                compact ? styles.compactLabel : typography.caption,
                {
                  color: active ? '#FFFFFF' : colors.textSecondary,
                  fontWeight: active ? '600' : '500',
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  item: {
    flex: 1,
    minHeight: touchTarget.comfortable + 18,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  itemCompact: {
    minHeight: 62,
    paddingVertical: 6,
  },
  iconDot: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactLabel: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
  },
});
