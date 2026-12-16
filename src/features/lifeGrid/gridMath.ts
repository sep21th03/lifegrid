import {
  GridGranularity,
  LifeChapter,
  Milestone,
} from '../../types/domain';
import { diffDays, parseISODate } from '../../utils/dateUtils';

export interface GridLayoutSpec {
  granularity: GridGranularity;
  columns: number;
  rows: number;
  totalCells: number;
  startIndexOffset: number;
  currentIndex: number;
  cellSize: number;
  gap: number;
  axisWidth: number;
  canvasWidth: number;
  canvasHeight: number;
  axisTicks: Array<{ label: string; y: number }>;
}

export function dateToCellIndex(
  birthDateISO: string,
  targetDateISO: string,
  granularity: GridGranularity,
): number {
  const birth = parseISODate(birthDateISO);
  const target = parseISODate(targetDateISO);
  const days = diffDays(birth, target);

  if (granularity === 'days') {
    return Math.max(0, days);
  }
  if (granularity === 'weeks') {
    return Math.max(0, Math.floor(days / 7));
  }
  if (granularity === 'months') {
    const months =
      (target.getFullYear() - birth.getFullYear()) * 12 +
      (target.getMonth() - birth.getMonth());
    return Math.max(0, months);
  }
  return Math.max(0, target.getFullYear() - birth.getFullYear());
}

export function computeGridLayout(params: {
  granularity: GridGranularity;
  birthDateISO: string;
  targetAgeYears: number;
  availableWidth: number;
  showAgeAxis: boolean;
  focusChapter?: LifeChapter | null;
  now?: Date;
}): GridLayoutSpec {
  const {
    granularity,
    birthDateISO,
    targetAgeYears,
    availableWidth,
    showAgeAxis,
    focusChapter,
    now = new Date(),
  } = params;

  const axisWidth = showAgeAxis ? 28 : 0;
  const gridDrawableWidth = Math.max(180, availableWidth - axisWidth);
  const todayISO = now.toISOString().slice(0, 10);
  const currentIndex = dateToCellIndex(birthDateISO, todayISO, granularity);

  // Determine full cell count and column layout per granularity
  let columns: number;
  let fullTotalCells: number;

  if (granularity === 'days') {
    // 365 days/year -> display 73 columns x 5 rows per year, or for readability:
    // 52 columns (7 rows per year) in full view; 30 columns in chapter view
    columns = focusChapter ? 30 : 73;
    fullTotalCells = Math.round(targetAgeYears * 365.25);
  } else if (granularity === 'weeks') {
    columns = focusChapter ? 26 : 52;
    fullTotalCells = targetAgeYears * 52;
  } else if (granularity === 'months') {
    columns = focusChapter ? 12 : 24;
    fullTotalCells = targetAgeYears * 12;
  } else {
    columns = 10;
    fullTotalCells = targetAgeYears;
  }

  let startIndexOffset = 0;
  let totalCells = fullTotalCells;

  if (focusChapter) {
    const chapterStart = dateToCellIndex(
      birthDateISO,
      focusChapter.startDate,
      granularity,
    );
    const chapterEndISO = focusChapter.endDate ?? todayISO;
    const chapterEnd = Math.max(
      chapterStart + columns,
      dateToCellIndex(birthDateISO, chapterEndISO, granularity),
    );
    startIndexOffset = Math.max(0, chapterStart);
    totalCells = Math.min(
      fullTotalCells - startIndexOffset,
      Math.max(columns, chapterEnd - chapterStart + 1),
    );
  }

  const rows = Math.max(1, Math.ceil(totalCells / columns));

  const gap =
    granularity === 'days'
      ? focusChapter
        ? 2
        : 0.75
      : granularity === 'weeks'
        ? focusChapter
          ? 2.5
          : 1.5
        : granularity === 'months'
          ? 2.5
          : 6;

  const rawCell = (gridDrawableWidth - gap * (columns - 1)) / columns;
  const cellSize = Math.max(2, Math.min(granularity === 'years' ? 28 : 16, rawCell));

  const step = cellSize + gap;
  const canvasHeight = Math.max(120, rows * step + 8);
  const canvasWidth = axisWidth + columns * step;

  const axisTicks: Array<{ label: string; y: number }> = [];
  if (showAgeAxis) {
    if (granularity === 'weeks') {
      const yearsPerRow = columns / 52;
      for (let r = 0; r < rows; r += 1) {
        const ageAtRow = Math.floor((startIndexOffset + r * columns) / 52);
        const prevAgeAtRow =
          r > 0
            ? Math.floor((startIndexOffset + (r - 1) * columns) / 52)
            : -1;
        const interval = focusChapter ? 2 : 10;
        if (
          r === 0 ||
          (ageAtRow % interval === 0 && ageAtRow !== prevAgeAtRow) ||
          (yearsPerRow >= 1 && r % interval === 0)
        ) {
          axisTicks.push({
            label: String(ageAtRow),
            y: r * step + cellSize,
          });
        }
      }
    } else if (granularity === 'months') {
      for (let r = 0; r < rows; r += 5) {
        const ageAtRow = Math.floor((startIndexOffset + r * columns) / 12);
        axisTicks.push({
          label: String(ageAtRow),
          y: r * step + cellSize,
        });
      }
    } else if (granularity === 'years') {
      for (let r = 0; r < rows; r += 1) {
        const ageAtRow = startIndexOffset + r * columns;
        axisTicks.push({
          label: String(ageAtRow),
          y: r * step + cellSize * 0.72,
        });
      }
    } else {
      // days
      const rowInterval = focusChapter ? 12 : 50;
      for (let r = 0; r < rows; r += rowInterval) {
        const ageAtRow = Math.floor((startIndexOffset + r * columns) / 365.25);
        axisTicks.push({
          label: String(ageAtRow),
          y: r * step + Math.max(8, cellSize),
        });
      }
    }
  }

  return {
    granularity,
    columns,
    rows,
    totalCells,
    startIndexOffset,
    currentIndex,
    cellSize,
    gap,
    axisWidth,
    canvasWidth,
    canvasHeight,
    axisTicks,
  };
}

export function buildMilestoneIndexSet(
  birthDateISO: string,
  milestones: Milestone[],
  granularity: GridGranularity,
): Map<number, Milestone> {
  const map = new Map<number, Milestone>();
  for (const ms of milestones) {
    const idx = dateToCellIndex(birthDateISO, ms.date, granularity);
    map.set(idx, ms);
  }
  return map;
}
