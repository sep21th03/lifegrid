import { GridCellSelection, GridGranularity, LifeProgressSummary } from '../types/domain';

const MS_PER_DAY = 86_400_000;

export function parseISODate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  const year = parts[0] ?? 1995;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  return new Date(year, month, day);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getTime());
  next.setMonth(next.getMonth() + months);
  return next;
}

export function addYears(date: Date, years: number): Date {
  const next = new Date(date.getTime());
  next.setFullYear(next.getFullYear() + years);
  return next;
}

export function diffDays(start: Date, end: Date): number {
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.floor((e.getTime() - s.getTime()) / MS_PER_DAY);
}

export function formatReadableDate(iso: string, _locale?: string): string {
  if (!isValidISODate(iso)) {
    return iso;
  }
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatMonthYear(iso: string, locale: string): string {
  const date = parseISODate(iso);
  try {
    return date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'long',
    });
  } catch {
    return iso.slice(0, 7);
  }
}

export function formatShortRange(
  startISO: string,
  endISO: string,
  locale: string,
): string {
  if (startISO === endISO) {
    return formatReadableDate(startISO, locale);
  }
  return `${formatReadableDate(startISO, locale)} – ${formatReadableDate(endISO, locale)}`;
}

export function getStartOfWeek(date: Date): Date {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

export function computeLifeSummary(
  birthDateISO: string,
  targetAgeYears: number,
  now: Date = new Date(),
): LifeProgressSummary {
  const birth = parseISODate(birthDateISO);
  const daysLived = Math.max(0, diffDays(birth, now));
  const weeksLived = Math.floor(daysLived / 7);

  let years = now.getFullYear() - birth.getFullYear();
  const hasHadBirthdayThisYear =
    now.getMonth() > birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
  if (!hasHadBirthdayThisYear) {
    years -= 1;
  }
  const currentAgeYears = Math.max(0, years);

  const monthsLived = Math.max(
    0,
    (now.getFullYear() - birth.getFullYear()) * 12 +
      (now.getMonth() - birth.getMonth()) -
      (now.getDate() < birth.getDate() ? 1 : 0),
  );

  const totalTargetWeeks = targetAgeYears * 52;
  const totalTargetMonths = targetAgeYears * 12;
  const totalTargetDays = Math.round(targetAgeYears * 365.25);

  const currentAgeDecimal = Number((daysLived / 365.25).toFixed(1));
  const lifeProgressRatio = Math.min(
    1,
    Math.max(0, daysLived / Math.max(1, totalTargetDays)),
  );

  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const startOfNextYear = new Date(now.getFullYear() + 1, 0, 1);
  const yearProgressRatio = Math.min(
    1,
    Math.max(
      0,
      diffDays(startOfYear, now) / Math.max(1, diffDays(startOfYear, startOfNextYear)),
    ),
  );

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthProgressRatio = Math.min(
    1,
    Math.max(
      0,
      (now.getDate() - 1) / Math.max(1, diffDays(startOfMonth, startOfNextMonth)),
    ),
  );

  let nextBirthday = new Date(
    now.getFullYear(),
    birth.getMonth(),
    birth.getDate(),
  );
  if (diffDays(now, nextBirthday) <= 0) {
    nextBirthday = new Date(
      now.getFullYear() + 1,
      birth.getMonth(),
      birth.getDate(),
    );
  }
  const daysUntilNextBirthday = Math.max(0, diffDays(now, nextBirthday));
  const nextBirthdayAge = currentAgeYears + 1;

  return {
    currentAgeYears,
    currentAgeMonthsRemainder: monthsLived % 12,
    currentAgeDecimal,
    daysLived,
    weeksLived,
    monthsLived,
    totalTargetWeeks,
    totalTargetDays,
    totalTargetMonths,
    targetAgeYears,
    lifeProgressRatio,
    yearProgressRatio,
    monthProgressRatio,
    birthdaysCelebrated: currentAgeYears,
    daysUntilNextBirthday,
    nextBirthdayDate: toISODate(nextBirthday),
    nextBirthdayAge,
  };
}

export function buildCellSelection(
  birthDateISO: string,
  granularity: GridGranularity,
  index: number,
  now: Date = new Date(),
): GridCellSelection {
  const birth = parseISODate(birthDateISO);
  let start: Date;
  let end: Date;

  if (granularity === 'days') {
    start = addDays(birth, index);
    end = start;
  } else if (granularity === 'weeks') {
    start = addDays(birth, index * 7);
    end = addDays(start, 6);
  } else if (granularity === 'months') {
    start = addMonths(birth, index);
    end = addDays(addMonths(birth, index + 1), -1);
  } else {
    start = addYears(birth, index);
    end = addDays(addYears(birth, index + 1), -1);
  }

  const daysFromBirth = Math.max(0, diffDays(birth, start));
  const ageYears = Math.floor(daysFromBirth / 365.25);
  const ageMonths = Math.floor((daysFromBirth % 365.25) / 30.4375);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let state: 'lived' | 'current' | 'future' = 'lived';
  if (todayStart.getTime() < start.getTime()) {
    state = 'future';
  } else if (todayStart.getTime() <= end.getTime()) {
    state = 'current';
  }

  return {
    granularity,
    index,
    startDate: toISODate(start),
    endDate: toISODate(end),
    ageYears,
    ageMonths,
    state,
  };
}

export function isDateInRange(
  targetISO: string,
  startISO: string,
  endISO: string,
): boolean {
  return targetISO >= startISO && targetISO <= endISO;
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) {
    return false;
  }
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}
