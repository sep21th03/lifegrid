import {
  LifeProgressSummary,
  MemoryEntry,
  Milestone,
  PlannerGoal,
  Reflection,
  SeasonalBannerItem,
  TimeCapsule,
} from '../../types/domain';
import { diffDays, parseISODate, toISODate } from '../../utils/dateUtils';

export interface BannerEvaluationInput {
  now?: Date;
  summary: LifeProgressSummary;
  milestones: Milestone[];
  memories: MemoryEntry[];
  goals: PlannerGoal[];
  timeCapsules: TimeCapsule[];
  reflections?: Record<string, Reflection>;
  dismissedBanners: Record<string, string>;
  completedBanners: string[];
}

export interface EvaluatedBanners {
  primary: SeasonalBannerItem | null;
  secondary: SeasonalBannerItem | null;
}

function isDismissedWithinCooldown(
  bannerId: string,
  cooldownDays: number,
  dismissedBanners: Record<string, string>,
  now: Date,
): boolean {
  const dismissedISO = dismissedBanners[bannerId];
  if (!dismissedISO) {
    return false;
  }
  const dismissedDate = new Date(dismissedISO);
  const daysSince = diffDays(dismissedDate, now);
  return daysSince < cooldownDays;
}

export function getOnThisDayMatches(
  milestones: Milestone[],
  memories: MemoryEntry[],
  now: Date = new Date(),
) {
  const currentYear = now.getFullYear();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;

  const matchedMilestones = milestones.filter(
    m => m.date.slice(5, 10) === mmdd && Number(m.date.slice(0, 4)) < currentYear,
  );
  const matchedMemories = memories.filter(
    m => m.date.slice(5, 10) === mmdd && Number(m.date.slice(0, 4)) < currentYear,
  );

  return {
    milestones: matchedMilestones,
    memories: matchedMemories,
    totalCount: matchedMilestones.length + matchedMemories.length,
  };
}

/**
 * Evaluates all 12 seasonal & personal banner rules locally (offline-first).
 * Codex can replace or enhance this engine while keeping the EvaluatedBanners contract.
 */
export function evaluateSeasonalBanners(
  input: BannerEvaluationInput,
): EvaluatedBanners {
  const now = input.now ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1..12
  const day = now.getDate();
  const weekday = now.getDay(); // 0=Sun, 1=Mon...
  const todayISO = toISODate(now);
  const daysInMonth = new Date(year, month, 0).getDate();
  const refs = input.reflections ?? {};
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const startOfYear = new Date(year, 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86_400_000 +
      startOfYear.getDay() +
      1) /
      7,
  );
  const weekKey = `${year}-W${String(weekNum).padStart(2, '0')}`;

  // Check whether the user actually has recorded data before showing recap/review banners
  const yearPrefix = `${year}-`;
  const monthPrefix = `${monthKey}-`;
  const sevenDaysAgoISO = toISODate(new Date(now.getTime() - 7 * 86_400_000));
  const refValues = Object.values(refs);

  const hasYearData =
    input.milestones.some(m => m.date.startsWith(yearPrefix)) ||
    input.memories.some(m => m.date.startsWith(yearPrefix)) ||
    input.goals.some(g => g.periodKey.startsWith(String(year))) ||
    refValues.some(r => r.periodStart.startsWith(yearPrefix));

  const hasMonthData =
    input.milestones.some(m => m.date.startsWith(monthPrefix)) ||
    input.memories.some(m => m.date.startsWith(monthPrefix)) ||
    input.goals.some(g => g.periodKey.startsWith(monthKey)) ||
    refValues.some(r => r.periodStart.startsWith(monthPrefix));

  const hasWeekData =
    input.milestones.some(m => m.date >= sevenDaysAgoISO && m.date <= todayISO) ||
    input.memories.some(m => m.date >= sevenDaysAgoISO && m.date <= todayISO) ||
    refValues.some(
      r => r.periodStart >= sevenDaysAgoISO && r.periodStart <= todayISO,
    );

  const candidates: SeasonalBannerItem[] = [];

  // 1. Time Capsule Ready (Highest personal priority)
  const readyCapsule = input.timeCapsules.find(
    c => !c.openedAt && c.openDate <= todayISO,
  );
  if (readyCapsule) {
    candidates.push({
      id: `time-capsule-ready-${readyCapsule.id}`,
      type: 'time-capsule-ready',
      priority: 100,
      cooldownDays: 1,
      titleKey: 'banners.time-capsule-ready.title',
      subtitleKey: 'banners.time-capsule-ready.subtitle',
      ctaKey: 'banners.time-capsule-ready.cta',
    });
  }

  // 2. Birthday (today)
  if (input.summary.daysUntilNextBirthday === 0) {
    candidates.push({
      id: `birthday-${year}`,
      type: 'birthday',
      priority: 95,
      cooldownDays: 1,
      titleKey: 'banners.birthday.title',
      subtitleKey: 'banners.birthday.subtitle',
      ctaKey: 'banners.birthday.cta',
      params: { age: input.summary.currentAgeYears },
    });
  } else if (input.summary.daysUntilNextBirthday <= 14) {
    // 3. Pre-birthday (within 14 days)
    candidates.push({
      id: `pre-birthday-${year}`,
      type: 'pre-birthday',
      priority: 82,
      cooldownDays: 5,
      titleKey: 'banners.pre-birthday.title',
      subtitleKey: 'banners.pre-birthday.subtitle',
      ctaKey: 'banners.pre-birthday.cta',
      params: {
        days: input.summary.daysUntilNextBirthday,
        age: input.summary.nextBirthdayAge,
      },
    });
  }

  // 4. On This Day (only when matching past memories/milestones exist)
  const onThisDay = getOnThisDayMatches(input.milestones, input.memories, now);
  if (onThisDay.totalCount > 0) {
    candidates.push({
      id: `on-this-day-${todayISO}`,
      type: 'on-this-day',
      priority: 85,
      cooldownDays: 1,
      titleKey: 'banners.on-this-day.title',
      subtitleKey: 'banners.on-this-day.subtitle',
      ctaKey: 'banners.on-this-day.cta',
      params: { count: onThisDay.totalCount },
    });
  }

  // 5. Goal approaching deadline (within 7 days)
  const dueGoal = input.goals.find(g => {
    if (g.completed || !g.deadline) {
      return false;
    }
    const daysLeft = diffDays(now, parseISODate(g.deadline));
    return daysLeft >= 0 && daysLeft <= 7;
  });
  if (dueGoal) {
    candidates.push({
      id: `goal-due-${dueGoal.id}`,
      type: 'goal-due',
      priority: 80,
      cooldownDays: 3,
      titleKey: 'banners.goal-due.title',
      subtitleKey: 'banners.goal-due.subtitle',
      ctaKey: 'banners.goal-due.cta',
      params: { title: dueGoal.title },
    });
  }

  // 6. Year Start (Jan 1 - Jan 15)
  if (month === 1 && day <= 15) {
    candidates.push({
      id: `year-start-${year}`,
      type: 'year-start',
      priority: 76,
      startDate: `${year}-01-01`,
      endDate: `${year}-01-15`,
      cooldownDays: 7,
      titleKey: 'banners.year-start.title',
      subtitleKey: 'banners.year-start.subtitle',
      ctaKey: 'banners.year-start.cta',
      params: { year },
    });
  }

  // 7. Year End (Dec 10 - Dec 31) — only when user has data in this year & hasn't completed yearly reflection
  if (month === 12 && day >= 10 && hasYearData && !refs[`yearly:${year}`]) {
    candidates.push({
      id: `year-end-${year}`,
      type: 'year-end',
      priority: 78,
      startDate: `${year}-12-10`,
      endDate: `${year}-12-31`,
      cooldownDays: 7,
      titleKey: 'banners.year-end.title',
      subtitleKey: 'banners.year-end.subtitle',
      ctaKey: 'banners.year-end.cta',
      params: { year },
    });
  }

  // 8. Mid-Year (Jun 20 - Jul 10) — only when user has goals or year data to review
  if (
    ((month === 6 && day >= 20) || (month === 7 && day <= 10)) &&
    (input.goals.length > 0 || hasYearData)
  ) {
    candidates.push({
      id: `mid-year-${year}`,
      type: 'mid-year',
      priority: 72,
      cooldownDays: 10,
      titleKey: 'banners.mid-year.title',
      subtitleKey: 'banners.mid-year.subtitle',
      ctaKey: 'banners.mid-year.cta',
      params: { year },
    });
  }

  // 9. Month Start (Day 1 - 4)
  if (day <= 4) {
    candidates.push({
      id: `month-start-${year}-${month}`,
      type: 'month-start',
      priority: 65,
      cooldownDays: 5,
      titleKey: 'banners.month-start.title',
      subtitleKey: 'banners.month-start.subtitle',
      ctaKey: 'banners.month-start.cta',
    });
  }

  // 10. Month End (Last 4 days of month) — only when user has data this month & hasn't completed monthly reflection
  if (day >= daysInMonth - 3 && hasMonthData && !refs[`monthly:${monthKey}`]) {
    candidates.push({
      id: `month-end-${year}-${month}`,
      type: 'month-end',
      priority: 66,
      cooldownDays: 5,
      titleKey: 'banners.month-end.title',
      subtitleKey: 'banners.month-end.subtitle',
      ctaKey: 'banners.month-end.cta',
    });
  }

  // 11. Week Start (Mon - Tue)
  if (weekday === 1 || weekday === 2) {
    candidates.push({
      id: `week-start-${year}-${month}-${Math.ceil(day / 7)}`,
      type: 'week-start',
      priority: 52,
      cooldownDays: 4,
      titleKey: 'banners.week-start.title',
      subtitleKey: 'banners.week-start.subtitle',
      ctaKey: 'banners.week-start.cta',
    });
  }

  // 12. Week End (Sat - Sun) — only when user has data this week & hasn't completed weekly reflection
  if ((weekday === 0 || weekday === 6) && hasWeekData && !refs[`weekly:${weekKey}`]) {
    candidates.push({
      id: `week-end-${year}-${month}-${Math.ceil(day / 7)}`,
      type: 'week-end',
      priority: 54,
      cooldownDays: 4,
      titleKey: 'banners.week-end.title',
      subtitleKey: 'banners.week-end.subtitle',
      ctaKey: 'banners.week-end.cta',
    });
  }

  // Filter out completed & dismissed within cooldown
  const eligible = candidates
    .filter(
      b =>
        !input.completedBanners.includes(b.id) &&
        !isDismissedWithinCooldown(
          b.id,
          b.cooldownDays,
          input.dismissedBanners,
          now,
        ),
    )
    .sort((a, b) => b.priority - a.priority);

  return {
    primary: eligible[0] ?? null,
    secondary: eligible[1] ?? null,
  };
}
