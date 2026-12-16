# UI_ARCHITECTURE.md — Life Grid

## 1. Directory Structure
```text
src/
  app/              # Root providers (GestureHandler, SafeArea, Theme, Navigation)
  navigation/       # Typed RootStack + 4-tab MainTabNavigator
  screens/          # 9 top-level screen components
  components/       # Reusable design-system primitives (Button, ModalSheet, TextField, etc.)
  features/
    lifeGrid/       # Skia LifeGridCanvas, gridMath layout engine, LifeGridLegend
    share/          # ShareCardPreview (5 templates x 3 aspect ratios)
  theme/            # Semantic light/dark palettes, spacing/radius tokens, typography, ThemeContext
  hooks/            # useAppTheme, useResponsive, useLifeSummary
  types/            # Strict domain models (domain.ts) and service contracts (contracts.ts)
  services/         # Zustand UI store (uiStore.ts) and mockDataService.ts
  mocks/            # Decoupled mock datasets (profile, milestones, memories, chapters, journals)
  locales/          # i18next setup + complete en.ts and vi.ts translations
  utils/            # Pure date formatting and life-summary helper utilities
```

## 2. High-Performance Life Grid Rendering
- `src/features/lifeGrid/LifeGridCanvas.tsx` renders the entire life map using **`@shopify/react-native-skia`**.
- Instead of mounting thousands of React Native `View` components (which would stall at 4,680 weeks or ~32,850 days), `gridMath.ts` computes cell coordinates once per layout change and batches all cells into a small fixed set of `SkPath` objects via `Skia.PathBuilder.Make()`:
  1. `futurePath`
  2. `livedPath`
  3. `chapterPaths` (grouped by unique chapter hex color)
  4. `milestonePath`
  5. `currentRect` (single highlighted `RoundedRect`)
- Zoom (100%–400%), pan, reset zoom, and cell tap hit-testing run through `react-native-gesture-handler` + `react-native-reanimated`.

## 3. State Separation
- **UI & Session State (`src/services/uiStore.ts`)**: Holds theme preference, language, grid display toggles (granularity, scope, chapter tint, age axis, hero metric mode), and cached domain collections.
- **Data Access (`src/services/mockDataService.ts`)**: Implements `LifeGridDataServiceContract`. Screens never touch raw mock arrays directly — they read from `useUIStore` and call store actions, making database replacement drop-in.

## 4. Responsive & Platform Handling
- `useResponsive()` adapts horizontal padding (`14px` compact, `20px` standard, `32px` tablet) and constrains tablet content width to `760px` centered.
- `ScreenContainer` handles `SafeAreaView` edges, `KeyboardAvoidingView`, and edge-to-edge `StatusBar` barStyle automatically.
- Bilingual `en` / `vi` support via `i18next` with zero hardcoded display strings in components.
