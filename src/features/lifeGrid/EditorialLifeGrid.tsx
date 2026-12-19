import React, { useEffect, useMemo, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Canvas,
  Circle,
  Path,
  RadialGradient,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Maximize2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../hooks/useAppTheme';
import {
  GridCellSelection,
  GridGranularity,
  LifeProgressSummary,
  MemoryEntry,
  Milestone,
} from '../../types/domain';
import { hairline } from '../../theme/tokens';
import { getSceneGlassSurfaceStyle } from '../../theme/sceneGlass';
import { getTransparentSpringGridColors } from './gridColors';
import { fontFamilies, typography } from '../../theme/typography';
import {
  addDays,
  addMonths,
  addYears,
  diffDays,
  parseISODate,
  toISODate,
} from '../../utils/dateUtils';

interface EditorialLifeGridProps {
  birthDate: string;
  targetAgeYears: number;
  granularity: GridGranularity;
  onChangeGranularity: (g: GridGranularity) => void;
  summary: LifeProgressSummary;
  milestones: Milestone[];
  memories?: MemoryEntry[];
  animationsEnabled: boolean;
  overDarkScene?: boolean;
  isSpring?: boolean;
  onSelectCell: (cell: GridCellSelection) => void;
  onOpenFullScreen: () => void;
}

interface GridSpec {
  total: number;
  currentIndex: number;
  columns: number;
  recentCount: number;
  dotRatio: number;
}

export const EditorialLifeGrid: React.FC<EditorialLifeGridProps> = ({
  birthDate,
  targetAgeYears,
  granularity,
  onChangeGranularity,
  summary,
  milestones,
  memories = [],
  animationsEnabled,
  overDarkScene = false,
  isSpring = false,
  onSelectCell,
  onOpenFullScreen,
}) => {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useAppTheme();
  const [canvasWidth, setCanvasWidth] = useState(0);
  const isVi = i18n.language.startsWith('vi');

  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const startOfYear = useMemo(() => new Date(currentYear, 0, 1), [currentYear]);
  const endOfYear = useMemo(() => new Date(currentYear, 11, 31), [currentYear]);
  const daysInYear = useMemo(
    () => diffDays(startOfYear, endOfYear) + 1,
    [startOfYear, endOfYear],
  );
  const dayOfYear = useMemo(
    () => Math.max(0, Math.min(daysInYear - 1, diffDays(startOfYear, now))),
    [daysInYear, now, startOfYear],
  );
  const remainingDaysInYear = Math.max(0, daysInYear - dayOfYear - 1);

  const spec = useMemo<GridSpec>(() => {
    switch (granularity) {
      case 'days':
        return {
          total: daysInYear,
          currentIndex: dayOfYear,
          columns: 24,
          recentCount: 7,
          dotRatio: 0.31,
        };
      case 'weeks': {
        const total = targetAgeYears * 52;
        return {
          total,
          currentIndex: Math.min(total - 1, Math.max(0, summary.weeksLived)),
          columns: 60,
          recentCount: 52,
          dotRatio: 0.31,
        };
      }
      case 'months': {
        const total = targetAgeYears * 12;
        return {
          total,
          currentIndex: Math.min(total - 1, Math.max(0, summary.monthsLived)),
          columns: 36,
          recentCount: 12,
          dotRatio: 0.3,
        };
      }
      case 'years':
      default: {
        const total = Math.max(10, targetAgeYears);
        return {
          total,
          currentIndex: Math.min(total - 1, Math.max(0, summary.currentAgeYears)),
          columns: 10,
          recentCount: 0,
          dotRatio: 0.33,
        };
      }
    }
  }, [
    dayOfYear,
    daysInYear,
    granularity,
    summary.currentAgeYears,
    summary.monthsLived,
    summary.weeksLived,
    targetAgeYears,
  ]);

  const birth = useMemo(() => parseISODate(birthDate), [birthDate]);

  const specialIndices = useMemo(() => {
    const set = new Set<number>();
    const allDates = [
      ...milestones.map(m => m.date),
      ...memories.map(mem => mem.date),
    ];
    for (const iso of allDates) {
      const md = parseISODate(iso);
      let idx = -1;
      if (granularity === 'days') {
        if (md.getFullYear() === currentYear) {
          idx = diffDays(startOfYear, md);
        }
      } else if (granularity === 'weeks') {
        idx = Math.floor(diffDays(birth, md) / 7);
      } else if (granularity === 'months') {
        idx =
          (md.getFullYear() - birth.getFullYear()) * 12 +
          (md.getMonth() - birth.getMonth());
      } else {
        idx = md.getFullYear() - birth.getFullYear();
      }
      if (idx >= 0 && idx < spec.total) {
        set.add(idx);
      }
    }
    return set;
  }, [
    birth,
    currentYear,
    granularity,
    memories,
    milestones,
    spec.total,
    startOfYear,
  ]);

  const cellSize = canvasWidth > 0 ? canvasWidth / spec.columns : 0;
  const rows = Math.ceil(spec.total / spec.columns);
  const canvasHeight = cellSize > 0 ? Math.ceil(rows * cellSize) : 180;

  const { futurePath, livedPath, recentPath, specialPath, currentPoint } =
    useMemo(() => {
      const fBuilder = Skia.PathBuilder.Make();
      const lBuilder = Skia.PathBuilder.Make();
      const rBuilder = Skia.PathBuilder.Make();
      const sBuilder = Skia.PathBuilder.Make();

      const addDot = (
        builder: ReturnType<typeof Skia.PathBuilder.Make>,
        cx: number,
        cy: number,
        rad: number,
      ) => {
        builder.addRRect(
          Skia.RRectXY(
            Skia.XYWHRect(cx - rad, cy - rad, rad * 2, rad * 2),
            rad,
            rad,
          ),
        );
      };

      let curPt = { x: 0, y: 0, r: 3 };

      if (cellSize > 0) {
        const r = Math.max(1.25, cellSize * spec.dotRatio);
        const recentStart =
          spec.recentCount > 0
            ? Math.max(0, spec.currentIndex - spec.recentCount)
            : -1;

        for (let i = 0; i < spec.total; i += 1) {
          const cx = (i % spec.columns + 0.5) * cellSize;
          const cy = (Math.floor(i / spec.columns) + 0.5) * cellSize;

          if (i === spec.currentIndex) {
            curPt = { x: cx, y: cy, r };
            continue;
          }

          if (i < spec.currentIndex && specialIndices.has(i)) {
            addDot(sBuilder, cx, cy, r * 1.18);
          } else if (i < spec.currentIndex) {
            if (recentStart >= 0 && i >= recentStart) {
              addDot(rBuilder, cx, cy, r);
            } else {
              addDot(lBuilder, cx, cy, r);
            }
          } else {
            addDot(fBuilder, cx, cy, r * 0.92);
          }
        }
      }

      return {
        futurePath: fBuilder.build(),
        livedPath: lBuilder.build(),
        recentPath: rBuilder.build(),
        specialPath: sBuilder.build(),
        currentPoint: curPt,
      };
    }, [cellSize, specialIndices, spec]);

  // Gentle golden pulse ring on current dot
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!animationsEnabled) {
      cancelAnimation(pulse);
      pulse.value = 0.25;
      return;
    }
    pulse.value = 0;
    pulse.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
    return () => cancelAnimation(pulse);
  }, [animationsEnabled, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.65 + pulse.value * 1.35 }],
    opacity: (1 - pulse.value) * 0.9,
  }));

  const ringSize = Math.max(10, cellSize * 1.7);
  const ringLeft = currentPoint.x - ringSize / 2;
  const ringTop = currentPoint.y - ringSize / 2;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && w !== canvasWidth) {
      setCanvasWidth(w);
    }
  };

  const handlePressGrid = (event: GestureResponderEvent) => {
    if (cellSize <= 0) {
      return;
    }
    const { locationX, locationY } = event.nativeEvent;
    const col = Math.floor(locationX / cellSize);
    const row = Math.floor(locationY / cellSize);
    const idx = row * spec.columns + col;
    if (idx < 0 || idx >= spec.total) {
      return;
    }

    let startDate: Date;
    let endDate: Date;
    let ageAtCell: number;

    if (granularity === 'days') {
      startDate = addDays(startOfYear, idx);
      endDate = startDate;
      ageAtCell = Math.max(
        0,
        Math.floor(diffDays(birth, startDate) / 365.2425),
      );
    } else if (granularity === 'weeks') {
      startDate = addDays(birth, idx * 7);
      endDate = addDays(startDate, 6);
      ageAtCell = Math.floor(idx / 52);
    } else if (granularity === 'months') {
      startDate = addMonths(birth, idx);
      endDate = addDays(addMonths(startDate, 1), -1);
      ageAtCell = Math.floor(idx / 12);
    } else {
      startDate = addYears(birth, idx);
      endDate = addDays(addYears(startDate, 1), -1);
      ageAtCell = idx;
    }

    const totalMonthsAtCell = Math.max(
      0,
      (startDate.getFullYear() - birth.getFullYear()) * 12 +
        (startDate.getMonth() - birth.getMonth()) -
        (startDate.getDate() < birth.getDate() ? 1 : 0),
    );
    const computedAgeYears = Math.floor(totalMonthsAtCell / 12);
    const computedAgeMonths = totalMonthsAtCell % 12;

    const state =
      idx === spec.currentIndex
        ? 'current'
        : idx < spec.currentIndex
          ? 'lived'
          : 'future';

    onSelectCell({
      index: idx,
      granularity,
      startDate: toISODate(startDate),
      endDate: toISODate(endDate),
      ageYears: granularity === 'years' ? ageAtCell : computedAgeYears,
      ageMonths: granularity === 'years' ? 0 : computedAgeMonths,
      state,
    });
  };

  const captionText = useMemo(() => {
    switch (granularity) {
      case 'days':
        return isVi
          ? `Mỗi chấm là một ngày của năm ${currentYear}. Còn ${remainingDaysInYear} ngày nữa là khép lại năm nay.`
          : `Each dot is a day of ${currentYear}. ${remainingDaysInYear} days remain this year.`;
      case 'weeks':
        return isVi
          ? `Mỗi chấm là một tuần trong mốc ${targetAgeYears} năm. 52 tuần gần nhất mang ánh vàng ấm.`
          : `Each dot is a week of ${targetAgeYears} years. The last 52 weeks glow in warm gold.`;
      case 'months':
        return isVi
          ? 'Mỗi chấm là một tháng, mỗi hàng là 3 năm. 12 tháng gần nhất được nhấn sáng.'
          : 'Each dot is a month, 3 years per row. The last 12 months are highlighted.';
      case 'years':
      default:
        return isVi
          ? `Mỗi chấm là một năm cuộc đời. Bạn đang sống ở năm thứ ${summary.currentAgeYears + 1}.`
          : `Each dot is a year of life. You are in year ${summary.currentAgeYears + 1}.`;
    }
  }, [
    currentYear,
    granularity,
    isVi,
    remainingDaysInYear,
    summary.currentAgeYears,
    targetAgeYears,
  ]);

  const tabItems: Array<{ value: GridGranularity; label: string }> = [
    { value: 'days', label: t('dashboard.granularity.days') },
    { value: 'weeks', label: t('dashboard.granularity.weeks') },
    { value: 'months', label: t('dashboard.granularity.months') },
    { value: 'years', label: t('dashboard.granularity.years') },
  ];

  const transparentSpringColors =
    overDarkScene && isSpring ? getTransparentSpringGridColors() : null;
  const livedColor = transparentSpringColors?.lived ?? colors.livedCell;
  const recentColor =
    transparentSpringColors?.recent ??
    (isDark ? `${colors.gold}C2` : `${colors.gold}D9`);
  const milestoneColor =
    transparentSpringColors?.milestone ?? colors.christmasRed;
  const currentGlowColors =
    transparentSpringColors?.currentGlow ?? [
      'rgba(221, 187, 119, 0.95)',
      'rgba(221, 187, 119, 0.28)',
      'rgba(221, 187, 119, 0)',
    ];
  const currentCoreColor =
    transparentSpringColors?.currentCore ?? colors.textPrimary;

  const inkPrimary = overDarkScene ? '#FFF7EA' : colors.textPrimary;
  const inkSecondary = overDarkScene ? '#E2E6DC' : colors.textSecondary;
  const inkAccent = overDarkScene
    ? isSpring
      ? colors.accent
      : '#FFD584'
    : colors.accent;

  const textShadowStyle =
    isDark || overDarkScene
      ? {
          textShadowColor: overDarkScene
            ? 'rgba(10, 18, 15, 0.88)'
            : colors.textHalo,
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 4,
        }
      : {};
  const gridSurfaceStyle = overDarkScene
    ? getSceneGlassSurfaceStyle(colors.accent)
    : { backgroundColor: colors.glassBg, borderColor: colors.border };

  return (
    <View style={styles.container}>
      {/* Clean Header + Gold Underline Tabs */}
      <View style={styles.headRow}>
        <Text
          style={[
            typography.editorialSection,
            textShadowStyle,
            { color: inkPrimary },
          ]}
        >
          Life Grid
        </Text>
        <View style={styles.tabsRow}>
          {tabItems.map(item => {
            const active = item.value === granularity;
            return (
              <Pressable
                key={item.value}
                onPress={() => onChangeGranularity(item.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.tabButton,
                  {
                    borderBottomColor: active ? inkAccent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    textShadowStyle,
                    {
                      color: active ? inkAccent : inkSecondary,
                      fontFamily: active
                        ? fontFamilies.sansSemiBold
                        : fontFamilies.sansMedium,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Theme-driven Atmospheric Grid Panel (Christmas Emerald/Frost or Tet Crimson/Cream) */}
      <View
        style={[
          styles.gridFrame,
          gridSurfaceStyle,
        ]}
      >
        <Pressable
          onLayout={handleLayout}
          onPress={handlePressGrid}
          style={[styles.gridWrap, { height: canvasHeight }]}
          accessibilityRole="button"
          accessibilityLabel="Life Grid"
        >
          {canvasWidth > 0 ? (
            <>
              <Canvas style={{ width: canvasWidth, height: canvasHeight }}>
                <Path path={futurePath} color={colors.futureCell} />
                <Path path={livedPath} color={livedColor} />
                <Path path={recentPath} color={recentColor} />
                <Path path={specialPath} color={milestoneColor} />
                {/* Soft golden glow halo + warm ivory core for current day */}
                <Circle
                  cx={currentPoint.x}
                  cy={currentPoint.y}
                  r={currentPoint.r * 2.5}
                >
                  <RadialGradient
                    c={vec(currentPoint.x, currentPoint.y)}
                    r={currentPoint.r * 2.5}
                    colors={currentGlowColors}
                  />
                </Circle>
                <Circle
                  cx={currentPoint.x}
                  cy={currentPoint.y}
                  r={currentPoint.r * 1.15}
                  color={currentCoreColor}
                />
              </Canvas>

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseRing,
                  pulseStyle,
                  {
                    width: ringSize,
                    height: ringSize,
                    borderRadius: ringSize / 2,
                    borderColor: colors.accent,
                    left: ringLeft,
                    top: ringTop,
                  },
                ]}
              />
            </>
          ) : null}
        </Pressable>
      </View>

      {/* Minimal Inline Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: livedColor }]}
          />
          <Text
            style={[
              styles.legendText,
              textShadowStyle,
              { color: inkSecondary },
            ]}
          >
            {t('dashboard.legendLived')}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: inkAccent }]}
          />
          <Text
            style={[
              styles.legendText,
              textShadowStyle,
              { color: inkSecondary },
            ]}
          >
            {t('dashboard.legendCurrent')}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: milestoneColor },
            ]}
          />
          <Text
            style={[
              styles.legendText,
              textShadowStyle,
              { color: inkSecondary },
            ]}
          >
            {isVi ? 'Kỷ niệm' : 'Memories'}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: colors.futureCell }]}
          />
          <Text
            style={[
              styles.legendText,
              textShadowStyle,
              { color: inkSecondary },
            ]}
          >
            {t('dashboard.legendFuture')}
          </Text>
        </View>
      </View>

      {/* Caption + Full-Screen Zoom button */}
      <View style={styles.captionRow}>
        <Text
          style={[
            typography.caption,
            styles.captionText,
            textShadowStyle,
            { color: inkSecondary },
          ]}
        >
          {captionText}
        </Text>
        <Pressable
          onPress={onOpenFullScreen}
          hitSlop={10}
          style={styles.expandBtn}
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.expandGrid', {
            defaultValue: 'Mở rộng',
          })}
        >
          <Maximize2 size={14} color={colors.accent} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  tabButton: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 38,
    borderBottomWidth: 2,
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 12.5,
  },
  gridFrame: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: hairline,
  },
  gridWrap: {
    width: '100%',
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 11,
  },
  captionRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  captionText: {
    flex: 1,
    lineHeight: 18,
  },
  expandBtn: {
    padding: 6,
    marginTop: -2,
  },
});
