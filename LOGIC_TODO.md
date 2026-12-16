# LOGIC_TODO.md — Handover Checklist for Logic / Backend Agent

This file enumerates every mock module, in-memory store, and unimplemented native capability so the Logic Agent can replace them systematically without altering UI components.

## 1. Mock Data & In-Memory Service to Replace
- `src/mocks/mockProfile.ts` — Seed profile (`onboardingCompleted: false` by default).
- `src/mocks/mockMilestones.ts` — 7 sample completed & upcoming milestones.
- `src/mocks/mockMemories.ts` — 4 sample memories.
- `src/mocks/mockChapters.ts` — 5 default/custom life chapters.
- `src/mocks/mockJournals.ts` — 5 weekly journal entries for Insights & Weekly Journal.
- `src/services/mockDataService.ts` — In-memory implementation of `LifeGridDataServiceContract`. Replace with persistent local DB (e.g., SQLite / WatermelonDB / MMKV) and hydrate `useUIStore` on app launch.

## 2. Settings Persistence
- `src/services/uiStore.ts`: `settings.themePreference`, `settings.language`, `settings.notifications`, and grid preferences (`gridGranularity`, `showAgeAxis`, `showChapterTint`) currently live in memory. Persist via MMKV / AsyncStorage and sync `i18n.changeLanguage()` on startup.

## 3. Native Integrations Marked as Pending in UI
The following items are intentionally marked with a `Pending Logic` badge or notice in the UI (no fake actions or dead links):
1. **Share Studio Export** (`src/screens/ShareStudioScreen.tsx`): Wire `Export Image` button to capture `ShareCardPreview` at target resolution (`9:16`, `1:1`, `4:5`) and open native Share / Save to Gallery.
2. **Photo Attachments** (`src/screens/MilestoneEditorScreen.tsx`, `src/screens/WeeklyJournalScreen.tsx`): Currently attaches a color placeholder block (`mock://...`). Replace with `react-native-image-picker` and local file storage.
3. **Backup & Restore** (`src/screens/SettingsScreen.tsx`): Implement local file backup/restore (or Google Drive backup later).
4. **Export Data (JSON)** (`src/screens/SettingsScreen.tsx`): Serialize profile, milestones, memories, chapters, and journals to a downloadable/shareable JSON file.
5. **Local Notifications** (`src/screens/SettingsScreen.tsx`): Connect the 3 notification toggles (`weeklyJournalReminder`, `birthdayCountdownReminder`, `milestoneReminder`) to Notifee / native notification scheduling with Android 13+ runtime permission prompt.
6. **Legal & Support Links** (`src/screens/SettingsScreen.tsx`): Connect Privacy Policy, Terms of Use, and Contact Support once production URLs / support email are finalized.

## 4. Calculation & Date Edge Cases to Harden
- `src/utils/dateUtils.ts` & `src/features/lifeGrid/gridMath.ts`: Contains clean UI-level date math (leap years approximated as `365.25` for decimal age). Replace or harden with timezone-safe calendar math (e.g., exact Feb 29 birthday handling, ISO-8601 week numbering) and add Jest unit tests.

## 5. Dynamic Life Experience — Logic Agent (Codex) Handover
- **Persistence Migration**: `src/services/uiStore.ts` currently persists all collections (`profile`, `milestones`, `memories`, `chapters`, `journals`, `plannedEvents`, `goals`, `timeCapsules`, `dayPixels`, `bucketList`, `dismissedBanners`, `completedBanners`) via `AsyncStorage` (`life-grid-storage-v2`). Migrate to SQLite / WatermelonDB for large datasets while preserving the Zustand selectors.
- **Banner Rule Engine**: Harden `src/features/banners/bannerEngine.ts` with timezone-safe date windows, configurable cooldowns, and unit tests covering all 12 seasonal/personal triggers and priority conflict resolution.
- **Time Capsule Notifications & Backup**: Schedule local notifications for `TimeCapsule.openDate` when user grants notification permission; include `timeCapsules`, `goals`, `dayPixels`, `bucketList`, and `plannedEvents` in Backup & Restore JSON export/import.
- **Share Image Capture**: Connect `ShareStudioScreen` (including 9:16 exports triggered from `LifeWrappedScreen` and `YearInPixelsScreen`) to `react-native-view-shot` or Skia offscreen image snapshot + native Share sheet.

## 6. Life Reflection & Smart Reminders — Codex Implementation Checklist
- **Local Notification Engine**: Implement `NotificationEngineContract` using a RN 0.89-compatible local notification library (e.g., `@notifee/react-native`), handling:
  - Opt-in permission flow (`masterEnabled` defaults to `false`; app works fully when denied).
  - Local calendar & timezone scheduling, leap-year & last-day-of-month calculation, timezone change re-sync, reboot rescheduling within OS limits, and no exact-alarm permission unless strictly required.
  - Cancel pending reminder automatically when a reflection for `(type, periodKey)` is saved; merge/cooldown when multiple cycles end on the same day; never display private journal content on lock screen.
  - Deep link handler (cold start, foreground, background) routing `{ reflectionType, periodKey }` to `DailyReflection` or `PeriodReflection`.
- **Reflection Repository & Migration**: Move `reflections` (`${type}:${periodKey}`) from `AsyncStorage` to local database with unique index on `(type, periodKey)`, backup/restore support, and zero PII in production logs.

## 7. Seasonal Theme Engine — Codex Implementation Checklist
- **Date & Lunar Calendar Engine**: Harden `src/theme/seasonalResolver.ts` with full astronomical/lunar calendar calculation (beyond 2036), locale/country auto-detection for hemisphere (`NORTH` vs `SOUTH` vs `VN`), and unit tests for priority conflicts (e.g., Birthday overriding Christmas, Christmas ending Dec 25 while Year-End banner continues to Dec 31).
- **Remote Config Provider**: Implement `RemoteSeasonalConfigProvider` (optional JSON caching + schema validation + asset reference allowlisting) while keeping local-first bundled configs as immediate fallback.
- **Low-End Android Performance**: Verify Reanimated frame timings on low-end Android hardware and ensure animations pause cleanly on background/blur and honor Reduce Motion.
