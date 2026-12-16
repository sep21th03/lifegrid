import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Canvas, Path, RoundedRect, Skia } from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  GridCellSelection,
  GridGranularity,
  LifeChapter,
  Milestone,
} from '../../types/domain';
import { useAppTheme } from '../../hooks/useAppTheme';
import { PremiumCard } from '../../components/v2/PremiumCard';
import { hairline, radius, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { buildCellSelection } from '../../utils/dateUtils';
import {
  buildMilestoneIndexSet,
  computeGridLayout,
  dateToCellIndex,
} from './gridMath';
import { getLifeGridColors } from './gridColors';

interface LifeGridCanvasProps {
  birthDateISO: string;
  targetAgeYears: number;
  granularity: GridGranularity;
  milestones: Milestone[];
  chapters: LifeChapter[];
  focusChapter?: LifeChapter | null;
  showAgeAxis: boolean;
  showChapterTint: boolean;
  containerWidth: number;
  maxViewportHeight?: number;
  onExpandFullScreen?: () => void;
  onSelectCell: (cell: GridCellSelection) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export const LifeGridCanvas: React.FC<LifeGridCanvasProps> = ({
  birthDateISO,
  targetAgeYears,
  granularity,
  milestones,
  chapters,
  focusChapter = null,
  showAgeAxis,
  showChapterTint,
  containerWidth,
  maxViewportHeight = 440,
  onExpandFullScreen,
  onSelectCell,
}) => {
  const { t } = useTranslation();
  const { colors, isDark, activeSeasonalTheme } = useAppTheme();

  const gridColors = getLifeGridColors(activeSeasonalTheme, isDark, colors);

  const [zoom, setZoom] = useState(1);
  const lastInteractionRef = useRef<number>(0);
  const pinchStartZoom = useSharedValue(1);

  const innerWidth = Math.max(240, containerWidth - spacing.md * 2);

  // Recompute geometry at zoomed width so Skia stays razor sharp and ScrollView scrolls all 0..90 years!
  const layout = useMemo(
    () =>
      computeGridLayout({
        granularity,
        birthDateISO,
        targetAgeYears,
        availableWidth: innerWidth * zoom,
        showAgeAxis,
        focusChapter,
      }),
    [
      birthDateISO,
      focusChapter,
      granularity,
      innerWidth,
      showAgeAxis,
      targetAgeYears,
      zoom,
    ],
  );

  const milestoneMap = useMemo(
    () => buildMilestoneIndexSet(birthDateISO, milestones, granularity),
    [birthDateISO, granularity, milestones],
  );

  const chapterRanges = useMemo(() => {
    if (!showChapterTint) {
      return [];
    }
    const todayISO = new Date().toISOString().slice(0, 10);
    return chapters.map(ch => ({
      id: ch.id,
      color: ch.color,
      start: dateToCellIndex(birthDateISO, ch.startDate, granularity),
      end: dateToCellIndex(birthDateISO, ch.endDate ?? todayISO, granularity),
    }));
  }, [birthDateISO, chapters, granularity, showChapterTint]);

  const skiaGeometry = useMemo(() => {
    const livedBuilder = Skia.PathBuilder.Make();
    const futureBuilder = Skia.PathBuilder.Make();
    const milestoneBuilder = Skia.PathBuilder.Make();
    const chapterBuilders = new Map<
      string,
      ReturnType<typeof Skia.PathBuilder.Make>
    >();

    const step = layout.cellSize + layout.gap;
    const corner = Math.min(2.5, layout.cellSize * 0.24);
    let currentRect: { x: number; y: number } | null = null;

    for (let i = 0; i < layout.totalCells; i += 1) {
      const globalIndex = layout.startIndexOffset + i;
      const col = i % layout.columns;
      const row = Math.floor(i / layout.columns);
      const x = layout.axisWidth + col * step;
      const y = row * step;

      if (globalIndex === layout.currentIndex) {
        currentRect = { x, y };
        continue;
      }

      if (milestoneMap.has(globalIndex)) {
        milestoneBuilder.addRRect(
          Skia.RRectXY(
            Skia.XYWHRect(x, y, layout.cellSize, layout.cellSize),
            corner,
            corner,
          ),
        );
        continue;
      }

      if (globalIndex < layout.currentIndex) {
        // When a Seasonal Theme is active (and not inspecting a single chapter),
        // use the single clean theme accent color so Current & Milestone cells pop clearly.
        if (activeSeasonalTheme && !focusChapter) {
          livedBuilder.addRRect(
            Skia.RRectXY(
              Skia.XYWHRect(x, y, layout.cellSize, layout.cellSize),
              corner,
              corner,
            ),
          );
          continue;
        }

        let matchedChapterColor: string | null = null;
        if (showChapterTint && chapterRanges.length > 0) {
          for (let c = 0; c < chapterRanges.length; c += 1) {
            const range = chapterRanges[c]!;
            if (globalIndex >= range.start && globalIndex <= range.end) {
              matchedChapterColor = range.color;
              break;
            }
          }
        }

        if (matchedChapterColor) {
          let chBuilder = chapterBuilders.get(matchedChapterColor);
          if (!chBuilder) {
            chBuilder = Skia.PathBuilder.Make();
            chapterBuilders.set(matchedChapterColor, chBuilder);
          }
          chBuilder.addRRect(
            Skia.RRectXY(
              Skia.XYWHRect(x, y, layout.cellSize, layout.cellSize),
              corner,
              corner,
            ),
          );
        } else {
          livedBuilder.addRRect(
            Skia.RRectXY(
              Skia.XYWHRect(x, y, layout.cellSize, layout.cellSize),
              corner,
              corner,
            ),
          );
        }
      } else {
        futureBuilder.addRRect(
          Skia.RRectXY(
            Skia.XYWHRect(x, y, layout.cellSize, layout.cellSize),
            corner,
            corner,
          ),
        );
      }
    }

    return {
      livedPath: livedBuilder.detach(),
      futurePath: futureBuilder.detach(),
      milestonePath: milestoneBuilder.detach(),
      chapterPathEntries: Array.from(chapterBuilders.entries()).map(
        ([hex, builder]) => [hex, builder.detach()] as const,
      ),
      currentRect,
      corner,
    };
  }, [activeSeasonalTheme, chapterRanges, focusChapter, layout, milestoneMap, showChapterTint]);

  const markBusyGesture = () => {
    lastInteractionRef.current = Date.now();
  };

  const applyZoom = (nextZoom: number) => {
    markBusyGesture();
    const clamped = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))),
    );
    setZoom(clamped);
  };

  const handleTapCoordinate = (tapX: number, tapY: number) => {
    // Ignore accidental tap right after scrolling or pinching
    if (Date.now() - lastInteractionRef.current < 320) {
      return;
    }
    const step = layout.cellSize + layout.gap;
    const localX = tapX - layout.axisWidth;
    if (localX < 0 || tapY < 0) {
      return;
    }
    const col = Math.floor(localX / step);
    const row = Math.floor(tapY / step);
    if (col < 0 || col >= layout.columns || row < 0 || row >= layout.rows) {
      return;
    }
    const localIndex = row * layout.columns + col;
    if (localIndex >= layout.totalCells) {
      return;
    }
    const globalIndex = layout.startIndexOffset + localIndex;
    const cell = buildCellSelection(birthDateISO, granularity, globalIndex);
    onSelectCell(cell);
  };

  const pinchGesture = Gesture.Pinch()
    .onBegin(() => {
      pinchStartZoom.value = zoom;
      runOnJS(markBusyGesture)();
    })
    .onEnd(e => {
      const next = pinchStartZoom.value * e.scale;
      runOnJS(applyZoom)(next);
    });

  const tapGesture = Gesture.Tap()
    .maxDuration(220)
    .maxDistance(5)
    .onEnd(e => {
      runOnJS(handleTapCoordinate)(e.x, e.y);
    });

  // Exclusive guarantees pinch will NEVER accidentally trigger tap!
  const composedGesture = Gesture.Exclusive(pinchGesture, tapGesture);

  const viewportHeight = Math.min(layout.canvasHeight + 16, maxViewportHeight);
  const zoomPercent = Math.round(zoom * 100);

  return (
    <PremiumCard elevation="md" borderRadius={radius.lg} padding={spacing.md}>
      <View style={styles.toolbar}>
        <Text
          numberOfLines={2}
          style={[
            typography.caption,
            styles.hintText,
            { color: colors.textTertiary },
          ]}
        >
          {t('dashboard.gridHint')}
        </Text>

        <View style={styles.zoomControls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            disabled={zoom <= MIN_ZOOM}
            onPress={() => applyZoom(zoom - 0.5)}
            style={[
              styles.zoomBtn,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                opacity: zoom <= MIN_ZOOM ? 0.4 : 1,
              },
            ]}
          >
            <Minus size={14} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>

          <Text
            style={[
              typography.caption,
              styles.zoomLabel,
              { color: colors.textSecondary },
            ]}
          >
            {zoomPercent}%
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
            disabled={zoom >= MAX_ZOOM}
            onPress={() => applyZoom(zoom + 0.5)}
            style={[
              styles.zoomBtn,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                opacity: zoom >= MAX_ZOOM ? 0.4 : 1,
              },
            ]}
          >
            <Plus size={14} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>

          {zoom > 1 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.resetZoom')}
              onPress={() => applyZoom(1)}
              style={[
                styles.zoomBtn,
                {
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accent,
                },
              ]}
            >
              <RotateCcw size={13} color={colors.accent} strokeWidth={2} />
            </Pressable>
          ) : null}
          {onExpandFullScreen ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Full screen"
              onPress={onExpandFullScreen}
              style={[
                styles.zoomBtn,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Maximize2 size={13} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={[styles.viewport, { height: viewportHeight }]}>
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          onScrollBeginDrag={markBusyGesture}
          onMomentumScrollBegin={markBusyGesture}
          onScrollEndDrag={markBusyGesture}
          contentContainerStyle={styles.vScrollContent}
        >
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled={zoom > 1}
            onScrollBeginDrag={markBusyGesture}
            onScrollEndDrag={markBusyGesture}
          >
            <GestureDetector gesture={composedGesture}>
              <View
                style={{
                  width: layout.canvasWidth,
                  height: layout.canvasHeight,
                }}
              >
                {showAgeAxis ? (
                  <View
                    pointerEvents="none"
                    style={[styles.axisColumn, { width: layout.axisWidth - 4 }]}
                  >
                    {layout.axisTicks.map(tick => (
                      <Text
                        key={`${tick.label}-${tick.y}`}
                        style={[
                          styles.axisLabel,
                          {
                            color: colors.textTertiary,
                            top: Math.max(0, tick.y - 9),
                          },
                        ]}
                      >
                        {tick.label}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <Canvas
                  style={{
                    width: layout.canvasWidth,
                    height: layout.canvasHeight,
                  }}
                >
                  <Path path={skiaGeometry.futurePath} color={gridColors.future} />
                  <Path path={skiaGeometry.livedPath} color={gridColors.lived} />
                  {skiaGeometry.chapterPathEntries.map(([hex, path]) => (
                    <Path key={hex} path={path} color={hex} opacity={0.55} />
                  ))}
                  <Path
                    path={skiaGeometry.milestonePath}
                    color={gridColors.milestone}
                  />
                  {skiaGeometry.currentRect ? (
                    <RoundedRect
                      x={skiaGeometry.currentRect.x - 0.8}
                      y={skiaGeometry.currentRect.y - 0.8}
                      width={layout.cellSize + 1.6}
                      height={layout.cellSize + 1.6}
                      r={skiaGeometry.corner}
                      color={gridColors.current}
                    />
                  ) : null}
                </Canvas>
              </View>
            </GestureDetector>
          </ScrollView>
        </ScrollView>
      </View>
    </PremiumCard>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    overflow: 'hidden',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  hintText: {
    flex: 1,
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoomBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.xs,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomLabel: {
    minWidth: 36,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  viewport: {
    overflow: 'hidden',
  },
  vScrollContent: {
    paddingBottom: spacing.sm,
  },
  axisColumn: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 2,
  },
  axisLabel: {
    position: 'absolute',
    right: 4,
    fontSize: 9,
    lineHeight: 11,
    fontVariant: ['tabular-nums'],
  },
});
