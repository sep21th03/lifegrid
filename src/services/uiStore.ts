import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../locales/i18n';
import {
  AppLanguage,
  BucketListItem,
  DayPixelEntry,
  GoalCategoryId,
  GoalPeriod,
  GoalTrackingType,
  GridGranularity,
  GridViewScope,
  LifeCategoryId,
  LifeChapter,
  MediaAttachment,
  MemoryEntry,
  Milestone,
  NotificationSettings,
  PixelMoodId,
  PlannedEvent,
  PlannedTaskItem,
  PlannerGoal,
  Reflection,
  ReflectionType,
  SeasonalPreferences,
  ThemePreference,
  TimeCapsule,
  UserProfile,
  WeeklyJournalEntry,
} from '../types/domain';
import {
  AppSettingsState,
  CreateChapterInput,
  CreateMemoryInput,
  CreateMilestoneInput,
  SaveReflectionInput,
  SaveWeeklyJournalInput,
  UpdateMilestoneInput,
} from '../types/contracts';
import { initialMockProfile } from '../mocks/mockProfile';
import { buildDemoDataBundle } from '../mocks/demoDataSeed';
import { categoryColors } from '../theme/tokens';
import { toISODate } from '../utils/dateUtils';

export interface SavePlannedEventInput {
  id?: string;
  title: string;
  date: string;
  holidayTag?: PlannedEvent['holidayTag'];
  notes: string;
  checklist: PlannedTaskItem[];
}

export interface SaveGoalInput {
  id?: string;
  title: string;
  period: GoalPeriod;
  periodKey: string;
  category: GoalCategoryId;
  trackingType: GoalTrackingType;
  targetValue: number;
  currentValue: number;
  unit?: string;
  deadline?: string;
  notes: string;
}

export interface CreateTimeCapsuleInput {
  title: string;
  body: string;
  openDate: string;
  attachments: MediaAttachment[];
}

export interface SaveBucketItemInput {
  id?: string;
  title: string;
  category: GoalCategoryId;
  deadline?: string;
  notes: string;
  attachments: MediaAttachment[];
}

interface UIStoreState {
  hasHydrated: boolean;
  profile: UserProfile;
  milestones: Milestone[];
  memories: MemoryEntry[];
  chapters: LifeChapter[];
  journals: WeeklyJournalEntry[];
  plannedEvents: PlannedEvent[];
  goals: PlannerGoal[];
  timeCapsules: TimeCapsule[];
  dayPixels: Record<string, DayPixelEntry>;
  reflections: Record<string, Reflection>; // key: `${type}:${periodKey}`
  bucketList: BucketListItem[];
  dismissedBanners: Record<string, string>; // bannerId -> dismissedAt ISO
  completedBanners: string[];
  dailyCheckInHiddenDate: string | null; // ISO YYYY-MM-DD — hides mood card only for that day!
  seasonal: SeasonalPreferences;
  settings: AppSettingsState;

  // Dashboard grid UI controls
  gridGranularity: GridGranularity;
  gridViewScope: GridViewScope;
  selectedChapterId: string | null;
  showAgeAxis: boolean;
  showChapterTint: boolean;
  heroMetricMode: 'weeks' | 'days';

  isMutating: boolean;
  lastError: string | null;

  // Actions
  setHasHydrated: (value: boolean) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setLanguage: (language: AppLanguage) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  updateSeasonal: (patch: Partial<SeasonalPreferences>) => void;
  setGridGranularity: (granularity: GridGranularity) => void;
  setGridViewScope: (scope: GridViewScope, chapterId?: string | null) => void;
  setShowAgeAxis: (value: boolean) => void;
  setShowChapterTint: (value: boolean) => void;
  toggleHeroMetricMode: () => void;

  // Banner & card visibility actions
  dismissBanner: (bannerId: string) => void;
  completeBanner: (bannerId: string) => void;
  hideDailyCheckInForDate: (dateISO: string) => void;

  // Core data actions
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  createMilestone: (input: CreateMilestoneInput) => Promise<Milestone>;
  updateMilestone: (input: UpdateMilestoneInput) => Promise<Milestone>;
  deleteMilestone: (id: string) => Promise<void>;
  createMemory: (input: CreateMemoryInput) => Promise<MemoryEntry>;
  createChapter: (input: CreateChapterInput) => Promise<LifeChapter>;
  saveWeeklyJournal: (
    input: SaveWeeklyJournalInput,
  ) => Promise<WeeklyJournalEntry>;
  savePlannedEvent: (input: SavePlannedEventInput) => PlannedEvent;
  togglePlannedTask: (eventId: string, taskId: string) => void;
  deletePlannedEvent: (id: string) => void;

  // Year Planner actions
  saveGoal: (input: SaveGoalInput) => PlannerGoal;
  logGoalProgress: (goalId: string, delta: number, note?: string) => void;
  toggleGoalComplete: (goalId: string) => void;
  deleteGoal: (goalId: string) => void;

  // Time Capsule actions
  createTimeCapsule: (input: CreateTimeCapsuleInput) => TimeCapsule;
  openTimeCapsule: (id: string) => void;
  deleteTimeCapsule: (id: string) => void;

  // Year in Pixels actions
  saveDayPixel: (date: string, mood: PixelMoodId, note: string) => void;
  deleteDayPixel: (date: string) => void;

  // Reflections actions (daily, weekly, monthly, yearly — unique per type+periodKey)
  saveReflection: (input: SaveReflectionInput) => Reflection;
  deleteReflection: (type: ReflectionType, periodKey: string) => void;

  // Bucket List actions
  saveBucketItem: (input: SaveBucketItemInput) => BucketListItem;
  toggleBucketItem: (id: string) => void;
  convertBucketToMilestone: (id: string) => Promise<Milestone | null>;
  deleteBucketItem: (id: string) => void;

  seedDemoData: () => void;
  resetAllData: () => Promise<void>;
  clearError: () => void;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  masterEnabled: false,
  daily: { enabled: true, hour: 21, minute: 0 },
  weekly: { enabled: true, hour: 21, minute: 0, dayOfWeek: 0 },
  monthly: {
    enabled: true,
    hour: 21,
    minute: 0,
    rule: 'last-day',
    fixedDay: 28,
  },
  yearly: { enabled: true, hour: 20, minute: 0, month: 12, day: 31 },
  weeklyJournalReminder: false,
  weeklyReminderDay: 0,
  birthdayCountdownReminder: false,
  milestoneReminder: false,
};

export function normalizeNotificationSettings(
  raw?: Partial<NotificationSettings> | null,
): NotificationSettings {
  return {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    ...(raw ?? {}),
    daily: {
      ...DEFAULT_NOTIFICATION_SETTINGS.daily,
      ...(raw?.daily ?? {}),
    },
    weekly: {
      ...DEFAULT_NOTIFICATION_SETTINGS.weekly,
      ...(raw?.weekly ?? {}),
    },
    monthly: {
      ...DEFAULT_NOTIFICATION_SETTINGS.monthly,
      ...(raw?.monthly ?? {}),
    },
    yearly: {
      ...DEFAULT_NOTIFICATION_SETTINGS.yearly,
      ...(raw?.yearly ?? {}),
    },
  };
}

export const DEFAULT_SEASONAL_PREFERENCES: SeasonalPreferences = {
  enabled: true,
  autoApply: true,
  manualThemeId: null,
  animationsEnabled: true,
  seasonalBannerEnabled: true,
  scene3dEnabled: true,
  snowEnabled: true,
  sceneQuality: 0,
  sceneQualityAuto: true,
  transparentScrollBg: false,
  region: 'VN',
  anniversaryDate: undefined,
  debugMode: false,
};

export function normalizeSeasonalPreferences(
  raw?: Partial<SeasonalPreferences> | null,
): SeasonalPreferences {
  return {
    ...DEFAULT_SEASONAL_PREFERENCES,
    ...(raw ?? {}),
  };
}

const nextId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

function mapGoalCategoryToLifeCategory(cat: GoalCategoryId): LifeCategoryId {
  switch (cat) {
    case 'career':
      return 'career';
    case 'family':
      return 'family';
    case 'experience':
      return 'travel';
    case 'learning':
      return 'university';
    case 'health':
    case 'finance':
    case 'growth':
    default:
      return 'achievement';
  }
}

export const useUIStore = create<UIStoreState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      profile: { ...initialMockProfile },
      milestones: [],
      memories: [],
      chapters: [],
      journals: [],
      plannedEvents: [],
      goals: [],
      timeCapsules: [],
      dayPixels: {},
      reflections: {},
      bucketList: [],
      dismissedBanners: {},
      completedBanners: [],
      dailyCheckInHiddenDate: null,
      seasonal: { ...DEFAULT_SEASONAL_PREFERENCES },
      settings: {
        themePreference: 'light',
        language: 'vi',
        defaultGranularity: 'weeks',
        notifications: { ...DEFAULT_NOTIFICATION_SETTINGS },
      },

      gridGranularity: 'weeks',
      gridViewScope: 'full',
      selectedChapterId: null,
      showAgeAxis: true,
      showChapterTint: true,
      heroMetricMode: 'weeks',

      isMutating: false,
      lastError: null,

      setHasHydrated: hasHydrated => set({ hasHydrated }),

      setThemePreference: themePreference =>
        set(state => ({
          settings: { ...state.settings, themePreference },
        })),

      setLanguage: language =>
        set(state => ({
          settings: { ...state.settings, language },
        })),

      updateNotifications: patch =>
        set(state => ({
          settings: {
            ...state.settings,
            notifications: normalizeNotificationSettings({
              ...state.settings.notifications,
              ...patch,
            }),
          },
        })),

      updateSeasonal: patch =>
        set(state => ({
          seasonal: normalizeSeasonalPreferences({
            ...state.seasonal,
            ...patch,
          }),
        })),

      setGridGranularity: gridGranularity => set({ gridGranularity }),

      setGridViewScope: (gridViewScope, chapterId = null) =>
        set({
          gridViewScope,
          selectedChapterId: gridViewScope === 'chapter' ? chapterId : null,
        }),

      setShowAgeAxis: showAgeAxis => set({ showAgeAxis }),
      setShowChapterTint: showChapterTint => set({ showChapterTint }),

      toggleHeroMetricMode: () =>
        set(state => ({
          heroMetricMode: state.heroMetricMode === 'weeks' ? 'days' : 'weeks',
        })),

      dismissBanner: bannerId =>
        set(state => ({
          dismissedBanners: {
            ...state.dismissedBanners,
            [bannerId]: new Date().toISOString(),
          },
        })),

      completeBanner: bannerId =>
        set(state => ({
          completedBanners: state.completedBanners.includes(bannerId)
            ? state.completedBanners
            : [...state.completedBanners, bannerId],
        })),

      hideDailyCheckInForDate: dateISO =>
        set({ dailyCheckInHiddenDate: dateISO }),

      updateProfile: async patch => {
        set(state => ({
          profile: { ...state.profile, ...patch },
          lastError: null,
        }));
      },

      createMilestone: async input => {
        const now = new Date().toISOString();
        const created: Milestone = {
          ...input,
          id: nextId('ms'),
          createdAt: now,
          updatedAt: now,
        };
        set(state => ({
          milestones: [created, ...state.milestones].sort((a, b) =>
            b.date.localeCompare(a.date),
          ),
        }));
        return created;
      },

      updateMilestone: async input => {
        const now = new Date().toISOString();
        const existing = get().milestones.find(m => m.id === input.id);
        const updated: Milestone = {
          ...(existing ?? {
            id: input.id,
            createdAt: now,
          }),
          ...input,
          updatedAt: now,
        };
        set(state => ({
          milestones: state.milestones
            .map(m => (m.id === input.id ? updated : m))
            .sort((a, b) => b.date.localeCompare(a.date)),
        }));
        return updated;
      },

      deleteMilestone: async id => {
        set(state => ({
          milestones: state.milestones.filter(m => m.id !== id),
        }));
      },

      createMemory: async input => {
        const created: MemoryEntry = {
          ...input,
          id: nextId('mem'),
          createdAt: new Date().toISOString(),
        };
        set(state => ({
          memories: [created, ...state.memories].sort((a, b) =>
            b.date.localeCompare(a.date),
          ),
        }));
        return created;
      },

      createChapter: async input => {
        const created: LifeChapter = {
          ...input,
          id: nextId('ch'),
          isDefault: false,
        };
        set(state => ({
          chapters: [...state.chapters, created].sort((a, b) =>
            a.startDate.localeCompare(b.startDate),
          ),
        }));
        return created;
      },

      saveWeeklyJournal: async input => {
        const now = new Date().toISOString();
        const current = get().journals;
        const idx = current.findIndex(
          j =>
            (input.id && j.id === input.id) ||
            j.weekStartDate === input.weekStartDate,
        );
        if (idx >= 0) {
          const updated: WeeklyJournalEntry = {
            ...current[idx]!,
            ...input,
            id: current[idx]!.id,
            updatedAt: now,
          };
          set({
            journals: current
              .map((j, i) => (i === idx ? updated : j))
              .sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate)),
          });
          return updated;
        }
        const created: WeeklyJournalEntry = {
          ...input,
          id: nextId('wj'),
          updatedAt: now,
        };
        set({
          journals: [created, ...current].sort((a, b) =>
            b.weekStartDate.localeCompare(a.weekStartDate)),
        });
        return created;
      },

      savePlannedEvent: input => {
        const now = new Date().toISOString();
        const current = get().plannedEvents;
        if (input.id) {
          const existing = current.find(e => e.id === input.id);
          const updated: PlannedEvent = {
            id: input.id,
            title: input.title,
            date: input.date,
            holidayTag: input.holidayTag,
            notes: input.notes,
            checklist: input.checklist,
            createdAt: existing?.createdAt ?? now,
          };
          set({
            plannedEvents: current
              .map(e => (e.id === input.id ? updated : e))
              .sort((a, b) => a.date.localeCompare(b.date)),
          });
          return updated;
        }
        const created: PlannedEvent = {
          id: nextId('plan'),
          title: input.title,
          date: input.date,
          holidayTag: input.holidayTag,
          notes: input.notes,
          checklist: input.checklist,
          createdAt: now,
        };
        set({
          plannedEvents: [...current, created].sort((a, b) =>
            a.date.localeCompare(b.date),
          ),
        });
        return created;
      },

      togglePlannedTask: (eventId, taskId) => {
        set(state => ({
          plannedEvents: state.plannedEvents.map(ev => {
            if (ev.id !== eventId) {
              return ev;
            }
            return {
              ...ev,
              checklist: ev.checklist.map(task =>
                task.id === taskId ? { ...task, done: !task.done } : task,
              ),
            };
          }),
        }));
      },

      deletePlannedEvent: id => {
        set(state => ({
          plannedEvents: state.plannedEvents.filter(e => e.id !== id),
        }));
      },

      // --- Year Planner ---
      saveGoal: input => {
        const now = new Date().toISOString();
        const current = get().goals;
        if (input.id) {
          const existing = current.find(g => g.id === input.id);
          const completed =
            input.trackingType === 'one-time'
              ? existing?.completed ?? false
              : input.currentValue >= input.targetValue;
          const updated: PlannerGoal = {
            ...(existing ?? {
              id: input.id,
              history: [],
              createdAt: now,
            }),
            ...input,
            completed,
            completedAt: completed
              ? existing?.completedAt ?? toISODate(new Date())
              : undefined,
          };
          set({ goals: current.map(g => (g.id === input.id ? updated : g)) });
          return updated;
        }
        const completed =
          input.trackingType !== 'one-time' &&
          input.currentValue >= input.targetValue;
        const created: PlannerGoal = {
          ...input,
          id: nextId('goal'),
          completed,
          completedAt: completed ? toISODate(new Date()) : undefined,
          history:
            input.currentValue > 0
              ? [
                  {
                    id: nextId('glog'),
                    date: toISODate(new Date()),
                    value: input.currentValue,
                  },
                ]
              : [],
          createdAt: now,
        };
        set({ goals: [created, ...current] });
        return created;
      },

      logGoalProgress: (goalId, delta, note) => {
        const today = toISODate(new Date());
        set(state => ({
          goals: state.goals.map(g => {
            if (g.id !== goalId) {
              return g;
            }
            const nextVal = Math.max(0, g.currentValue + delta);
            const completed = nextVal >= g.targetValue;
            return {
              ...g,
              currentValue: nextVal,
              completed,
              completedAt: completed ? g.completedAt ?? today : undefined,
              history: [
                { id: nextId('glog'), date: today, value: nextVal, note },
                ...g.history,
              ],
            };
          }),
        }));
      },

      toggleGoalComplete: goalId => {
        const today = toISODate(new Date());
        set(state => ({
          goals: state.goals.map(g => {
            if (g.id !== goalId) {
              return g;
            }
            const nextCompleted = !g.completed;
            const nextVal = nextCompleted ? g.targetValue : 0;
            return {
              ...g,
              completed: nextCompleted,
              currentValue: nextVal,
              completedAt: nextCompleted ? today : undefined,
              history: [
                { id: nextId('glog'), date: today, value: nextVal },
                ...g.history,
              ],
            };
          }),
        }));
      },

      deleteGoal: goalId => {
        set(state => ({
          goals: state.goals.filter(g => g.id !== goalId),
        }));
      },

      // --- Time Capsule ---
      createTimeCapsule: input => {
        const created: TimeCapsule = {
          id: nextId('cap'),
          title: input.title,
          body: input.body,
          openDate: input.openDate,
          attachments: input.attachments,
          createdAt: toISODate(new Date()),
        };
        set(state => ({
          timeCapsules: [created, ...state.timeCapsules].sort((a, b) =>
            a.openDate.localeCompare(b.openDate),
          ),
        }));
        return created;
      },

      openTimeCapsule: id => {
        const today = toISODate(new Date());
        set(state => ({
          timeCapsules: state.timeCapsules.map(c =>
            c.id === id ? { ...c, openedAt: c.openedAt ?? today } : c,
          ),
        }));
      },

      deleteTimeCapsule: id => {
        set(state => ({
          timeCapsules: state.timeCapsules.filter(c => c.id !== id),
        }));
      },

      // --- Year in Pixels ---
      saveDayPixel: (date, mood, note) => {
        const now = new Date().toISOString();
        const entry: DayPixelEntry = {
          date,
          mood,
          note,
          updatedAt: now,
        };
        set(state => {
          const dailyKey = `daily:${date}`;
          const existingDaily = state.reflections[dailyKey];
          const syncedDaily: Reflection = {
            id: existingDaily?.id ?? nextId('ref'),
            type: 'daily',
            periodKey: date,
            periodStart: date,
            periodEnd: date,
            mood,
            tags: existingDaily?.tags ?? [],
            note,
            answers: existingDaily?.answers ?? {},
            attachments: existingDaily?.attachments ?? [],
            createdAt: existingDaily?.createdAt ?? now,
            updatedAt: now,
          };
          return {
            dayPixels: {
              ...state.dayPixels,
              [date]: entry,
            },
            reflections: {
              ...state.reflections,
              [dailyKey]: syncedDaily,
            },
          };
        });
      },

      deleteDayPixel: date => {
        set(state => {
          const copy = { ...state.dayPixels };
          delete copy[date];
          const refCopy = { ...state.reflections };
          delete refCopy[`daily:${date}`];
          return { dayPixels: copy, reflections: refCopy };
        });
      },

      // --- Reflections (Daily / Weekly / Monthly / Yearly) ---
      saveReflection: input => {
        const now = new Date().toISOString();
        const compoundKey = `${input.type}:${input.periodKey}`;
        const existing = get().reflections[compoundKey];
        const saved: Reflection = {
          id: existing?.id ?? nextId('ref'),
          type: input.type,
          periodKey: input.periodKey,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
          mood: input.mood,
          tags: input.tags,
          note: input.note,
          answers: input.answers,
          attachments: input.attachments,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };

        set(state => {
          const nextState: Partial<UIStoreState> = {
            reflections: {
              ...state.reflections,
              [compoundKey]: saved,
            },
          };
          // Only daily reflections sync with Year in Pixels; weekly/monthly/yearly remain independent!
          if (input.type === 'daily') {
            nextState.dayPixels = {
              ...state.dayPixels,
              [input.periodKey]: {
                date: input.periodKey,
                mood: input.mood,
                note: input.note,
                updatedAt: now,
              },
            };
          }
          return nextState;
        });

        return saved;
      },

      deleteReflection: (type, periodKey) => {
        const compoundKey = `${type}:${periodKey}`;
        set(state => {
          const refCopy = { ...state.reflections };
          delete refCopy[compoundKey];
          if (type === 'daily') {
            const pxCopy = { ...state.dayPixels };
            delete pxCopy[periodKey];
            return { reflections: refCopy, dayPixels: pxCopy };
          }
          return { reflections: refCopy };
        });
      },

      // --- Bucket List ---
      saveBucketItem: input => {
        const now = new Date().toISOString();
        const current = get().bucketList;
        if (input.id) {
          const existing = current.find(b => b.id === input.id);
          const updated: BucketListItem = {
            ...(existing ?? {
              id: input.id,
              completed: false,
              createdAt: now,
            }),
            ...input,
          };
          set({
            bucketList: current.map(b => (b.id === input.id ? updated : b)),
          });
          return updated;
        }
        const created: BucketListItem = {
          ...input,
          id: nextId('bkt'),
          completed: false,
          createdAt: now,
        };
        set({ bucketList: [created, ...current] });
        return created;
      },

      toggleBucketItem: id => {
        const today = toISODate(new Date());
        set(state => ({
          bucketList: state.bucketList.map(item =>
            item.id === id
              ? {
                  ...item,
                  completed: !item.completed,
                  completedAt: !item.completed ? today : undefined,
                }
              : item,
          ),
        }));
      },

      convertBucketToMilestone: async id => {
        const item = get().bucketList.find(b => b.id === id);
        if (!item) {
          return null;
        }
        const lifeCat = mapGoalCategoryToLifeCategory(item.category);
        const created = await get().createMilestone({
          title: item.title,
          date: item.completedAt ?? toISODate(new Date()),
          category: lifeCat,
          color: categoryColors[lifeCat],
          icon: 'award',
          notes: item.notes,
          status: 'completed',
          attachments: item.attachments,
        });
        set(state => ({
          bucketList: state.bucketList.map(b =>
            b.id === id
              ? {
                  ...b,
                  completed: true,
                  completedAt: b.completedAt ?? toISODate(new Date()),
                  convertedMilestoneId: created.id,
                }
              : b,
          ),
        }));
        return created;
      },

      deleteBucketItem: id => {
        set(state => ({
          bucketList: state.bucketList.filter(b => b.id !== id),
        }));
      },

      seedDemoData: () => {
        const lang = get().settings.language;
        const bundle = buildDemoDataBundle(lang);
        set({
          profile: bundle.profile,
          chapters: bundle.chapters,
          milestones: bundle.milestones,
          memories: bundle.memories,
          goals: bundle.goals,
          dayPixels: bundle.dayPixels,
          reflections: bundle.reflections,
          timeCapsules: bundle.timeCapsules,
          bucketList: bundle.bucketList,
          journals: bundle.journals,
          dismissedBanners: {},
          completedBanners: [],
          dailyCheckInHiddenDate: null,
          gridViewScope: 'full',
          selectedChapterId: null,
        });
      },

      resetAllData: async () => {
        set({
          profile: {
            ...initialMockProfile,
            onboardingCompleted: true,
          },
          milestones: [],
          memories: [],
          chapters: [],
          journals: [],
          plannedEvents: [],
          goals: [],
          timeCapsules: [],
          dayPixels: {},
          reflections: {},
          bucketList: [],
          dismissedBanners: {},
          completedBanners: [],
          dailyCheckInHiddenDate: null,
          gridViewScope: 'full',
          selectedChapterId: null,
        });
      },

      clearError: () => set({ lastError: null }),
    }),
    {
      name: 'life-grid-storage-v2',
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<UIStoreState>;
        return {
          ...currentState,
          ...persisted,
          reflections: persisted.reflections ?? currentState.reflections,
          seasonal: normalizeSeasonalPreferences(persisted.seasonal),
          settings: {
            ...currentState.settings,
            ...(persisted.settings ?? {}),
            notifications: normalizeNotificationSettings(
              persisted.settings?.notifications,
            ),
          },
        };
      },
      partialize: state => ({
        profile: state.profile,
        milestones: state.milestones,
        memories: state.memories,
        chapters: state.chapters,
        journals: state.journals,
        plannedEvents: state.plannedEvents,
        goals: state.goals,
        timeCapsules: state.timeCapsules,
        dayPixels: state.dayPixels,
        reflections: state.reflections,
        bucketList: state.bucketList,
        dismissedBanners: state.dismissedBanners,
        completedBanners: state.completedBanners,
        dailyCheckInHiddenDate: state.dailyCheckInHiddenDate,
        seasonal: state.seasonal,
        settings: state.settings,
        gridGranularity: state.gridGranularity,
        showAgeAxis: state.showAgeAxis,
        showChapterTint: state.showChapterTint,
        heroMetricMode: state.heroMetricMode,
      }),
      onRehydrateStorage: () => state => {
        if (state) {
          i18n.changeLanguage(state.settings.language);
          state.setHasHydrated(true);
        } else {
          useUIStore.getState().setHasHydrated(true);
        }
      },
    },
  ),
);
