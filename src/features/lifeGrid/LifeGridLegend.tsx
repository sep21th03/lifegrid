import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../hooks/useAppTheme';
import { radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { getLifeGridColors } from './gridColors';

export const LifeGridLegend: React.FC = () => {
  const { t } = useTranslation();
  const { colors, isDark, activeSeasonalTheme } = useAppTheme();

  const gridColors = getLifeGridColors(activeSeasonalTheme, isDark, colors);

  const items = [
    { key: 'lived', label: t('dashboard.legendLived'), color: gridColors.lived },
    {
      key: 'current',
      label: t('dashboard.legendCurrent'),
      color: gridColors.current,
    },
    {
      key: 'milestone',
      label: t('dashboard.legendMilestone'),
      color: gridColors.milestone,
    },
    {
      key: 'future',
      label: t('dashboard.legendFuture'),
      color: gridColors.future,
    },
  ];

  return (
    <View style={styles.row}>
      {items.map(item => (
        <View key={item.key} style={styles.item}>
          <View style={[styles.swatch, { backgroundColor: item.color }]} />
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: radius.xs - 2,
  },
});
