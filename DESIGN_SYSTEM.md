# DESIGN_SYSTEM.md — Life Grid

## 1. Design Philosophy
Life Grid uses a **premium minimalist editorial** aesthetic inspired by print journals and calm utility apps. The interface emphasizes clarity, emotional warmth without gloom, generous whitespace, hairline borders (`1px`), and tabular typography rather than heavy shadows, glossy gradients, or dense web-dashboard cards.

## 2. Color Tokens (`src/theme/colors.ts` & `src/theme/tokens.ts`)

### Light Mode (Warm Archival Paper)
| Token | Hex | Semantic Role |
|---|---|---|
| `background` | `#FAF9F6` | Primary canvas background |
| `surface` | `#FFFFFF` | Elevated editorial containers |
| `surfaceSubtle` | `#F2F0EB` | Track backgrounds, chips, inset panels |
| `border` | `#E6E2D8` | Standard `1px` structural hairlines |
| `borderStrong` | `#CFC9BC` | Interactive outlines and active boundaries |
| `textPrimary` | `#171614` | High-contrast archival ink |
| `textSecondary` | `#5B574F` | Supporting body text |
| `textTertiary` | `#8E897F` | Captions, dates, axis ticks |
| `accent` | `#2C4A3E` | Primary CTA & active botanical ink |
| `accentSoft` | `#E8F0EC` | Tinted selection background |
| `currentCell` | `#C46D3B` | Highlights current day/week/month/year |
| `livedCell` | `#2B2926` | Lived time squares |
| `futureCell` | `#E6E2D9` | Future time squares |
| `milestoneCell` | `#B5843A` | Milestone-tagged squares |
| `danger` | `#B4433C` | Destructive actions & validation errors |

### Dark Mode (Warm Obsidian)
| Token | Hex | Semantic Role |
|---|---|---|
| `background` | `#111110` | Primary dark canvas |
| `surface` | `#1A1A18` | Elevated charcoal surface |
| `surfaceSubtle` | `#232320` | Inset controls & tracks |
| `border` | `#2C2B27` | Subtle dark hairlines |
| `textPrimary` | `#F4F2EC` | Warm chalk ink |
| `textSecondary` | `#A8A49A` | Supporting copy |
| `accent` | `#82B09D` | Muted sage primary accent |
| `currentCell` | `#E08652` | Warm amber current-time indicator |
| `livedCell` | `#D8D4CA` | Lived time squares |
| `futureCell` | `#2B2A26` | Future time squares |
| `milestoneCell` | `#D6A656` | Milestone squares |

### Category & Chapter Pigments
- `childhood`: `#C4834F`
- `school`: `#587B9E`
- `university`: `#756699`
- `career`: `#396857`
- `family`: `#B56969`
- `travel`: `#4B8587`
- `achievement`: `#B5843A`
- `custom`: `#7A756D`

## 3. Typography (`src/theme/typography.ts`)
- **Editorial Serif** (`Georgia` on iOS, `serif` on Android) for `displayHero` (`36/42`) and `titleLarge` (`24/30`).
- **System Sans** with `fontVariant: ['tabular-nums']` for `displayNumber` (`34/40`), `monoNumber` (`14/18`), and grid age-axis labels.
- **Hierarchy**: `titleMedium` (`18/24`), `titleSmall` (`15/20`), `body` (`15/22`), `bodySmall` (`13/19`), `label` (`12/16`, uppercase, `+0.4` tracking), `caption` (`12/16`).

## 4. Spacing, Radius & Touch Targets
- **Spacing scale**: `4, 8, 12, 16, 20, 24, 32, 44` (`xxs` → `xxxl`).
- **Radii**: Restrained (`xs: 4`, `sm: 6`, `md: 10`, `lg: 14`, `pill: 999`).
- **Touch targets**: Minimum `44dp` (`touchTarget.min`), `48dp` for primary inputs and buttons (`touchTarget.comfortable`).
- **Icons**: Strictly `lucide-react-native` vector icons (`strokeWidth={1.75}`); zero emojis used as UI icons.

## 5. Motion Guidelines
- Subtle, purposeful Reanimated transitions: `fast: 160ms`, `normal: 240ms`, `slow: 360ms`.
- Pressable scale feedback (`0.98`), animated progress fills, and gesture-driven pinch/pan zoom on the Skia Life Grid canvas.
