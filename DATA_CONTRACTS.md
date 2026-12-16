# DATA_CONTRACTS.md — Life Grid

All strict TypeScript interfaces live in `src/types/domain.ts` and `src/types/contracts.ts`.

## 1. Core Domain Models (`src/types/domain.ts`)
- **`UserProfile`**: `{ id, displayName, birthDate (ISO YYYY-MM-DD), targetAgeYears, onboardingCompleted, createdAt }`
- **`Milestone`**: `{ id, title, date, endDate?, category, color, icon, notes, status ('completed' | 'upcoming'), attachments, createdAt, updatedAt }`
- **`MemoryEntry`**: `{ id, title, date, body, category, attachments, createdAt }`
- **`LifeChapter`**: `{ id, name, category, color, startDate, endDate?, description, isDefault }`
- **`WeeklyJournalEntry`**: `{ id, weekStartDate, weekEndDate, weekNumberInLife, highlight, lessonLearned, freeNotes, nextWeekIntention, attachments, updatedAt }`
- **`GridCellSelection`**: `{ granularity, index, startDate, endDate, ageYears, ageMonths, state ('lived' | 'current' | 'future') }`
- **`LifeProgressSummary`**: Computed metrics consumed by Life Dashboard, Insights, Weekly Journal, and Share Studio.
- **`ShareStudioConfig`**: `{ template, aspectRatio ('9:16' | '1:1' | '4:5'), cardTheme ('light' | 'dark' | 'paper'), accentColor, customTitle, showPersonalInfo }`
- **`NotificationSettings`**: `{ weeklyJournalReminder, weeklyReminderDay, birthdayCountdownReminder, milestoneReminder }`

## 2. Service Contract (`LifeGridDataServiceContract` in `src/types/contracts.ts`)

| Method | Input | Output | Consumer Screens |
|---|---|---|---|
| `getProfile()` | none | `Promise<UserProfile>` | App bootstrap, Settings |
| `updateProfile(patch)` | `Partial<UserProfile>` | `Promise<UserProfile>` | Onboarding, Settings |
| `listMilestones()` | none | `Promise<Milestone[]>` | Dashboard, GridDetail, Journey, Insights, ShareStudio |
| `createMilestone(input)` | `CreateMilestoneInput` | `Promise<Milestone>` | MilestoneEditor |
| `updateMilestone(input)` | `UpdateMilestoneInput` | `Promise<Milestone>` | MilestoneEditor |
| `deleteMilestone(id)` | `string` | `Promise<void>` | MilestoneEditor |
| `listMemories()` | none | `Promise<MemoryEntry[]>` | Dashboard, GridDetail, Journey, Insights |
| `createMemory(input)` | `CreateMemoryInput` | `Promise<MemoryEntry>` | GridDetail |
| `listChapters()` | none | `Promise<LifeChapter[]>` | Dashboard, Journey, ShareStudio |
| `createChapter(input)` | `CreateChapterInput` | `Promise<LifeChapter>` | Journey |
| `listWeeklyJournals()` | none | `Promise<WeeklyJournalEntry[]>` | WeeklyJournal, Insights |
| `saveWeeklyJournal(input)` | `SaveWeeklyJournalInput` | `Promise<WeeklyJournalEntry>` | WeeklyJournal |
| `resetAllData()` | none | `Promise<void>` | Settings |

## 3. Additional Native / Logic Callbacks Needed
The Logic Agent should expose and connect:
1. **Image Picker Service**: `pickImage(): Promise<MediaAttachment | null>` for `MilestoneEditorScreen`, `GridDetailScreen`, and `WeeklyJournalScreen`.
2. **Share Card Renderer / Export**: `exportShareCard(viewRef, config): Promise<{ fileUri: string }>` for `ShareStudioScreen` (e.g., `react-native-view-shot` or Skia offscreen image snapshot + native Share sheet / MediaStore save).
3. **Local Notification Scheduler**: Sync `NotificationSettings` toggles in `SettingsScreen` with Android/iOS scheduled notifications (e.g., Notifee).
4. **Backup / Export / Legal Links**: Implement JSON export, encrypted/local backup & restore, and verified URLs for Privacy Policy, Terms of Use, and Support in `SettingsScreen`.

## 4. Dynamic Life Experience Contracts (v2 Expansion)
All new domain types live in `src/types/domain.ts`:
- **Smart Seasonal Banner**: `SeasonalBannerType` (12 event types), `SeasonalBannerItem` (`id`, `type`, `priority`, `startDate?`, `endDate?`, `cooldownDays`, `titleKey`, `subtitleKey`, `ctaKey`, `params?`), `evaluateSeasonalBanners(BannerEvaluationInput): EvaluatedBanners` in `src/features/banners/bannerEngine.ts`.
- **Life Wrapped**: `WrappedMode` (`'weekly' | 'monthly' | 'yearly' | 'birthday'`), consumes real user `memories`, `milestones`, `journals`, `goals`, `dayPixels` — falls back to manual guided reflection when data is empty.
- **Year Planner**: `PlannerGoal` (`period: 'year' | 'month' | 'week'`, `category: GoalCategoryId` [7 categories], `trackingType: 'one-time' | 'numeric' | 'habit'`, `targetValue`, `currentValue`, `deadline?`, `history: GoalProgressLog[]`).
- **Time Capsule**: `TimeCapsule` (`id`, `title`, `body`, `attachments`, `createdAt`, `openDate`, `openedAt?`) — MUST be included in local Backup & Restore and unlock notification scheduling.
- **On This Day**: `getOnThisDayMatches(milestones, memories, now)` — returns past-year entries matching current `MM-DD`.
- **Year in Pixels**: `DayPixelEntry` (`date` ISO key, `mood: PixelMoodId`, `note`, `updatedAt`) stored in `Record<string, DayPixelEntry>`.
- **Bucket List**: `BucketListItem` (`id`, `title`, `category`, `deadline?`, `notes`, `attachments`, `completed`, `completedAt?`, `convertedMilestoneId?`), with 1-tap `convertBucketToMilestone(id)` linking directly into Life Grid & Timeline.
- **Holiday Planner**: `PlannedEvent` (`id`, `title`, `date`, `holidayTag`, `notes`, `checklist: PlannedTaskItem[]`).

## 5. Life Reflection & Smart Reminders Contracts (v3)
- **Unified `Reflection` Entity** (`src/types/domain.ts`):
  - Fields: `id`, `type ('daily' | 'weekly' | 'monthly' | 'yearly')`, `periodKey`, `periodStart`, `periodEnd`, `mood ('great' | 'happy' | 'neutral' | 'tired' | 'difficult')`, `tags`, `note`, `answers`, `attachments`, `createdAt`, `updatedAt`.
  - Uniqueness constraint: at most **1 record per `(type, periodKey)`**.
  - Independence rule: `weekly`, `monthly`, and `yearly` reflections MUST remain independent and never overwrite `daily` moods or `dayPixels`.
- **`ReflectionRepositoryContract`** (`src/types/contracts.ts`): `getByPeriod`, `listByType`, `upsert`, `remove`.
- **`NotificationEngineContract`** (`src/types/contracts.ts`):
  - `requestPermission(): Promise<'granted' | 'denied' | 'blocked'>`
  - `syncSchedules(settings: NotificationSettings): Promise<void>`
  - `cancelForPeriod(type: ReflectionType, periodKey: string): Promise<void>`
  - `cancelAll(): Promise<void>`
  - **Stable Notification IDs**: `reflection-daily`, `reflection-weekly`, `reflection-monthly`, `reflection-yearly`.
  - **Payload**: `{ notificationId, reflectionType, periodKey }` for direct deep linking into `DailyReflection` or `PeriodReflection` across cold start, foreground, and background.

## 6. Seasonal Theme Engine Contracts (v4)
- **Config-Driven Model** (`src/types/domain.ts`, `src/theme/seasonalThemes.ts`):
  - `SeasonalThemeId`: 12 built-in events (`new-year`, `lunar-new-year`, `valentine`, `spring`, `summer`, `autumn`, `winter`, `halloween`, `christmas`, `mid-autumn`, `birthday`, `anniversary`).
  - `SeasonalThemeConfig`: `id`, `priority`, `enabled`, `schedule` (`solar-range` | `lunar-event` | `season` | `personal`), `regions`, `lightTokens`, `darkTokens`, `animation`, `shareTone`, `shareTemplate`, localization keys.
  - `SeasonalPreferences`: `enabled`, `autoApply`, `manualThemeId`, `animationsEnabled`, `seasonalBannerEnabled`, `region`, `anniversaryDate?`, `debugMode`.
- **`RemoteSeasonalConfigProvider`** (`src/types/contracts.ts`): Future remote JSON data/asset-reference provider (`fetchConfigs(region, locale)`, `getLastSyncedAt()`). Never downloads or executes remote code.
- **Invariants**: Seasonal themes merge accent tokens on top of the base theme without remounting the app, never alter `pixelMoodColors` (Year in Pixels), and never modify navigation layout.
