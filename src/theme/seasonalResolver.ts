import {
  SeasonalPreferences,
  SeasonalRegionId,
  SeasonalThemeConfig,
  SeasonalThemeId,
} from '../types/domain';
import { SEASONAL_THEME_MAP, SEASONAL_THEMES } from './seasonalThemes';
import { diffDays, isValidISODate, parseISODate } from '../utils/dateUtils';
import { getUpcomingHolidays } from '../utils/holidayUtils';

// Mid-Autumn Festival (15/8 Lunar) exact dates 2025 - 2036
const MID_AUTUMN_DATES: string[] = [
  '2025-10-06',
  '2026-09-25',
  '2027-09-15',
  '2028-10-03',
  '2029-09-22',
  '2030-09-12',
  '2031-10-01',
  '2032-09-19',
  '2033-09-08',
  '2034-09-27',
  '2035-09-16',
  '2036-10-04',
];

function getDaysUntilSolarDate(
  now: Date,
  month: number,
  day: number,
): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(now.getFullYear(), month - 1, day);
  if (diffDays(today, target) < -3) {
    target = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return diffDays(today, target);
}

function isInSolarRange(
  now: Date,
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number,
): boolean {
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const cur = m * 100 + d;
  const start = startMonth * 100 + startDay;
  const end = endMonth * 100 + endDay;

  if (start <= end) {
    return cur >= start && cur <= end;
  }
  // Wraps across year boundary (e.g. Dec 29 - Jan 5)
  return cur >= start || cur <= end;
}

function getCurrentSeasonForRegion(
  now: Date,
  region: SeasonalRegionId,
): 'spring' | 'summer' | 'autumn' | 'winter' {
  const m = now.getMonth() + 1;
  const isSouthern = region === 'SOUTH';

  if (m >= 3 && m <= 5) {
    return isSouthern ? 'autumn' : 'spring';
  }
  if (m >= 6 && m <= 8) {
    return isSouthern ? 'winter' : 'summer';
  }
  if (m >= 9 && m <= 11) {
    return isSouthern ? 'spring' : 'autumn';
  }
  return isSouthern ? 'summer' : 'winter';
}

export interface SeasonalResolutionResult {
  activeTheme: SeasonalThemeConfig | null;
  eligibleThemes: SeasonalThemeConfig[]; // Themes currently active or upcoming within leadDays
}

export function resolveSeasonalTheme(params: {
  preferences: SeasonalPreferences;
  birthDateISO: string;
  now?: Date;
  configs?: SeasonalThemeConfig[];
}): SeasonalResolutionResult {
  const {
    preferences,
    birthDateISO,
    now = new Date(),
    configs = SEASONAL_THEMES,
  } = params;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const holidays = getUpcomingHolidays(today);

  const activeCandidates: SeasonalThemeConfig[] = [];
  const suggestedCandidates: SeasonalThemeConfig[] = [];

  for (const theme of configs) {
    if (!theme.enabled) {
      continue;
    }
    if (
      !theme.regions.includes(preferences.region) &&
      !theme.regions.includes('GLOBAL')
    ) {
      continue;
    }

    const { schedule } = theme;
    let isActiveNow = false;
    let isUpcomingSoon = false;

    if (
      schedule.kind === 'solar-range' &&
      schedule.startMonth &&
      schedule.startDay &&
      schedule.endMonth &&
      schedule.endDay
    ) {
      isActiveNow = isInSolarRange(
        today,
        schedule.startMonth,
        schedule.startDay,
        schedule.endMonth,
        schedule.endDay,
      );
      const daysUntilStart = getDaysUntilSolarDate(
        today,
        schedule.startMonth,
        schedule.startDay,
      );
      isUpcomingSoon =
        isActiveNow ||
        (daysUntilStart >= 0 && daysUntilStart <= schedule.leadDays);
    } else if (schedule.kind === 'lunar-event') {
      if (schedule.lunarKey === 'tet') {
        const d = holidays.lunarNewYear.daysRemaining;
        isActiveNow = d <= 7;
        isUpcomingSoon = d <= schedule.leadDays;
      } else if (schedule.lunarKey === 'mid-autumn') {
        const nextMid = MID_AUTUMN_DATES.map(parseISODate).find(
          dt => diffDays(today, dt) >= -2,
        );
        if (nextMid) {
          const d = diffDays(today, nextMid);
          isActiveNow = d >= -1 && d <= 3;
          isUpcomingSoon = d >= -1 && d <= schedule.leadDays;
        }
      }
    } else if (schedule.kind === 'season' && schedule.seasonKey) {
      const currentSeason = getCurrentSeasonForRegion(
        today,
        preferences.region,
      );
      isActiveNow = currentSeason === schedule.seasonKey;
      isUpcomingSoon = isActiveNow;
    } else if (schedule.kind === 'personal') {
      const sourceISO =
        schedule.personalKey === 'birthday'
          ? birthDateISO
          : preferences.anniversaryDate;
      if (sourceISO && isValidISODate(sourceISO)) {
        const parsed = parseISODate(sourceISO);
        const d = getDaysUntilSolarDate(
          today,
          parsed.getMonth() + 1,
          parsed.getDate(),
        );
        isActiveNow = d === 0;
        isUpcomingSoon = d >= 0 && d <= schedule.leadDays;
      }
    }

    if (isActiveNow) {
      activeCandidates.push(theme);
    }
    if (isUpcomingSoon) {
      suggestedCandidates.push(theme);
    }
  }

  activeCandidates.sort((a, b) => b.priority - a.priority);
  suggestedCandidates.sort((a, b) => b.priority - a.priority);

  if (!preferences.enabled || preferences.manualThemeId === 'default') {
    return {
      activeTheme: null,
      eligibleThemes: suggestedCandidates,
    };
  }

  // Manual override (available for eligible themes in normal mode, or any theme in debugMode)
  if (preferences.manualThemeId) {
    const manual = SEASONAL_THEME_MAP[preferences.manualThemeId];
    if (manual) {
      return {
        activeTheme: manual,
        eligibleThemes: suggestedCandidates,
      };
    }
  }

  return {
    activeTheme: preferences.autoApply ? activeCandidates[0] ?? null : null,
    eligibleThemes: suggestedCandidates,
  };
}

export function getSeasonalThemeById(
  id: SeasonalThemeId | null,
): SeasonalThemeConfig | null {
  return id ? SEASONAL_THEME_MAP[id] ?? null : null;
}
