import {
  AppLanguage,
  GridGranularity,
  LifeChapter,
  MemoryEntry,
  Milestone,
  NotificationSettings,
  Reflection,
  ReflectionType,
  SeasonalThemeConfig,
  ThemePreference,
  UserProfile,
  WeeklyJournalEntry,
} from './domain';

export interface CreateMilestoneInput {
  title: string;
  date: string;
  endDate?: string;
  category: Milestone['category'];
  color: string;
  icon: Milestone['icon'];
  notes: string;
  status: Milestone['status'];
  attachments: Milestone['attachments'];
}

export interface UpdateMilestoneInput extends CreateMilestoneInput {
  id: string;
}

export interface SaveWeeklyJournalInput {
  id?: string;
  weekStartDate: string;
  weekEndDate: string;
  weekNumberInLife: number;
  highlight: string;
  lessonLearned: string;
  freeNotes: string;
  nextWeekIntention: string;
  attachments: WeeklyJournalEntry['attachments'];
}

export interface CreateMemoryInput {
  title: string;
  date: string;
  body: string;
  category: MemoryEntry['category'];
  attachments: MemoryEntry['attachments'];
}

export interface CreateChapterInput {
  name: string;
  category: LifeChapter['category'];
  color: string;
  startDate: string;
  endDate?: string;
  description: string;
}

export interface AppSettingsState {
  themePreference: ThemePreference;
  language: AppLanguage;
  defaultGranularity: GridGranularity;
  notifications: NotificationSettings;
}

export interface LifeGridDataServiceContract {
  getProfile(): Promise<UserProfile>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
  listMilestones(): Promise<Milestone[]>;
  createMilestone(input: CreateMilestoneInput): Promise<Milestone>;
  updateMilestone(input: UpdateMilestoneInput): Promise<Milestone>;
  deleteMilestone(id: string): Promise<void>;
  listMemories(): Promise<MemoryEntry[]>;
  createMemory(input: CreateMemoryInput): Promise<MemoryEntry>;
  listChapters(): Promise<LifeChapter[]>;
  createChapter(input: CreateChapterInput): Promise<LifeChapter>;
  listWeeklyJournals(): Promise<WeeklyJournalEntry[]>;
  saveWeeklyJournal(input: SaveWeeklyJournalInput): Promise<WeeklyJournalEntry>;
  resetAllData(): Promise<void>;
}

export interface SaveReflectionInput {
  type: ReflectionType;
  periodKey: string;
  periodStart: string;
  periodEnd: string;
  mood: Reflection['mood'];
  tags: Reflection['tags'];
  note: string;
  answers: Reflection['answers'];
  attachments: Reflection['attachments'];
}

export interface ReflectionRepositoryContract {
  getByPeriod(
    type: ReflectionType,
    periodKey: string,
  ): Promise<Reflection | null>;
  listByType(type: ReflectionType): Promise<Reflection[]>;
  upsert(input: SaveReflectionInput): Promise<Reflection>;
  remove(type: ReflectionType, periodKey: string): Promise<void>;
}

export interface NotificationPayload {
  notificationId: string; // Stable deterministic ID e.g. 'reflection-daily'
  reflectionType: ReflectionType;
  periodKey: string;
}

export interface NotificationEngineContract {
  requestPermission(): Promise<'granted' | 'denied' | 'blocked'>;
  syncSchedules(settings: NotificationSettings): Promise<void>;
  cancelForPeriod(type: ReflectionType, periodKey: string): Promise<void>;
  cancelAll(): Promise<void>;
}

/**
 * Future remote seasonal config provider (data & asset references only;
 * never downloads or executes remote code).
 */
export interface RemoteSeasonalConfigProvider {
  fetchConfigs(region: string, locale: string): Promise<SeasonalThemeConfig[]>;
  getLastSyncedAt(): Promise<string | null>;
}
