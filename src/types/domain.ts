export type GridGranularity = 'days' | 'weeks' | 'months' | 'years';

export type GridViewScope = 'full' | 'chapter';

export type ThemePreference = 'system' | 'light' | 'dark';

export type AppLanguage = 'en' | 'vi';

export type LifeCategoryId =
  | 'childhood'
  | 'school'
  | 'university'
  | 'career'
  | 'family'
  | 'travel'
  | 'achievement'
  | 'custom';

export type MilestoneIconName =
  | 'flag'
  | 'award'
  | 'briefcase'
  | 'graduation-cap'
  | 'heart'
  | 'compass'
  | 'home'
  | 'sparkles'
  | 'book-open'
  | 'mountain';

export type MilestoneStatus = 'completed' | 'upcoming';

export interface UserProfile {
  id: string;
  displayName: string;
  birthDate: string; // ISO YYYY-MM-DD
  targetAgeYears: number; // Hypothetical visualization horizon (e.g. 80, 90, 100)
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface MediaAttachment {
  id: string;
  uri: string;
  caption?: string;
  aspectRatio?: number;
  placeholderTone: string;
}

export interface Milestone {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  endDate?: string; // Optional range end ISO YYYY-MM-DD
  category: LifeCategoryId;
  color: string;
  icon: MilestoneIconName;
  notes: string;
  status: MilestoneStatus;
  attachments: MediaAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface MemoryEntry {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  body: string;
  category: LifeCategoryId;
  attachments: MediaAttachment[];
  createdAt: string;
}

export interface LifeChapter {
  id: string;
  name: string;
  category: LifeCategoryId;
  color: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate?: string; // Undefined means ongoing
  description: string;
  isDefault: boolean;
}

export interface WeeklyJournalEntry {
  id: string;
  weekStartDate: string; // ISO YYYY-MM-DD (Monday)
  weekEndDate: string; // ISO YYYY-MM-DD (Sunday)
  weekNumberInLife: number;
  highlight: string;
  lessonLearned: string;
  freeNotes: string;
  nextWeekIntention: string;
  attachments: MediaAttachment[];
  updatedAt: string;
}

export interface GridCellSelection {
  granularity: GridGranularity;
  index: number;
  startDate: string;
  endDate: string;
  ageYears: number;
  ageMonths: number;
  state: 'lived' | 'current' | 'future';
}

export interface LifeProgressSummary {
  currentAgeYears: number;
  currentAgeMonthsRemainder: number;
  currentAgeDecimal: number;
  daysLived: number;
  weeksLived: number;
  monthsLived: number;
  totalTargetWeeks: number;
  totalTargetDays: number;
  totalTargetMonths: number;
  targetAgeYears: number;
  lifeProgressRatio: number; // 0..1
  yearProgressRatio: number; // 0..1
  monthProgressRatio: number; // 0..1
  birthdaysCelebrated: number;
  daysUntilNextBirthday: number;
  nextBirthdayDate: string;
  nextBirthdayAge: number;
}

export type ShareTemplateId =
  | 'life-in-weeks'
  | 'year-in-pixels'
  | 'life-chapters'
  | 'year-progress'
  | 'birthday-summary'
  | 'personal-milestones';

export type ShareAspectRatio = '9:16' | '1:1' | '4:5';

export type ShareCardTone = 'light' | 'paper' | 'sunset' | 'mint' | 'dark';

export type ShareCellShape = 'rounded' | 'circle' | 'square';

export type ShareTextAlign = 'left' | 'center';

export interface ShareStudioConfig {
  template: ShareTemplateId;
  aspectRatio: ShareAspectRatio;
  cardTheme: ShareCardTone;
  accentColor: string;
  cellShape: ShareCellShape;
  textAlign: ShareTextAlign;
  customTitle: string;
  customQuote: string;
  showPersonalInfo: boolean;
  showDate: boolean;
  showPercentage: boolean;
  showBranding: boolean;
}

export type MonthlyReminderRule = 'last-day' | 'fixed-day';

export interface ReminderScheduleConfig {
  enabled: boolean;
  hour: number; // 0..23
  minute: number; // 0..59
}

export interface WeeklyReminderConfig extends ReminderScheduleConfig {
  dayOfWeek: number; // 0 (Sun) .. 6 (Sat)
}

export interface MonthlyReminderConfig extends ReminderScheduleConfig {
  rule: MonthlyReminderRule;
  fixedDay: number; // 1..28 when rule === 'fixed-day'
}

export interface YearlyReminderConfig extends ReminderScheduleConfig {
  month: number; // 1..12
  day: number; // 1..31
}

export interface NotificationSettings {
  masterEnabled: boolean; // Defaults to false until user explicitly opts in
  daily: ReminderScheduleConfig; // Default 21:00
  weekly: WeeklyReminderConfig; // Default Sun 21:00
  monthly: MonthlyReminderConfig; // Default last day of month 21:00
  yearly: YearlyReminderConfig; // Default Dec 31 20:00
  weeklyJournalReminder: boolean;
  weeklyReminderDay: number;
  birthdayCountdownReminder: boolean;
  milestoneReminder: boolean;
}

export interface PlannedTaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface PlannedEvent {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  holidayTag?: 'solar-new-year' | 'lunar-new-year' | 'custom';
  notes: string;
  checklist: PlannedTaskItem[];
  createdAt: string;
}

// --- Dynamic Life Experience Types ---

export type SeasonalBannerType =
  | 'year-start'
  | 'year-end'
  | 'month-start'
  | 'month-end'
  | 'week-start'
  | 'week-end'
  | 'mid-year'
  | 'pre-birthday'
  | 'birthday'
  | 'on-this-day'
  | 'goal-due'
  | 'time-capsule-ready';

export interface SeasonalBannerItem {
  id: string;
  type: SeasonalBannerType;
  priority: number; // Higher wins
  startDate?: string;
  endDate?: string;
  cooldownDays: number;
  titleKey: string;
  subtitleKey: string;
  ctaKey: string;
  params?: Record<string, string | number>;
}

export type WrappedMode = 'weekly' | 'monthly' | 'yearly' | 'birthday';

export type GoalPeriod = 'year' | 'month' | 'week';

export type GoalCategoryId =
  | 'health'
  | 'finance'
  | 'career'
  | 'learning'
  | 'family'
  | 'experience'
  | 'growth';

export type GoalTrackingType = 'one-time' | 'numeric' | 'habit';

export interface GoalProgressLog {
  id: string;
  date: string; // ISO YYYY-MM-DD
  value: number;
  note?: string;
}

export interface PlannerGoal {
  id: string;
  title: string;
  period: GoalPeriod;
  periodKey: string; // e.g. '2026', '2026-12', '2026-W51'
  category: GoalCategoryId;
  trackingType: GoalTrackingType;
  targetValue: number;
  currentValue: number;
  unit?: string;
  deadline?: string; // ISO YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  linkedMilestoneId?: string;
  notes: string;
  history: GoalProgressLog[];
  createdAt: string;
}

export type TimeCapsuleStatus = 'locked' | 'ready' | 'opened';

export interface TimeCapsule {
  id: string;
  title: string;
  body: string;
  attachments: MediaAttachment[];
  createdAt: string; // ISO YYYY-MM-DD
  openDate: string; // ISO YYYY-MM-DD
  openedAt?: string;
}

export type PixelMoodId =
  | 'great'
  | 'happy'
  | 'neutral'
  | 'tired'
  | 'difficult';

export type ReflectionType = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface ReflectionAnswers {
  highlight?: string;
  learned?: string;
  improve?: string;
  nextPlan?: string;
}

export interface Reflection {
  id: string;
  type: ReflectionType;
  periodKey: string; // e.g. '2026-12-16', '2026-W51', '2026-12', '2026'
  periodStart: string; // ISO YYYY-MM-DD
  periodEnd: string; // ISO YYYY-MM-DD
  mood: PixelMoodId;
  tags: GoalCategoryId[];
  note: string;
  answers: ReflectionAnswers;
  attachments: MediaAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface DayPixelEntry {
  date: string; // ISO YYYY-MM-DD (unique key)
  mood: PixelMoodId;
  note: string;
  updatedAt: string;
}

export interface BucketListItem {
  id: string;
  title: string;
  category: GoalCategoryId;
  deadline?: string;
  notes: string;
  attachments: MediaAttachment[];
  completed: boolean;
  completedAt?: string;
  convertedMilestoneId?: string;
  createdAt: string;
}

// --- Seasonal Theme Engine Types ---

export type SeasonalThemeId =
  | 'new-year'
  | 'lunar-new-year'
  | 'valentine'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'halloween'
  | 'christmas'
  | 'mid-autumn'
  | 'birthday'
  | 'anniversary';

export type SeasonalRegionId = 'VN' | 'NORTH' | 'SOUTH' | 'GLOBAL';

export type SeasonalAnimationType =
  | 'none'
  | 'gentle-pulse'
  | 'floating-spark'
  | 'snow-drift'
  | 'petal-drift';

export interface SeasonalThemeModeTokens {
  accent: string;
  accentSoft: string;
  bannerBg: string;
  bannerText: string;
  bannerSubtext: string;
  bannerCtaBg: string;
  bannerCtaText: string;
  decorPrimary: string;
  decorSecondary: string;
}

export interface SeasonalThemeSchedule {
  kind: 'solar-range' | 'lunar-event' | 'season' | 'personal';
  startMonth?: number;
  startDay?: number;
  endMonth?: number;
  endDay?: number;
  leadDays: number; // Days before event to surface suggestion
  lunarKey?: 'tet' | 'mid-autumn';
  seasonKey?: 'spring' | 'summer' | 'autumn' | 'winter';
  personalKey?: 'birthday' | 'anniversary';
}

export interface SeasonalThemeConfig {
  id: SeasonalThemeId;
  priority: number;
  enabled: boolean;
  schedule: SeasonalThemeSchedule;
  regions: SeasonalRegionId[];
  lightTokens: SeasonalThemeModeTokens;
  darkTokens: SeasonalThemeModeTokens;
  animation: SeasonalAnimationType;
  shareTone: ShareCardTone;
  shareTemplate: ShareTemplateId;
  nameKey: string;
  greetingKey: string;
  bannerTitleKey: string;
  bannerSubtitleKey: string;
}

export interface SeasonalPreferences {
  enabled: boolean;
  autoApply: boolean;
  manualThemeId: SeasonalThemeId | 'default' | null;
  animationsEnabled: boolean;
  seasonalBannerEnabled: boolean;
  scene3dEnabled?: boolean;
  snowEnabled?: boolean;
  sceneQuality?: 0 | 1 | 2;
  sceneQualityAuto?: boolean;
  transparentScrollBg?: boolean;
  region: SeasonalRegionId;
  anniversaryDate?: string; // Optional ISO YYYY-MM-DD
  debugMode: boolean; // Shows test notification button & unlocks all 12 themes for testing
}
