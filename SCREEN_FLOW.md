# SCREEN_FLOW.md — Life Grid Navigation & User Journeys

## 1. Navigation Topology (`src/navigation/RootNavigator.tsx`)

```text
RootStack (Native Stack)
├── Onboarding (initial route when profile.onboardingCompleted === false)
│     Step 1: Welcome & Philosophy
│     Step 2: Birth Date (required) + Name (optional)
│     Step 3: Visualization Horizon (80 / 90 / 100 / custom + non-prediction note)
│     Step 4: Theme Selection (System / Light / Dark)
│     └── Finish -> reset() -> MainTabs
│
├── MainTabs (Bottom Tab Navigator — 4 Tabs)
│     ├── LifeTab      (LifeDashboardScreen)
│     ├── JourneyTab   (JourneyScreen: Timeline | Calendar | Chapters)
│     ├── InsightsTab  (InsightsScreen)
│     └── SettingsTab  (SettingsScreen)
│
├── GridDetail          (Push screen: { cell: GridCellSelection })
├── MilestoneEditor     (Modal: { milestoneId?, presetDate? })
├── WeeklyJournal       (Modal: { weekStartDate? })
└── ShareStudio         (Modal: { initialTemplate? })
```

## 2. Key Interactive Flows

### A. Life Dashboard → Inspect Time Cell
1. User switches granularity (`Days | Weeks | Months | Years`) or opens **Display Options** bottom sheet (`Full Map` vs `By Chapter`, `Show age axis`, `Highlight life chapters`).
2. User pinches to zoom (up to 400%), drags to pan, or taps **Reset Zoom**.
3. User taps any square on the Skia canvas → opens **Cell Preview Bottom Sheet** showing date range, age, and milestone/memory counts.
4. Tapping **Open full details** pushes `GridDetailScreen` for that exact cell, where the user can inspect milestones/memories/attachments, add a milestone pre-filled with that cell's start date, or add a memory via inline sheet.

### B. Journey → Browse & Create
- **Timeline**: Live text search + Category chips + Year chips; tapping a milestone opens `MilestoneEditor` in edit mode.
- **Calendar**: Year switcher (`YYYY - 1` / `YYYY + 1`) showing 12 monthly cards with recorded entries.
- **Chapters**: Editorial chapter cards + **New Chapter** bottom sheet.

### C. Milestone Editor Safety Flows
- Leaving with unsaved changes triggers `ConfirmDialog` (`Discard` vs `Keep Editing`).
- Deleting an existing milestone triggers destructive `ConfirmDialog`.

### D. Share Studio
- Live preview updates immediately across 5 templates (`Life in Weeks`, `Life Chapters`, `Year Progress`, `Birthday Summary`, `Milestones`), 3 aspect ratios (`9:16`, `1:1`, `4:5`), 3 card tones (`Paper`, `Sand`, `Obsidian`), accent swatches, custom headline, and personal info visibility toggle.
